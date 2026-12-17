import { FLAG_KEY, MODULE_ID, getWindowFlag } from "./repository.mjs";

/**
 * Foundry drops every restriction of an open door when it builds the wall's
 * Edge. For "impassable" windows, put movement back on that Edge so the open
 * window collides like any wall (drag, keyboard, ruler and pathfinding alike).
 * Extends whatever class is registered, same as registerDoorControlClass.
 */
export function registerWallDocumentClass() {
  CONFIG.Wall.documentClass = class BetterWindowsWallDocument extends CONFIG.Wall.documentClass {
    initializeEdge(options) {
      super.initializeEdge(options);
      const edge = this.edge;
      if (!edge || !this.isOpen || getWindowFlag(this)?.closedMovement !== "impassable") return;

      edge.move = CONST.WALL_MOVEMENT_TYPES.NORMAL;
      for (const level of this.parent.levels) {
        if (level.edges.get(edge.id) === edge) this._onEdgeChange(level, edge, null, new Set(["move"]));
      }
    }

    _onUpdate(changed, options, userId) {
      super._onUpdate(changed, options, userId);
      // Core only rebuilds the Edge for its own fields, not for our flag.
      if (foundry.utils.hasProperty(changed, `flags.${MODULE_ID}.${FLAG_KEY}`)) this.initializeEdge();
    }
  };
}
