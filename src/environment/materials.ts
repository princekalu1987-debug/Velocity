import * as THREE from 'three';
import {
  createAsphaltRoadTextures,
  createBallastTexture,
  createBuildingFacadeTextures,
  createSidewalkPaverTextures,
  FacadeStyle,
} from './textures';

export interface EnvironmentMaterialBank {
  asphaltRoad: THREE.MeshStandardMaterial;
  crossStreetAsphalt: THREE.MeshStandardMaterial;
  concreteCurb: THREE.MeshStandardMaterial;
  sidewalkPaver: THREE.MeshStandardMaterial;
  urbanGround: THREE.MeshStandardMaterial;
  viaductConcrete: THREE.MeshStandardMaterial;
  weatheredSteel: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  railBallast: THREE.MeshStandardMaterial;
  sleeperConcrete: THREE.MeshStandardMaterial;
  chromeTrim: THREE.MeshStandardMaterial;
  darkPoleMetal: THREE.MeshStandardMaterial;
  planterStone: THREE.MeshStandardMaterial;
  soilDark: THREE.MeshStandardMaterial;
  treeBark: THREE.MeshStandardMaterial;
  foliageLeaf: THREE.MeshStandardMaterial;
  facades: Record<FacadeStyle, THREE.MeshStandardMaterial>;
  buildingConcreteLight: THREE.MeshStandardMaterial;
  buildingConcreteDark: THREE.MeshStandardMaterial;
  balconyGlass: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createEnvironmentMaterialBank(maxAnisotropy = 16): EnvironmentMaterialBank {
  const roadTex = createAsphaltRoadTextures(maxAnisotropy);
  const sidewalkTex = createSidewalkPaverTextures(maxAnisotropy);
  const ballastTex = createBallastTexture(maxAnisotropy);

  const facadeGlassTex = createBuildingFacadeTextures('curtainGlass', 101, maxAnisotropy);
  const facadePrecastTex = createBuildingFacadeTextures('precastGrid', 202, maxAnisotropy);
  const facadeLimestoneTex = createBuildingFacadeTextures('limestoneBronze', 303, maxAnisotropy);
  const facadeExoTex = createBuildingFacadeTextures('darkExoFrame', 404, maxAnisotropy);

  const asphaltRoad = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    bumpMap: roadTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.88,
    metalness: 0.06,
  });

  const crossStreetAsphalt = new THREE.MeshStandardMaterial({
    color: '#252932',
    roughness: 0.84,
    metalness: 0.05,
  });

  const concreteCurb = new THREE.MeshStandardMaterial({
    color: '#9ea5ae',
    roughness: 0.85,
    metalness: 0.04,
  });

  const sidewalkPaver = new THREE.MeshStandardMaterial({
    map: sidewalkTex.map,
    roughnessMap: sidewalkTex.roughnessMap,
    bumpMap: sidewalkTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.9,
    metalness: 0.03,
  });

  const urbanGround = new THREE.MeshStandardMaterial({
    color: '#343942',
    roughness: 0.94,
    metalness: 0.02,
  });

  const viaductConcrete = new THREE.MeshStandardMaterial({
    color: '#8f96a0',
    roughness: 0.86,
    metalness: 0.06,
  });

  const weatheredSteel = new THREE.MeshStandardMaterial({
    color: '#363f4a',
    roughness: 0.44,
    metalness: 0.78,
  });

  const railSteel = new THREE.MeshStandardMaterial({
    color: '#c4ccd4',
    roughness: 0.22,
    metalness: 0.92,
  });

  const railBallast = new THREE.MeshStandardMaterial({
    map: ballastTex,
    roughness: 0.95,
    metalness: 0.02,
  });

  const sleeperConcrete = new THREE.MeshStandardMaterial({
    color: '#6e747c',
    roughness: 0.9,
    metalness: 0.04,
  });

  const chromeTrim = new THREE.MeshStandardMaterial({
    color: '#dce2e8',
    roughness: 0.18,
    metalness: 0.94,
  });

  const darkPoleMetal = new THREE.MeshStandardMaterial({
    color: '#232933',
    roughness: 0.36,
    metalness: 0.82,
  });

  const planterStone = new THREE.MeshStandardMaterial({
    color: '#7c828a',
    roughness: 0.88,
    metalness: 0.03,
  });

  const soilDark = new THREE.MeshStandardMaterial({
    color: '#2e241d',
    roughness: 0.96,
    metalness: 0.0,
  });

  const treeBark = new THREE.MeshStandardMaterial({
    color: '#4e3c2f',
    roughness: 0.94,
    metalness: 0.0,
  });

  const foliageLeaf = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.78,
    metalness: 0.02,
  });

  const makeFacadeMat = (
    tex: ReturnType<typeof createBuildingFacadeTextures>,
    metalness: number,
    emissiveIntensity: number,
  ) =>
    new THREE.MeshStandardMaterial({
      map: tex.map,
      roughnessMap: tex.roughnessMap,
      emissiveMap: tex.emissiveMap,
      emissive: new THREE.Color('#fff2d6'),
      emissiveIntensity,
      roughness: 0.85,
      metalness,
      envMapIntensity: 1.35,
    });

  const facades: Record<FacadeStyle, THREE.MeshStandardMaterial> = {
    curtainGlass: makeFacadeMat(facadeGlassTex, 0.55, 0.52),
    precastGrid: makeFacadeMat(facadePrecastTex, 0.18, 0.48),
    limestoneBronze: makeFacadeMat(facadeLimestoneTex, 0.24, 0.55),
    darkExoFrame: makeFacadeMat(facadeExoTex, 0.62, 0.65),
  };

  const buildingConcreteLight = new THREE.MeshStandardMaterial({
    color: '#aeb5be',
    roughness: 0.82,
    metalness: 0.08,
  });

  const buildingConcreteDark = new THREE.MeshStandardMaterial({
    color: '#2c333d',
    roughness: 0.62,
    metalness: 0.35,
  });

  const balconyGlass = new THREE.MeshPhysicalMaterial({
    color: '#769cb8',
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    depthWrite: false,
  });

  const allMaterials: THREE.Material[] = [
    asphaltRoad,
    crossStreetAsphalt,
    concreteCurb,
    sidewalkPaver,
    urbanGround,
    viaductConcrete,
    weatheredSteel,
    railSteel,
    railBallast,
    sleeperConcrete,
    chromeTrim,
    darkPoleMetal,
    planterStone,
    soilDark,
    treeBark,
    foliageLeaf,
    buildingConcreteLight,
    buildingConcreteDark,
    balconyGlass,
    ...Object.values(facades),
  ];

  const allTextures: THREE.Texture[] = [
    roadTex.map,
    roadTex.roughnessMap,
    roadTex.bumpMap,
    sidewalkTex.map,
    sidewalkTex.roughnessMap,
    sidewalkTex.bumpMap,
    ballastTex,
    facadeGlassTex.map,
    facadeGlassTex.roughnessMap,
    facadeGlassTex.emissiveMap,
    facadePrecastTex.map,
    facadePrecastTex.roughnessMap,
    facadePrecastTex.emissiveMap,
    facadeLimestoneTex.map,
    facadeLimestoneTex.roughnessMap,
    facadeLimestoneTex.emissiveMap,
    facadeExoTex.map,
    facadeExoTex.roughnessMap,
    facadeExoTex.emissiveMap,
  ];

  return {
    asphaltRoad,
    crossStreetAsphalt,
    concreteCurb,
    sidewalkPaver,
    urbanGround,
    viaductConcrete,
    weatheredSteel,
    railSteel,
    railBallast,
    sleeperConcrete,
    chromeTrim,
    darkPoleMetal,
    planterStone,
    soilDark,
    treeBark,
    foliageLeaf,
    facades,
    buildingConcreteLight,
    buildingConcreteDark,
    balconyGlass,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
