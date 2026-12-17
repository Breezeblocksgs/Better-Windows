import { migrateWindowFlag, normalizeWindowFlag, windowFromWall, windowRestrictions } from "./policy.mjs";
import { getSizeOptions } from "./size-adapter.mjs";

export const MODULE_ID = "better-windows";
export const FLAG_KEY = "window";
export const FLAG_PATH = `flags.${MODULE_ID}.${FLAG_KEY}`;

export function normalizeFlag(raw) {
  return normalizeWindowFlag(raw, getSizeOptions().map((option) => option.key), CONST);
}

/** The normalized window flag of a Wall document, or null when it is a regular wall. */
export function getWindowFlag(wall) {
  const raw = wall.flags?.[MODULE_ID]?.[FLAG_KEY];
  return raw?.enabled === true ? normalizeFlag(migrateWindowFlag(raw, wall._source, CONST)) : null;
}

/** Core data of a brand-new window. */
export function buildWindowData(defaults) {
  const flag = normalizeFlag(defaults);
  return {
    door: CONST.WALL_DOOR_TYPES.DOOR,
    ds: CONST.WALL_DOOR_STATES.CLOSED,
    ...windowRestrictions(flag, false, CONST),
    flags: { [MODULE_ID]: { [FLAG_KEY]: flag } },
  };
}

/** Update that turns a regular wall into a window (the Wall document fills in the core fields). */
export function buildConversion(wall, defaults) {
  const flag = normalizeFlag({ ...defaults, ...windowFromWall(wall._source, defaults.material, CONST) });
  return { _id: wall.id, flags: { [MODULE_ID]: { [FLAG_KEY]: flag } } };
}
