# Working on Field HUD

- The private Forgejo origin is `https://git.miniserver.home.arpa/hen/ragnarok-offline-field-hud.git`. The default branch is `main`.
- Reuse the case-sensitive `Ragnarok` Hindsight bank at `https://hindsight-api.miniserver.home.arpa`. Retain verified project findings through `hindsight_project.sync_retain`.
- Keep the install ID `eG-Field-HUD-plus` and retain the client namespace `field-hud` and the `enabled` and `appearance` preference keys compatible with existing profiles. Keep implementation inside the supported client mod interface and mod-owned DOM styling.

| Change | Start here |
| --- | --- |
| HUD lifecycle, shortcuts, dock, and native menu dispatch | [client/index.js](client/index.js) |
| Appearance presets and palette tokens | [client/palette.js](client/palette.js) |
| HUD, dock, and responsive layout | [client/style.css](client/style.css) |
| Scoped styling for native panels and chat | [client/native.css](client/native.css) |

## Verify and deliver

- Run `node --check client/index.js`, `node --check client/palette.js`, and the installed supervisor's `mod-check` against the checkout.
- Check desktop and narrow layouts in Chromium. For behavior that uses native DOM, test a separate game profile and respect any other active installation or world. Open a representative panel and switch appearance while it is open. Check chat, the minimap, saved appearance after relaunch, and Classic UI restoration.
- Package a ZIP with one top-level `eG-Field-HUD-plus/` directory. Include `mod.json` and `client/`, and verify the archive against the version being released. Keep generated archives and test profiles out of Git.
- Independently compare each exact branch or tag pushed to Forgejo with the corresponding local ref using `git ls-remote`.
