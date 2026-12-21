# A Birthday Story — Khánh Vy

A static 3D birthday story for 25 January 2027. Build 1 is designed for GitHub Pages using **Deploy from a branch**. It does not include a custom GitHub Actions workflow.

## Features in Build 1

- First-person camera fixed at the room centre; mouse/touch drag rotates the view through 360°. There is deliberately no walking control.
- Five rooms in a hidden linear sequence, followed by an automatic outdoor epilogue. There is no scene-selection menu.
- Three-level branching chat graph: 10 first-level branches, 100 second-level branches and 1,000 third-level outcomes (1,110 graph nodes in total).
- Procedural 3D room environments and furniture, with click-to-interact hotspots that appear only when the reticle is over a registered object.
- Wardrobe doors and a desk drawer open/close. Core hand-held props use Rapier rigid-body gravity, collision and restitution; two hand slots are provided.
- Half-metre placement grid, local real-world date/weekday/time, and a 3-minute day + 3-minute night cycle.
- Working phone panel with the supplied two Facebook links, Spotify playlist link, and the supplied M4A voice recording.
- Birthday cake and candle extinguishing. Microphone blow detection is optional and needs microphone permission; a manual blow button is available as a fallback.
- Birthday-room avatar creator: add a label and optional face image as a local canvas texture, set room coordinates, and export a group screenshot.
- Two fictional handwritten keepsake pages using decorative heart marks and overlapping “Long & Vy” typography. They are not legal documents and do not reproduce biometric fingerprints or real signatures.
- An automatic exterior ending with the requested dialogue.

## Run locally

A local web server is required because the game loads JavaScript modules and `data/story.json` with `fetch`.

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in a modern browser.

## Publish with GitHub Pages (no custom workflow)

1. Create a GitHub repository and upload the **contents** of this folder to the repository root (keep `index.html`, `styles.css`, `src/`, `data/`, and `assets/` together).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then save.
5. Wait for GitHub Pages to publish the site, then open the Pages URL.

No `.github/workflows` directory is included, and you do not need to create or maintain a custom workflow. One platform detail: GitHub documents that Pages deployments still appear as an automated GitHub Actions workflow run internally, even when the publishing source is set to a branch. That built-in Pages deployment is managed by GitHub; it is not a project workflow file you need to write or edit.

## Runtime requirements

- A modern WebGL 2 browser. Chrome/Edge/Firefox/Safari current releases are recommended.
- Internet access is required to load Three.js, Rapier and Google Fonts from their pinned CDNs. The supplied M4A itself is hosted locally in this repository.
- Microphone blowing requires HTTPS (GitHub Pages is HTTPS), permission, and a browser that supports `getUserMedia`.
- The phone opens external links in a new tab/window; pop-up restrictions may require allowing the action.
- The selfie export captures the 3D scene canvas. UI overlays are not composited into the exported PNG.

## Important scope notes

Build 1 is a functioning first implementation, not a claim of AAA/GTA-level photorealism. The rooms are original procedural 3D environments built from detailed Three.js geometry and generated materials; this bundle does not include externally sourced high-polygon furniture GLB packs or motion-captured human characters. Rapier provides real-time rigid-body physics for pickable props and the room floor/walls, while certain bespoke interactions (hinged cabinet motion, the clock adjustment UI and candle toggling) are scripted game interactions. The story graph has all 1,110 nodes, but the prose uses structured reusable templates rather than 1,110 individually hand-written scenes. Build 1 stores avatar additions and progress in the current session; persistent cross-device accounts or cloud save are not included.

## Project structure

```text
.
├── index.html
├── styles.css
├── README.md
├── .nojekyll
├── assets/audio/Happy_Birthday_To_You.m4a
├── data/story.json
└── src/
    ├── main.js
    ├── story.js
    └── world.js
```

## Attribution and dependency versions

- Three.js r187 — MIT License — https://threejs.org/
- Rapier JavaScript 3D compatibility package 0.21.0 — Apache-2.0 — https://rapier.rs/

The dependency versions are pinned in the import map in `index.html`.
