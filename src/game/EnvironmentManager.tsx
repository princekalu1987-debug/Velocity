import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArchitecturalTower } from '../environment/Buildings';
import { ROAD_CONFIG, VIADUCT_CONFIG } from '../environment/constants';
import { createEnvironmentMaterialBank, type EnvironmentMaterialBank } from '../environment/materials';
import { StationaryTrain } from '../environment/RailwaySystem';
import { createHighwaySignTexture } from '../environment/textures';
import {
  CITY_CHUNK_LENGTH,
  CITY_CHUNK_SLOTS,
  createCityChunkBlueprints,
  type CityChunkBlueprint,
} from './ProceduralWorldGenerator';

interface EnvironmentManagerProps {
  enableShadows: boolean;
  playerZRef: React.MutableRefObject<number>;
}

const FOG_COLOR = '#bdd0e4';
const VIADUCT_LOCAL_PIERS = [-15, -45, -75, -95];

function makeTiledPlaneGeometry(width: number, length: number, tileRepeatY: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, length);
  const uv = geo.attributes.uv;
  // Road texture defaults to repeatY = 14 across 378m; scale V so chunk boundaries align on exact tile borders
  const scaleV = tileRepeatY / 14;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, uv.getY(i) * scaleV);
  }
  uv.needsUpdate = true;
  return geo;
}

