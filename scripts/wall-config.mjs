import { MODULE_ID, getWindowFlag } from "./repository.mjs";
import { CLOSED_MOVEMENTS, DEFAULT_WINDOW_FLAG, MATERIALS, matchMaterial, materialFields, windowWallChanges } from "./policy.mjs";
import { getSizeOptions } from "./size-adapter.mjs";
import { getDefaultMaterial, getDefaultVaultSize, getDefaultWindowFlagPatch } from "./settings.mjs";

const FIELDSET_CLASS = `${MODULE_ID}-fieldset`;
const FLAG_PATH = `flags.${MODULE_ID}.window`;

const MATERIAL_LABELS = { glass: "MaterialGlass", opaque: "MaterialOpaque", custom: "MaterialCustom" };
const MOVEMENT_LABELS = {
  blocked: "ClosedMovementBlocked",
  vaultable: "ClosedMovementVaultable",
  impassable: "ClosedMovementImpassable",
};

const localize = (key) => game.i18n.localize(`BETTER_WINDOWS.Config.${key}`);
const option = (value, label, selected) => `<option value="${value}" ${value === selected ? "selected" : ""}>${label}</option>`;

/**
 * Inject the Better Window fieldset into WallConfig's rendered form (and the
 * wall palette, which extends it). Inputs use dotted flag-path `name`
 * attributes so Foundry's own form handling saves them. The core
 * door/sight/light/sound/move inputs stay in place and remain the single
 * source of truth: Material only fills in sight and light for the user.
 */
export function onRenderWallConfig(app, html) {
  const root = html instanceof HTMLElement ? html : html[0];
  root.querySelector(`.${FIELDSET_CLASS}`)?.remove();

  const body = root.querySelector('[data-application-part="body"]');
  const form = app.form;
  if (!body || !form) return;

  const flag = getWindowFlag(app.document) ?? { ...getDefaultWindowFlagPatch(), enabled: false };
  const id = `${app.id}-${MODULE_ID}`;

  const fieldset = document.createElement("fieldset");
  fieldset.classList.add(FIELDSET_CLASS);
  fieldset.innerHTML = `
    <legend>${localize("Legend")}</legend>
    <div class="form-group slim">
      <label for="${id}-enabled">${localize("Enabled")}</label>
      <div class="form-fields">
        <input type="checkbox" id="${id}-enabled" name="${FLAG_PATH}.enabled" ${flag.enabled ? "checked" : ""}>
      </div>
    </div>
    <div class="form-group" data-window-option>
      <label for="${id}-material">${localize("Material")}</label>
      <div class="form-fields">
        <select id="${id}-material">
          ${MATERIALS.map((key) => option(key, localize(MATERIAL_LABELS[key]))).join("")}
          <option value="custom" disabled>${localize(MATERIAL_LABELS.custom)}</option>
        </select>
      </div>
      <p class="hint">${localize("MaterialHint")}</p>
    </div>
    <div class="form-group" data-window-option>
      <label for="${id}-movement">${localize("ClosedMovement")}</label>
      <div class="form-fields">
        <select id="${id}-movement" name="${FLAG_PATH}.closedMovement">
          ${CLOSED_MOVEMENTS.map((key) => option(key, localize(MOVEMENT_LABELS[key]), flag.closedMovement)).join("")}
        </select>
      </div>
      <p class="hint">${localize("ClosedMovementHint")}</p>
    </div>
    <div class="form-group" data-window-option="vaultable">
      <label for="${id}-size">${localize("MaxVaultSize")}</label>
      <div class="form-fields">
        <select id="${id}-size" name="${FLAG_PATH}.maxVaultSize">
          ${getSizeOptions().map(({ key, label }) => option(key, label, flag.maxVaultSize ?? getDefaultVaultSize())).join("")}
        </select>
      </div>
      <p class="hint">${localize("MaxVaultSizeHint")}</p>
    </div>
    <input type="hidden" name="${FLAG_PATH}.schemaVersion" value="${DEFAULT_WINDOW_FLAG.schemaVersion}" data-dtype="Number">
  `;

  const firstFieldset = body.querySelector("fieldset");
  if (firstFieldset) firstFieldset.before(fieldset);
  else body.append(fieldset);

  const enabled = fieldset.querySelector(`#${CSS.escape(id)}-enabled`);
  const material = fieldset.querySelector(`#${CSS.escape(id)}-material`);
  const movement = fieldset.querySelector(`#${CSS.escape(id)}-movement`);

  const readWall = () => ({
    door: Number(form.elements.door.value),
    sight: Number(form.elements.sight.value),
    light: Number(form.elements.light.value),
  });

  /** Write core inputs, then announce them so Foundry runs its own change logic. */
  const writeWall = (changes) => {
    const inputs = Object.entries(changes).map(([name, value]) => {
      const input = form.elements[name];
      input.value = String(value);
      return input;
    });
    for (const input of inputs) input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const refresh = () => {
    material.value = matchMaterial(readWall(), CONST);
    for (const group of fieldset.querySelectorAll("[data-window-option]")) {
      const needs = group.dataset.windowOption;
      group.hidden = !enabled.checked || (needs !== "" && needs !== movement.value);
    }
  };

  enabled.addEventListener("change", () => {
    if (enabled.checked) {
      writeWall(windowWallChanges(readWall(), getDefaultMaterial(), CONST));
      // The wall palette only saves inputs that announced a change, so the pre-filled defaults must too.
      for (const input of fieldset.querySelectorAll(`[name^="${FLAG_PATH}."]`)) {
        if (input !== enabled) input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    refresh();
    app.setPosition();
  });
  material.addEventListener("change", () => writeWall(materialFields(material.value, CONST)));
  movement.addEventListener("change", () => {
    refresh();
    app.setPosition();
  });
  for (const name of ["sight", "light"]) form.elements[name].addEventListener("change", refresh);

  refresh();
}
