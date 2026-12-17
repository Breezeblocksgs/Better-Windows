/**
 * Pure mapping from Better Windows flag state to core Wall restriction fields.
 * No Foundry globals besides CONST — safe to unit test under plain Node.
 */

export const MATERIALS = /** @type {const} */ (["glass", "opaque"]);
export const CLOSED_MOVEMENTS = /** @type {const} */ (["blocked", "vaultable", "impassable"]);

export const DEFAULT_WINDOW_FLAG = Object.freeze({
  enabled: true,
  schemaVersion: 1,
  // Governs passage while the window is OPEN. "blocked" = open window behaves like a
  // normal open door, anyone passes (legacy name, kept because saved walls use it).
  // "vaultable" = passage is size-gated. "impassable" = nobody passes, like a wall.
  closedMovement: "blocked",
  // Largest token size (system-defined key, e.g. dnd5e's "med") allowed to pass
  // through the OPEN window. null = no cap, anyone can pass — the only meaningful
  // value for systems without a size-adapter. Ignored unless closedMovement is "vaultable".
  maxVaultSize: null,
});

/**
 * Normalize an arbitrary flag payload to a valid window flag, falling back to
 * defaults for missing or unrecognized values instead of throwing.
 * @param {unknown} raw
 * @param {readonly string[]} [validSizeKeys] - system-provided valid size keys, if any
 */
export function normalizeWindowFlag(raw, validSizeKeys) {
  const source = raw && typeof raw === "object" ? raw : {};
  const closedMovement = CLOSED_MOVEMENTS.includes(source.closedMovement)
    ? source.closedMovement
    : DEFAULT_WINDOW_FLAG.closedMovement;
  const maxVaultSize = validSizeKeys?.includes(source.maxVaultSize) ? source.maxVaultSize : null;
  return {
    enabled: source.enabled === true,
    schemaVersion: DEFAULT_WINDOW_FLAG.schemaVersion,
    closedMovement,
    maxVaultSize,
  };
}

/** The core sight/light values a material stands for. */
export function materialFields(material, { EDGE_SENSE_TYPES }) {
  const sense = material === "glass" ? EDGE_SENSE_TYPES.NONE : EDGE_SENSE_TYPES.NORMAL;
  return { sight: sense, light: sense };
}

/** The material matching a wall's current sight/light, or "custom" when neither does. */
export function matchMaterial(wall, constants) {
  return MATERIALS.find((material) => {
    const { sight, light } = materialFields(material, constants);
    return wall.sight === sight && wall.light === light;
  }) ?? "custom";
}

/**
 * The only core Wall fields that change when a wall becomes a Better Window.
 * Anything already configured (proximity, limited, secret door, sound,
 * movement...) is kept; a fully solid wall gets the default material.
 * @param {{door: number, sight: number, light: number}} wall
 * @param {"glass"|"opaque"} material
 * @param {typeof CONST} constants - injected so this stays testable without Foundry loaded
 */
export function windowWallChanges(wall, material, constants) {
  const { DOOR, SECRET } = constants.WALL_DOOR_TYPES;
  return {
    ...(wall.door !== DOOR && wall.door !== SECRET ? { door: DOOR } : {}),
    ...(matchMaterial(wall, constants) === "opaque" ? materialFields(material, constants) : {}),
  };
}
