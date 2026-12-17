import { MODULE_ID, buildConversion, getWindowFlag } from "./repository.mjs";
import { getWindowDefaults } from "./settings.mjs";

/**
 * Convert every currently-selected wall on the active scene into a Better
 * Window, in a single batched embedded-document update. No-op + a localized
 * notice when nothing is selected. Never touches unselected walls, or walls
 * that already are windows.
 */
export async function convertSelectedWalls() {
  const walls = (canvas.walls?.controlled ?? [])
    .map((wall) => wall.document)
    .filter((wall) => !getWindowFlag(wall));
  if (walls.length === 0) {
    ui.notifications.info(game.i18n.localize("BETTER_WINDOWS.Notifications.NoWallsSelected"));
    return;
  }

  const updates = walls.map((wall) => buildConversion(wall, getWindowDefaults()));

  await canvas.scene.updateEmbeddedDocuments("Wall", updates);
  ui.notifications.info(
    game.i18n.format("BETTER_WINDOWS.Notifications.ConvertedWalls", { count: updates.length })
  );
}

export function registerConvertControlButton(controls) {
  const walls = controls.walls;
  if (!walls || !game.user.isGM) return;

  walls.tools[`${MODULE_ID}-convert`] = {
    name: `${MODULE_ID}-convert`,
    order: (walls.tools.wall?.order ?? 2) + 0.6,
    title: "BETTER_WINDOWS.Controls.ConvertSelected",
    icon: "fa-solid fa-arrows-rotate",
    button: true,
    onChange: () => convertSelectedWalls(),
  };
}
