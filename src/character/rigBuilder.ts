import * as THREE from 'three';
import type { CharacterTextureBank } from './textures';
import { DEFAULT_APPEARANCE, type BoneMap, type CharacterAppearance, type HumanoidBoneName } from './types';

export interface BuiltRunnerRig {
  rootGroup: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: BoneMap;
  eyelids: [THREE.Mesh, THREE.Mesh];
  backpackGroup: THREE.Group;
  hoverboardGroup: THREE.Group;
  shieldDome: THREE.Mesh;
  dispose: () => void;
}

interface LimbProfileStop {
  pos: THREE.Vector3;
  rx: number;
  rz: number;
  boneIndex: number;
  nextBoneIndex?: number;
  blend?: number; // 0 = 100% boneIndex, 1 = 100% nextBoneIndex
}

/**
 * Generates an organic multi-ring SkinnedMesh tube along anatomical stops in world space.
 * Guarantees watertight seams and smooth linear blend skinning across joints.
 */
function buildSkinnedTubeFromStops(
  stops: LimbProfileStop[],
  radialSegments = 18,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i < stops.length; i++) {
    const prev = stops[Math.max(0, i - 1)].pos;
    const next = stops[Math.min(stops.length - 1, i + 1)].pos;
    const dir = new THREE.Vector3().subVectors(next, prev);
    if (dir.lengthSq() < 1e-6) dir.set(0, -1, 0);
    dir.normalize();
    tangents.push(dir);
  }

  const refUp = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    const tangent = tangents[i];

    // Stable orthonormal frame along the limb
    const axisZ = refUp.clone();
    if (Math.abs(tangent.dot(axisZ)) > 0.92) {
      axisZ.set(1, 0, 0);
    }
    const axisX = new THREE.Vector3().crossVectors(axisZ, tangent).normalize();
    const orthoZ = new THREE.Vector3().crossVectors(tangent, axisX).normalize();

    const v = i / (stops.length - 1);
    const w1 = THREE.MathUtils.clamp(stop.blend ?? 0, 0, 1);
    const w0 = 1 - w1;
    const b0 = stop.boneIndex;
    const b1 = stop.nextBoneIndex ?? stop.boneIndex;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const localX = cosT * stop.rx;
      const localZ = sinT * stop.rz;

      const vx = stop.pos.x + axisX.x * localX + orthoZ.x * localZ;
      const vy = stop.pos.y + axisX.y * localX + orthoZ.y * localZ;
      const vz = stop.pos.z + axisX.z * localX + orthoZ.z * localZ;

      const nx = axisX.x * (cosT / Math.max(0.001, stop.rx)) + orthoZ.x * (sinT / Math.max(0.001, stop.rz));
      const ny = axisX.y * (cosT / Math.max(0.001, stop.rx)) + orthoZ.y * (sinT / Math.max(0.001, stop.rz));
      const nz = axisX.z * (cosT / Math.max(0.001, stop.rx)) + orthoZ.z * (sinT / Math.max(0.001, stop.rz));
      const nLen = Math.hypot(nx, ny, nz) || 1;

      positions.push(vx, vy, vz);
      normals.push(nx / nLen, ny / nLen, nz / nLen);
      uvs.push(u, 1 - v);

      skinIndices.push(b0, b1, 0, 0);
      skinWeights.push(w0, w1, 0, 0);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < stops.length - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an open-front cropped varsity jacket torso shell (wraps around back & sides, open at chest center).
 */
