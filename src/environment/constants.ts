export const ROAD_CONFIG = {
  laneWidth: 4.0,
  laneCenters: [-4.0, 0.0, 4.0] as const,
  shoulderWidth: 0.75,
  asphaltWidth: 13.5, // 3 * 4.0 + 2 * 0.75
  curbWidth: 0.4,
  curbHeight: 0.2,
  sidewalkWidth: 7.4,
  leftSidewalkEnd: -14.55,
  rightSidewalkEnd: 14.55,
  zStart: 38,
  zEnd: -340,
  totalLength: 378,
  crossStreetZs: [-62, -162, -252] as const,
  crossStreetWidth: 13.0,
} as const;

export const VIADUCT_CONFIG = {
  centerX: -18.0,
  deckY: 6.8,
  deckWidth: 7.4,
  trackOffsetsX: [-1.75, 1.75] as const,
  railHeight: 0.16,
  pierSpacing: 28,
  zStart: 32,
  zEnd: -310,
} as const;

export const OVERPASS_CONFIG = {
  centerZ: -134,
  clearanceY: 8.8,
  deckY: 9.4,
  deckWidth: 7.0,
  spanWidth: 34.0,
  pierOffsetX: 13.8,
} as const;

export const TUNNEL_CONFIG = {
  portalZ: -282,
  length: 62,
  archWidth: 15.2,
  archHeight: 7.6,
} as const;

export const CAMERA_PRESETS = {
  runner: {
    id: 'runner',
    label: 'Runner View',
    position: [0, 2.75, 10.6] as [number, number, number],
    target: [0, 1.45, -58] as [number, number, number],
    fov: 54,
  },
  characterFront: {
    id: 'characterFront',
    label: 'Character Inspect',
    position: [1.15, 1.38, 6.75] as [number, number, number],
    target: [0, 1.05, 4.2] as [number, number, number],
    fov: 42,
  },
  elevated: {
    id: 'elevated',
    label: 'Aerial Corridor',
    position: [13.5, 14.5, 18.0] as [number, number, number],
    target: [-3.0, 4.5, -95] as [number, number, number],
    fov: 50,
  },
  rail: {
    id: 'rail',
    label: 'Metro Viaduct',
    position: [-12.2, 9.4, 8.0] as [number, number, number],
    target: [-14.0, 6.2, -95] as [number, number, number],
    fov: 50,
  },
  street: {
    id: 'street',
    label: 'Street Level',
    position: [5.4, 1.85, 6.0] as [number, number, number],
    target: [-1.2, 3.2, -85] as [number, number, number],
    fov: 56,
  },
} as const;

export type CameraPresetId = keyof typeof CAMERA_PRESETS;
