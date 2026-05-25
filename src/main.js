import './styles.css';
import {
  AmbientLight,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Clock,
  Color,
  Float32BufferAttribute,
  LinearFilter,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createParticleHero } from './particleHero.js';
import { DEFAULT_PRESET_NAME, PRESETS } from './presets/index.js';

const state = structuredClone(PRESETS[DEFAULT_PRESET_NAME]);
normalizeState();
const pointer = {
  screen: new Vector2(0, 0),
  target: new Vector2(0, 0),
  smooth: new Vector2(0, 0),
  active: 0,
};

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="shell">
    <aside class="panel panel-left">
      <section class="panel-section">
        <h1>Particle Playground</h1>
        <div class="view-toggle" role="group" aria-label="View mode">
          <button class="active" id="editorMode" type="button">Editor</button>
          <button id="pageMode" type="button">Page</button>
        </div>
        <label>Preset</label>
        <select id="presetSelect"></select>
        <div class="button-grid">
          <button id="saveJson">Export JSON</button>
          <button id="importJson">Import JSON</button>
          <button id="copyRuntime">Copy Preset</button>
          <button id="resetPreset">Reset</button>
        </div>
        <input id="importFile" type="file" accept="application/json" hidden />
      </section>
      <section class="panel-section">
        <h2>Camera & Export</h2>
        <p class="hint">Drag the canvas to orbit. Scroll to zoom. Hold shift while dragging to pan.</p>
        <label>Camera Distance <input data-key="cameraZ" type="range" min="36" max="130" step="1" /></label>
        <label>Camera X <input data-key="cameraX" type="range" min="-90" max="90" step="1" /></label>
        <label>Camera Y <input data-key="cameraY" type="range" min="-90" max="90" step="1" /></label>
        <label>Auto Rotate <input data-key="autoRotate" type="checkbox" /></label>
        <label>Rotation Speed <input data-key="rotationSpeed" type="range" min="-1" max="1" step="0.01" /></label>
        <div class="button-grid">
          <button id="exportPng">Export PNG</button>
          <button id="recordWebm">Record WebM</button>
        </div>
      </section>
      <section class="panel-section">
        <h2>Hero Embed</h2>
        <p class="hint">Use presets here, then export JSON or copy the config for a site runtime.</p>
        <textarea id="snippet" readonly></textarea>
      </section>
    </aside>

    <section class="stage">
      <div class="editor-view" id="editorView">
        <canvas id="particleCanvas"></canvas>
        <div class="hud">
          <strong id="hudTitle">cosmic-tube</strong>
          <span id="hudStats">0 particles</span>
        </div>
      </div>
      <div class="page-preview" id="pagePreview" hidden>
        <article class="preview-hero" id="previewHero">
          <nav>
            <strong>Northstar Labs</strong>
            <span>Product Intelligence</span>
          </nav>
          <div class="preview-copy">
            <p>Interactive Hero Background</p>
            <h2>Design particle headers that respond to every visitor.</h2>
            <button type="button">Request Access</button>
          </div>
        </article>
        <section class="preview-content" id="previewContent">
          <div>
            <p class="eyebrow">Embedded Elements</p>
            <h3>Particles can live inside sections, cards, callouts, and product modules too.</h3>
          </div>
          <div class="element-grid">
            <article class="particle-tile" id="previewTileA">
              <h4>Signal Map</h4>
            </article>
            <article class="particle-tile compact" id="previewTileB">
              <h4>Live Pulse</h4>
            </article>
          </div>
        </section>
      </div>
    </section>

    <aside class="panel panel-right">
      <section class="panel-section">
        <h2>Particle Generator</h2>
        <label>Shape
          <select data-key="shape">
            <option value="cosmicTube">Cosmic Tube</option>
            <option value="galaxyVortex">Galaxy Vortex</option>
            <option value="topographic">Topographic</option>
            <option value="knot">Knot</option>
            <option value="sphere">Plasma Sphere</option>
            <option value="matrixRain">Matrix Rain</option>
            <option value="laserBeam">Laser Beam</option>
            <option value="smoke">Smoke</option>
          </select>
        </label>
        <label>Density <input data-key="density" type="range" min="1000" max="70000" step="500" /></label>
        <label>Width <input data-key="width" type="range" min="20" max="150" step="1" /></label>
        <label>Height / Depth <input data-key="depth" type="range" min="20" max="160" step="1" /></label>
        <label>Particle Size <input data-key="size" type="range" min="0.02" max="0.5" step="0.01" /></label>
        <label>Dot Softness <input data-key="dotSoftness" type="range" min="0.02" max="0.6" step="0.01" /></label>
        <label>Connectors <input data-key="connectors" type="checkbox" /></label>
      </section>

      <section class="panel-section">
        <h2>Motion & Interaction</h2>
        <label>Flow Speed <input data-key="flowSpeed" type="range" min="0" max="3" step="0.01" /></label>
        <label>Turbulence <input data-key="turbulence" type="range" min="0" max="3" step="0.01" /></label>
        <label>Terrain Motion <input data-key="terrainMotion" type="range" min="0" max="8" step="0.05" /></label>
        <label>Terrain Scale <input data-key="terrainScale" type="range" min="0.02" max="0.35" step="0.01" /></label>
        <label>Beam Size <input data-key="beamSize" type="range" min="0.2" max="4" step="0.05" /></label>
        <label>Pulse Size <input data-key="pulseSize" type="range" min="0.015" max="0.25" step="0.005" /></label>
        <label>Pulse Speed <input data-key="pulseSpeed" type="range" min="0.05" max="2" step="0.01" /></label>
        <label>Pulse Gap <input data-key="pulseGap" type="range" min="0" max="3" step="0.05" /></label>
        <label>Floor Spill <input data-key="floorSpill" type="range" min="0" max="1.5" step="0.05" /></label>
        <label>Smoke Curl <input data-key="smokeCurl" type="range" min="0" max="3" step="0.01" /></label>
        <label>Smoke Rise <input data-key="smokeRise" type="range" min="-1" max="3" step="0.01" /></label>
        <label>Smoke Spread <input data-key="smokeSpread" type="range" min="0.35" max="2.4" step="0.01" /></label>
        <label>Pulse Direction
          <select data-key="pulseDirection">
            <option value="down">Down</option>
            <option value="up">Up</option>
          </select>
        </label>
        <label>Interaction
          <select data-key="interaction">
            <option value="repel">Repel</option>
            <option value="attract">Attract</option>
            <option value="swirl">Swirl</option>
            <option value="lift">Lift</option>
          </select>
        </label>
        <label>Pointer Radius <input data-key="interactionRadius" type="range" min="0.02" max="0.8" step="0.01" /></label>
        <label>Pointer Strength <input data-key="interactionStrength" type="range" min="0" max="8" step="0.05" /></label>
      </section>

      <section class="panel-section">
        <h2>Color & Effects</h2>
        <label>Color Type
          <select data-key="colorMode">
            <option value="random">Random</option>
            <option value="radial">Radial</option>
            <option value="height">Height</option>
            <option value="linear">Linear</option>
          </select>
        </label>
        <label>Color Scale <input data-key="colorScale" type="range" min="0.05" max="3" step="0.01" /></label>
        <label>Color Offset <input data-key="colorOffset" type="range" min="-1" max="1" step="0.01" /></label>
        <div class="colors">
          <input data-color-index="0" type="color" />
          <input data-color-index="1" type="color" />
          <input data-color-index="2" type="color" />
        </div>
        <label>Bloom <input data-key="bloom" type="range" min="0" max="1.5" step="0.01" /></label>
        <label>Vignette <input data-key="vignette" type="range" min="0" max="1" step="0.01" /></label>
        <label>Background
          <select data-key="backgroundMode">
            <option value="transparent">Transparent</option>
            <option value="solid">Solid</option>
            <option value="gradient">Gradient</option>
          </select>
        </label>
        <label>BG Opacity <input data-key="backgroundOpacity" type="range" min="0" max="1" step="0.01" /></label>
        <div class="colors">
          <input data-bg-color="0" type="color" />
          <input data-bg-color="1" type="color" />
        </div>
      </section>
    </aside>
  </main>
