import { CLOSED_MOVEMENTS, MATERIALS } from "./policy.mjs";
import { FLAG_PATH, MODULE_ID, getWindowFlag } from "./repository.mjs";
import { getDefaultVaultSize } from "./settings.mjs";
import { getSizeOptions } from "./size-adapter.mjs";

const MATERIAL_LABELS = { glass: "MaterialGlass", opaque: "MaterialOpaque" };
const MOVEMENT_LABELS = {
  blocked: "ClosedMovementBlocked",
  vaultable: "ClosedMovementVaultable",
  impassable: "ClosedMovementImpassable",
};

const choices = (keys, labels) => Object.fromEntries(keys.map((key) => [key, `BETTER_WINDOWS.Config.${labels[key]}`]));

/** Arms Reach adds its range field to Foundry's own sheets only, so ours has to offer it. */
function armsReachRange(wall) {
  const setting = "enableAdditionalReachSettingOnPlaceableConfigSheet";
  if (!game.modules.get("arms-reach")?.active) return null;
  if (!game.settings.settings.has(`arms-reach.${setting}`) || !game.settings.get("arms-reach", setting)) return null;
  return { value: wall.flags["arms-reach"]?.range ?? 0 };
}

/**
 * The configuration sheet of a Better Window, modeled on Foundry's WallConfig.
 * It deliberately does not extend WallConfig, so that modules which modify
 * that sheet never reach this one.
 */
export default class BetterWindowConfig extends foundry.applications.sheets.PlaceableConfig {
  static DEFAULT_OPTIONS = {
    classes: ["wall-config", "better-window-config"],
    position: { width: 480 },
    window: { contentClasses: ["standard-form"], icon: "fa-solid fa-window-frame" },
    form: { closeOnSubmit: true },
    actions: { previewSound: BetterWindowConfig.#onPreviewSound },
  };

  static PARTS = {
    body: { template: `modules/${MODULE_ID}/templates/window-config.hbs` },
    footer: { template: "templates/generic/form-footer.hbs" },
  };

  /** Index of the next door interaction to preview: open, close, lock... */
  #soundPreview = 0;

  get title() {
    return game.i18n.localize("BETTER_WINDOWS.Config.Title");
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const { source, fields } = context;
    const flag = getWindowFlag(context.document);
    const state = (key, senses) => ({
      path: `${FLAG_PATH}.${key}`,
      attenuation: flag[key].threshold.attenuation,
      senses: senses.map((sense) => ({
        key: sense,
        label: fields[sense].label,
        value: flag[key][sense],
        range: flag[key].threshold[sense],
      })),
    });
    return Object.assign(context, {
      flag,
      flagPath: FLAG_PATH,
      materials: choices(MATERIALS, MATERIAL_LABELS),
      movements: choices(CLOSED_MOVEMENTS, MOVEMENT_LABELS),
      sizes: Object.fromEntries(getSizeOptions().map(({ key, label }) => [key, label])),
      maxVaultSize: flag.maxVaultSize ?? getDefaultVaultSize(),
      senseTypes: fields.sight.choices,
      closed: state("closed", ["light", "sight", "sound"]),
      open: state("open", ["light", "sight", "sound"]),
      doorSounds: CONFIG.Wall.doorSounds,
      animation: source.animation || fields.animation.clean({}),
      animationTypes: CONFIG.Wall.animationTypes,
      animationDirections: [
        { value: -1, label: game.i18n.localize("WALL.ANIMATION_DIRECTIONS.REVERSE") },
        { value: 1, label: game.i18n.localize("WALL.ANIMATION_DIRECTIONS.DEFAULT") },
      ],
      armsReach: armsReachRange(context.document),
      buttons: [{ type: "submit", icon: "fa-solid fa-floppy-disk", label: "BETTER_WINDOWS.Config.Submit" }],
    });
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    this.#refreshVisibility();
  }

  _onChangeForm(formConfig, event) {
    if (event.target.name === "doorSound") this.#soundPreview = 0;
    this.#refreshVisibility();
    this.setPosition(); // form height may have changed
    return super._onChangeForm(formConfig, event);
  }

  /** Show only the inputs that matter for the current choices. */
  #refreshVisibility() {
    const { elements } = this.form;
    const opaque = elements[`${FLAG_PATH}.material`].value === "opaque";
    for (const fieldset of this.form.querySelectorAll("[data-window-state]")) {
      let ranged = false;
      for (const select of fieldset.querySelectorAll("select[data-sense]")) {
        // An opaque window always blocks light and sight while closed.
        const fixed = opaque && fieldset.dataset.windowState === "closed" && select.dataset.sense !== "sound";
        select.closest(".form-group").hidden = fixed;
        const hasRange = !fixed && Number(select.value) >= CONST.EDGE_SENSE_TYPES.PROXIMITY;
        const input = select.parentElement.querySelector("input.threshold");
        input.hidden = input.disabled = !hasRange;
        ranged ||= hasRange;
      }
      fieldset.querySelector("[data-attenuation]").hidden = !ranged;
    }
    this.form.querySelector("[data-max-size]").hidden = elements[`${FLAG_PATH}.closedMovement`].value !== "vaultable";
    this.form.querySelector("[data-animation]").hidden = !elements["animation.type"].value;
  }

  /** @this {BetterWindowConfig} */
  static async #onPreviewSound() {
    const interactions = CONST.WALL_DOOR_INTERACTIONS;
    const interaction = interactions[this.#soundPreview++ % interactions.length];
    const sounds = [CONFIG.Wall.doorSounds[this.form.elements.doorSound.value]?.[interaction] ?? []].flat();
    if (!sounds.length) return;
    await game.audio.play(sounds[Math.floor(Math.random() * sounds.length)], { context: game.audio.interface });
  }
}
