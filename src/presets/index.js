import attractRing from './attract-ring.js';
import cosmicTube from './cosmic-tube.js';
import cosmicTubeDeepfield from './cosmic-tube-deepfield.js';
import cosmicTubeSunrise from './cosmic-tube-sunrise.js';
import galaxyCore from './galaxy-core.js';
import galaxyIceHalo from './galaxy-ice-halo.js';
import galaxyRoseArm from './galaxy-rose-arm.js';
import galaxyVortex from './galaxy-vortex.js';
import knotNeon from './knot-neon.js';
import knotOrchid from './knot-orchid.js';
import laserPulse from './laser-pulse.js';
import matrixGoldfall from './matrix-goldfall.js';
import matrixRain from './matrix-rain.js';
import plasmaSphereConnectors from './plasma-sphere-connectors.js';
import plasmaSphereNebula from './plasma-sphere-nebula.js';
import plasmaSphereWeb from './plasma-sphere-web.js';
import smokeWisp from './smoke-wisp.js';
import topoAuroraRidge from './topo-aurora-ridge.js';
import topoMidnightDunes from './topo-midnight-dunes.js';
import topoTerraced from './topo-terraced.js';
import topoVortex from './topo-vortex.js';

export const PRESETS = {
  [cosmicTube.name]: cosmicTube,
  [cosmicTubeDeepfield.name]: cosmicTubeDeepfield,
  [cosmicTubeSunrise.name]: cosmicTubeSunrise,
  [attractRing.name]: attractRing,
  [galaxyVortex.name]: galaxyVortex,
  [galaxyCore.name]: galaxyCore,
  [galaxyRoseArm.name]: galaxyRoseArm,
  [galaxyIceHalo.name]: galaxyIceHalo,
  [topoVortex.name]: topoVortex,
  [topoTerraced.name]: topoTerraced,
  [topoAuroraRidge.name]: topoAuroraRidge,
  [topoMidnightDunes.name]: topoMidnightDunes,
  [knotNeon.name]: knotNeon,
  [knotOrchid.name]: knotOrchid,
  [laserPulse.name]: laserPulse,
  [smokeWisp.name]: smokeWisp,
  [plasmaSphereConnectors.name]: plasmaSphereConnectors,
  [plasmaSphereNebula.name]: plasmaSphereNebula,
  [plasmaSphereWeb.name]: plasmaSphereWeb,
  [matrixRain.name]: matrixRain,
  [matrixGoldfall.name]: matrixGoldfall,
};

export const DEFAULT_PRESET_NAME = cosmicTube.name;