`;

const canvas = document.querySelector('#particleCanvas');
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));

const scene = new Scene();
scene.add(new AmbientLight(0xffffff, 1));
let sceneBackgroundTexture = null;

const camera = new PerspectiveCamera(75, 1, 0.1, 600);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 28;
controls.maxDistance = 180;
controls.target.set(0, 0, 0);
controls.addEventListener('end', () => {
  state.cameraX = Number(camera.position.x.toFixed(1));
  state.cameraY = Number(camera.position.y.toFixed(1));
  state.cameraZ = Number(camera.position.z.toFixed(1));
  document.querySelector('[data-key="cameraX"]').value = state.cameraX;
  document.querySelector('[data-key="cameraY"]').value = state.cameraY;
  document.querySelector('[data-key="cameraZ"]').value = state.cameraZ;
  document.querySelector('#snippet').value = makeSnippet();
});
const clock = new Clock();
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new Vector2(1, 1), state.bloom, 0.5, 0.12);
bloomPass._basic.transparent = true;
composer.addPass(renderPass);
composer.addPass(bloomPass);

let points;
let connectors;
let geometry;
let connectorGeometry;
let previewHero;
let previewTileA;
let previewTileB;
let previewMode = 'editor';

const uniforms = {
  uTime: { value: 0 },
  uSize: { value: state.size },
  uSoftness: { value: state.dotSoftness },
  uFlowSpeed: { value: state.flowSpeed },
  uTurbulence: { value: state.turbulence },
  uTerrainMotion: { value: state.terrainMotion },
  uTerrainScale: { value: state.terrainScale },
  uPulseSize: { value: state.pulseSize },
  uPulseSpeed: { value: state.pulseSpeed },
  uPulseGap: { value: state.pulseGap },
  uPulseDirection: { value: state.pulseDirection === 'up' ? -1 : 1 },
  uFloorSpill: { value: state.floorSpill },
  uSmokeCurl: { value: state.smokeCurl },
  uSmokeRise: { value: state.smokeRise },
  uPointer: { value: pointer.smooth },
  uPointerActive: { value: 0 },
  uPointerRadius: { value: state.interactionRadius },
  uPointerStrength: { value: state.interactionStrength },
  uInteractionMode: { value: modeIndex(state.interaction) },
  uColorMode: { value: colorModeIndex(state.colorMode) },
  uColorScale: { value: state.colorScale },
  uColorOffset: { value: state.colorOffset },
  uVignette: { value: state.vignette },
  uColorA: { value: new Color(state.colors[0]) },
  uColorB: { value: new Color(state.colors[1]) },
  uColorC: { value: new Color(state.colors[2]) },
};

const material = new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  uniforms,
  vertexShader: `
    attribute float aSeed;
    attribute float aKind;
    varying float vSeed;
    varying float vDepth;
    varying float vHeight;
    varying float vRadial;
    varying float vKind;
    varying float vPulse;
    varying float vFlicker;
    varying vec3 vWorld;
    uniform float uTime;
    uniform float uSize;
    uniform float uFlowSpeed;
    uniform float uTurbulence;
    uniform float uTerrainMotion;
    uniform float uTerrainScale;
    uniform float uPulseSize;
    uniform float uPulseSpeed;
    uniform float uPulseGap;
    uniform float uPulseDirection;
    uniform float uSmokeCurl;
    uniform float uSmokeRise;
    uniform vec2 uPointer;
    uniform float uPointerActive;
    uniform float uPointerRadius;
    uniform float uPointerStrength;
    uniform int uInteractionMode;

    float hash(float n) { return fract(sin(n) * 43758.5453123); }
    float noise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float n = i.x + i.y * 57.0 + i.z * 113.0;
      return mix(mix(mix(hash(n + 0.0), hash(n + 1.0), f.x),
                     mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y),
                 mix(mix(hash(n + 113.0), hash(n + 114.0), f.x),
                     mix(hash(n + 170.0), hash(n + 171.0), f.x), f.y), f.z);
    }

    void main() {
      vec3 p = position;
      float t = uTime * uFlowSpeed;
      float n = noise(vec3(p.xy * 0.035, aSeed * 4.0 + t));
      p += normal * ((n - 0.5) * 4.0 * uTurbulence);

      float wave = sin(t + aSeed * 19.0 + length(position.xy) * 0.1);
      p.z += wave * 0.8 * uTurbulence;
      if (aKind > 0.5 && aKind < 2.5) {
        float filament = sin(t * 2.2 + position.y * 0.16 + aSeed * 36.0) *
          cos(t * 1.55 + position.y * 0.07 + aSeed * 18.0);
        vec2 strandDir = normalize(position.xz + vec2(sin(aSeed * 9.0), cos(aSeed * 11.0)) * 0.35);
        p.xz += strandDir * filament * uTurbulence * 1.9;
        p.y += sin(t * 1.8 + aSeed * 42.0) * 0.55 * uTurbulence;
      }
      if (aKind > 2.5 && aKind < 3.5) {
        float floorFlow = sin(t * 1.4 + length(position.xz) * 0.17 + aSeed * 28.0);
        p.y += floorFlow * uTerrainMotion * 2.1;
        p.xz *= 1.0 + floorFlow * 0.018;
      }
      if (aKind > 4.5) {
        float plume = clamp((position.x / 120.0) + 0.55, 0.0, 1.0);
        float curl = sin(t * 0.86 + plume * 15.0 + aSeed * 32.0) *
          cos(t * 0.52 + position.y * 0.075 + aSeed * 17.0);
        float drift = sin(t * 0.34 + plume * 7.0 + aSeed * 13.0);
        float eddyA = sin(t * 1.24 + position.x * 0.12 + position.y * 0.08 + aSeed * 41.0);
        float eddyB = cos(t * 0.92 - position.x * 0.065 + position.z * 0.16 + aSeed * 29.0);
        float eddyC = sin(t * 1.62 + length(position.yz) * 0.095 + aSeed * 53.0);
        vec2 radial = normalize(position.xz + vec2(sin(aSeed * 20.0), cos(aSeed * 15.0)) * 2.0);
        vec2 tangent = vec2(-radial.y, radial.x);
        p.xz += tangent * curl * uSmokeCurl * (1.8 + plume * 6.8);
        p.xz += radial * eddyB * uSmokeCurl * (0.5 + plume * 2.4);
        p.xy += vec2(-sin(eddyA), cos(eddyC)) * eddyA * uSmokeCurl * (0.35 + plume * 1.75);
        p.x += drift * uSmokeCurl * (1.0 + plume * 3.6);
        p.y += (sin(t * 0.64 + aSeed * 25.0) + eddyC * 0.8) * uSmokeCurl * 1.55 + plume * uSmokeRise * 2.8;
        p.z += (cos(t * 0.72 + position.x * 0.045 + aSeed * 21.0) + eddyA * 0.7) * uSmokeCurl * (1.0 + plume * 3.1);
      }
      float terrainWave = sin(t * 1.35 + position.x * uTerrainScale) *
        cos(t * 0.9 + position.y * uTerrainScale * 1.35);
      float terrainRipple = sin(t * 0.7 + length(position.xy) * uTerrainScale * 0.85);
      p.z += (terrainWave * 0.72 + terrainRipple * 0.28) * uTerrainMotion;
      float beamProgress = clamp((position.y / 150.0) + 0.5, 0.0, 1.0);
      float pulseCycle = 1.0 + max(0.0, uPulseGap);
      float pulsePhase = mod(uTime * uPulseSpeed, pulseCycle);
      float pulseCenter = uPulseDirection > 0.0 ? 1.0 - pulsePhase : pulsePhase;
      float pulseActive = 1.0 - smoothstep(1.0, 1.0 + max(0.001, min(uPulseGap, 0.18)), pulsePhase);
      float pulse = exp(-pow((beamProgress - pulseCenter) / uPulseSize, 2.0)) * pulseActive;
      if (aKind > 0.5 && aKind < 2.5) {
        p.xz *= 1.0 + pulse * 0.08;
        p.y -= pulse * 0.8;
      }

      vec2 d = p.xy - uPointer;
      float dist = length(d);
      float influence = smoothstep(uPointerRadius * 70.0, 0.0, dist) * uPointerActive;
      vec2 dir = normalize(d + 0.0001);
      if (uInteractionMode == 0) {
        p.xy += dir * influence * uPointerStrength * 5.0;
      } else if (uInteractionMode == 1) {
        p.xy -= dir * influence * uPointerStrength * 5.0;
      } else if (uInteractionMode == 2) {
        p.xy += vec2(-dir.y, dir.x) * influence * uPointerStrength * 6.0;
        p.z += influence * uPointerStrength * 2.5;
      } else {
        p.z += influence * uPointerStrength * 6.0;
      }

      vec4 world = modelMatrix * vec4(p, 1.0);
      vec4 mv = viewMatrix * world;
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * 920.0 * (1.0 / max(12.0, -mv.z));
      if (aKind > 0.5 && aKind < 1.5) gl_PointSize *= 1.35 + pulse * 0.85;
      if (aKind > 1.5 && aKind < 2.5) gl_PointSize *= 1.12 + pulse * 0.72;
      if (aKind > 2.5 && aKind < 3.5) gl_PointSize *= 1.15 + pulse * 0.95;
      if (aKind > 3.5) gl_PointSize *= 0.7 + hash(aSeed * 87.0 + floor(t * 2.0)) * 0.8;
      if (aKind > 4.5) {
        float plumeSize = clamp((position.x / 120.0) + 0.55, 0.0, 1.0);
        gl_PointSize *= mix(1.8, 5.6, plumeSize) * (0.72 + hash(aSeed * 91.0) * 0.72);
      }

      vSeed = aSeed;
      vDepth = clamp((-mv.z - 20.0) / 110.0, 0.0, 1.0);
      vHeight = clamp((p.z + 45.0) / 90.0, 0.0, 1.0);
      vRadial = clamp(length(p.xy) / 80.0, 0.0, 1.0);
      vKind = aKind;
      vPulse = pulse;
      vFlicker = 0.72 + 0.28 * sin(t * 4.1 + aSeed * 48.0 + position.y * 0.055);
      vWorld = world.xyz;
    }
  `,
  fragmentShader: `
    varying float vSeed;
    varying float vDepth;
    varying float vHeight;
    varying float vRadial;
    varying float vKind;
    varying float vPulse;
    varying float vFlicker;
    varying vec3 vWorld;
    uniform float uSoftness;
    uniform int uColorMode;
    uniform float uColorScale;
    uniform float uColorOffset;
    uniform float uVignette;
    uniform float uFloorSpill;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorC;

    vec3 gradient(float t) {
      t = fract(t * uColorScale + uColorOffset);
      if (t < 0.5) return mix(uColorA, uColorB, smoothstep(0.0, 0.5, t));
      return mix(uColorB, uColorC, smoothstep(0.5, 1.0, t));
    }

    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float d = length(uv);
      float core = smoothstep(0.5, uSoftness, d);
      float glow = smoothstep(0.5, 0.0, d) * 0.62;
      if (core + glow < 0.02) discard;

      float colorT = vSeed;
      if (uColorMode == 1) colorT = vRadial;
      if (uColorMode == 2) colorT = vHeight;
      if (uColorMode == 3) colorT = clamp((vWorld.x + 70.0) / 140.0, 0.0, 1.0);
      vec3 color = gradient(colorT);
      if (vKind > 0.5 && vKind < 1.5) color = mix(color, vec3(1.0), 0.78 + vPulse * 0.2);
      if (vKind > 1.5 && vKind < 2.5) color = mix(color, uColorB, 0.45 + vPulse * 0.4);
      if (vKind > 2.5 && vKind < 3.5) color = mix(color, mix(uColorB, uColorC, 0.45), 0.62);
      if (vKind > 3.5) color = mix(color, uColorC, 0.52);
      if (vKind > 4.5) color = mix(gradient(colorT), vec3(1.0), vKind < 5.5 ? 0.48 : 0.18);
      float edge = smoothstep(1.25, 0.2, length(vWorld.xy) / 90.0);
      float alpha = (core + glow) * mix(1.0, edge, uVignette);
      if (vKind > 0.5 && vKind < 1.5) alpha *= (2.15 + vPulse * 2.1) * vFlicker;
      if (vKind > 1.5 && vKind < 2.5) alpha *= (1.05 + vPulse * 1.1) * vFlicker;
      if (vKind > 2.5 && vKind < 3.5) alpha *= uFloorSpill * (1.3 + vPulse * 0.9);
      if (vKind > 3.5) alpha *= 0.7 * vFlicker;
      if (vKind > 4.5) {
        float smokeFade = smoothstep(1.08, 0.18, length(vWorld.xy) / 88.0);
        float smokeBody = vKind < 5.5 ? 0.22 : vKind < 6.5 ? 0.1 : 0.16;
        alpha *= smokeBody * smokeFade * (0.62 + vFlicker * 0.38);
      }
      gl_FragColor = vec4(color, alpha);
    }
  `,
});

function random(seed) {
  const x = Math.sin(seed * 999.23) * 43758.5453;
  return x - Math.floor(x);
}

function buildParticles() {
  if (points) scene.remove(points);
  if (connectors) scene.remove(connectors);
  geometry?.dispose();
  connectorGeometry?.dispose();

  const count = Math.floor(state.density);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const kinds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = generatePoint(i, count);
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
    const normal = p.clone().normalize();
    normals[i * 3] = normal.x || 0;
    normals[i * 3 + 1] = normal.y || 1;
    normals[i * 3 + 2] = normal.z || 0;
    seeds[i] = random(i + 17.7);
    kinds[i] = p.kind ?? 0;
  }

  geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  geometry.setAttribute('aKind', new BufferAttribute(kinds, 1));

  points = new Points(geometry, material);
  scene.add(points);

  if (state.connectors) buildConnectors(positions, Math.min(count, 3200));

  document.querySelector('#hudStats').textContent = `${count.toLocaleString()} particles`;
}

function generatePoint(i, count) {
  const u = i / count;
  const r1 = random(i + 1);
  const r2 = random(i + 2);
  const r3 = random(i + 3);
  const w = state.width;
  const d = state.depth;

  if (state.shape === 'galaxyVortex') {
    const arm = Math.floor(r1 * 5);
    const radius = Math.pow(r2, 0.6) * w * 0.48;
    const angle = arm * Math.PI * 0.4 + radius * 0.16 + r3 * 0.45;
    return new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, (r3 - 0.5) * d * 0.22);
  }

  if (state.shape === 'topographic') {
    const cols = Math.ceil(Math.sqrt(count * (w / d)));
    const x = ((i % cols) / cols - 0.5) * w;
    const y = (Math.floor(i / cols) / Math.ceil(count / cols) - 0.5) * d;
    const z = (Math.sin(x * 0.16) + Math.cos(y * 0.13) + Math.sin((x + y) * 0.09)) * 4.2;
    return new Vector3(x, y, z);
  }

  if (state.shape === 'knot') {
    const t = u * Math.PI * 2 * 5;
    const p = 2;
    const q = 3;
    const radius = w * 0.27;
    const tube = 4.5 + r1 * 5;
    const x = (radius + tube * Math.cos(q * t)) * Math.cos(p * t);
    const y = (radius + tube * Math.cos(q * t)) * Math.sin(p * t);
    const z = tube * Math.sin(q * t) * 2.2;
    return new Vector3(x, y, z);
  }

  if (state.shape === 'sphere') {
    const theta = r1 * Math.PI * 2;
    const phi = Math.acos(2 * r2 - 1);
    const radius = w * 0.38 * Math.pow(r3, 0.25);
    return new Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi)
    );
  }

  if (state.shape === 'matrixRain') {
    const columns = Math.floor(w * 0.55);
    const col = Math.floor(r1 * columns);
    const x = (col / columns - 0.5) * w;
    const y = (r2 - 0.5) * d;
    const z = (r3 - 0.5) * 30;
    return new Vector3(x, y, z);
  }

  if (state.shape === 'laserBeam') {
    const beamSize = state.beamSize ?? 1;
    const floorSpill = state.floorSpill ?? 1;
    const floorStart = 0.66;
    const floorEnd = floorStart + 0.22 * Math.min(1.5, floorSpill);
    if (r1 < 0.34) {
      const y = (r2 - 0.5) * d * 1.36;
      const baseGlow = Math.pow(Math.max(0, -y / d + 0.62), 1.8);
      const spread = (0.12 + Math.pow(r3, 2.8) * (1.0 + baseGlow * 1.4)) * beamSize;
      return withKind(new Vector3((random(i + 9) - 0.5) * spread, y, (random(i + 10) - 0.5) * spread), 1);
    }
    if (r1 < 0.66) {
      const y = (r2 - 0.5) * d * 1.28;
      const angle = r3 * Math.PI * 2;
      const ribbon = 0.82 + Math.sin(y * 0.14 + angle * 3.0) * 0.26;
      const radius = (0.75 + Math.pow(random(i + 11), 1.35) * w * 0.085) * beamSize * ribbon;
      const twist = y * 0.082 + Math.sin(y * 0.045 + random(i + 13) * 6.28) * 0.9;
      return withKind(new Vector3(Math.cos(angle + twist) * radius, y, Math.sin(angle + twist) * radius * 0.78), 2);
    }
    if (r1 < floorEnd) {
      const angle = r2 * Math.PI * 2;
      const radius = Math.pow(r3, 0.46) * w * 0.56 * Math.max(0.2, floorSpill);
      const stream = Math.sin(radius * 0.13 + angle * 4.0) * 2.8;
      const y = -d * 0.43 - radius * 0.12 + stream;
      const zSquash = 0.22 + random(i + 15) * 0.12;
      return withKind(new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius * zSquash), 3);
    }
    const y = (random(i + 12) - 0.5) * d * 1.1;
    const x = (r2 - 0.5) * w * 1.55;
    const drift = Math.sin(y * 0.08 + r3 * 8.0) * 5.0;
    return withKind(new Vector3(x + drift, y, (r3 - 0.5) * 28), 4);
  }

  if (state.shape === 'smoke') {
    const spread = state.smokeSpread ?? 1;
    const plume = Math.pow(r1, 0.92);
    const strand = random(i + 18);
    const angleSeed = random(i + 19);
    const path = plume * Math.PI * 7.2;
    const envelope = Math.sin(plume * Math.PI);
    const centerX = (plume - 0.52) * w * 0.86
      + Math.sin(path + 0.45) * w * 0.12
      + Math.sin(path * 0.47 - 0.8) * w * 0.08 * envelope
      + Math.sin(path * 1.72 + 1.15) * w * 0.045 * envelope;
    const centerY = (plume - 0.5) * d * 0.48
      + Math.sin(path * 0.82) * d * 0.13
      + Math.cos(path * 1.58 + 0.4) * d * 0.045 * envelope
      + Math.sin(path * 2.12 - 0.35) * d * 0.035 * envelope;
    const centerZ = Math.sin(path * 0.78 - 0.6) * 8.5
      + Math.cos(path * 1.42) * 3.8 * envelope
      + Math.sin(path * 2.55 + 0.2) * 4.2 * envelope;
    const breadth = (1.8 + plume * 16.5) * spread;

    if (strand < 0.34) {
      const ribbonAngle = path * 3.65 + angleSeed * Math.PI * 2 + Math.sin(plume * 28.0) * 1.35;
      const radius = (0.35 + Math.pow(r2, 1.9) * breadth * 0.76) * (0.72 + Math.sin(plume * 34.0) * 0.28);
      const x = centerX + Math.cos(ribbonAngle) * radius + Math.sin(plume * 23.0 + angleSeed * 4.0) * 1.8;
      const y = centerY + Math.sin(ribbonAngle * 0.92) * radius * 0.62;
      const z = centerZ + Math.sin(ribbonAngle) * radius * 0.82 + (r3 - 0.5) * 3.5;
      return withKind(new Vector3(x, y, z), 5);
    }

    if (strand < 0.88) {
      const hazeAngle = angleSeed * Math.PI * 2;
      const radius = Math.pow(r2, 0.58) * breadth * (0.64 + plume * 0.68);
      const x = centerX + Math.cos(hazeAngle) * radius * 1.12;
      const y = centerY + Math.sin(hazeAngle) * radius * 0.42 + (random(i + 20) - 0.5) * breadth * 0.28;
      const z = centerZ + Math.sin(hazeAngle * 1.4) * radius * 0.48 + (r3 - 0.5) * breadth * 0.28;
      return withKind(new Vector3(x, y, z), 6);
    }

    const curlAngle = path * 5.6 + angleSeed * Math.PI * 2 + Math.sin(plume * 31.0) * 0.9;
    const radius = (breadth * 0.34 + Math.pow(r2, 1.2) * breadth * 0.9);
    const x = centerX + Math.cos(curlAngle) * radius * 0.9;
    const y = centerY + Math.sin(curlAngle) * radius * 0.74;
    const z = centerZ + Math.sin(curlAngle + plume * 4.0) * radius * 0.88;
    return withKind(new Vector3(x, y, z), 7);
  }

  const theta = r1 * Math.PI * 2;
  const radius = 8 + Math.pow(r2, 0.55) * w * 0.56;
  const tunnel = (r3 - 0.5) * d;
  const twist = tunnel * 0.045;
  return new Vector3(Math.cos(theta + twist) * radius, Math.sin(theta + twist) * radius, tunnel * 0.22);
}

function withKind(vector, kind) {
  vector.kind = kind;
  return vector;
}

function buildConnectors(positions, count) {
  const linePositions = [];
  const stride = Math.max(1, Math.floor(count / 900));
  for (let i = 0; i < count - stride; i += stride) {
    if (random(i + 8) > 0.58) continue;
    const j = i + stride;
    linePositions.push(
      positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
      positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]
    );
  }
  connectorGeometry = new BufferGeometry();
  connectorGeometry.setAttribute('position', new Float32BufferAttribute(linePositions, 3));
  const lineMaterial = new LineBasicMaterial({
    color: state.colors[1],
    transparent: true,
    opacity: 0.18,
    blending: AdditiveBlending,
  });
  connectors = new LineSegments(connectorGeometry, lineMaterial);
  scene.add(connectors);
}

function syncUniforms() {
  uniforms.uSize.value = state.size;
  uniforms.uSoftness.value = state.dotSoftness;
  uniforms.uFlowSpeed.value = state.flowSpeed;
  uniforms.uTurbulence.value = state.turbulence;
  uniforms.uTerrainMotion.value = state.terrainMotion ?? 0;
  uniforms.uTerrainScale.value = state.terrainScale ?? 0.08;
  uniforms.uPulseSize.value = state.pulseSize ?? 0.055;
  uniforms.uPulseSpeed.value = state.pulseSpeed ?? 0.38;
  uniforms.uPulseGap.value = state.pulseGap ?? 0;
  uniforms.uPulseDirection.value = state.pulseDirection === 'up' ? -1 : 1;
  uniforms.uFloorSpill.value = state.floorSpill ?? 1;
  uniforms.uSmokeCurl.value = state.smokeCurl ?? 1;
  uniforms.uSmokeRise.value = state.smokeRise ?? 0.8;
  uniforms.uPointerRadius.value = state.interactionRadius;
  uniforms.uPointerStrength.value = state.interactionStrength;
  uniforms.uInteractionMode.value = modeIndex(state.interaction);
  uniforms.uColorMode.value = colorModeIndex(state.colorMode);
  uniforms.uColorScale.value = state.colorScale;
  uniforms.uColorOffset.value = state.colorOffset;
  uniforms.uVignette.value = state.vignette;
  uniforms.uColorA.value.set(state.colors[0]);
  uniforms.uColorB.value.set(state.colors[1]);
  uniforms.uColorC.value.set(state.colors[2]);
  bloomPass.strength = state.bloom;
  applyCameraState();
  applyEditorBackground();
  document.querySelector('#hudTitle').textContent = state.name;
  document.querySelector('#snippet').value = makeSnippet();
  if (previewMode === 'page') schedulePreviewRender();
}

function applyEditorBackground() {
  const editor = document.querySelector('#editorView');
  editor.style.background = backgroundCss(state, 'editor');
  document.querySelector('.stage').style.background = backgroundCss(state, 'stage');
  applySceneBackground(scene, state);
}

function applyCameraState() {
  camera.position.set(state.cameraX ?? 0, state.cameraY ?? 0, state.cameraZ);
  controls.target.set(0, 0, 0);
  controls.update();
}

function modeIndex(value) {
  return ['repel', 'attract', 'swirl', 'lift'].indexOf(value);
}

function colorModeIndex(value) {
  return ['random', 'radial', 'height', 'linear'].indexOf(value);
}

function resize() {
  const { clientWidth, clientHeight } = canvas.parentElement;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight, false);
  composer.setSize(clientWidth, clientHeight);
  bloomPass.setSize(clientWidth, clientHeight);
}

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  uniforms.uTime.value = elapsed;
  pointer.smooth.lerp(pointer.target, 0.12);
  uniforms.uPointerActive.value = MathUtils.lerp(uniforms.uPointerActive.value, pointer.active, 0.08);

  if (points && state.autoRotate) {
    points.rotation.z += state.rotationSpeed * 0.002;
    points.rotation.y = Math.sin(elapsed * 0.1) * 0.08;
    if (connectors) connectors.rotation.copy(points.rotation);
  }

  controls.update();
  composer.render();
}

function setPointer(event) {
  const rect = canvas.getBoundingClientRect();
  const point = event.touches?.[0] ?? event;
  const x = ((point.clientX - rect.left) / rect.width - 0.5) * state.width;
  const y = -((point.clientY - rect.top) / rect.height - 0.5) * state.depth;
  pointer.target.set(x, y);
  pointer.active = 1;
}

function setupControls() {
  const presetSelect = document.querySelector('#presetSelect');
  presetSelect.innerHTML = Object.keys(PRESETS).map((key) => `<option value="${key}">${key}</option>`).join('');
  presetSelect.value = DEFAULT_PRESET_NAME;
  presetSelect.addEventListener('change', () => {
    Object.assign(state, structuredClone(PRESETS[presetSelect.value]));
    normalizeState();
    refreshControls();
    buildParticles();
    syncUniforms();
  });

  document.querySelectorAll('[data-key]').forEach((input) => {
    const key = input.dataset.key;
    input.addEventListener('input', () => {
      state[key] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value;
      if (['density', 'width', 'depth', 'shape', 'connectors', 'beamSize', 'floorSpill', 'smokeSpread'].includes(key)) buildParticles();
      syncUniforms();
    });
  });

  document.querySelectorAll('[data-color-index]').forEach((input) => {
    input.addEventListener('input', () => {
      state.colors[Number(input.dataset.colorIndex)] = input.value;
      syncUniforms();
    });
  });

  document.querySelectorAll('[data-bg-color]').forEach((input) => {
    input.addEventListener('input', () => {
      state.backgroundColors[Number(input.dataset.bgColor)] = input.value;
      syncUniforms();
    });
  });

  document.querySelector('#resetPreset').addEventListener('click', () => {
    Object.assign(state, structuredClone(PRESETS[presetSelect.value]));
    normalizeState();
    refreshControls();
    buildParticles();
    syncUniforms();
  });
  document.querySelector('#saveJson').addEventListener('click', downloadJson);
  document.querySelector('#importJson').addEventListener('click', () => document.querySelector('#importFile').click());
  document.querySelector('#importFile').addEventListener('change', importJson);
  document.querySelector('#copyRuntime').addEventListener('click', copySnippet);
  document.querySelector('#exportPng').addEventListener('click', exportPng);
  document.querySelector('#recordWebm').addEventListener('click', recordWebm);
  document.querySelector('#editorMode').addEventListener('click', () => setViewMode('editor'));
  document.querySelector('#pageMode').addEventListener('click', () => setViewMode('page'));
}

function refreshControls() {
  document.querySelectorAll('[data-key]').forEach((input) => {
    const value = state[input.dataset.key];
    if (input.type === 'checkbox') input.checked = Boolean(value);
    else input.value = value;
  });
  document.querySelectorAll('[data-color-index]').forEach((input) => {
    input.value = state.colors[Number(input.dataset.colorIndex)];
  });
  document.querySelectorAll('[data-bg-color]').forEach((input) => {
    input.value = state.backgroundColors[Number(input.dataset.bgColor)];
  });
  document.querySelector('#snippet').value = makeSnippet();
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: `${state.name}.json` });
  link.click();
  URL.revokeObjectURL(url);
}

async function importJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const imported = JSON.parse(await file.text());
  Object.assign(state, imported);
  state.name ||= 'custom-preset';
  normalizeState();
  refreshControls();
  buildParticles();
  syncUniforms();
  event.target.value = '';
}

function makeSnippet() {
  return `import { createParticleHero } from './particleHero.js';

