import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROAD_CONFIG } from './constants';
import type { EnvironmentMaterialBank } from './materials';

interface RoadSystemProps {
  materials: EnvironmentMaterialBank;
}

interface BlockSegment {
  zStart: number;
  zEnd: number;
  length: number;
  centerZ: number;
}

function buildBlockSegments(): BlockSegment[] {
  const { zStart, zEnd, crossStreetZs, crossStreetWidth } = ROAD_CONFIG;
  const halfCross = crossStreetWidth / 2;
  const segments: BlockSegment[] = [];

  let currentTop = zStart;
  for (const cz of crossStreetZs) {
    const segEnd = cz + halfCross;
    if (currentTop - segEnd > 2) {
      segments.push({
        zStart: currentTop,
        zEnd: segEnd,
        length: currentTop - segEnd,
        centerZ: (currentTop + segEnd) / 2,
      });
    }
    currentTop = cz - halfCross;
  }

  if (currentTop - zEnd > 2) {
    segments.push({
      zStart: currentTop,
      zEnd,
      length: currentTop - zEnd,
      centerZ: (currentTop + zEnd) / 2,
    });
  }
  return segments;
}

export function RoadSystem({ materials }: RoadSystemProps) {
  const studMeshRef = useRef<THREE.InstancedMesh>(null);
  const grateMeshRef = useRef<THREE.InstancedMesh>(null);
  const crosswalkMeshRef = useRef<THREE.InstancedMesh>(null);

  const centerZ = (ROAD_CONFIG.zStart + ROAD_CONFIG.zEnd) / 2;
  const blockSegments = useMemo(() => buildBlockSegments(), []);

  // Reflective cat's-eye road studs separating the 3 lanes
  const studPositions = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let z = ROAD_CONFIG.zStart - 6; z >= ROAD_CONFIG.zEnd + 10; z -= 10) {
      const inCrossStreet = ROAD_CONFIG.crossStreetZs.some(
        (cz) => Math.abs(z - cz) < ROAD_CONFIG.crossStreetWidth * 0.6,
      );
      if (inCrossStreet) continue;
      pts.push([-2.0, 0.014, z]);
      pts.push([2.0, 0.014, z]);
    }
    return pts;
  }, []);

  // Storm drain grates along both gutter curbs
  const gratePositions = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let z = ROAD_CONFIG.zStart - 12; z >= ROAD_CONFIG.zEnd + 20; z -= 24) {
      const inCrossStreet = ROAD_CONFIG.crossStreetZs.some(
        (cz) => Math.abs(z - cz) < ROAD_CONFIG.crossStreetWidth * 0.75,
      );
      if (inCrossStreet) continue;
      pts.push([-ROAD_CONFIG.asphaltWidth / 2 + 0.32, 0.012, z]);
      pts.push([ROAD_CONFIG.asphaltWidth / 2 - 0.32, 0.012, z]);
    }
    return pts;
  }, []);

  // Pedestrian zebra crosswalk stripes at each intersection
  const crosswalkTransforms = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
    const halfCross = ROAD_CONFIG.crossStreetWidth / 2;

    for (const cz of ROAD_CONFIG.crossStreetZs) {
      // North & south crosswalks spanning the main avenue
      for (const offsetZ of [-halfCross - 1.6, halfCross + 1.6]) {
        for (let x = -5.6; x <= 5.65; x += 1.12) {
          items.push({ x, y: 0.018, z: cz + offsetZ, sx: 0.52, sz: 2.5 });
        }
      }
      // East & west crosswalks across the cross-streets
      for (const sideX of [-9.5, 9.5]) {
        for (let dz = -5.0; dz <= 5.1; dz += 1.25) {
          items.push({ x: sideX, y: 0.018, z: cz + dz, sx: 2.4, sz: 0.52 });
        }
      }
    }
    return items;
  }, []);

  const studGeo = useMemo(() => new THREE.BoxGeometry(0.14, 0.024, 0.22), []);
  const studMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#e2e8f0',
        emissiveIntensity: 0.4,
        roughness: 0.22,
        metalness: 0.75,
      }),
    [],
  );

  const grateGeo = useMemo(() => new THREE.BoxGeometry(0.46, 0.018, 0.9), []);
  const grateMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1b2028',
        roughness: 0.55,
        metalness: 0.8,
      }),
    [],
  );

  const crosswalkGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const crosswalkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ebeff4',
        roughness: 0.62,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    [],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (studMeshRef.current) {
      studPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        studMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      studMeshRef.current.instanceMatrix.needsUpdate = true;
      studMeshRef.current.computeBoundingSphere();
    }

    if (grateMeshRef.current) {
      gratePositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        grateMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      grateMeshRef.current.instanceMatrix.needsUpdate = true;
      grateMeshRef.current.computeBoundingSphere();
    }

    if (crosswalkMeshRef.current) {
      crosswalkTransforms.forEach((item, i) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(item.sx, item.sz, 1);
        dummy.updateMatrix();
        crosswalkMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      crosswalkMeshRef.current.instanceMatrix.needsUpdate = true;
      crosswalkMeshRef.current.computeBoundingSphere();
    }
  }, [studPositions, gratePositions, crosswalkTransforms]);

  useEffect(() => {
    return () => {
      studGeo.dispose();
      studMat.dispose();
      grateGeo.dispose();
      grateMat.dispose();
      crosswalkGeo.dispose();
      crosswalkMat.dispose();
    };
  }, [studGeo, studMat, grateGeo, grateMat, crosswalkGeo, crosswalkMat]);

  const halfRoad = ROAD_CONFIG.asphaltWidth / 2;
  const curbCenterOffset = halfRoad + ROAD_CONFIG.curbWidth / 2;
  const sidewalkCenterOffset = halfRoad + ROAD_CONFIG.curbWidth + ROAD_CONFIG.sidewalkWidth / 2;

  return (
    <group name="RoadSystem">
      {/* Expansive city base terrain so no void ever appears */}
      <mesh
        position={[0, -0.06, -180]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.urbanGround}
        receiveShadow
      >
        <planeGeometry args={[760, 760]} />
      </mesh>

      {/* Main 3-lane asphalt corridor */}
      <mesh
        position={[0, 0, centerZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.asphaltRoad}
        receiveShadow
      >
        <planeGeometry args={[ROAD_CONFIG.asphaltWidth, ROAD_CONFIG.totalLength]} />
      </mesh>

      {/* Cross-street intersections */}
      {ROAD_CONFIG.crossStreetZs.map((cz) => (
        <group key={`cross-${cz}`}>
          {/* Cross-street asphalt */}
          <mesh
            position={[0, 0.008, cz]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.crossStreetAsphalt}
            receiveShadow
          >
            <planeGeometry args={[180, ROAD_CONFIG.crossStreetWidth]} />
          </mesh>
          {/* Sidewalk apron flanking cross-street */}
          <mesh
            position={[0, 0.16, cz - ROAD_CONFIG.crossStreetWidth / 2 - 2.2]}
            material={materials.sidewalkPaver}
            receiveShadow
          >
            <boxGeometry args={[180, 0.32, 4.4]} />
          </mesh>
          <mesh
            position={[0, 0.16, cz + ROAD_CONFIG.crossStreetWidth / 2 + 2.2]}
            material={materials.sidewalkPaver}
            receiveShadow
          >
            <boxGeometry args={[180, 0.32, 4.4]} />
          </mesh>
        </group>
      ))}

      {/* Segmented curbs and wide sidewalks along each city block */}
      {blockSegments.map((seg) => (
        <group key={`block-walk-${seg.centerZ}`}>
          {/* Left & Right concrete curbs */}
          <mesh
            position={[-curbCenterOffset, ROAD_CONFIG.curbHeight / 2, seg.centerZ]}
            material={materials.concreteCurb}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[ROAD_CONFIG.curbWidth, ROAD_CONFIG.curbHeight, seg.length]} />
          </mesh>
          <mesh
            position={[curbCenterOffset, ROAD_CONFIG.curbHeight / 2, seg.centerZ]}
            material={materials.concreteCurb}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[ROAD_CONFIG.curbWidth, ROAD_CONFIG.curbHeight, seg.length]} />
          </mesh>

          {/* Left & Right paved sidewalks */}
          <mesh
            position={[-sidewalkCenterOffset, ROAD_CONFIG.curbHeight / 2 - 0.01, seg.centerZ]}
            material={materials.sidewalkPaver}
            receiveShadow
          >
            <boxGeometry args={[ROAD_CONFIG.sidewalkWidth, ROAD_CONFIG.curbHeight - 0.02, seg.length]} />
          </mesh>
          <mesh
            position={[sidewalkCenterOffset, ROAD_CONFIG.curbHeight / 2 - 0.01, seg.centerZ]}
            material={materials.sidewalkPaver}
            receiveShadow
          >
            <boxGeometry args={[ROAD_CONFIG.sidewalkWidth, ROAD_CONFIG.curbHeight - 0.02, seg.length]} />
          </mesh>

          {/* Outer building block concrete plinth under left/right skyscrapers */}
          <mesh
            position={[-38, 0.09, seg.centerZ]}
            material={materials.concreteCurb}
            receiveShadow
          >
            <boxGeometry args={[48, 0.18, seg.length]} />
          </mesh>
          <mesh
            position={[38, 0.09, seg.centerZ]}
            material={materials.concreteCurb}
            receiveShadow
          >
            <boxGeometry args={[48, 0.18, seg.length]} />
          </mesh>
        </group>
      ))}

      {/* Instanced cat's-eye road studs along lane dividers */}
      <instancedMesh
        ref={studMeshRef}
        args={[studGeo, studMat, studPositions.length]}
        receiveShadow
      />

      {/* Instanced gutter storm drain grates */}
      <instancedMesh
        ref={grateMeshRef}
        args={[grateGeo, grateMat, gratePositions.length]}
        receiveShadow
      />

      {/* Instanced intersection zebra crosswalk stripes */}
      <instancedMesh
        ref={crosswalkMeshRef}
        args={[crosswalkGeo, crosswalkMat, crosswalkTransforms.length]}
        receiveShadow
      />
    </group>
  );
}
