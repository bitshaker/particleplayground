import cosmicTube from './cosmic-tube.js';
import galaxyVortex from './galaxy-vortex.js';
import knotNeon from './knot-neon.js';
import matrixRain from './matrix-rain.js';
import plasmaSphereConnectors from './plasma-sphere-connectors.js';
import topoVortex from './topo-vortex.js';

export const PRESETS = {
  [cosmicTube.name]: cosmicTube,
  [galaxyVortex.name]: galaxyVortex,
  [topoVortex.name]: topoVortex,
  [knotNeon.name]: knotNeon,
  [plasmaSphereConnectors.name]: plasmaSphereConnectors,
  [matrixRain.name]: matrixRain,
};

export const DEFAULT_PRESET_NAME = cosmicTube.name;
