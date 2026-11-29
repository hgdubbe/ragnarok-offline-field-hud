# Field HUD

**Mod browser and install folder:** `eG-Field-HUD-plus`. If upgrading from `field-hud`, remove that old folder from the active mods directory before installing.

Field HUD adds a compact action bar, player and target frames, a minimap, and docked Inventory and Skills screens to Ragnarok Offline. A short strip at the screen edge opens the main game menus. Chat and the native panels share the selected appearance.

**Ragnarok Offline 1.8.5 or newer** · **Game → Appearance** · **Install ID `eG-Field-HUD-plus`**

[Download the mod ZIP](https://git.miniserver.home.arpa/hen/ragnarok-offline-field-hud/releases) · [Contributor instructions](AGENTS.md)

![Ragnarok appearance preset with Equipment, chat, and the minimap visible south of Prontera](docs/images/ragnarok-in-game.png)

*The Ragnarok preset in the 1.8.5 desktop client on `prt_fild08`. This capture predates the compact desktop menu strip shown below.*

## What Field HUD does

- **Combat HUD.** See player HP and SP, enemy HP when the client provides it, and nine native shortcuts with keybinds, stack counts, and cooldowns.
- **Docked Inventory and Skills.** Use an item or skill, open its native details, or bind it to the action bar.
- **Game menu.** Open the available native screens for Equipment, Status, Companions, quests, maps, social features, and options. The minimap keeps its live drawing and zoom controls.
- **Three appearances.** Choose translucent charcoal **Dark**, warm parchment **Light**, or blue and silver **Ragnarok**. The selection applies to the HUD, chat, minimap controls, and supported game panels and is saved per browser and server origin.

![Inventory, Skills, and Game flush with the upper-left screen edge](docs/images/compact-menu.png)

*The 0.6.1 desktop strip is 26 pixels high visually, with 44-pixel-high click targets. This image uses the browser test preview.*

## Install and play

1. Download `field-hud-<version>.zip` from [Forgejo Releases](https://git.miniserver.home.arpa/hen/ragnarok-offline-field-hud/releases).
2. Open **Settings → Mods → Add mod from folder…**, select the ZIP, enable **eG-Field-HUD-plus**, and apply the change.
3. Reopen the game. Use **Game → Appearance** to choose a palette or **Game → Classic UI** to restore the stock interface. **Show Field HUD** switches back.

Field HUD is standalone and client-only. The installed folder is `eG-Field-HUD-plus`. Keep the game profile to retain its saved preferences.

## Verification

Desktop playtests on Ragnarok Offline 1.8.5 covered minimap rendering and zoom, all 14 Game entries available in the test profile, chat input, live theme switching, and a saved appearance after a full relaunch. The 0.6.1 strip was checked in Chromium for edge alignment, click targets, keyboard navigation, and the narrow-screen layout.

[GPL-3.0 license](LICENSE)
