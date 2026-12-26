import { MODULE_ID } from "./repository.mjs";

const iconPath = (state) => `modules/${MODULE_ID}/icons/window-${state}.png`;

/** Load all three state textures and keep Foundry from evicting them between scenes. */
export async function loadWindowIconTextures() {
  const { TextureLoader, loadTexture } = foundry.canvas;
  await Promise.all(["closed", "open", "locked"].map((state) => {
    TextureLoader.pinSource(iconPath(state));
    return loadTexture(iconPath(state));
  }));
}

/**
 * Icon for "closed" | "open" | "locked", or null until loaded. Always read from Foundry's
 * cache: a reference kept here would render blank once Foundry unloads the texture.
 */
export function getWindowIconTexture(state) {
  return foundry.canvas.getTexture(iconPath(state));
}
