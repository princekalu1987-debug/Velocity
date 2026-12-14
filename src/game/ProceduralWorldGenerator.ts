import type { BuildingSpec } from '../environment/Buildings';

export const CITY_CHUNK_LENGTH = 100;
export const CITY_CHUNK_SLOTS = 4;

export type ChunkLandmark = 'viaductTrain' | 'crossingBridge' | 'highwayGantry' | 'metroTunnel';

export interface CityChunkBlueprint {
  slotIndex: number;
  landmark: ChunkLandmark;
  hasCrossStreet: boolean;
  crossStreetLocalZ: number;
  buildings: BuildingSpec[];
  secondRowBuildings: BuildingSpec[];
  streetLightLocalZs: number[];
  treeLocalZs: number[];
}

export function createCityChunkBlueprints(): CityChunkBlueprint[] {
  const slots: CityChunkBlueprint[] = [
    {
      slotIndex: 0,
      landmark: 'viaductTrain',
      hasCrossStreet: true,
      crossStreetLocalZ: -52,
      buildings: [
        { id: 's0-r1', x: 24.5, z: -18, width: 17, depth: 22, height: 64, facade: 'curtainGlass', archetype: 'finTower', facing: -1, hasSpire: true },
        { id: 's0-r2', x: 25.0, z: -78, width: 18, depth: 24, height: 50, facade: 'limestoneBronze', archetype: 'balconyHighrise', facing: -1 },
        { id: 's0-l1', x: -32.0, z: -18, width: 18, depth: 22, height: 58, facade: 'precastGrid', archetype: 'setback', facing: 1 },
        { id: 's0-l2', x: -33.0, z: -78, width: 20, depth: 24, height: 82, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: 1, hasSpire: true },
      ],
      secondRowBuildings: [
        { id: 's0-sr1', x: 52, z: -24, width: 22, depth: 24, height: 98, facade: 'curtainGlass', archetype: 'setback', facing: -1, hasSpire: true },
        { id: 's0-sl1', x: -60, z: -75, width: 22, depth: 24, height: 92, facade: 'curtainGlass', archetype: 'finTower', facing: 1, hasSpire: true },
      ],
      streetLightLocalZs: [-12, -34, -70, -90],
      treeLocalZs: [-16, -30, -74, -88],
    },
    {
      slotIndex: 1,
      landmark: 'crossingBridge',
      hasCrossStreet: true,
      crossStreetLocalZ: -50,
      buildings: [
        { id: 's1-r1', x: 24.0, z: -18, width: 16, depth: 22, height: 76, facade: 'darkExoFrame', archetype: 'setback', facing: -1, hasSpire: true },
        { id: 's1-r2', x: 25.5, z: -80, width: 19, depth: 24, height: 86, facade: 'curtainGlass', archetype: 'taperedSpire', facing: -1, hasSpire: true },
        { id: 's1-l1', x: -31.5, z: -18, width: 17, depth: 20, height: 46, facade: 'limestoneBronze', archetype: 'commercialMidrise', facing: 1 },
        { id: 's1-l2', x: -32.5, z: -80, width: 19, depth: 24, height: 74, facade: 'curtainGlass', archetype: 'balconyHighrise', facing: 1 },
      ],
      secondRowBuildings: [
        { id: 's1-sr1', x: 54, z: -78, width: 24, depth: 24, height: 112, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: -1, hasSpire: true },
        { id: 's1-sl1', x: -62, z: -22, width: 24, depth: 24, height: 104, facade: 'limestoneBronze', archetype: 'setback', facing: 1, hasSpire: true },
      ],
      streetLightLocalZs: [-12, -32, -70, -90],
      treeLocalZs: [-14, -30, -72, -88],
    },
    {
      slotIndex: 2,
      landmark: 'highwayGantry',
      hasCrossStreet: true,
      crossStreetLocalZ: -52,
      buildings: [
        { id: 's2-r1', x: 24.0, z: -18, width: 16, depth: 22, height: 38, facade: 'precastGrid', archetype: 'commercialMidrise', facing: -1 },
        { id: 's2-r2', x: 25.0, z: -80, width: 18, depth: 22, height: 68, facade: 'limestoneBronze', archetype: 'balconyHighrise', facing: -1 },
        { id: 's2-l1', x: -32.5, z: -18, width: 19, depth: 22, height: 96, facade: 'darkExoFrame', archetype: 'finTower', facing: 1, hasSpire: true },
        { id: 's2-l2', x: -31.5, z: -80, width: 17, depth: 20, height: 54, facade: 'precastGrid', archetype: 'setback', facing: 1 },
      ],
      secondRowBuildings: [
        { id: 's2-sr1', x: 50, z: -24, width: 20, depth: 22, height: 76, facade: 'limestoneBronze', archetype: 'finTower', facing: -1 },
        { id: 's2-sl1', x: -58, z: -76, width: 20, depth: 22, height: 82, facade: 'precastGrid', archetype: 'balconyHighrise', facing: 1 },
      ],
      streetLightLocalZs: [-12, -34, -70, -90],
      treeLocalZs: [-15, -31, -73, -89],
    },
    {
      slotIndex: 3,
      landmark: 'metroTunnel',
      hasCrossStreet: false,
      crossStreetLocalZ: -50,
      buildings: [
        { id: 's3-r1', x: 25.5, z: -18, width: 19, depth: 24, height: 92, facade: 'darkExoFrame', archetype: 'finTower', facing: -1, hasSpire: true },
        { id: 's3-r2', x: 26.0, z: -74, width: 20, depth: 24, height: 84, facade: 'curtainGlass', archetype: 'taperedSpire', facing: -1, hasSpire: true },
        { id: 's3-l1', x: -33.0, z: -18, width: 20, depth: 24, height: 88, facade: 'limestoneBronze', archetype: 'setback', facing: 1, hasSpire: true },
        { id: 's3-l2', x: -33.5, z: -74, width: 20, depth: 24, height: 94, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: 1, hasSpire: true },
      ],
      secondRowBuildings: [
        { id: 's3-sr1', x: 54, z: -46, width: 24, depth: 26, height: 118, facade: 'curtainGlass', archetype: 'setback', facing: -1, hasSpire: true },
        { id: 's3-sl1', x: -62, z: -48, width: 24, depth: 26, height: 122, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: 1, hasSpire: true },
      ],
      streetLightLocalZs: [-12, -88],
      treeLocalZs: [-12, -88],
    },
  ];

  return slots;
}
