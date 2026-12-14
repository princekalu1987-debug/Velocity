import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { EnvironmentMaterialBank } from './materials';
import type { FacadeStyle } from './textures';

interface BuildingsProps {
  materials: EnvironmentMaterialBank;
}

export type Archetype = 'setback' | 'finTower' | 'balconyHighrise' | 'taperedSpire' | 'commercialMidrise';

export interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  facade: FacadeStyle;
  archetype: Archetype;
  facing: 1 | -1; // +1 faces +X (left side of street), -1 faces -X (right side of street)
  hasSpire?: boolean;
  accentColor?: string;
}

const FRONT_BUILDINGS: BuildingSpec[] = [
  // RIGHT SIDE (x >= 22, facing -X toward avenue)
  { id: 'r-01', x: 24.5, z: 12, width: 17, depth: 22, height: 64, facade: 'curtainGlass', archetype: 'finTower', facing: -1, hasSpire: true },
  { id: 'r-02', x: 25.0, z: -14, width: 18, depth: 24, height: 48, facade: 'limestoneBronze', archetype: 'balconyHighrise', facing: -1 },
  { id: 'r-03', x: 24.0, z: -40, width: 16, depth: 22, height: 76, facade: 'darkExoFrame', archetype: 'setback', facing: -1, hasSpire: true },
  // cross-street gap at z = -62
  { id: 'r-04', x: 25.5, z: -85, width: 19, depth: 24, height: 84, facade: 'curtainGlass', archetype: 'taperedSpire', facing: -1, hasSpire: true },
  { id: 'r-05', x: 24.0, z: -112, width: 16, depth: 22, height: 34, facade: 'precastGrid', archetype: 'commercialMidrise', facing: -1 },
  { id: 'r-06', x: 25.0, z: -142, width: 18, depth: 20, height: 68, facade: 'limestoneBronze', archetype: 'balconyHighrise', facing: -1 },
  // cross-street gap at z = -162
  { id: 'r-07', x: 25.5, z: -186, width: 19, depth: 24, height: 92, facade: 'darkExoFrame', archetype: 'finTower', facing: -1, hasSpire: true },
  { id: 'r-08', x: 24.5, z: -214, width: 17, depth: 24, height: 54, facade: 'precastGrid', archetype: 'setback', facing: -1 },
  { id: 'r-09', x: 24.5, z: -236, width: 16, depth: 15, height: 40, facade: 'curtainGlass', archetype: 'commercialMidrise', facing: -1 },
  // cross-street gap at z = -252
  { id: 'r-10', x: 26.0, z: -276, width: 20, depth: 24, height: 86, facade: 'curtainGlass', archetype: 'taperedSpire', facing: -1, hasSpire: true },

  // LEFT SIDE (west of elevated viaduct at x=-18, so x <= -31, facing +X)
  { id: 'l-01', x: -32.0, z: 10, width: 18, depth: 24, height: 58, facade: 'precastGrid', archetype: 'setback', facing: 1 },
  { id: 'l-02', x: -33.0, z: -18, width: 20, depth: 24, height: 82, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: 1, hasSpire: true },
  { id: 'l-03', x: -31.5, z: -43, width: 17, depth: 19, height: 44, facade: 'limestoneBronze', archetype: 'commercialMidrise', facing: 1 },
  // cross-street gap at z = -62
  { id: 'l-04', x: -32.5, z: -86, width: 19, depth: 24, height: 72, facade: 'curtainGlass', archetype: 'balconyHighrise', facing: 1 },
  { id: 'l-05', x: -32.5, z: -113, width: 19, depth: 22, height: 96, facade: 'darkExoFrame', archetype: 'finTower', facing: 1, hasSpire: true },
  { id: 'l-06', x: -31.5, z: -143, width: 17, depth: 19, height: 52, facade: 'precastGrid', archetype: 'setback', facing: 1 },
  // cross-street gap at z = -162
  { id: 'l-07', x: -33.0, z: -188, width: 20, depth: 26, height: 88, facade: 'limestoneBronze', archetype: 'setback', facing: 1, hasSpire: true },
  { id: 'l-08', x: -32.0, z: -217, width: 18, depth: 24, height: 60, facade: 'curtainGlass', archetype: 'balconyHighrise', facing: 1 },
  { id: 'l-09', x: -31.5, z: -237, width: 16, depth: 14, height: 38, facade: 'precastGrid', archetype: 'commercialMidrise', facing: 1 },
  // cross-street gap at z = -252
  { id: 'l-10', x: -33.5, z: -278, width: 20, depth: 24, height: 94, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: 1, hasSpire: true },
];

