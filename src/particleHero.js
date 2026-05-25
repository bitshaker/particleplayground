import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Clock,
  Color,
  LinearFilter,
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

const defaults = {
  name: 'hero-particles',
  shape: 'cosmicTube',
  density: 22000,
  width: 86,
  depth: 115,
  size: 0.16,
  dotSoftness: 0.24,
  flowSpeed: 0.7,
  turbulence: 0.78,
  terrainMotion: 0,
  terrainScale: 0.08,
  beamSize: 1,
  pulseSize: 0.055,
  pulseSpeed: 0.38,
  pulseGap: 0,
  floorSpill: 1,
  smokeCurl: 1,
  smokeRise: 0.8,
  smokeSpread: 1,
  pulseDirection: 'down',
  interaction: 'repel',
  interactionRadius: 0.34,
  interactionStrength: 2.1,
  colorMode: 'random',
  colorScale: 0.8,
  colorOffset: 0,
  colors: ['#7ee7ff', '#d66ff8', '#fff7c8'],
  bloom: 0.72,
  vignette: 0.75,
  cameraZ: 74,
  cameraX: 0,
  cameraY: 0,
  autoRotate: true,
  rotationSpeed: 0.15,
  backgroundMode: 'transparent',
  backgroundColors: ['#050607', '#101827'],
  backgroundOpacity: 0,
};

export function createParticleHero(container, options = {}) {
  const root = typeof container === 'string' ? document.querySelector(container) : container;
  if (!root) throw new Error('createParticleHero: container not found');

  const preset = { ...defaults, ...options };
  applyContainerBackground(root, preset);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 720px)').matches;
  const density = reducedMotion ? Math.min(preset.density, 4000) : mobile ? Math.floor(preset.density * 0.45) : preset.density;

  const canvas = document.createElement('canvas');
  canvas.className = 'particle-hero-canvas';
  root.prepend(canvas);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.6));

  const scene = new Scene();
  const sceneBackgroundTexture = applySceneBackground(scene, preset);
  const camera = new PerspectiveCamera(75, 1, 0.1, 600);
  camera.position.set(preset.cameraX ?? 0, preset.cameraY ?? 0, preset.cameraZ);
  camera.lookAt(0, 0, 0);

  const composer = new EffectComposer(renderer);
  const bloom = new UnrealBloomPass(new Vector2(1, 1), preset.bloom, 0.5, 0.12);
  bloom._basic.transparent = true;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);

  const pointer = {
    target: new Vector2(9999, 9999),
    smooth: new Vector2(9999, 9999),
    active: 0,
  };

  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: preset.size },
    uSoftness: { value: preset.dotSoftness },
    uFlowSpeed: { value: reducedMotion ? 0.08 : preset.flowSpeed },
    uTurbulence: { value: preset.turbulence },
    uTerrainMotion: { value: reducedMotion ? 0 : preset.terrainMotion ?? 0 },
    uTerrainScale: { value: preset.terrainScale ?? 0.08 },
    uPulseSize: { value: preset.pulseSize ?? 0.055 },
    uPulseSpeed: { value: preset.pulseSpeed ?? 0.38 },
    uPulseGap: { value: preset.pulseGap ?? 0 },
    uPulseDirection: { value: preset.pulseDirection === 'up' ? -1 : 1 },
    uFloorSpill: { value: preset.floorSpill ?? 1 },
    uSmokeCurl: { value: preset.smokeCurl ?? 1 },
    uSmokeRise: { value: preset.smokeRise ?? 0.8 },
    uPointer: { value: pointer.smooth },
    uPointerActive: { value: 0 },
    uPointerRadius: { value: preset.interactionRadius },
    uPointerStrength: { value: preset.interactionStrength },
    uInteractionMode: { value: modeIndex(preset.interaction) },
    uColorMode: { value: colorModeIndex(preset.colorMode) },
    uColorScale: { value: preset.colorScale },
    uColorOffset: { value: preset.colorOffset },
    uVignette: { value: preset.vignette },
    uColorA: { value: new Color(preset.colors[0]) },
    uColorB: { value: new Color(preset.colors[1]) },
    uColorC: { value: new Color(preset.colors[2]) },
  };

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms,
    vertexShader,
    fragmentShader,
  });

  const geometry = buildGeometry(preset, density);
  const points = new Points(geometry, material);
  scene.add(points);

  const clock = new Clock();
  let frame = 0;
  let disposed = false;

  function resize() {
    const width = root.clientWidth || window.innerWidth;
    const height = root.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloom.setSize(width, height);
  }

  function animate() {
    if (disposed) return;
    frame = requestAnimationFrame(animate);
    const time = clock.getElapsedTime();
    uniforms.uTime.value = time;
    pointer.smooth.lerp(pointer.target, 0.12);
    uniforms.uPointerActive.value += (pointer.active - uniforms.uPointerActive.value) * 0.08;

    if (preset.autoRotate && !reducedMotion) {
      points.rotation.z += preset.rotationSpeed * 0.002;
      points.rotation.y = Math.sin(time * 0.1) * 0.08;
    }

    composer.render();
  }

  function setPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const point = event.touches?.[0] ?? event;
    const x = ((point.clientX - rect.left) / rect.width - 0.5) * preset.width;
    const y = -((point.clientY - rect.top) / rect.height - 0.5) * preset.depth;
    pointer.target.set(x, y);
    pointer.active = 1;
  }

  function releasePointer() {
    pointer.active = 0;
  }

  root.addEventListener('pointermove', setPointer);
  root.addEventListener('pointerdown', setPointer);
  root.addEventListener('pointerleave', releasePointer);
  root.addEventListener('touchmove', setPointer, { passive: true });
  window.addEventListener('resize', resize);

  resize();
  animate();

  return {
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      root.removeEventListener('pointermove', setPointer);
      root.removeEventListener('pointerdown', setPointer);
      root.removeEventListener('pointerleave', releasePointer);
      root.removeEventListener('touchmove', setPointer);
      canvas.remove();
      sceneBackgroundTexture?.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}