function CityChunkSlot({
  blueprint,
  materials,
  signTexture,
  roadGeo,
  sleeperGeo,
  tunnelLightGeo,
  tunnelLightMat,
}: {
  blueprint: CityChunkBlueprint;
  materials: EnvironmentMaterialBank;
  signTexture: THREE.CanvasTexture;
  roadGeo: THREE.PlaneGeometry;
  sleeperGeo: THREE.BoxGeometry;
  tunnelLightGeo: THREE.BoxGeometry;
  tunnelLightMat: THREE.MeshBasicMaterial;
}) {
  const sleepersRef = useRef<THREE.InstancedMesh>(null);
  const halfRoad = ROAD_CONFIG.asphaltWidth / 2;
  const curbOffset = halfRoad + ROAD_CONFIG.curbWidth / 2;
  const sidewalkOffset = halfRoad + ROAD_CONFIG.curbWidth + ROAD_CONFIG.sidewalkWidth / 2;

  const blockSegments = useMemo(() => {
    if (!blueprint.hasCrossStreet) {
      return [{ centerZ: -CITY_CHUNK_LENGTH / 2, length: CITY_CHUNK_LENGTH }];
    }
    const halfCross = ROAD_CONFIG.crossStreetWidth / 2;
    const z1End = blueprint.crossStreetLocalZ + halfCross;
    const z2Start = blueprint.crossStreetLocalZ - halfCross;
    return [
      { centerZ: z1End / 2, length: -z1End },
      { centerZ: (z2Start - CITY_CHUNK_LENGTH) / 2, length: CITY_CHUNK_LENGTH + z2Start },
    ];
  }, [blueprint]);

  const sleeperTransforms = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let z = -1; z >= -CITY_CHUNK_LENGTH + 1; z -= 1.0) {
      for (const tx of VIADUCT_CONFIG.trackOffsetsX) {
        pts.push([VIADUCT_CONFIG.centerX + tx, VIADUCT_CONFIG.deckY + 0.18, z]);
      }
    }
    return pts;
  }, []);

  useEffect(() => {
    if (!sleepersRef.current) return;
    const dummy = new THREE.Object3D();
    sleeperTransforms.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleepersRef.current!.setMatrixAt(i, dummy.matrix);
    });
    sleepersRef.current.instanceMatrix.needsUpdate = true;
    sleepersRef.current.computeBoundingSphere();
  }, [sleeperTransforms]);

  return (
    <group>
      {/* Main 3-lane asphalt strip (0 to -100) */}
      <mesh
        position={[0, 0, -CITY_CHUNK_LENGTH / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={roadGeo}
        material={materials.asphaltRoad}
        receiveShadow
      />

      {/* Cross-street intersection & zebra crosswalks */}
      {blueprint.hasCrossStreet && (
        <group position={[0, 0, blueprint.crossStreetLocalZ]}>
          <mesh
            position={[0, 0.008, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.crossStreetAsphalt}
            receiveShadow
          >
            <planeGeometry args={[180, ROAD_CONFIG.crossStreetWidth]} />
          </mesh>
          {[-ROAD_CONFIG.crossStreetWidth / 2 - 1.6, ROAD_CONFIG.crossStreetWidth / 2 + 1.6].map((zOff, zi) =>
            [-5.6, -4.48, -3.36, -2.24, -1.12, 0, 1.12, 2.24, 3.36, 4.48, 5.6].map((xPos, xi) => (
              <mesh key={`cw-${zi}-${xi}`} position={[xPos, 0.016, zOff]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.52, 2.4]} />
                <meshStandardMaterial color="#ebeff4" roughness={0.62} />
              </mesh>
            )),
          )}
          {/* Parked cars cleanly tucked on cross-street bays outside running lanes */}
          <group position={[-11.8, 0.01, -4.2]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0.65, 0]} castShadow>
              <boxGeometry args={[1.85, 0.72, 4.4]} />
              <meshPhysicalMaterial color="#1e3a5f" roughness={0.22} metalness={0.65} clearcoat={0.9} />
            </mesh>
            <mesh position={[0, 1.18, -0.2]} material={materials.balconyGlass}>
              <boxGeometry args={[1.6, 0.52, 2.2]} />
            </mesh>
          </group>
          <group position={[12.8, 0.01, 4.2]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh position={[0, 0.7, 0]} castShadow>
              <boxGeometry args={[1.92, 0.85, 4.5]} />
              <meshPhysicalMaterial color="#cbd5e1" roughness={0.22} metalness={0.65} clearcoat={0.9} />
            </mesh>
            <mesh position={[0, 1.28, -0.2]} material={materials.balconyGlass}>
              <boxGeometry args={[1.66, 0.58, 2.5]} />
            </mesh>
          </group>
        </group>
      )}

      {/* Segmented Curbs, Sidewalks & Building Plinths */}
      {blockSegments.map((seg, idx) => (
        <group key={`seg-${idx}`}>
          <mesh position={[-curbOffset, 0.1, seg.centerZ]} material={materials.concreteCurb} receiveShadow>
            <boxGeometry args={[ROAD_CONFIG.curbWidth, ROAD_CONFIG.curbHeight, seg.length]} />
          </mesh>
          <mesh position={[curbOffset, 0.1, seg.centerZ]} material={materials.concreteCurb} receiveShadow>
            <boxGeometry args={[ROAD_CONFIG.curbWidth, ROAD_CONFIG.curbHeight, seg.length]} />
          </mesh>
          <mesh position={[-sidewalkOffset, 0.09, seg.centerZ]} material={materials.sidewalkPaver} receiveShadow>
            <boxGeometry args={[ROAD_CONFIG.sidewalkWidth, ROAD_CONFIG.curbHeight - 0.02, seg.length]} />
          </mesh>
          <mesh position={[sidewalkOffset, 0.09, seg.centerZ]} material={materials.sidewalkPaver} receiveShadow>
            <boxGeometry args={[ROAD_CONFIG.sidewalkWidth, ROAD_CONFIG.curbHeight - 0.02, seg.length]} />
          </mesh>
          <mesh position={[-38, 0.09, seg.centerZ]} material={materials.concreteCurb} receiveShadow>
            <boxGeometry args={[48, 0.18, seg.length]} />
          </mesh>
          <mesh position={[38, 0.09, seg.centerZ]} material={materials.concreteCurb} receiveShadow>
            <boxGeometry args={[48, 0.18, seg.length]} />
          </mesh>
        </group>
      ))}

      {/* Reflective Lane Studs */}
      {[-8, -18, -28, -38, -68, -78, -88, -96].map((sz, i) => (
        <group key={`stud-${i}`}>
          <mesh position={[-2.0, 0.015, sz]} material={materials.chromeTrim}>
            <boxGeometry args={[0.14, 0.024, 0.22]} />
          </mesh>
          <mesh position={[2.0, 0.015, sz]} material={materials.chromeTrim}>
            <boxGeometry args={[0.14, 0.024, 0.22]} />
          </mesh>
        </group>
      ))}

      {/* Streetlights & Roadside Guard Rails */}
      {blueprint.streetLightLocalZs.map((lz, i) => (
        <group key={`sl-${i}`}>
          {([-1, 1] as const).map((side) => (
            <group key={`sl-side-${side}`} position={[side * 8.1, 0.2, lz]}>
              <mesh position={[0, 3.6, 0]} material={materials.darkPoleMetal}>
                <cylinderGeometry args={[0.09, 0.14, 7.2, 8]} />
              </mesh>
              <mesh position={[-side * 1.1, 7.1, 0]} material={materials.darkPoleMetal}>
                <boxGeometry args={[2.3, 0.12, 0.12]} />
              </mesh>
              <mesh position={[-side * 2.1, 7.14, 0]}>
                <boxGeometry args={[0.72, 0.08, 0.28]} />
                <meshBasicMaterial color="#fff3d6" />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Avenue Planters & Trees */}
      {blueprint.treeLocalZs.map((tz, i) => (
        <group key={`tree-${i}`}>
          {([-10.4, 10.2] as const).map((tx, ti) => (
            <group key={`tp-${ti}`} position={[tx, 0.2, tz]}>
              <mesh position={[0, 0.21, 0]} material={materials.planterStone}>
                <boxGeometry args={[2.0, 0.42, 2.0]} />
              </mesh>
              <mesh position={[0, 1.9, 0]} material={materials.treeBark}>
                <cylinderGeometry args={[0.14, 0.22, 3.0, 7]} />
              </mesh>
              <mesh position={[0, 4.2, 0]}>
                <dodecahedronGeometry args={[1.45, 0]} />
                <meshStandardMaterial color={ti === 0 ? '#2d5a36' : '#366840'} roughness={0.82} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Continuous Left Elevated Metro Viaduct */}
      <group position={[0, 0, -CITY_CHUNK_LENGTH / 2]}>
        <mesh position={[VIADUCT_CONFIG.centerX, VIADUCT_CONFIG.deckY - 0.55, 0]} material={materials.viaductConcrete} receiveShadow>
          <boxGeometry args={[VIADUCT_CONFIG.deckWidth, 1.1, CITY_CHUNK_LENGTH]} />
        </mesh>
        <mesh position={[VIADUCT_CONFIG.centerX, VIADUCT_CONFIG.deckY - 1.35, 0]} material={materials.viaductConcrete}>
          <boxGeometry args={[3.4, 0.75, CITY_CHUNK_LENGTH]} />
        </mesh>
        <mesh position={[VIADUCT_CONFIG.centerX, VIADUCT_CONFIG.deckY + 0.08, 0]} material={materials.railBallast}>
          <boxGeometry args={[VIADUCT_CONFIG.deckWidth - 1.1, 0.16, CITY_CHUNK_LENGTH]} />
        </mesh>
        {VIADUCT_CONFIG.trackOffsetsX.map((tx) =>
          [-0.72, 0.72].map((rx, ri) => (
            <mesh
              key={`rail-${tx}-${ri}`}
              position={[VIADUCT_CONFIG.centerX + tx + rx, VIADUCT_CONFIG.deckY + 0.3, 0]}
              material={materials.railSteel}
            >
              <boxGeometry args={[0.1, 0.14, CITY_CHUNK_LENGTH]} />
            </mesh>
          )),
        )}
      </group>
      <instancedMesh ref={sleepersRef} args={[sleeperGeo, materials.sleeperConcrete, sleeperTransforms.length]} />
      {VIADUCT_LOCAL_PIERS.map((pz) => (
        <group key={`vp-${pz}`} position={[VIADUCT_CONFIG.centerX, 0, pz]}>
          <mesh position={[0, 2.65, 0]} material={materials.viaductConcrete} castShadow>
            <boxGeometry args={[1.65, 5.3, 1.9]} />
          </mesh>
          <mesh position={[0, VIADUCT_CONFIG.deckY - 1.45, 0]} material={materials.viaductConcrete}>
            <boxGeometry args={[5.8, 0.9, 1.8]} />
          </mesh>
        </group>
      ))}

      {/* Landmark Feature per Slot */}
      {blueprint.landmark === 'viaductTrain' && (
        <StationaryTrain
          carCount={3}
          position={[VIADUCT_CONFIG.centerX + VIADUCT_CONFIG.trackOffsetsX[1], VIADUCT_CONFIG.deckY + 0.37, -30]}
          materials={materials}
          accentColor="#7c3aed"
        />
      )}

      {blueprint.landmark === 'crossingBridge' && (
        <group position={[0, 0, -28]}>
          {[-1, 1].map((side) => (
            <mesh key={`bp-${side}`} position={[side * 13.8, 4.4, 0]} material={materials.viaductConcrete} castShadow>
              <boxGeometry args={[2.1, 8.8, 6.8]} />
            </mesh>
          ))}
          <mesh position={[0, 9.0, 0]} material={materials.viaductConcrete} castShadow>
            <boxGeometry args={[62, 0.9, 7.0]} />
          </mesh>
          <mesh position={[0, 13.4, -3.2]} material={materials.weatheredSteel}>
            <boxGeometry args={[34, 0.38, 0.42]} />
          </mesh>
          <mesh position={[0, 13.4, 3.2]} material={materials.weatheredSteel}>
            <boxGeometry args={[34, 0.38, 0.42]} />
          </mesh>
          <StationaryTrain
            carCount={3}
            position={[18, 9.8, -1.6]}
            rotationY={Math.PI / 2}
            materials={materials}
            accentColor="#06b6d4"
          />
        </group>
      )}

      {blueprint.landmark === 'highwayGantry' && (
        <group position={[0, 0.2, -32]}>
          <mesh position={[-8.8, 4.1, 0]} material={materials.weatheredSteel}>
            <boxGeometry args={[0.42, 8.2, 0.42]} />
          </mesh>
          <mesh position={[8.8, 4.1, 0]} material={materials.weatheredSteel}>
            <boxGeometry args={[0.42, 8.2, 0.42]} />
          </mesh>
          <mesh position={[0, 7.9, 0]} material={materials.weatheredSteel}>
            <boxGeometry args={[18.2, 0.65, 0.55]} />
          </mesh>
          <mesh position={[0, 7.9, 0.34]}>
            <planeGeometry args={[12.8, 2.8]} />
            <meshStandardMaterial map={signTexture} roughness={0.38} metalness={0.25} />
          </mesh>
        </group>
      )}

      {blueprint.landmark === 'metroTunnel' && (
        <group position={[0, 0, -50]}>
          {[-1, 1].map((side) => (
            <mesh key={`tb-${side}`} position={[side * 9.0, 4.0, 0]} material={materials.viaductConcrete} castShadow>
              <boxGeometry args={[2.8, 8.2, 36]} />
            </mesh>
          ))}
          <mesh position={[0, 8.7, 0]} material={materials.buildingConcreteDark} castShadow>
            <boxGeometry args={[20.8, 1.5, 36]} />
          </mesh>
          <mesh position={[0, 8.8, 18.2]} material={materials.buildingConcreteLight}>
            <boxGeometry args={[21.4, 2.0, 1.2]} />
          </mesh>
          {[-12, -4, 4, 12].map((lz, li) => (
            <mesh key={`tl-${li}`} position={[0, 7.75, lz]} geometry={tunnelLightGeo} material={tunnelLightMat} />
          ))}
          {[-4.0, 0.0, 4.0].map((lx, bi) => (
            <mesh key={`tbec-${bi}`} position={[lx, 7.55, 18.85]}>
              <boxGeometry args={[0.68, 0.32, 0.06]} />
              <meshBasicMaterial color="#10b981" />
            </mesh>
          ))}
        </group>
      )}

      {/* Front & Second-Row Skyscrapers */}
      {blueprint.buildings.map((spec) => (
        <ArchitecturalTower key={spec.id} spec={spec} materials={materials} />
      ))}
      {blueprint.secondRowBuildings.map((spec) => (
        <ArchitecturalTower key={spec.id} spec={spec} materials={materials} />
      ))}
    </group>
  );
}

export function EnvironmentManager({ enableShadows, playerZRef }: EnvironmentManagerProps) {
  const { gl, scene } = useThree();
  const maxAnisotropy = useMemo(() => Math.min(gl.capabilities.getMaxAnisotropy(), 16), [gl]);
  const materials = useMemo(() => createEnvironmentMaterialBank(maxAnisotropy), [maxAnisotropy]);
  const signTexture = useMemo(
    () => createHighwaySignTexture('VELOCITY SECTOR · EXPRESS', '3 LANES · STAY CLEAR', maxAnisotropy),
    [maxAnisotropy],
  );
  const blueprints = useMemo(() => createCityChunkBlueprints(), []);

  const roadGeo = useMemo(() => makeTiledPlaneGeometry(ROAD_CONFIG.asphaltWidth, CITY_CHUNK_LENGTH, 4), []);
  const sleeperGeo = useMemo(() => new THREE.BoxGeometry(2.2, 0.14, 0.28), []);
  const tunnelLightGeo = useMemo(() => new THREE.BoxGeometry(2.0, 0.14, 3.2), []);
  const tunnelLightMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffe8bd' }), []);

  const chunkGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const followGroupRef = useRef<THREE.Group>(null);
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const skylineMeshRef = useRef<THREE.InstancedMesh>(null);

  // Horizon skyline silhouettes following player Z
  const skylineGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const skylineMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, metalness: 0.35 }),
    [],
  );

  const skylineItems = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }> = [];
    let seed = 7731;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const colors = ['#2b3544', '#333f50', '#252e3c', '#3c485a'];
    for (let x = -190; x <= 190; x += 22) {
      const h = 60 + rand() * 110;
      items.push({
        x: x + (rand() - 0.5) * 6,
        y: h / 2,
        z: -355 - rand() * 55,
        sx: 15 + rand() * 10,
        sy: h,
        sz: 15 + rand() * 10,
        color: colors[Math.floor(rand() * colors.length)],
      });
    }
    return items;
  }, []);

  useEffect(() => {
    if (!skylineMeshRef.current) return;
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();
    skylineItems.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      skylineMeshRef.current!.setMatrixAt(i, dummy.matrix);
      c.set(b.color);
      skylineMeshRef.current!.setColorAt(i, c);
    });
    skylineMeshRef.current.instanceMatrix.needsUpdate = true;
    if (skylineMeshRef.current.instanceColor) skylineMeshRef.current.instanceColor.needsUpdate = true;
    skylineMeshRef.current.computeBoundingSphere();
  }, [skylineItems]);

  // Sky shader + IBL + Fog
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const renderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = renderTarget.texture;
    scene.environmentIntensity = 0.72;
    scene.background = new THREE.Color(FOG_COLOR);
    scene.fog = new THREE.Fog(FOG_COLOR, 95, 420);
    roomEnv.dispose();
    pmremGenerator.dispose();
    return () => {
      renderTarget.dispose();
      scene.environment = null;
      scene.fog = null;
    };
  }, [gl, scene]);

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          topColor: { value: new THREE.Color('#2c588e') },
          midColor: { value: new THREE.Color('#6f9bc7') },
          horizonColor: { value: new THREE.Color(FOG_COLOR) },
          sunDirection: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
          sunColor: { value: new THREE.Color('#fff1d6') },
        },
        vertexShader: `
          varying vec3 vLocalPosition;
          void main() {
            vLocalPosition = position;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 midColor;
          uniform vec3 horizonColor;
          uniform vec3 sunDirection;
          uniform vec3 sunColor;
          varying vec3 vLocalPosition;
          void main() {
            vec3 dir = normalize(vLocalPosition);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
            sky = mix(sky, topColor, smoothstep(0.2, 0.85, h));
            float sunDot = max(dot(dir, sunDirection), 0.0);
            sky += sunColor * pow(sunDot, 22.0) * 0.28;
            sky += sunColor * pow(sunDot, 280.0) * 0.85;
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      }),
    [],
  );

  useEffect(() => () => materials.dispose(), [materials]);
  useEffect(() => () => signTexture.dispose(), [signTexture]);
  useEffect(() => {
    return () => {
      roadGeo.dispose();
      sleeperGeo.dispose();
      tunnelLightGeo.dispose();
      tunnelLightMat.dispose();
      skylineGeo.dispose();
      skylineMat.dispose();
      skyMaterial.dispose();
    };
  }, [roadGeo, sleeperGeo, tunnelLightGeo, tunnelLightMat, skylineGeo, skylineMat, skyMaterial]);

  // Recycle 100m pooled chunks seamlessly ahead of playerZ and keep sky/sun/horizon synced
  useFrame(() => {
    const pz = playerZRef.current;
    // Start chunk indices slightly behind player (+100m buffer behind) so rear camera never sees cutoff
    const firstChunkIndex = Math.floor(-pz / CITY_CHUNK_LENGTH) - 1;

    for (let s = 0; s < CITY_CHUNK_SLOTS; s++) {
      const group = chunkGroupRefs.current[s];
      if (!group) continue;
      // Assign slot s to the nearest world chunk index congruent to s mod 4 >= firstChunkIndex
      const k = Math.ceil((firstChunkIndex - s) / CITY_CHUNK_SLOTS);
      const assignedIndex = s + k * CITY_CHUNK_SLOTS;
      group.position.z = -assignedIndex * CITY_CHUNK_LENGTH;
    }

    if (followGroupRef.current) {
      followGroupRef.current.position.z = pz;
    }

    if (dirLightRef.current) {
      const snapZ = Math.round(pz / 4) * 4;
      dirLightRef.current.position.set(58, 92, snapZ + 46);
      dirLightRef.current.target.position.set(0, 0, snapZ - 95);
      dirLightRef.current.target.updateMatrixWorld();
    }
  });

  return (
    <group name="EndlessCityEnvironment">
      <hemisphereLight args={['#94c0eb', '#3b414d', 0.88]} position={[0, 80, 0]} />

      <directionalLight
        ref={dirLightRef}
        color="#fff0d4"
        intensity={2.6}
        position={[58, 92, 46]}
        castShadow={enableShadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={340}
        shadow-camera-left={-105}
        shadow-camera-right={105}
        shadow-camera-top={125}
        shadow-camera-bottom={-145}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      <directionalLight color="#8ec5fc" intensity={0.62} position={[-65, 42, -90]} />

      {/* Player-following terrain, sky dome, and distant skyline */}
      <group ref={followGroupRef}>
        <mesh position={[0, 0, -100]} material={skyMaterial}>
          <sphereGeometry args={[560, 28, 18]} />
        </mesh>
        <mesh position={[0, -0.06, -150]} rotation={[-Math.PI / 2, 0, 0]} material={materials.urbanGround} receiveShadow>
          <planeGeometry args={[860, 860]} />
        </mesh>
        <instancedMesh ref={skylineMeshRef} args={[skylineGeo, skylineMat, skylineItems.length]} />
      </group>

      {/* 4 Seamlessly Recycled 100m City Chunks */}
      {blueprints.map((bp, slotIdx) => (
        <group
          key={bp.slotIndex}
          ref={(el) => {
            chunkGroupRefs.current[slotIdx] = el;
          }}
        >
          <CityChunkSlot
            blueprint={bp}
            materials={materials}
            signTexture={signTexture}
            roadGeo={roadGeo}
            sleeperGeo={sleeperGeo}
            tunnelLightGeo={tunnelLightGeo}
            tunnelLightMat={tunnelLightMat}
          />
        </group>
      ))}
    </group>
  );
}
