import assert from "node:assert/strict";
import { test } from "node:test";
import { matchMaterial, materialFields, normalizeWindowFlag, windowWallChanges } from "../scripts/policy.mjs";

// Minimal stand-in for Foundry's CONST enums, matching v14 Stable values.
const CONST = {
  EDGE_SENSE_TYPES: { NONE: 0, LIMITED: 10, NORMAL: 20, PROXIMITY: 30, DISTANCE: 40 },
  WALL_DOOR_TYPES: { NONE: 0, DOOR: 1, SECRET: 2 },
};
const DEFAULTS = { enabled: false, schemaVersion: 1, closedMovement: "blocked", maxVaultSize: null };

test("normalizeWindowFlag falls back to defaults for malformed input", () => {
  assert.deepEqual(normalizeWindowFlag(null), DEFAULTS);
  assert.deepEqual(normalizeWindowFlag({ closedMovement: "nope" }), DEFAULTS);
});

test("normalizeWindowFlag keeps every passage mode", () => {
  for (const closedMovement of ["blocked", "vaultable", "impassable"]) {
    assert.equal(normalizeWindowFlag({ closedMovement }).closedMovement, closedMovement);
  }
});

test("normalizeWindowFlag only accepts maxVaultSize from the given valid-size list", () => {
  assert.equal(normalizeWindowFlag({ maxVaultSize: "med" }).maxVaultSize, null);
  assert.equal(normalizeWindowFlag({ maxVaultSize: "med" }, ["tiny", "med", "lg"]).maxVaultSize, "med");
  assert.equal(normalizeWindowFlag({ maxVaultSize: "xl" }, ["tiny", "med", "lg"]).maxVaultSize, null);
});

test("a solid wall becomes a door with the default material", () => {
  const wall = { door: 0, sight: 20, light: 20 };
  assert.deepEqual(windowWallChanges(wall, "glass", CONST), { door: 1, sight: 0, light: 0 });
  assert.deepEqual(windowWallChanges(wall, "opaque", CONST), { door: 1, sight: 20, light: 20 });
});

test("a native Foundry window keeps its proximity configuration", () => {
  assert.deepEqual(windowWallChanges({ door: 0, sight: 30, light: 30 }, "glass", CONST), { door: 1 });
  assert.deepEqual(windowWallChanges({ door: 0, sight: 30, light: 30 }, "opaque", CONST), { door: 1 });
});

test("door type and custom senses are kept", () => {
  assert.deepEqual(windowWallChanges({ door: 2, sight: 10, light: 10 }, "glass", CONST), {});
  assert.deepEqual(windowWallChanges({ door: 1, sight: 0, light: 20 }, "opaque", CONST), {});
});

test("matchMaterial round-trips materials and reports anything else as custom", () => {
  for (const material of ["glass", "opaque"]) {
    assert.equal(matchMaterial(materialFields(material, CONST), CONST), material);
  }
  assert.equal(matchMaterial({ sight: 30, light: 30 }, CONST), "custom");
  assert.equal(matchMaterial({ sight: 0, light: 20 }, CONST), "custom");
});
