import './hero-sample.css';
import { createParticleHero } from './particleHero.js';
import cosmicTube from './presets/cosmic-tube.js';

createParticleHero('#hero', {
  ...cosmicTube,
  name: 'sample-hero',
  density: 30000,
  width: 92,
  depth: 128,
  size: 0.18,
  dotSoftness: 0.24,
  flowSpeed: 0.68,
  turbulence: 0.82,
  interaction: 'swirl',
  interactionRadius: 0.36,
  interactionStrength: 2.4,
  colorMode: 'random',
  colorScale: 0.72,
  colorOffset: -0.08,
  colors: ['#70e7ff', '#d86ed5', '#fff7bf'],
  bloom: 0.78,
  vignette: 0.8,
  cameraZ: 76,
  autoRotate: true,
  rotationSpeed: 0.16,
  backgroundMode: 'gradient',
  backgroundColors: ['#030405', '#10212a'],
  backgroundOpacity: 1,
});