// Second-row flanking towers along cross streets and mid-depth skyline
const SECOND_ROW_TOWERS: BuildingSpec[] = [
  { id: 's-01', x: 52, z: -38, width: 22, depth: 24, height: 98, facade: 'curtainGlass', archetype: 'setback', facing: -1, hasSpire: true },
  { id: 's-02', x: 54, z: -88, width: 24, depth: 24, height: 112, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: -1, hasSpire: true },
  { id: 's-03', x: 50, z: -138, width: 20, depth: 22, height: 74, facade: 'limestoneBronze', archetype: 'finTower', facing: -1 },
  { id: 's-04', x: 54, z: -190, width: 24, depth: 26, height: 118, facade: 'curtainGlass', archetype: 'setback', facing: -1, hasSpire: true },
  { id: 's-05', x: 52, z: -232, width: 22, depth: 22, height: 82, facade: 'precastGrid', archetype: 'balconyHighrise', facing: -1 },

  { id: 's-06', x: -60, z: -36, width: 22, depth: 24, height: 90, facade: 'curtainGlass', archetype: 'finTower', facing: 1, hasSpire: true },
  { id: 's-07', x: -62, z: -90, width: 24, depth: 26, height: 108, facade: 'limestoneBronze', archetype: 'setback', facing: 1, hasSpire: true },
  { id: 's-08', x: -58, z: -138, width: 20, depth: 22, height: 78, facade: 'precastGrid', archetype: 'balconyHighrise', facing: 1 },
  { id: 's-09', x: -62, z: -192, width: 24, depth: 26, height: 122, facade: 'darkExoFrame', archetype: 'taperedSpire', facing: 1, hasSpire: true },
  { id: 's-10', x: -60, z: -235, width: 22, depth: 22, height: 86, facade: 'curtainGlass', archetype: 'finTower', facing: 1 },

  // Iconic distant metropolitan focal supertalls framing the horizon behind the tunnel
  { id: 'h-01', x: -24, z: -368, width: 24, depth: 24, height: 148, facade: 'curtainGlass', archetype: 'taperedSpire', facing: 1, hasSpire: true },
  { id: 'h-02', x: 26, z: -380, width: 26, depth: 26, height: 162, facade: 'darkExoFrame', archetype: 'setback', facing: -1, hasSpire: true },
  { id: 'h-03', x: 2, z: -415, width: 28, depth: 28, height: 186, facade: 'curtainGlass', archetype: 'taperedSpire', facing: -1, hasSpire: true },
];