function applyContainerBackground(root, preset) {
  const mode = preset.backgroundMode ?? 'transparent';
  if (mode === 'transparent') {
    root.style.background = 'transparent';
    return;
  }
  const opacity = preset.backgroundOpacity ?? 1;
  const colorA = preset.backgroundColors?.[0] ?? '#050607';
  const colorB = preset.backgroundColors?.[1] ?? '#101827';
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);
  root.style.background = mode === 'solid'
    ? `rgba(${a.r}, ${a.g}, ${a.b}, ${opacity})`
    : `linear-gradient(135deg, rgba(${a.r}, ${a.g}, ${a.b}, ${opacity}), rgba(${b.r}, ${b.g}, ${b.b}, ${opacity}))`;
}

function applySceneBackground(scene, preset) {
  const mode = preset.backgroundMode ?? 'transparent';
  if (mode === 'transparent') {
    scene.background = null;
    return null;
  }

  const opacity = preset.backgroundOpacity ?? 1;
  const colorA = preset.backgroundColors?.[0] ?? '#050607';
  const colorB = preset.backgroundColors?.[1] ?? '#101827';
  if (mode === 'solid') {
    scene.background = new Color(compositeHex(colorA, opacity));
    return null;
  }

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
  scene.background = texture;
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

function buildGeometry(preset, count) {
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const kinds = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const p = generatePoint(preset, i, count);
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

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  geometry.setAttribute('aKind', new BufferAttribute(kinds, 1));
  return geometry;
}

function generatePoint(preset, i, count) {
  const u = i / count;
  const r1 = random(i + 1);
  const r2 = random(i + 2);
  const r3 = random(i + 3);
  const w = preset.width;
  const d = preset.depth;

  if (preset.shape === 'galaxyVortex') {
    const arm = Math.floor(r1 * 5);
    const radius = Math.pow(r2, 0.6) * w * 0.48;
    const angle = arm * Math.PI * 0.4 + radius * 0.16 + r3 * 0.45;
    return new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, (r3 - 0.5) * d * 0.22);
  }

  if (preset.shape === 'topographic') {
    const cols = Math.ceil(Math.sqrt(count * (w / d)));
    const x = ((i % cols) / cols - 0.5) * w;
    const y = (Math.floor(i / cols) / Math.ceil(count / cols) - 0.5) * d;
    const z = (Math.sin(x * 0.16) + Math.cos(y * 0.13) + Math.sin((x + y) * 0.09)) * 4.2;
    return new Vector3(x, y, z);
  }

  if (preset.shape === 'knot') {
    const t = u * Math.PI * 2 * 5;
    const p = 2;
    const q = 3;
    const radius = w * 0.27;
    const tube = 4.5 + r1 * 5;
    return new Vector3(
      (radius + tube * Math.cos(q * t)) * Math.cos(p * t),
      (radius + tube * Math.cos(q * t)) * Math.sin(p * t),
      tube * Math.sin(q * t) * 2.2
    );
  }

  if (preset.shape === 'sphere') {
    const theta = r1 * Math.PI * 2;
    const phi = Math.acos(2 * r2 - 1);
    const radius = w * 0.38 * Math.pow(r3, 0.25);
    return new Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi)
    );
  }

  if (preset.shape === 'matrixRain') {
    const columns = Math.max(8, Math.floor(w * 0.55));
    const col = Math.floor(r1 * columns);
    return new Vector3((col / columns - 0.5) * w, (r2 - 0.5) * d, (r3 - 0.5) * 30);
  }

  if (preset.shape === 'laserBeam') {
    const beamSize = preset.beamSize ?? 1;
    const floorSpill = preset.floorSpill ?? 1;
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

  if (preset.shape === 'smoke') {
    const spread = preset.smokeSpread ?? 1;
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

function random(seed) {
  const x = Math.sin(seed * 999.23) * 43758.5453;
  return x - Math.floor(x);
}

function modeIndex(value) {
  return ['repel', 'attract', 'swirl', 'lift'].indexOf(value);
}

function colorModeIndex(value) {
  return ['random', 'radial', 'height', 'linear'].indexOf(value);
}

const vertexShader = `
  attribute float aSeed;
  attribute float aKind;
  varying float vSeed;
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
    return mix(mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y), mix(mix(hash(n + 113.0), hash(n + 114.0), f.x), mix(hash(n + 170.0), hash(n + 171.0), f.x), f.y), f.z);
  }

  void main() {
    vec3 p = position;
    float t = uTime * uFlowSpeed;
    float n = noise(vec3(p.xy * 0.035, aSeed * 4.0 + t));
    p += normal * ((n - 0.5) * 4.0 * uTurbulence);
    p.z += sin(t + aSeed * 19.0 + length(position.xy) * 0.1) * 0.8 * uTurbulence;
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
    if (uInteractionMode == 0) p.xy += dir * influence * uPointerStrength * 5.0;
    else if (uInteractionMode == 1) p.xy -= dir * influence * uPointerStrength * 5.0;
    else if (uInteractionMode == 2) {
      p.xy += vec2(-dir.y, dir.x) * influence * uPointerStrength * 6.0;
      p.z += influence * uPointerStrength * 2.5;
    } else p.z += influence * uPointerStrength * 6.0;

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
    vHeight = clamp((p.z + 45.0) / 90.0, 0.0, 1.0);
    vRadial = clamp(length(p.xy) / 80.0, 0.0, 1.0);
    vKind = aKind;
    vPulse = pulse;
    vFlicker = 0.72 + 0.28 * sin(t * 4.1 + aSeed * 48.0 + position.y * 0.055);
    vWorld = world.xyz;
  }
`;

const fragmentShader = `
  varying float vSeed;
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
`;
