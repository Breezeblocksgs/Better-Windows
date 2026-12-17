import { windowRestrictions } from "./policy.mjs";
import { FLAG_KEY, FLAG_PATH, MODULE_ID, getWindowFlag, normalizeFlag } from "./repository.mjs";

const OWNED_FIELDS = ["door", "light", "sight", "sound", "move", "threshold"];

// Module-scoped because isOpen is also read while the parent constructor runs.
let buildingEdge = false;

/**
 * Give Better Windows their own rules on top of the registered Wall document.
 * Foundry has no way to add a new document type to a Scene, so a window is
 * stored as a Wall, but everything it blocks comes from our flag. Regular
 * walls and doors go through Foundry's code untouched.
 * @param {Function} WindowConfig - sheet class used for windows
 */
export function registerWallDocumentClass(WindowConfig) {
  CONFIG.Wall.documentClass = class BetterWindowsWallDocument extends CONFIG.Wall.documentClass {
    /** Core drops every restriction of an open door; a window has its own for that state. */
    get isOpen() {
      return !buildingEdge && super.isOpen;
    }

    prepareBaseData() {
      const flag = getWindowFlag(this);
      if (flag) {
        const { threshold, ...restrictions } = windowRestrictions(flag, this.isOpen, CONST);
        Object.assign(this, restrictions);
        Object.assign(this.threshold, threshold);
      }
      super.prepareBaseData();
    }

    getWallCategory() {
      return getWindowFlag(this) ? "window" : super.getWallCategory();
    }

    initializeEdge(options) {
      buildingEdge = getWindowFlag(this) !== null;
      try {
        super.initializeEdge(options);
      } finally {
        buildingEdge = false;
      }
    }

    _getSheetClass() {
      return getWindowFlag(this) ? WindowConfig : super._getSheetClass();
    }

    /** Keep the core fields in step with the flag, whoever edits them (palette, presets, other modules). */
    async _preUpdate(changed, options, user) {
      if ((await super._preUpdate(changed, options, user)) === false) return false;

      const patch = changed.flags?.[MODULE_ID]?.[FLAG_KEY];
      const current = getWindowFlag(this);
      const removed = patch instanceof foundry.data.operators.DataFieldOperator || patch?.enabled === false;
      if (removed || !(current || patch?.enabled === true)) return;
      if (!patch && !OWNED_FIELDS.some((field) => field in changed)) return; // e.g. a player opening the window

      const flag = normalizeFlag(foundry.utils.mergeObject(current ?? {}, patch ?? {}));
      Object.assign(changed, windowRestrictions(flag, false, CONST), {
        door: (changed.door ?? this.door) || CONST.WALL_DOOR_TYPES.DOOR,
      });
      foundry.utils.setProperty(changed, FLAG_PATH, flag);
    }

    _onUpdate(changed, options, userId) {
      super._onUpdate(changed, options, userId);
      if (!foundry.utils.hasProperty(changed, FLAG_PATH)) return;
      // Core only reacts to its own fields, not to our flag.
      this.initializeEdge();
      this.object?.doorControl?.draw();
      if (this._sheet && this._sheet.constructor !== this._getSheetClass()) {
        this._sheet.close();
        this._sheet = null;
      }
    }
  };
}
