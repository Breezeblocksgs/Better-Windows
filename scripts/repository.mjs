import { normalizeWindowFlag, windowWallChanges } from "./policy.mjs";
import { getSizeOptions } from "./size-adapter.mjs";

export const MODULE_ID = "better-windows";
export const FLAG_KEY = "window";

function validSizeKeys() {
  return getSizeOptions().map((option) => option.key);
}

/**
 * Read and normalize the Better Windows flag from a Wall document (or a
 * plain wall-data object during creation, before the Document exists yet).
 * @param {{ flags?: object, getFlag?: (scope: string, key: string) => unknown }} wall
 */
export function getWindowFlag(wall) {
  const raw = typeof wall.getFlag === "function"
    ? wall.getFlag(MODULE_ID, FLAG_KEY)
    : wall.flags?.[MODULE_ID]?.[FLAG_KEY];
  return raw && raw.enabled === true ? normalizeWindowFlag(raw, validSizeKeys()) : null;
}

/**
 * Build the Wall update that turns a wall into a Better Window, keeping the
 * wall's existing core configuration (see windowWallChanges).
 * @param {{door: number, sight: number, light: number}} wall
 * @param {{material: string, closedMovement: string, maxVaultSize: string|null}} defaults
 */
export function buildWallUpdate(wall, { material, ...flag }) {
  return {
    ...windowWallChanges(wall, material, CONST),
    [`flags.${MODULE_ID}.${FLAG_KEY}`]: normalizeWindowFlag(flag, validSizeKeys()),
  };
}
