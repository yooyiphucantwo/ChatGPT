# BUILD 1 — Verification report

## Included

- Static GitHub Pages site with root `index.html` and no custom `.github/workflows` directory. GitHub Pages still runs its own platform-managed deployment workflow internally when branch publishing is enabled.
- Three.js r187 and Rapier 0.21.0 pinned in the browser import map.
- Five distinct room layouts plus one automatic exterior epilogue.
- A JSON graph containing 1,110 nodes across the requested 10 → 100 → 1,000 branch structure.
- Supplied M4A audio copied into `assets/audio/`.
- Local UI for the supplied Facebook and Spotify destinations, two item slots, object placement grid, date/time display, day/night lighting, candle/microphone interaction, avatar face-texture upload, and group PNG export.

## Checks performed in this build environment

- `node --check` passed for `src/main.js`, `src/world.js`, and `src/story.js`.
- Story JSON parsed successfully; branch counts and all 1,110 node records were verified.
- HTML IDs were checked for duplicates; JavaScript literal element selectors were checked against the page IDs.
- All local HTML/CSS/JS/JSON/audio references were checked for file existence.
- M4A metadata was read successfully: AAC audio, 48 kHz, 2 channels, 19.797333 seconds.
- GitHub Pages deployment files were checked; no custom workflow directory is present.

## Not verified in this build environment

The sandbox blocks local browser navigation and external CDN DNS access, so a full WebGL browser run against Three.js and Rapier could not be completed here. The dependency URLs are pinned and follow the documented CDN/import-map usage, but the deployed browser session still needs to load those modules successfully. Microphone permission, external-app deep links, device performance, and the exported selfie on a physical Android device have not been device-tested.

## Known boundaries of Build 1

- The rooms use procedural Three.js geometry and generated surface textures. There are no external, high-polygon GLB furniture packs or motion-captured human models in this first package.
- Rapier simulates the pickable props against the room floor/walls and approximate large-furniture collision hulls. Special-purpose door, drawer, candle and clock interactions include scripted behavior.
- The 1,110-node graph is complete as data, but dialogue text is assembled from reusable templates rather than 1,110 individually authored scenes.
- Avatar images, progress and session state stay in the current browser session; no server-side account or cloud save is included.
- The group PNG captures the 3D canvas (including in-scene name labels), not the surrounding HTML interface.

This report distinguishes code/static verification from runtime/device verification; it does not claim tests that were not run.