const particlePreset = ${JSON.stringify(state, null, 2)};

createParticleHero('#hero-or-card', particlePreset);`;
}

function normalizeState() {
  state.cameraX ??= 0;
  state.cameraY ??= 0;
  state.cameraZ ??= 74;
  state.terrainMotion ??= state.shape === 'topographic' ? 2.5 : 0;
  state.terrainScale ??= 0.08;
  state.beamSize ??= 1;
  state.pulseSize ??= 0.055;
  state.pulseSpeed ??= 0.38;
  state.pulseGap ??= 0;
  state.floorSpill ??= state.shape === 'laserBeam' ? 1 : 0;
  state.smokeCurl ??= state.shape === 'smoke' ? 1.2 : 1;
  state.smokeRise ??= state.shape === 'smoke' ? 0.85 : 0.8;
  state.smokeSpread ??= 1;
  state.pulseDirection ??= 'down';
  state.colors ??= ['#7ee7ff', '#d66ff8', '#fff7c8'];
  state.backgroundMode ??= 'transparent';
  state.backgroundColors ??= ['#050607', '#101827'];
  state.backgroundOpacity ??= state.backgroundMode === 'transparent' ? 0 : 1;
}

async function copySnippet() {
  await navigator.clipboard.writeText(makeSnippet());
  flashButton('#copyRuntime', 'Copied');
}

function exportPng() {
  composer.render();
  const link = Object.assign(document.createElement('a'), {
    href: canvas.toDataURL('image/png'),
    download: `${state.name}.png`,
  });
  link.click();
}

function recordWebm() {
  const button = document.querySelector('#recordWebm');
  const stream = canvas.captureStream(60);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks = [];
  recorder.ondataavailable = (event) => chunks.push(event.data);
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: `${state.name}.webm` });
    link.click();
    URL.revokeObjectURL(url);
    button.disabled = false;
    button.textContent = 'Record WebM';
  };
  button.disabled = true;
  button.textContent = 'Recording 5s...';
  recorder.start();
  setTimeout(() => recorder.stop(), 5000);
}

function flashButton(selector, text) {
  const button = document.querySelector(selector);
  const old = button.textContent;
  button.textContent = text;
  setTimeout(() => { button.textContent = old; }, 900);
}

function setViewMode(mode) {
  previewMode = mode;
  const editor = document.querySelector('#editorView');
  const preview = document.querySelector('#pagePreview');
  const editorButton = document.querySelector('#editorMode');
  const pageButton = document.querySelector('#pageMode');
  editor.hidden = mode !== 'editor';
  preview.hidden = mode !== 'page';
  editorButton.classList.toggle('active', mode === 'editor');
  pageButton.classList.toggle('active', mode === 'page');
  if (mode === 'page') renderPreview();
  else destroyPreview();
  resize();
}

let previewTimer = 0;
function schedulePreviewRender() {
  window.clearTimeout(previewTimer);
  previewTimer = window.setTimeout(renderPreview, 180);
}

function renderPreview() {
  destroyPreview();

  const heroPreset = structuredClone(state);
  const tilePresetA = {
    ...structuredClone(state),
    density: Math.min(9000, Math.floor(state.density * 0.4)),
    cameraZ: Math.max(42, state.cameraZ * 0.74),
    interactionStrength: state.interactionStrength * 0.8,
    vignette: Math.min(1, state.vignette + 0.12),
    backgroundMode: 'solid',
    backgroundColors: [state.backgroundColors[0], state.backgroundColors[1]],
    backgroundOpacity: Math.max(0.86, state.backgroundOpacity),
  };
  const tilePresetB = {
    ...structuredClone(state),
    density: Math.min(5200, Math.floor(state.density * 0.25)),
    cameraZ: Math.max(36, state.cameraZ * 0.6),
    size: state.size * 1.15,
    autoRotate: true,
    rotationSpeed: state.rotationSpeed || 0.18,
    backgroundMode: 'transparent',
    backgroundOpacity: 0,
  };

  applyPreviewBackgrounds(heroPreset);
  previewHero = createParticleHero('#previewHero', heroPreset);
  previewTileA = createParticleHero('#previewTileA', tilePresetA);
  previewTileB = createParticleHero('#previewTileB', tilePresetB);
}

function applyPreviewBackgrounds(preset) {
  const hero = document.querySelector('#previewHero');
  const page = document.querySelector('#pagePreview');
  const content = document.querySelector('#previewContent');
  const tileA = document.querySelector('#previewTileA');
  const tileB = document.querySelector('#previewTileB');
  page.style.background = '#f4f0e8';
  hero.style.background = backgroundCss(preset, 'preview');
  hero.style.setProperty('--preview-overlay', preset.backgroundMode === 'transparent'
    ? 'linear-gradient(90deg, rgba(5, 6, 7, 0.86), rgba(5, 6, 7, 0.38) 52%, rgba(5, 6, 7, 0.08)), radial-gradient(circle at 30% 45%, transparent 0 32%, rgba(5, 6, 7, 0.42) 82%)'
    : 'linear-gradient(90deg, rgba(5, 6, 7, 0.68), rgba(5, 6, 7, 0.24) 52%, rgba(5, 6, 7, 0.04)), radial-gradient(circle at 30% 45%, transparent 0 36%, rgba(5, 6, 7, 0.22) 86%)');
  content.style.background = preset.backgroundMode === 'transparent' ? '#f4f0e8' : '#eceff1';
  tileA.style.background = backgroundCss({ ...preset, backgroundMode: 'solid', backgroundOpacity: 0.94 }, 'preview');
  tileB.style.background = 'transparent';
}

function destroyPreview() {
  previewHero?.destroy();
  previewTileA?.destroy();
  previewTileB?.destroy();
  previewHero = null;
  previewTileA = null;
  previewTileB = null;
}

function backgroundCss(preset, context = 'preview') {
  const mode = preset.backgroundMode ?? 'transparent';
  const opacity = preset.backgroundOpacity ?? 0;
  const colorA = preset.backgroundColors?.[0] ?? '#050607';
  const colorB = preset.backgroundColors?.[1] ?? '#101827';
  if (mode === 'transparent') {
    return context === 'editor'
      ? 'linear-gradient(45deg, #090b0d 25%, #050607 25%, #050607 50%, #090b0d 50%, #090b0d 75%, #050607 75%) 0 0 / 32px 32px'
      : context === 'stage'
        ? '#050607'
      : 'transparent';
  }
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);
  if (mode === 'solid') return `rgba(${a.r}, ${a.g}, ${a.b}, ${opacity})`;
  return `linear-gradient(135deg, rgba(${a.r}, ${a.g}, ${a.b}, ${opacity}), rgba(${b.r}, ${b.g}, ${b.b}, ${opacity}))`;
}

function applySceneBackground(targetScene, preset) {
  const nextBackground = makeSceneBackground(preset);
  if (sceneBackgroundTexture && sceneBackgroundTexture !== nextBackground) {
    sceneBackgroundTexture.dispose();
    sceneBackgroundTexture = null;
  }
  if (nextBackground?.isTexture) sceneBackgroundTexture = nextBackground;
  targetScene.background = nextBackground;
}

function makeSceneBackground(preset) {
  const mode = preset.backgroundMode ?? 'transparent';
  if (mode === 'transparent') return null;

  const opacity = preset.backgroundOpacity ?? 1;
  const colorA = preset.backgroundColors?.[0] ?? '#050607';
  const colorB = preset.backgroundColors?.[1] ?? '#101827';
  if (mode === 'solid') return new Color(compositeHex(colorA, opacity));

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#050607';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = opacity;
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, colorA);
  gradient.addColorStop(1, colorB);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new CanvasTexture(canvas);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  return texture;
}

function compositeHex(hex, opacity, base = '#050607') {
  if (opacity >= 1) return hex;
  const fg = hexToRgb(hex);
  const bg = hexToRgb(base);
  const channel = (foreground, background) => Math.round(foreground * opacity + background * (1 - opacity));
  return `rgb(${channel(fg.r, bg.r)}, ${channel(fg.g, bg.g)}, ${channel(fg.b, bg.b)})`;
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((char) => char + char).join('') : value;
  const number = Number.parseInt(full, 16);
  return {
    r: (number >> 16) & 255,
    g: (number >> 8) & 255,
    b: number & 255,
  };
}

canvas.addEventListener('pointermove', setPointer);
canvas.addEventListener('pointerdown', setPointer);
canvas.addEventListener('touchmove', setPointer, { passive: true });
canvas.addEventListener('pointerleave', () => { pointer.active = 0; });
window.addEventListener('resize', resize);

setupControls();
refreshControls();
buildParticles();
syncUniforms();
resize();
animate();