export function ArchitecturalTower({
  spec,
  materials,
}: {
  spec: BuildingSpec;
  materials: EnvironmentMaterialBank;
}) {
  const { x, z, width, depth, height, facade, archetype, facing, hasSpire } = spec;
  const facadeMat = materials.facades[facade];
  const baseY = 0.18;
  const podiumH = archetype === 'commercialMidrise' ? 5.2 : 6.4;
  const streetEdgeOffset = facing * (width / 2);

  // Setback / tier proportions
  const midH = archetype === 'setback' ? height * 0.56 : archetype === 'taperedSpire' ? height * 0.48 : height - podiumH;
  const upperH = archetype === 'setback' ? height * 0.28 : archetype === 'taperedSpire' ? height * 0.34 : 0;
  const crownH = archetype === 'taperedSpire' ? height * 0.12 : 2.6;

  // Fin count for finTower
  const finOffsets = useMemo(() => {
    if (archetype !== 'finTower') return [];
    const arr: number[] = [];
    const count = 5;
    for (let i = 0; i < count; i++) {
      arr.push(((i / (count - 1)) - 0.5) * (depth * 0.84));
    }
    return arr;
  }, [archetype, depth]);

  // Balcony slab heights for balconyHighrise
  const balconyYs = useMemo(() => {
    if (archetype !== 'balconyHighrise') return [];
    const ys: number[] = [];
    for (let y = podiumH + 4.2; y < height - 3.2; y += 4.6) {
      ys.push(y);
    }
    return ys;
  }, [archetype, podiumH, height]);

  return (
    <group position={[x, baseY, z]}>
      {/* 1. Ground-floor Architectural Podium & Lobby */}
      <mesh
        position={[0, podiumH / 2, 0]}
        material={materials.buildingConcreteDark}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width + 0.8, podiumH, depth + 0.8]} />
      </mesh>

      {/* Recessed Lobby Glazing Strip facing street */}
      <mesh
        position={[streetEdgeOffset + facing * 0.42, podiumH * 0.48, 0]}
        material={materials.balconyGlass}
      >
        <boxGeometry args={[0.15, podiumH * 0.72, depth * 0.86]} />
      </mesh>

      {/* Cantilevered Entrance Canopy over sidewalk */}
      <mesh
        position={[streetEdgeOffset + facing * 1.45, podiumH * 0.78, 0]}
        material={materials.weatheredSteel}
        castShadow
      >
        <boxGeometry args={[2.2, 0.36, depth * 0.58]} />
      </mesh>

      {/* Vertical Podium Stone/Steel Colonnade Piers */}
      {[-0.36, 0, 0.36].map((f, idx) => (
        <mesh
          key={`pier-${idx}`}
          position={[streetEdgeOffset + facing * 0.52, podiumH / 2, f * depth]}
          material={materials.buildingConcreteLight}
          castShadow
        >
          <boxGeometry args={[0.55, podiumH, 0.75]} />
        </mesh>
      ))}

      {/* 2. Main Tower Shaft */}
      <mesh
        position={[0, podiumH + midH / 2, 0]}
        material={facadeMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width, midH, depth]} />
      </mesh>

      {/* 3. Architectural Articulation by Archetype */}
      {archetype === 'setback' && upperH > 0 && (
        <>
          {/* Recessed sky-terrace collar */}
          <mesh
            position={[0, podiumH + midH + 0.6, 0]}
            material={materials.buildingConcreteLight}
            castShadow
          >
            <boxGeometry args={[width * 0.92, 1.2, depth * 0.92]} />
          </mesh>
          {/* Upper setback tower tier */}
          <mesh
            position={[-facing * width * 0.08, podiumH + midH + 1.2 + upperH / 2, 0]}
            material={facadeMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width * 0.76, upperH, depth * 0.78]} />
          </mesh>
        </>
      )}

      {archetype === 'taperedSpire' && (
        <>
          {/* Illuminated sky-lobby notch */}
          <mesh
            position={[0, podiumH + midH + 1.2, 0]}
            material={materials.buildingConcreteDark}
          >
            <boxGeometry args={[width * 0.86, 2.4, depth * 0.86]} />
          </mesh>
          {/* Tapered Tier 2 */}
          <mesh
            position={[0, podiumH + midH + 2.4 + upperH / 2, 0]}
            material={facadeMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width * 0.8, upperH, depth * 0.82]} />
          </mesh>
          {/* Crown Tier 3 */}
          <mesh
            position={[0, podiumH + midH + 2.4 + upperH + crownH / 2, 0]}
            material={materials.buildingConcreteDark}
            castShadow
          >
            <boxGeometry args={[width * 0.56, crownH, depth * 0.58]} />
          </mesh>
        </>
      )}

      {archetype === 'finTower' &&
        finOffsets.map((fz, i) => (
          <mesh
            key={`fin-${i}`}
            position={[streetEdgeOffset + facing * 0.35, podiumH + midH / 2, fz]}
            material={materials.buildingConcreteLight}
            castShadow
          >
            <boxGeometry args={[0.7, midH + 1.4, 0.42]} />
          </mesh>
        ))}

      {archetype === 'balconyHighrise' &&
        balconyYs.map((by, i) => (
          <group key={`balcony-${i}`} position={[0, by, 0]}>
            {/* Concrete cantilevered floor slab */}
            <mesh
              position={[streetEdgeOffset + facing * 0.68, 0, 0]}
              material={materials.buildingConcreteLight}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[1.4, 0.28, depth * 0.94]} />
            </mesh>
            {/* Glass balustrade */}
            <mesh
              position={[streetEdgeOffset + facing * 1.32, 0.56, 0]}
              material={materials.balconyGlass}
            >
              <boxGeometry args={[0.08, 0.88, depth * 0.92]} />
            </mesh>
          </group>
        ))}

      {archetype === 'commercialMidrise' && (
        <>
          {/* Rooftop parapet cornice */}
          <mesh
            position={[0, podiumH + midH + 0.5, 0]}
            material={materials.buildingConcreteLight}
            castShadow
          >
            <boxGeometry args={[width + 0.6, 1.0, depth + 0.6]} />
          </mesh>
        </>
      )}

      {/* 4. Rooftop Penthouse, HVAC & Crown Spire */}
      {(() => {
        const topY =
          archetype === 'setback'
            ? podiumH + midH + 1.2 + upperH
            : archetype === 'taperedSpire'
              ? podiumH + midH + 2.4 + upperH + crownH
              : podiumH + midH;
        const crownW = archetype === 'taperedSpire' ? width * 0.4 : width * 0.52;
        const crownD = archetype === 'taperedSpire' ? depth * 0.4 : depth * 0.52;

        return (
          <group position={[0, topY, 0]}>
            {/* Mechanical penthouse */}
            <mesh
              position={[0, 1.6, 0]}
              material={materials.buildingConcreteDark}
              castShadow
            >
              <boxGeometry args={[crownW, 3.2, crownD]} />
            </mesh>
            {/* Rooftop HVAC units */}
            <mesh position={[crownW * 0.25, 3.6, -crownD * 0.2]} material={materials.buildingConcreteLight}>
              <boxGeometry args={[1.8, 0.9, 2.2]} />
            </mesh>
            {/* Spire & beacon */}
            {hasSpire && (
              <group position={[0, 3.2, 0]}>
                <mesh position={[0, 5.5, 0]} material={materials.chromeTrim}>
                  <cylinderGeometry args={[0.12, 0.36, 11, 8]} />
                </mesh>
                <mesh position={[0, 11.2, 0]}>
                  <sphereGeometry args={[0.24, 8, 8]} />
                  <meshBasicMaterial color="#ef4444" />
                </mesh>
              </group>
            )}
          </group>
        );
      })()}
    </group>
  );
}

