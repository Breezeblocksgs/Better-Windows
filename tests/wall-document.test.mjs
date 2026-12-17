import assert from "node:assert/strict";
import { test } from "node:test";

// Minimal stand-ins for the parts of Foundry's WallDocument the subclass relies on.
const merge = (target, source) => {
  for (const [key, value] of Object.entries(source)) {
    target[key] = value && typeof value === "object" && target[key] ? merge(target[key], value) : value;
  }
  return target;
};
class DataFieldOperator {}

globalThis.CONST = {
  EDGE_SENSE_TYPES: { NONE: 0, LIMITED: 10, NORMAL: 20, PROXIMITY: 30, DISTANCE: 40 },
  WALL_DOOR_TYPES: { NONE: 0, DOOR: 1, SECRET: 2 },
};
globalThis.game = { system: { id: "dnd5e" } };
globalThis.foundry = {
  data: { operators: { DataFieldOperator } },
  utils: {
    hasProperty: (object, path) => path.split(".").reduce((value, key) => value?.[key], object) !== undefined,
    mergeObject: merge,
    setProperty: (object, path, value) => {
      const keys = path.split(".");
      const last = keys.pop();
      keys.reduce((target, key) => (target[key] ??= {}), object)[last] = value;
    },
  },
};
globalThis.CONFIG = {
  Wall: {
    documentClass: class {
      constructor(source) {
        this._source = { door: 1, ds: 0, light: 20, sight: 20, sound: 20, move: 20, threshold: {}, flags: {}, ...source };
        this.update({});
      }
      get isOpen() { return this.door > 0 && this.ds === 1; }
      prepareBaseData() { this.threshold.darkness = this.threshold.light; }
      getWallCategory() { return "door"; }
      _getSheetClass() { return "native"; }
      update(changes) {
        Object.assign(this, structuredClone(merge(this._source, changes)));
        this.prepareBaseData();
        this._onUpdate(changes);
      }
      initializeEdge() {
        const { light, sight, sound, move } = this.isOpen ? { light: 0, sight: 0, sound: 0, move: 0 } : this;
        this.edge = { light, sight, sound, move };
      }
      async _preUpdate() {}
      _onUpdate(changed) { if (!("flags" in changed)) this.initializeEdge(); }
    },
  },
};

const { registerWallDocumentClass } = await import("../scripts/wall-document.mjs");
registerWallDocumentClass("window sheet");
const Wall = CONFIG.Wall.documentClass;
const windowFlags = (flag) => ({ "better-windows": { window: { enabled: true, schemaVersion: 2, ...flag } } });
const getFlag = (data) => data.flags["better-windows"].window;

test("regular walls and doors are left to Foundry", async () => {
  const door = new Wall({ ds: 1 });
  assert.deepEqual(door.edge, { light: 0, sight: 0, sound: 0, move: 0 });
  assert.equal(door._getSheetClass(), "native");
  assert.equal(door.getWallCategory(), "door");
  const changed = { sight: 0 };
  await door._preUpdate(changed, {}, {});
  assert.deepEqual(changed, { sight: 0 });
});

test("a window blocks by its own rules, closed and open", () => {
  const wall = new Wall({ flags: windowFlags({ material: "glass", closedMovement: "impassable", open: { sound: 10 } }) });
  assert.deepEqual(wall.edge, { light: 0, sight: 0, sound: 20, move: 20 });
  wall.update({ ds: 1 });
  assert.deepEqual(wall.edge, { light: 0, sight: 0, sound: 10, move: 20 });
  assert.equal(wall.isOpen, true);
  assert.equal(wall._getSheetClass(), "window sheet");
});

test("changing the flag of an open window rebuilds its edge", () => {
  const wall = new Wall({ ds: 1, flags: windowFlags({}) });
  assert.equal(wall.edge.move, 0);
  wall.update({ flags: windowFlags({ closedMovement: "impassable" }) });
  assert.equal(wall.edge.move, 20);
});

test("foreign edits cannot change what a window is", async () => {
  const wall = new Wall({ flags: windowFlags({ material: "opaque" }) });
  const changed = { door: 0, sight: 30, light: 0, threshold: { sight: 10 } };
  await wall._preUpdate(changed, {}, {});
  assert.equal(changed.door, 1);
  assert.deepEqual([changed.light, changed.sight, changed.move, changed.threshold.sight], [20, 20, 20, null]);
  assert.equal(getFlag(changed).material, "opaque");
});

test("a player may open a window: only the state is updated", async () => {
  const changed = { ds: 1 };
  await new Wall({ flags: windowFlags({}) })._preUpdate(changed, {}, {});
  assert.deepEqual(changed, { ds: 1 });
});

test("editing one setting keeps the others, and the flag can be removed", async () => {
  const wall = new Wall({ flags: windowFlags({ material: "opaque", open: { sight: 10 } }) });
  const changed = { flags: { "better-windows": { window: { open: { sound: 20 } } } } };
  await wall._preUpdate(changed, {}, {});
  assert.equal(getFlag(changed).material, "opaque");
  assert.deepEqual([getFlag(changed).open.sight, getFlag(changed).open.sound], [10, 20]);

  const removal = { flags: { "better-windows": { window: new DataFieldOperator() } }, door: 0 };
  await wall._preUpdate(removal, {}, {});
  assert.equal(removal.door, 0);
  assert.ok(getFlag(removal) instanceof DataFieldOperator);
});