function buildOpenJacketTorsoGeometry(
  bSpine1: number,
  bSpine2: number,
  bHips: number,
): THREE.BufferGeometry {
  const rings = [
    { y: 1.43, rx: 0.165, rz: 0.118, b0: bSpine2, b1: bSpine2, blend: 0, openHalfAngle: 0.42 },
    { y: 1.36, rx: 0.184, rz: 0.132, b0: bSpine2, b1: bSpine2, blend: 0, openHalfAngle: 0.36 },
    { y: 1.27, rx: 0.172, rz: 0.125, b0: bSpine2, b1: bSpine1, blend: 0.35, openHalfAngle: 0.32 },
    { y: 1.18, rx: 0.156, rz: 0.114, b0: bSpine1, b1: bSpine1, blend: 0, openHalfAngle: 0.36 },
    { y: 1.11, rx: 0.152, rz: 0.112, b0: bSpine1, b1: bHips, blend: 0.2, openHalfAngle: 0.45 },
  ];

  const radialSegments = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    const v = i / (rings.length - 1);
    const startAngle = Math.PI / 2 + r.openHalfAngle;
    const endAngle = Math.PI * 2 + Math.PI / 2 - r.openHalfAngle;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = THREE.MathUtils.lerp(startAngle, endAngle, u);
      const x = Math.cos(theta) * r.rx;
      const z = Math.sin(theta) * r.rz;
      positions.push(x, r.y, z);
      uvs.push(u, 1 - v);
      skinIndices.push(r.b0, r.b1, 0, 0);
      skinWeights.push(1 - r.blend, r.blend, 0, 0);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds sculpted high-top sneaker mesh skinned cleanly to Foot + ToeBase.
 */
function buildSneakerGeometry(
  side: 1 | -1,
  footX: number,
  bFoot: number,
  bToe: number,
): THREE.BufferGeometry {
  const stops: LimbProfileStop[] = [
    // Ankle high-top collar
    { pos: new THREE.Vector3(footX, 0.16, -0.01), rx: 0.052, rz: 0.068, boneIndex: bFoot },
    { pos: new THREE.Vector3(footX, 0.105, 0.005), rx: 0.056, rz: 0.088, boneIndex: bFoot },
    // Mid-foot & heel counter
    { pos: new THREE.Vector3(footX, 0.055, 0.03), rx: 0.062, rz: 0.125, boneIndex: bFoot, nextBoneIndex: bToe, blend: 0.25 },
    // Glowing chunky outsole rim
    { pos: new THREE.Vector3(footX + side * 0.002, 0.024, 0.042), rx: 0.068, rz: 0.145, boneIndex: bFoot, nextBoneIndex: bToe, blend: 0.5 },
    { pos: new THREE.Vector3(footX + side * 0.002, 0.002, 0.044), rx: 0.066, rz: 0.142, boneIndex: bFoot, nextBoneIndex: bToe, blend: 0.55 },
  ];

  // Build sneaker horizontal profile with flat bottom
  const geo = buildSkinnedTubeFromStops(stops, 20);
  // Shift slightly forward so heel aligns at z=-0.075 and toe at z=+0.18
  geo.translate(0, 0, 0.01);
  return geo;
}

export function buildVelocityRunnerRig(
  textures: CharacterTextureBank,
  appearance: CharacterAppearance = DEFAULT_APPEARANCE,
): BuiltRunnerRig {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'VelocityRunnerCharacter';

  // 1. Create Clean Humanoid Skeleton Hierarchy (A-pose bind pose, facing +Z)
  const makeBone = (name: HumanoidBoneName, pos: [number, number, number], parent?: THREE.Bone) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(...pos);
    if (parent) parent.add(b);
    return b;
  };

  // World-aligned hierarchical offsets
  const Hips = makeBone('Hips', [0, 0.94, 0]);
  const Spine = makeBone('Spine', [0, 0.11, 0], Hips);       // world Y: 1.05
  const Spine1 = makeBone('Spine1', [0, 0.14, 0], Spine);    // world Y: 1.19
  const Spine2 = makeBone('Spine2', [0, 0.16, 0], Spine1);   // world Y: 1.35
  const Neck = makeBone('Neck', [0, 0.12, 0], Spine2);       // world Y: 1.47
  const Head = makeBone('Head', [0, 0.09, 0.01], Neck);      // world Y: 1.56

  const HairBun = makeBone('HairBun', [0, 0.18, -0.05], Head);
  const BraidLeft = makeBone('BraidLeft', [0.09, 0.04, -0.07], Head);
  const BraidRight = makeBone('BraidRight', [-0.09, 0.04, -0.07], Head);

  // Left Arm chain (+X side) in natural ~38deg athletic A-pose
  const LeftShoulder = makeBone('LeftShoulder', [0.06, 0.06, 0], Spine2);     // world [0.06, 1.41, 0]
  const LeftArm = makeBone('LeftArm', [0.11, -0.01, 0], LeftShoulder);        // world [0.17, 1.40, 0]
  const LeftForeArm = makeBone('LeftForeArm', [0.19, -0.15, 0.02], LeftArm);  // world [0.36, 1.25, 0.02]
  const LeftHand = makeBone('LeftHand', [0.17, -0.15, 0.03], LeftForeArm);    // world [0.53, 1.10, 0.05]

  // Right Arm chain (-X side)
  const RightShoulder = makeBone('RightShoulder', [-0.06, 0.06, 0], Spine2);
  const RightArm = makeBone('RightArm', [-0.11, -0.01, 0], RightShoulder);
  const RightForeArm = makeBone('RightForeArm', [-0.19, -0.15, 0.02], RightArm);
  const RightHand = makeBone('RightHand', [-0.17, -0.15, 0.03], RightForeArm);

  // Left Leg chain (+X side)
  const LeftUpLeg = makeBone('LeftUpLeg', [0.095, -0.04, 0], Hips);           // world [0.095, 0.90, 0]
  const LeftLeg = makeBone('LeftLeg', [0.005, -0.41, 0.01], LeftUpLeg);       // world [0.10, 0.49, 0.01]
  const LeftFoot = makeBone('LeftFoot', [0, -0.40, -0.02], LeftLeg);          // world [0.10, 0.09, -0.01]
  const LeftToeBase = makeBone('LeftToeBase', [0, -0.07, 0.11], LeftFoot);    // world [0.10, 0.02, 0.10]

  // Right Leg chain (-X side)
  const RightUpLeg = makeBone('RightUpLeg', [-0.095, -0.04, 0], Hips);
  const RightLeg = makeBone('RightLeg', [-0.005, -0.41, 0.01], RightUpLeg);
  const RightFoot = makeBone('RightFoot', [0, -0.40, -0.02], RightLeg);
  const RightToeBase = makeBone('RightToeBase', [0, -0.07, 0.11], RightFoot);

  const bones: BoneMap = {
    Hips,
    Spine,
    Spine1,
    Spine2,
    Neck,
    Head,
    HairBun,
    BraidLeft,
    BraidRight,
    LeftShoulder,
    LeftArm,
    LeftForeArm,
    LeftHand,
    RightShoulder,
    RightArm,
    RightForeArm,
    RightHand,
    LeftUpLeg,
    LeftLeg,
    LeftFoot,
    LeftToeBase,
    RightUpLeg,
    RightLeg,
    RightFoot,
    RightToeBase,
  };

  const boneList: THREE.Bone[] = Object.values(bones);
  const idx = (name: HumanoidBoneName) => boneList.indexOf(bones[name]);

  rootGroup.add(Hips);
  rootGroup.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);

  // Track geometries & materials for clean disposal
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 2. Materials Bank
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.skinMap,
      roughness: 0.56,
      metalness: 0.02,
    }),
  );

  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.faceMap,
      roughness: 0.5,
      metalness: 0.02,
    }),
  );

  const cropTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cropTopMap,
      emissiveMap: textures.cropTopEmissive,
      emissive: new THREE.Color(appearance.shoeAccent),
      emissiveIntensity: 1.6,
      roughness: 0.62,
      metalness: 0.08,
    }),
  );

  const jacketMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.jacketMap,
      emissiveMap: textures.jacketEmissive,
      emissive: new THREE.Color(appearance.accentGlow),
      emissiveIntensity: 1.4,
      roughness: 0.42,
      metalness: 0.14,
      sheen: 0.6,
      sheenColor: new THREE.Color(appearance.accentGlow),
      side: THREE.DoubleSide,
    }),
  );

  const jacketWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: appearance.jacketSecondary,
      roughness: 0.48,
      metalness: 0.08,
    }),
  );

  const jacketPurpleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: appearance.jacketPrimary,
      roughness: 0.42,
      metalness: 0.15,
    }),
  );

  const cargoMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cargoMap,
      emissiveMap: textures.cargoEmissive,
      emissive: new THREE.Color(appearance.accentGlow),
      emissiveIntensity: 1.5,
      roughness: 0.68,
      metalness: 0.08,
    }),
  );

  const sneakerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.sneakerMap,
      emissiveMap: textures.sneakerEmissive,
      emissive: new THREE.Color(appearance.shoeAccent),
      emissiveIntensity: 1.85,
      roughness: 0.36,
      metalness: 0.15,
      clearcoat: 0.5,
    }),
  );

  const gloveMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.gloveMap,
      emissiveMap: textures.gloveEmissive,
      emissive: new THREE.Color(appearance.shoeAccent),
      emissiveIntensity: 1.6,
      roughness: 0.5,
      metalness: 0.18,
    }),
  );

  const braidMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.braidMap,
      bumpMap: textures.braidBump,
      bumpScale: 0.025,
      roughness: 0.64,
      metalness: 0.08,
    }),
  );

  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f4b942',
      roughness: 0.18,
      metalness: 0.94,
    }),
  );

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#171923',
      roughness: 0.45,
      metalness: 0.35,
    }),
  );

  const neonVioletMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: appearance.shoeAccent,
      emissive: new THREE.Color(appearance.accentGlow),
      emissiveIntensity: 2.0,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  // 3. Skinned Body Core (Neck + Midriff Skin)
  const torsoSkinGeo = trackGeo(
    buildSkinnedTubeFromStops(
      [
        { pos: new THREE.Vector3(0, 1.51, 0.005), rx: 0.044, rz: 0.046, boneIndex: idx('Head'), nextBoneIndex: idx('Neck'), blend: 0.4 },
        { pos: new THREE.Vector3(0, 1.45, 0), rx: 0.048, rz: 0.048, boneIndex: idx('Neck'), nextBoneIndex: idx('Spine2'), blend: 0.45 },
        { pos: new THREE.Vector3(0, 1.38, 0), rx: 0.125, rz: 0.088, boneIndex: idx('Spine2') },
        { pos: new THREE.Vector3(0, 1.24, 0.01), rx: 0.145, rz: 0.102, boneIndex: idx('Spine2'), nextBoneIndex: idx('Spine1'), blend: 0.5 },
        { pos: new THREE.Vector3(0, 1.12, 0.005), rx: 0.108, rz: 0.082, boneIndex: idx('Spine1'), nextBoneIndex: idx('Spine'), blend: 0.5 },
        { pos: new THREE.Vector3(0, 1.02, 0), rx: 0.118, rz: 0.09, boneIndex: idx('Spine'), nextBoneIndex: idx('Hips'), blend: 0.55 },
        { pos: new THREE.Vector3(0, 0.95, 0), rx: 0.142, rz: 0.105, boneIndex: idx('Hips') },
      ],
      20,
    ),
  );
  const torsoSkinMesh = new THREE.SkinnedMesh(torsoSkinGeo, skinMat);
  torsoSkinMesh.castShadow = true;
  torsoSkinMesh.receiveShadow = true;
  torsoSkinMesh.bind(skeleton);
  rootGroup.add(torsoSkinMesh);

  // 4. Skinned Crop Top (over Spine1..Spine2 with glowing V centered on +Z)
  const cropTopGeo = trackGeo(
    buildSkinnedTubeFromStops(
      [
        { pos: new THREE.Vector3(0, 1.39, 0.008), rx: 0.132, rz: 0.094, boneIndex: idx('Spine2') },
        { pos: new THREE.Vector3(0, 1.30, 0.015), rx: 0.152, rz: 0.11, boneIndex: idx('Spine2'), nextBoneIndex: idx('Spine1'), blend: 0.25 },
        { pos: new THREE.Vector3(0, 1.22, 0.014), rx: 0.148, rz: 0.108, boneIndex: idx('Spine2'), nextBoneIndex: idx('Spine1'), blend: 0.65 },
        { pos: new THREE.Vector3(0, 1.155, 0.008), rx: 0.118, rz: 0.088, boneIndex: idx('Spine1') },
      ],
      22,
    ),
  );
  // Rotate UVs by +0.25 so U=0.5 (glowing V emblem) sits directly at +Z front chest!
  const cropUv = cropTopGeo.attributes.uv;
  for (let i = 0; i < cropUv.count; i++) {
    cropUv.setX(i, (cropUv.getX(i) + 0.25) % 1);
  }
  const cropTopMesh = new THREE.SkinnedMesh(cropTopGeo, cropTopMat);
  cropTopMesh.castShadow = true;
  cropTopMesh.bind(skeleton);
  rootGroup.add(cropTopMesh);

  // 5. Skinned Open-Front Varsity Jacket Torso + Sleeves
  const jacketTorsoGeo = trackGeo(buildOpenJacketTorsoGeometry(idx('Spine1'), idx('Spine2'), idx('Hips')));
  const jacketTorsoMesh = new THREE.SkinnedMesh(jacketTorsoGeo, jacketMat);
  jacketTorsoMesh.castShadow = true;
  jacketTorsoMesh.receiveShadow = true;
  jacketTorsoMesh.bind(skeleton);
  rootGroup.add(jacketTorsoMesh);

  // Jacket Sleeves (Left +X and Right -X)
  for (const side of [1, -1] as const) {
    const bShoulder = idx(side === 1 ? 'LeftShoulder' : 'RightShoulder');
    const bArm = idx(side === 1 ? 'LeftArm' : 'RightArm');
    const bFore = idx(side === 1 ? 'LeftForeArm' : 'RightForeArm');
    const bHand = idx(side === 1 ? 'LeftHand' : 'RightHand');

    // Upper sleeve (White shoulder cap) + Lower sleeve (Purple puffed sleeve + white cuff)
    const upperSleeveGeo = trackGeo(
      buildSkinnedTubeFromStops(
        [
          { pos: new THREE.Vector3(side * 0.135, 1.40, 0), rx: 0.068, rz: 0.072, boneIndex: bShoulder, nextBoneIndex: bArm, blend: 0.45 },
          { pos: new THREE.Vector3(side * 0.21, 1.37, 0.005), rx: 0.066, rz: 0.066, boneIndex: bArm },
          { pos: new THREE.Vector3(side * 0.285, 1.31, 0.012), rx: 0.062, rz: 0.062, boneIndex: bArm, nextBoneIndex: bFore, blend: 0.25 },
        ],
        16,
      ),
    );
    const upperSleeve = new THREE.SkinnedMesh(upperSleeveGeo, jacketWhiteMat);
    upperSleeve.castShadow = true;
    upperSleeve.bind(skeleton);
    rootGroup.add(upperSleeve);

    const lowerSleeveGeo = trackGeo(
      buildSkinnedTubeFromStops(
        [
          { pos: new THREE.Vector3(side * 0.285, 1.31, 0.012), rx: 0.063, rz: 0.063, boneIndex: bArm, nextBoneIndex: bFore, blend: 0.3 },
          { pos: new THREE.Vector3(side * 0.36, 1.25, 0.02), rx: 0.064, rz: 0.064, boneIndex: bArm, nextBoneIndex: bFore, blend: 0.65 },
          { pos: new THREE.Vector3(side * 0.445, 1.175, 0.035), rx: 0.062, rz: 0.062, boneIndex: bFore },
          { pos: new THREE.Vector3(side * 0.505, 1.12, 0.045), rx: 0.046, rz: 0.046, boneIndex: bFore, nextBoneIndex: bHand, blend: 0.35 },
        ],
        16,
      ),
    );
    const lowerSleeve = new THREE.SkinnedMesh(lowerSleeveGeo, jacketPurpleMat);
    lowerSleeve.castShadow = true;
    lowerSleeve.bind(skeleton);
    rootGroup.add(lowerSleeve);

    // White ribbed wrist cuff
    const cuffGeo = trackGeo(
      buildSkinnedTubeFromStops(
        [
          { pos: new THREE.Vector3(side * 0.495, 1.13, 0.043), rx: 0.052, rz: 0.052, boneIndex: bFore, nextBoneIndex: bHand, blend: 0.25 },
          { pos: new THREE.Vector3(side * 0.525, 1.103, 0.048), rx: 0.044, rz: 0.044, boneIndex: bFore, nextBoneIndex: bHand, blend: 0.6 },
        ],
        14,
      ),
    );
    const cuffMesh = new THREE.SkinnedMesh(cuffGeo, jacketWhiteMat);
    cuffMesh.castShadow = true;
    cuffMesh.bind(skeleton);
    rootGroup.add(cuffMesh);
  }

  // 6. Skinned Cargo Joggers (Pelvis + Both Legs with smooth hip & knee skinning)
  const pelvisGeo = trackGeo(
    buildSkinnedTubeFromStops(
      [
        { pos: new THREE.Vector3(0, 1.03, 0), rx: 0.132, rz: 0.098, boneIndex: idx('Hips'), nextBoneIndex: idx('Spine'), blend: 0.35 },
        { pos: new THREE.Vector3(0, 0.96, 0), rx: 0.156, rz: 0.114, boneIndex: idx('Hips') },
        { pos: new THREE.Vector3(0, 0.87, 0), rx: 0.164, rz: 0.118, boneIndex: idx('Hips') },
      ],
      20,
    ),
  );
  const pelvisMesh = new THREE.SkinnedMesh(pelvisGeo, cargoMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvisMesh.bind(skeleton);
  rootGroup.add(pelvisMesh);

  for (const side of [1, -1] as const) {
    const bUp = idx(side === 1 ? 'LeftUpLeg' : 'RightUpLeg');
    const bKnee = idx(side === 1 ? 'LeftLeg' : 'RightLeg');
    const bFoot = idx(side === 1 ? 'LeftFoot' : 'RightFoot');
    const bToe = idx(side === 1 ? 'LeftToeBase' : 'RightToeBase');
    const bHips = idx('Hips');

    const legGeo = trackGeo(
      buildSkinnedTubeFromStops(
        [
          { pos: new THREE.Vector3(side * 0.092, 0.91, 0), rx: 0.096, rz: 0.102, boneIndex: bHips, nextBoneIndex: bUp, blend: 0.55 },
          { pos: new THREE.Vector3(side * 0.096, 0.78, 0.005), rx: 0.098, rz: 0.104, boneIndex: bUp },
          { pos: new THREE.Vector3(side * 0.098, 0.62, 0.01), rx: 0.092, rz: 0.098, boneIndex: bUp, nextBoneIndex: bKnee, blend: 0.25 },
          { pos: new THREE.Vector3(side * 0.10, 0.49, 0.01), rx: 0.078, rz: 0.082, boneIndex: bUp, nextBoneIndex: bKnee, blend: 0.55 },
          { pos: new THREE.Vector3(side * 0.10, 0.34, 0), rx: 0.084, rz: 0.088, boneIndex: bKnee },
          { pos: new THREE.Vector3(side * 0.10, 0.20, -0.008), rx: 0.056, rz: 0.058, boneIndex: bKnee, nextBoneIndex: bFoot, blend: 0.3 },
          { pos: new THREE.Vector3(side * 0.10, 0.15, -0.01), rx: 0.046, rz: 0.048, boneIndex: bKnee, nextBoneIndex: bFoot, blend: 0.55 },
        ],
        18,
      ),
    );
    const legMesh = new THREE.SkinnedMesh(legGeo, cargoMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    legMesh.bind(skeleton);
    rootGroup.add(legMesh);

    // Sculpted 3D Thigh Cargo Pocket + Glowing Neon Strap attached to UpLeg bone
    const pocketGroup = new THREE.Group();
    const pocketBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.16, 0.12)), darkTrimMat);
    pocketBox.position.set(side * 0.092, -0.18, 0.01);
    pocketBox.castShadow = true;
    const pocketStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.14, 0.022)), neonVioletMat);
    pocketStrip.position.set(side * 0.115, -0.18, 0.01);
    pocketGroup.add(pocketBox, pocketStrip);
    (side === 1 ? LeftUpLeg : RightUpLeg).add(pocketGroup);

    // 7. Skinned High-Top Runner Sneaker
    const shoeGeo = trackGeo(buildSneakerGeometry(side, side * 0.10, bFoot, bToe));
    const shoeMesh = new THREE.SkinnedMesh(shoeGeo, sneakerMat);
    shoeMesh.castShadow = true;
    shoeMesh.receiveShadow = true;
    shoeMesh.bind(skeleton);
    rootGroup.add(shoeMesh);

    // Extra sneaker toe cap + glowing violet sole rim + tongue badge attached cleanly to Foot bone
    const footBone = side === 1 ? LeftFoot : RightFoot;
    const toeCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.108, 0.055, 0.155)), sneakerMat);
    toeCap.position.set(0, -0.042, 0.085);
    toeCap.castShadow = true;

    const soleGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.118, 0.032, 0.255)), neonVioletMat);
    soleGlow.position.set(0, -0.072, 0.048);

    const tongue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.085, 0.03)), sneakerMat);
    tongue.position.set(0, 0.025, 0.068);
    tongue.rotation.x = -0.35;

    footBone.add(toeCap, soleGlow, tongue);
  }

  // 8. Waistband, Choker, Jacket Hood & Hanging Utility Straps
  const waistband = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.024, 10, 24)), darkTrimMat);
  waistband.rotation.x = Math.PI / 2;
  waistband.scale.set(1.02, 0.78, 1);
  waistband.position.set(0, 0.08, 0);
  Hips.add(waistband);

  for (const side of [1, -1] as const) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.24, 0.012)), darkTrimMat);
    strap.position.set(side * 0.148, -0.04, 0.05);
    strap.rotation.z = side * 0.18;
    const strapTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.035, 0.015)), neonVioletMat);
    strapTip.position.set(0, -0.11, 0);
    strap.add(strapTip);
    Hips.add(strap);
  }

  // Jacket hood resting behind Neck/Spine2 + collar trim
  const hoodCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.128, 0.038, 10, 20, Math.PI * 1.4)), jacketPurpleMat);
  hoodCollar.rotation.x = Math.PI / 2 + 0.35;
  hoodCollar.rotation.z = -Math.PI * 0.2;
  hoodCollar.position.set(0, 0.085, -0.055);
  Spine2.add(hoodCollar);

  // Dark choker around neck
  const choker = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.05, 0.024, 16)), darkTrimMat);
  choker.position.set(0, 0.015, 0);
  Neck.add(choker);

  // 9. Fingerless Tactical Gloves + Sculpted Fingers (attached to LeftHand & RightHand)
  for (const side of [1, -1] as const) {
    const handBone = side === 1 ? LeftHand : RightHand;
    const handGroup = new THREE.Group();
    // Align hand along forearm direction in A-pose
    handGroup.rotation.z = side * -0.68;

    const palmGlove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.095, 0.072)), gloveMat);
    palmGlove.position.set(0, -0.045, 0);
    palmGlove.castShadow = true;

    // 4 sculpted skin fingers extending from fingerless glove
    for (let f = 0; f < 4; f++) {
      const fz = (f - 1.5) * 0.017;
      const finger = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0072, 0.042, 4, 8)), skinMat);
      finger.position.set(0, -0.112, fz);
      handGroup.add(finger);
    }

    // Thumb
    const thumb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0085, 0.038, 4, 8)), skinMat);
    thumb.position.set(-side * 0.015, -0.055, 0.048);
    thumb.rotation.x = 0.55;

    handGroup.add(palmGlove, thumb);
    handBone.add(handGroup);
  }

  // 10. Sculpted Head, 3D Eyes, Ears, Gold Hoop Earrings, and Hair Braids
  const headCenterY = 0.075;
  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.112, 28, 24)), faceMat);
  headMesh.position.set(0, headCenterY, 0);
  headMesh.scale.set(0.94, 1.08, 0.98);
  // Rotate sphere so U=0.5 (front face center) aligns directly with +Z!
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  Head.add(headMesh);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.015, 0.034, 8)), skinMat);
  nose.position.set(0, headCenterY - 0.012, 0.112);
  nose.rotation.x = Math.PI * 0.36;
  Head.add(nose);

  // Expressive 3D Eyes (sclera, amber-hazel iris, pupil, catchlight, curved eyelash, blink eyelid)
  const scleraMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.15 }));
  const irisMat = trackMat(new THREE.MeshStandardMaterial({ color: appearance.eyeColor, roughness: 0.12, metalness: 0.1 }));
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: '#09090b' }));
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const lashMat = trackMat(new THREE.MeshStandardMaterial({ color: '#110a08', roughness: 0.5 }));

  const eyelids: THREE.Mesh[] = [];
  for (const side of [1, -1] as const) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.038, headCenterY + 0.014, 0.095);
    eyeGroup.rotation.y = side * 0.22;

    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.021, 14, 12)), scleraMat);
    sclera.scale.set(1.08, 0.92, 0.55);

    const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0125, 12, 10)), irisMat);
    iris.position.set(0, 0, 0.008);
    iris.scale.set(1, 1, 0.48);

    const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0068, 10, 8)), pupilMat);
    pupil.position.set(0, 0, 0.012);
    pupil.scale.set(1, 1, 0.45);

    const catchlight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0028, 6, 6)), catchlightMat);
    catchlight.position.set(0.004, 0.005, 0.014);

    // Winged upper lash arc
    const lash = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.022, 0.0036, 6, 14, Math.PI * 0.85)), lashMat);
    lash.position.set(0, 0.003, 0.004);
    lash.rotation.z = Math.PI * 0.08;

    // Blinking upper eyelid (scaled dynamically in useFrame)
    const eyelid = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      skinMat,
    );
    eyelid.scale.set(1.12, 0.02, 0.65);
    eyelid.position.set(0, 0.008, 0.001);
    eyelids.push(eyelid);

    eyeGroup.add(sclera, iris, pupil, catchlight, lash, eyelid);
    Head.add(eyeGroup);

    // Sculpted Ear + Signature Gold Hoop Earring
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 8)), skinMat);
    ear.position.set(side * 0.104, headCenterY - 0.005, -0.005);
    ear.scale.set(0.45, 0.95, 0.65);
    Head.add(ear);

    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.032, 0.0038, 8, 20)), goldMat);
    hoop.position.set(side * 0.108, headCenterY - 0.044, -0.004);
    hoop.rotation.y = Math.PI / 2;
    Head.add(hoop);
  }

  // Optional Cyber Visor (for Zuri "Apex" persona)
  if (appearance.hasVisor) {
    const visorMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#06b6d4',
        emissive: new THREE.Color('#0891b2'),
        emissiveIntensity: 0.75,
        roughness: 0.1,
        metalness: 0.35,
        transparent: true,
        opacity: 0.72,
        clearcoat: 1,
      }),
    );
    const visor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.114, 0.114, 0.046, 20, 1, true, -0.95, 1.9)), visorMat);
    visor.position.set(0, headCenterY + 0.015, 0.006);
    Head.add(visor);
  }

  // Cornrow Braided Scalp Cap
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.118, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    braidMat,
  );
  hairCap.position.set(0, headCenterY + 0.008, -0.008);
  hairCap.rotation.x = -0.22;
  hairCap.scale.set(0.96, 1.08, 1.02);
  hairCap.castShadow = true;
  Head.add(hairCap);

  // Gold Metallic Hair Cuff Ring at crown
  const hairCuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.052, 0.038, 18)), goldMat);
  hairCuff.position.set(0, headCenterY + 0.115, -0.045);
  hairCuff.rotation.x = -0.28;
  Head.add(hairCuff);

  // Voluminous High Braided Bun (10 intertwined curved braided tubes on HairBun bone!)
  const bunCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 14, 12)), braidMat);
  bunCore.scale.set(1.08, 1.02, 1.08);
  bunCore.castShadow = true;
  HairBun.add(bunCore);

  for (let b = 0; b < 10; b++) {
    const angle = (b / 10) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 0.035, -0.045, Math.sin(angle) * 0.035),
      new THREE.Vector3(Math.cos(angle + 0.4) * 0.105, 0.015, Math.sin(angle + 0.4) * 0.105),
      new THREE.Vector3(Math.cos(angle + 0.9) * 0.085, 0.085, Math.sin(angle + 0.9) * 0.085),
      new THREE.Vector3(Math.cos(angle + 1.3) * 0.025, 0.055, Math.sin(angle + 1.3) * 0.025),
    ]);
    const braidLoop = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 14, 0.018, 7, false)), braidMat);
    braidLoop.castShadow = true;
    HairBun.add(braidLoop);
  }

  // Dynamic Trailing Side Braids on BraidLeft & BraidRight bones
  for (const side of [1, -1] as const) {
    const braidBone = side === 1 ? BraidLeft : BraidRight;
    for (let k = 0; k < 3; k++) {
      const spreadX = side * (0.015 + k * 0.018);
      const spreadZ = -0.01 - k * 0.022;
      const len = 0.22 + (k % 2) * 0.05;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(spreadX * 1.4, -len * 0.4, spreadZ * 1.2),
        new THREE.Vector3(spreadX * 2.1, -len, spreadZ * 1.8),
      ]);
      const lockMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 10, 0.013, 6, false)), braidMat);
      lockMesh.castShadow = true;

      // Tiny gold bead cuff near tip
      const bead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 8)), goldMat);
      bead.position.set(spreadX * 2.0, -len * 0.92, spreadZ * 1.72);
      braidBone.add(lockMesh, bead);
    }
  }

  // 11. Optional Modular Tech Velocity Backpack (mounted to Spine2)
  const backpackGroup = new THREE.Group();
  backpackGroup.name = 'VelocityBackpack';
  backpackGroup.position.set(0, -0.02, -0.155);
  backpackGroup.visible = false;

  const packShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.31, 0.11)), darkTrimMat);
  packShell.castShadow = true;
  const packStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.23, 0.02)), neonVioletMat);
  packStrip.position.set(0, 0.01, -0.052);
  const packCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.19, 0.025)), darkTrimMat);
  packCore.position.set(0, 0.01, -0.055);
  backpackGroup.add(packShell, packStrip, packCore);
  Spine2.add(backpackGroup);

  // 12. Aero Hoverboard Deck (visible during Hoverboard power-up)
  const hoverboardGroup = new THREE.Group();
  hoverboardGroup.name = 'VelocityHoverboard';
  hoverboardGroup.visible = false;
  hoverboardGroup.position.set(0, 0.09, 0);

  const deckBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.05, 0.96)), darkTrimMat);
  deckBody.castShadow = true;
  const deckRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.39, 0.028, 0.9)), neonVioletMat);
  deckRim.position.set(0, -0.012, 0);
  const deckThruster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 14)), neonVioletMat);
  deckThruster.position.set(0, -0.03, -0.28);
  hoverboardGroup.add(deckBody, deckRim, deckThruster);
  rootGroup.add(hoverboardGroup);

  // 13. Kinetic Shield Dome (visible during Shield power-up)
  const shieldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const shieldDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.06, 24, 18)), shieldMat);
  shieldDome.position.set(0, 0.96, 0);
  shieldDome.visible = false;
  rootGroup.add(shieldDome);

  return {
    rootGroup,
    skeleton,
    bones,
    eyelids: [eyelids[0], eyelids[1]],
    backpackGroup,
    hoverboardGroup,
    shieldDome,
    dispose: () => {
      skeleton.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