export function Buildings({ materials }: BuildingsProps) {
  const skylineRef = useRef<THREE.InstancedMesh>(null);

  // Distant background skyline masses creating deep metropolitan horizon
  const skylineInstances = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }> = [];
    let seed = 8821;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const colors = ['#2b3544', '#333f50', '#252e3c', '#3c485a', '#29323f'];

    // Left & right far city grid
    for (let z = 0; z >= -440; z -= 26) {
      for (const side of [-1, 1]) {
        for (let ring = 0; ring < 3; ring++) {
          const x = side * (86 + ring * 34 + (rand() - 0.5) * 14);
          const h = 42 + rand() * 98 + (z < -260 ? 30 : 0);
          const w = 16 + rand() * 14;
          const d = 16 + rand() * 14;
          items.push({
            x,
            y: h / 2,
            z: z + (rand() - 0.5) * 10,
            sx: w,
            sy: h,
            sz: d,
            color: colors[Math.floor(rand() * colors.length)],
          });
        }
      }
    }

    // Far horizon backdrop behind tunnel
    for (let x = -180; x <= 180; x += 22) {
      if (Math.abs(x) < 12) continue;
      const h = 65 + rand() * 115;
      const w = 16 + rand() * 10;
      const d = 16 + rand() * 10;
      items.push({
        x: x + (rand() - 0.5) * 8,
        y: h / 2,
        z: -395 - rand() * 65,
        sx: w,
        sy: h,
        sz: d,
        color: colors[Math.floor(rand() * colors.length)],
      });
    }

    return items;
  }, []);

  const skylineGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const skylineMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.72,
        metalness: 0.35,
      }),
    [],
  );

  useEffect(() => {
    if (!skylineRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    skylineInstances.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      skylineRef.current!.setMatrixAt(i, dummy.matrix);
      color.set(b.color);
      skylineRef.current!.setColorAt(i, color);
    });
    skylineRef.current.instanceMatrix.needsUpdate = true;
    if (skylineRef.current.instanceColor) skylineRef.current.instanceColor.needsUpdate = true;
    skylineRef.current.computeBoundingSphere();
  }, [skylineInstances]);

  useEffect(() => {
    return () => {
      skylineGeo.dispose();
      skylineMat.dispose();
    };
  }, [skylineGeo, skylineMat]);

  return (
    <group name="MetropolitanArchitecture">
      {FRONT_BUILDINGS.map((spec) => (
        <ArchitecturalTower key={spec.id} spec={spec} materials={materials} />
      ))}
      {SECOND_ROW_TOWERS.map((spec) => (
        <ArchitecturalTower key={spec.id} spec={spec} materials={materials} />
      ))}

      {/* Distant city skyline silhouette */}
      <instancedMesh
        ref={skylineRef}
        args={[skylineGeo, skylineMat, skylineInstances.length]}
        receiveShadow
      />
    </group>
  );
}
