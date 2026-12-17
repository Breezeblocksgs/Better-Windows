import assert from "node:assert/strict";
import { test } from "node:test";
import { migrateWindowFlag, normalizeWindowFlag, windowFromWall, windowRestrictions } from "../scripts/policy.mjs";

// Minimal stand-in for Foundry's CONST enums, matching v14 Stable values.
const CONST = { EDGE_SENSE_TYPES: { NONE: 0, LIMITED: 10, NORMAL: 20, PROXIMITY: 30, DISTANCE: 40 } };
const normalize = (raw) => normalizeWindowFlag(raw, ["tiny", "med", "lg"], CONST);
const senses = ({ light, sight, sound, move }) => ({ light, sight, sound, move });

test("malformed flags fall back to a glass window that blocks nothing while open", () => {
  for (const raw of [null, { material: "wood", closedMovement: "nope", maxVaultSize: "xl", open: { sight: 7 } }]) {
    const flag = normalize(raw);
    assert.equal(flag.enabled, false);
    assert.equal(flag.material, "glass");
    assert.equal(flag.closedMovement, "blocked");
    assert.equal(flag.maxVaultSize, null);
    assert.deepEqual(senses(windowRestrictions(flag, true, CONST)), { light: 0, sight: 0, sound: 0, move: 0 });
  }
});

test("while closed, glass uses its settings and opaque always blocks sight and light", () => {
  const closed = { sound: 10, sight: 40, light: 40 };
  assert.deepEqual(senses(windowRestrictions(normalize({ material: "glass", closed }), false, CONST)),
    { light: 40, sight: 40, sound: 10, move: 20 });
  assert.deepEqual(senses(windowRestrictions(normalize({ material: "opaque", closed }), false, CONST)),
    { light: 20, sight: 20, sound: 10, move: 20 });
  assert.deepEqual(senses(windowRestrictions(normalize({ material: "glass" }), false, CONST)),
    { light: 0, sight: 0, sound: 20, move: 20 });
});

test("every restriction is adjustable while open, for both materials", () => {
  for (const material of ["glass", "opaque"]) {
    const flag = normalize({
      material,
      closedMovement: "impassable",
      open: { light: 10, sight: 30, sound: 20, threshold: { light: 5, sight: 15, attenuation: true } },
    });
    assert.deepEqual(windowRestrictions(flag, true, CONST), {
      light: 10, sight: 30, sound: 20, move: 20,
      threshold: { light: null, sight: 15, sound: null, attenuation: true }, // ranges only apply to proximity senses
    });
  }
});

test("only a blocked open window stops movement by itself", () => {
  for (const [closedMovement, move] of [["blocked", 0], ["vaultable", 0], ["impassable", 20]]) {
    assert.equal(windowRestrictions(normalize({ closedMovement }), true, CONST).move, move);
  }
});

test("converted walls keep their restrictions; solid ones take the default material", () => {
  const solid = { light: 20, sight: 20, sound: 20 };
  const native = { light: 30, sight: 30, sound: 30, threshold: { sound: 10, attenuation: true } };
  assert.deepEqual(windowFromWall(solid, "glass", CONST), { material: "glass", closed: { sound: 20, threshold: {} } });
  assert.equal(windowFromWall(solid, "opaque", CONST).material, "opaque");
  assert.deepEqual(windowFromWall(native, "opaque", CONST),
    { material: "glass", closed: { light: 30, sight: 30, sound: 30, threshold: { sound: 10, attenuation: true } } });
});

test("version 1 windows take their material from the wall, version 2 ones do not", () => {
  const wall = { light: 20, sight: 20, sound: 0 };
  assert.equal(migrateWindowFlag({ schemaVersion: 1 }, wall, CONST).material, "opaque");
  assert.equal(migrateWindowFlag({ schemaVersion: 1 }, { ...wall, sight: 0 }, CONST).material, "glass");
  assert.equal(migrateWindowFlag({ schemaVersion: 2, material: "glass" }, wall, CONST).material, "glass");
});
