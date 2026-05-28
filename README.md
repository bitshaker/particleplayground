# Particle Playground

A browser-based editor for designing interactive WebGL particle backgrounds. Tune shapes, motion, colors, and pointer effects in real time, then export presets as JSON or drop them into a site with a small runtime helper.

Built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/).

![Particle Playground editor](https://img.shields.io/badge/WebGL-Three.js-black?style=flat-square) ![Vite](https://img.shields.io/badge/build-Vite-646CFF?style=flat-square)

## Features

- **Live editor** — Sliders and controls for density, size, flow, turbulence, colors, bloom, vignette, camera, and more
- **21 built-in presets** — Cosmic tubes, galaxies, topographic fields, knots, plasma spheres, matrix rain, laser pulses, smoke, and variants
- **8 particle shapes** — Cosmic tube, galaxy vortex, topographic, knot, plasma sphere, matrix rain, laser beam, smoke
- **Pointer interaction** — Repel, attract, swirl, or lift particles under the cursor
- **Editor & Page modes** — Full 3D editor view plus a mock landing page to preview hero and card embeds
- **Export** — JSON presets, PNG screenshots, WebM screen recordings, and copy-paste runtime snippets
- **Embeddable runtime** — `createParticleHero()` mounts a self-contained canvas into any DOM container

## Quick start

Requires [Node.js](https://nodejs.org/) 18+ (20+ recommended).

```bash
git clone https://github.com/YOUR_USERNAME/particleplayground.git
cd particleplayground
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) for the editor.

### Other scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |

After `npm run build`, deploy the `dist/` folder to any static host (GitHub Pages, Netlify, Vercel, etc.).

## Using the editor

1. Pick a **preset** from the left panel, or adjust parameters in the right panel.
2. **Drag** the canvas to orbit the camera. **Scroll** to zoom. Hold **Shift** while dragging to pan.
3. Use **Export JSON** / **Import JSON** to save and share full configurations.
4. Use **Copy Preset** to copy a ready-to-paste `createParticleHero` snippet.
5. Switch to **Page** mode to see how effects look on a sample hero section and embedded cards.
6. **Export PNG** or **Record WebM** from the camera panel when you want assets for decks or social.

## Embed on your site

Copy `src/particleHero.js` (and optionally a preset from `src/presets/`) into your project, or import them from this repo if you publish it as a package.

Minimal example (see also `hero-sample.html`):

```js
import { createParticleHero } from './particleHero.js';
import cosmicTube from './presets/cosmic-tube.js';

const hero = createParticleHero('#hero', {
  ...cosmicTube,
  density: 30000,
  interaction: 'swirl',
  backgroundMode: 'gradient',
  backgroundColors: ['#030405', '#10212a'],
  backgroundOpacity: 1,
});

// Later, when unmounting:
// hero.destroy();
```

The helper creates a canvas inside your container, respects `prefers-reduced-motion`, and lowers density on small screens. It returns `{ destroy() }` for cleanup.

### Preset options

Presets are plain objects. Common fields:

| Field | Description |
| --- | --- |
| `shape` | `cosmicTube`, `galaxyVortex`, `topographic`, `knot`, `sphere`, `matrixRain`, `laserBeam`, `smoke` |
| `density` | Particle count |
| `width`, `depth` | Field dimensions |
| `flowSpeed`, `turbulence` | Motion |
| `interaction`, `interactionRadius`, `interactionStrength` | Pointer behavior |
| `colors`, `colorMode`, `colorScale`, `colorOffset` | Coloring |
| `bloom`, `vignette` | Post-processing |
| `backgroundMode`, `backgroundColors`, `backgroundOpacity` | Container/scene background |
| `cameraZ`, `cameraX`, `cameraY`, `autoRotate`, `rotationSpeed` | Camera |

Shape-specific keys (terrain motion, pulse settings, smoke curl, connectors, etc.) are documented in the editor UI and mirrored in files under `src/presets/`.

## Built-in presets

| | | |
| --- | --- | --- |
| cosmic-tube | cosmic-tube-deepfield | cosmic-tube-sunrise |
| attract-ring | galaxy-vortex | galaxy-core |
| galaxy-rose-arm | galaxy-ice-halo | topo-vortex |
| topo-terraced | topo-aurora-ridge | topo-midnight-dunes |
| knot-neon | knot-orchid | laser-pulse |
| smoke-wisp | plasma-sphere-connectors | plasma-sphere-nebula |
| plasma-sphere-web | matrix-rain | matrix-goldfall |

## Project layout

```
particleplayground/
├── index.html              # Editor app entry
├── hero-sample.html        # Standalone hero demo
├── src/
│   ├── main.js             # Editor UI and Three.js scene
│   ├── particleHero.js     # Embeddable runtime
│   ├── hero-sample.js      # Sample page bootstrap
│   ├── styles.css          # Editor styles
│   └── presets/            # JSON-like preset modules
└── vite.config.js          # Multi-page build (editor + sample)
```

## Tech stack

- **Three.js** — Points, custom shaders, bloom post-processing, orbit controls
- **Vite** — Dev server and multi-entry production build

## License

[MIT](LICENSE) — Copyright (c) 2026 Joe Homs
