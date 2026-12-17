import assert from "node:assert/strict";
import { test } from "node:test";

// Minimal stand-ins for the parts of Foundry's WallDocument the subclass relies on.
globalThis.CONST = { WALL_MOVEMENT_TYPES: { NONE: 0, NORMAL: 20 } };
globalThis.game = { system: { id: "dnd5e" } };
globalThis.foundry = {
  utils: { hasProperty: (object, path) => path.split(".").reduce((value, key) => value?.[key], object) !== undefined },
};
globalThis.CONFIG = {
  Wall: {
    documentClass: class {
      constructor(closedMovement, isOpen) {
        this.flag = { enabled: true, closedMovement };
        this.isOpen = isOpen;
        this.edgeChanges = [];
        this.parent = { levels: [{ edges: new Map() }] };
      }
      getFlag() { return this.flag; }
      initializeEdge() {
        this.edge = { id: "wall.a", move: this.isOpen ? 0 : 20, sight: 0 };
        this.parent.levels[0].edges.set(this.edge.id, this.edge);
      }
      _onEdgeChange(_level, _edge, _prior, types) { this.edgeChanges.push([...types]); }
      _onUpdate() {}
    },
  },
};

const { registerWallDocumentClass } = await import("../scripts/wall-document.mjs");
registerWallDocumentClass();
const Wall = CONFIG.Wall.documentClass;

test("an open impassable window blocks movement only", () => {
  const wall = new Wall("impassable", true);
  wall.initializeEdge();
  assert.equal(wall.edge.move, 20);
  assert.equal(wall.edge.sight, 0);
  assert.deepEqual(wall.edgeChanges, [["move"]]);
});

test("other open windows stay passable", () => {
  for (const mode of ["blocked", "vaultable"]) {
    const wall = new Wall(mode, true);
    wall.initializeEdge();
    assert.equal(wall.edge.move, 0);
  }
});

test("changing the passage mode of an open window rebuilds its edge", () => {
  const wall = new Wall("blocked", true);
  wall.initializeEdge();
  wall.flag.closedMovement = "impassable";
  wall._onUpdate({ flags: { "better-windows": { window: { closedMovement: "impassable" } } } });
  assert.equal(wall.edge.move, 20);
});
