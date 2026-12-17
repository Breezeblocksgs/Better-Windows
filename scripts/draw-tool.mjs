import { MODULE_ID, buildWindowData, getWindowFlag } from "./repository.mjs";
import { getWindowDefaults } from "./settings.mjs";

const TOOL = `${MODULE_ID}-draw`;
const ICON_PATH = `modules/${MODULE_ID}/icons/grid-2x2.svg`;

const isToolActive = () => game.activeTool === TOOL;

/** Make whatever is drawn with our tool a window, and nothing else. */
export function registerWallsLayerClass() {
  const config = CONFIG.Canvas.layers.walls;
  config.layerClass = class BetterWindowsWallsLayer extends config.layerClass {
    get paletteCreateData() {
      const data = foundry.utils.deepClone(super.paletteCreateData);
      if (isToolActive()) return { levels: data.levels, ...buildWindowData(getWindowDefaults()) };
      // Cloning a selected window's settings into Foundry's palette would turn every new wall into a window.
      delete data.flags?.[MODULE_ID];
      return data;
    }
  };
}

export function registerDrawTool(controls) {
  const walls = controls.walls;
  if (!walls || !game.user.isGM) return;

  // Foundry's wall presets (solid, door...) don't switch tools, so leave ours when one is picked.
  for (const tool of Object.values(walls.tools)) {
    if (!("createData" in tool)) continue;
    const onChange = tool.onChange;
    tool.onChange = (...args) => {
      onChange?.apply(tool, args);
      if (isToolActive()) ui.controls.activate({ tool: "wall" });
    };
  }

  walls.tools[TOOL] = {
    name: TOOL,
    order: (walls.tools.wall?.order ?? 2) + 0.5,
    title: "BETTER_WINDOWS.Controls.CreateWindow",
    icon: `${MODULE_ID}-tool-icon`,
    interaction: true,
    control: true,
    creation: true,
  };
}

/** Scene-control icons are font classes, so the SVG is placed in the button by hand. */
export function onRenderSceneControls(_app, html) {
  const button = html.querySelector(`[data-tool="${TOOL}"]`);
  if (!button || button.querySelector("img")) return;

  const img = document.createElement("img");
  img.src = ICON_PATH;
  img.alt = "";
  img.classList.add(`${MODULE_ID}-tool-icon`);
  const placeholder = button.querySelector("i");
  if (placeholder) placeholder.replaceWith(img);
  else button.prepend(img);
}

/** Foundry's wall palette does not apply to windows: hide it while only windows are involved. */
export function onRenderWallPalette(app) {
  const selected = app.isSelect ? app.controlled : [];
  app.element.hidden = isToolActive() || (selected.length > 0 && selected.every((wall) => getWindowFlag(wall)));
}
