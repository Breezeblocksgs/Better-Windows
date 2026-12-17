/**
 * Pure rules of a Better Window: what its flag holds and what it blocks.
 * Foundry's CONST is injected, so this is safe to unit test under plain Node.
 */

export const MATERIALS = /** @type {const} */ (["glass", "opaque"]);
export const CLOSED_MOVEMENTS = /** @type {const} */ (["blocked", "vaultable", "impassable"]);
const SCHEMA_VERSION = 2;

const oneOf = (list, value) => (list.includes(value) ? value : list[0]);

function normalizeState(raw, defaults, { EDGE_SENSE_TYPES }) {
  const valid = Object.values(EDGE_SENSE_TYPES);
  const state = { threshold: { attenuation: raw?.threshold?.attenuation === true } };
  for (const [sense, fallback] of Object.entries(defaults)) {
    const range = raw?.threshold?.[sense];
    state[sense] = valid.includes(raw?.[sense]) ? raw[sense] : fallback;
    state.threshold[sense] = Number.isFinite(range) && range >= 0 ? range : null;
  }
  return state;
}

/**
 * Normalize an arbitrary payload to a valid window flag, falling back to
 * defaults for missing or unrecognized values instead of throwing.
 *
 * - `material`: "opaque" always blocks sight and light while closed, "glass" uses `closed`.
 * - `closedMovement`: passage while OPEN (legacy name, saved windows use it). "blocked" =
 *   anyone passes, "vaultable" = capped by `maxVaultSize`, "impassable" = nobody passes.
 * - `closed` / `open`: restrictions the user may adjust in each state.
 * @param {unknown} raw
 * @param {readonly string[]} validSizeKeys
 * @param {typeof CONST} constants
 */
export function normalizeWindowFlag(raw, validSizeKeys, constants) {
  const { NONE, NORMAL } = constants.EDGE_SENSE_TYPES;
  return {
    enabled: raw?.enabled === true,
    schemaVersion: SCHEMA_VERSION,
    material: oneOf(MATERIALS, raw?.material),
    closedMovement: oneOf(CLOSED_MOVEMENTS, raw?.closedMovement),
    maxVaultSize: validSizeKeys.includes(raw?.maxVaultSize) ? raw.maxVaultSize : null,
    closed: normalizeState(raw?.closed, { light: NONE, sight: NONE, sound: NORMAL }, constants),
    open: normalizeState(raw?.open, { light: NONE, sight: NONE, sound: NONE }, constants),
  };
}

/** The window settings a plain wall (or a window saved by version 1) stands for. */
export function windowFromWall({ light, sight, sound, threshold }, solidMaterial, { EDGE_SENSE_TYPES }) {
  const solid = light === EDGE_SENSE_TYPES.NORMAL && sight === EDGE_SENSE_TYPES.NORMAL;
  return {
    material: solid ? solidMaterial : "glass",
    closed: { sound, ...(solid ? {} : { light, sight }), threshold: { ...threshold } },
  };
}

/** Bring a saved flag to the current schema. Version 1 kept material and sound in the wall itself. */
export function migrateWindowFlag(raw, wall, constants) {
  return raw.schemaVersion === SCHEMA_VERSION ? raw : { ...raw, ...windowFromWall(wall, "opaque", constants) };
}

/** What a window blocks right now, as core Wall restriction fields. */
export function windowRestrictions(flag, isOpen, { EDGE_SENSE_TYPES }) {
  const { NONE, NORMAL, PROXIMITY } = EDGE_SENSE_TYPES;
  const closed = flag.material === "opaque" ? { ...flag.closed, light: NORMAL, sight: NORMAL } : flag.closed;
  const state = isOpen ? flag.open : closed;
  const range = (sense) => (state[sense] >= PROXIMITY ? state.threshold[sense] : null);
  return {
    light: state.light,
    sight: state.sight,
    sound: state.sound,
    move: isOpen && flag.closedMovement !== "impassable" ? NONE : NORMAL,
    threshold: {
      light: range("light"),
      sight: range("sight"),
      sound: range("sound"),
      attenuation: state.threshold.attenuation,
    },
  };
}
