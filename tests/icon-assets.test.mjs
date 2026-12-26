import assert from "node:assert/strict";
import { test } from "node:test";
import { getWindowIconTexture, loadWindowIconTextures } from "../scripts/icon-assets.mjs";

test("icons are pinned, and always come from Foundry's cache", async () => {
  const cache = new Map();
  const pinned = new Set();
  globalThis.foundry = {
    canvas: {
      TextureLoader: { pinSource: (src) => pinned.add(src) },
      loadTexture: async (src) => cache.set(src, { src }),
      getTexture: (src) => cache.get(src) ?? null,
    },
  };

  assert.equal(getWindowIconTexture("closed"), null);
  await loadWindowIconTextures();
  assert.equal(pinned.size, 3);
  for (const state of ["closed", "open", "locked"]) {
    assert.equal(getWindowIconTexture(state).src, `modules/better-windows/icons/window-${state}.png`);
  }
  cache.clear();
  assert.equal(getWindowIconTexture("closed"), null);
});
