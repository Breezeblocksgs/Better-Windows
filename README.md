# Better Windows

<a href="https://www.patreon.com/cw/Breezeblocksgs"><img src="images/buymeacoffee.png" alt="Buy Me a Coffee" width="386"></a>

Tired of every window in Foundry being made of perfectly transparent glass—whether you like it or not? Maybe you tried using doors as windows, only to turn your map into an architectural guessing game: “Is that a door? Is that a window? Can I open it? Why does this house have twelve doors?” If your players are asking more questions about the walls than the adventure, your troubles are over. Better Windows is here!

A Foundry VTT (v14) module that turns ordinary wall segments into interactive **windows** — glass or opaque, openable, lockable, and (optionally) small enough to climb through even while shut.

A Better Window has its own tool, its own configuration sheet, and its own sight, light, sound and movement rules. Foundry does not let modules add new kinds of objects to a scene, so each window is stored as a wall, but Foundry's wall sheet, palette and presets (and modules that modify them) no longer change how it behaves.

## Features
![Demo](https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExbmlreW1ncm16MnFqcm83ZXJsOThic3liY3AxNmY0bXRjZnV4a2kybCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/Eciq0ExId6Xt9LWduH/giphy.gif)


- **Create or convert** — the *Create Better Window* tool in the Walls toolbar draws windows directly, or convert any selection of existing walls in one batch action.
- **Glass or opaque** — glass can be seen through by default, with adjustable restrictions; opaque blocks sight and light until opened, like a wooden shutter.
- **Open / Closed / Locked**, with a distinct icon for each state so players can tell at a glance.
- **Separate restrictions per state** — adjust light, sight and sound while closed and while open. Closed opaque windows only offer sound.
- **Token passage** — while open, let anyone through, only creatures up to a given size (dnd5e size categories), or no one.
- **Sounds and animations** — the same ones Foundry offers for doors.
- **World settings** — enable/disable the whole module, and set world-wide defaults (material, passage behavior, max vault size) applied to every newly created window.
- **System-independent** — no hard dependency on any game system. The size-based vaulting cap activates automatically when dnd5e is the active system and is simply inert otherwise.

## Installation

In Foundry's **Add-on Modules** tab, use **Install Module** and paste this manifest URL:

```
https://github.com/Breezeblocksgs/Better-Windows/releases/latest/download/module.json
```

Then enable **Better Windows** in your world's module list.

## Usage

**Creating a window**
Open the Walls controls, pick the *Create Better Window* tool, and draw a segment as you would a wall. It's created closed, using your world's default material and passage settings.

**Converting existing walls**
Select one or more walls on the Walls layer, then click *Convert Selected Walls to Better Windows*. The wall's sound restriction is kept, and so are the sight and light restrictions of see-through walls, such as Foundry windows.

**Configuring a window**
Double-click a window to open its Better Window Configuration:
- **Material** — Glass or Opaque.
- **When Closed or Locked** — light and darkness, sight and sound restrictions for glass; only sound for opaque, which always blocks sight and light. Nobody can pass.
- **When Open** — light and darkness, sight and sound restrictions, and **Token Passage**: *Anyone can pass*, *Size-limited* (with the largest size allowed) or *Blocked*.
- **Window Configuration** — state, sound and animation, as for doors. Foundry only shows an animation when a texture is set.

**Updating from version 1**
Existing windows are kept, including their restrictions while closed. Fully solid ones become opaque, all others glass.

**Interacting**
Left-click the window icon to open/close it, same as a core door. GMs can right-click to lock/unlock it.

## Module Settings

Found under Foundry's **Configure Settings → Module Settings → Better Windows**:

| Setting | Description |
|---|---|
| Enable Better Window | Turns the entire module on or off. Disabling stops all Better Windows behavior. Requires reloading the application after changing. |
| Default Material | Material of new windows, and of solid walls converted into one. Converted see-through walls become glass and keep their restrictions. |
| Default Token Passage | Who can pass through a newly created or converted window while it is open. |
| Default Largest Size | Largest size allowed through a newly created or converted window, when size-limited. |

Existing windows are never changed retroactively by these settings — adjust individual windows from their own configuration sheet.

## Compatibility

- **Foundry VTT**: v14 (verified for 14.371).
- **Game system**: none required. The size limit uses dnd5e's actor size scale when dnd5e is the active system; on any other system, size-limited windows let everyone pass.
- Built on documented, public Foundry APIs (`CONFIG.Wall.documentClass`, `CONFIG.Canvas.layers`, `CONFIG.Canvas.doorControlClass`, standard hooks) with no socket usage and no monkey-patching, for the best chance of coexisting with other door- or wall-related modules.
- **[Arms Reach](https://foundryvtt.com/packages/arms-reach)**: compatible. Windows respect its door range, and its per-object range can be set in the window's configuration.

## Credits

Window icons are custom artwork bundled with this module. The Walls-layer tool icon uses the `grid-2x2` glyph from [Lucide](https://lucide.dev), licensed under the ISC License (see `icons/LICENSE-lucide.txt`).

## Support

- Issues and bug reports: [GitHub Issues](https://github.com/Breezeblocksgs/Better-Windows/issues)
- Support the author: [Patreon](https://www.patreon.com/cw/Breezeblocksgs)
