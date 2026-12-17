import { getWindowFlag } from "./repository.mjs";
import { getSizeRank, getTokenSizeKey } from "./size-adapter.mjs";

/**
 * Foundry's walls know nothing about token size, so the cap of a size-limited
 * open window is enforced here: a move whose path crosses one is rejected.
 * @returns {false|void}
 */
export function onPreMoveToken(token, movement) {
  if (movement.method === "undo" || movement.constrainOptions?.ignoreWalls) return;
  const tokenRank = getSizeRank(getTokenSizeKey(token));
  if (tokenRank === null) return; // another system, or no size data: don't guess, allow

  const windows = token.parent.walls.filter((wall) => {
    const flag = wall.isOpen ? getWindowFlag(wall) : null;
    if (flag?.closedMovement !== "vaultable") return false;
    const cap = getSizeRank(flag.maxVaultSize);
    return cap !== null && tokenRank > cap;
  });

  let from = movement.origin;
  for (const to of movement.passed.waypoints) {
    const ignoresWalls = CONFIG.Token.movement.actions[to.action]?.walls === null;
    if (!ignoresWalls && windows.some((wall) => crosses(token, from, to, wall))) {
      ui.notifications.warn(game.i18n.localize("BETTER_WINDOWS.Notifications.TooLargeToVault"));
      return false;
    }
    from = to;
  }
}

function crosses(token, from, to, wall) {
  if (!wall.includedInLevel(to.level)) return false;
  const [x1, y1, x2, y2] = wall.c;
  const a = token.getMovementOrigin(from);
  const b = token.getMovementOrigin(to);
  return foundry.utils.lineSegmentIntersects(a, b, { x: x1, y: y1 }, { x: x2, y: y2 });
}
