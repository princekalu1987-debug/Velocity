import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROAD_CONFIG } from './constants';
import type { EnvironmentMaterialBank } from './materials';
import { createHighwaySignTexture } from './textures';

interface StreetDetailsProps {
  materials: EnvironmentMaterialBank;
  maxAnisotropy: number;
}

export function StreetDetails({ materials, maxAnisotropy }: StreetDetailsProps) {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh>(null);
  const lampLensRef = useRef<THREE.InstancedMesh>(null);
  const bollardRef = useRef<THREE.InstancedMesh>(null);
  const barrierRef = useRef<THREE.InstancedMesh>(null);

  const signTexture = useMemo(
    () => createHighwaySignTexture('METRO CENTRAL · EXPRESS', '3 LANES · TUNNEL AHEAD', maxAnisotropy),
    [maxAnisotropy],
  );

  // Streetlight positions on left & right sidewalks (avoiding intersections)
  const streetlightSpecs = useMemo(() => {
    const items: Array<{ x: number; z: number; facing: 1 | -1 }> = [];
    for (let z = 22; z >= -268; z -= 24) {
      const nearCross = ROAD_CONFIG.crossStreetZs.some((cz) => Math.abs(z - cz) < 12);
      if (nearCross) continue;
      items.push({ x: -8.1, z, facing: 1 });
      items.push({ x: 8.1, z: z - 8, facing: -1 });
    }
    return items;
  }, []);

  // Sidewalk bollards near crosswalk corners
  const bollardPositions = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const halfCross = ROAD_CONFIG.crossStreetWidth / 2;
    for (const cz of ROAD_CONFIG.crossStreetZs) {
      for (const side of [-1, 1]) {
        for (const zOff of [-halfCross - 3.6, -halfCross - 1.2, halfCross + 1.2, halfCross + 3.6]) {
          pts.push([side * 7.6, 0.2, cz + zOff]);
        }
      }
    }
    return pts;
  }, []);

  // Sleek roadside guard barriers along block segments
  const barrierPositions = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let z = 14; z >= -260; z -= 14) {
      const nearCross = ROAD_CONFIG.crossStreetZs.some((cz) => Math.abs(z - cz) < 12.5);
      if (nearCross) continue;
      pts.push([-7.35, 0.2, z]);
      pts.push([7.35, 0.2, z]);
    }
    return pts;
  }, []);

  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.09, 0.14, 7.2, 10), []);
  const armGeo = useMemo(() => new THREE.BoxGeometry(2.5, 0.12, 0.12), []);
  const lampHeadGeo = useMemo(() => new THREE.BoxGeometry(0.85, 0.14, 0.36), []);
  const lampLensGeo = useMemo(() => new THREE.BoxGeometry(0.72, 0.04, 0.28), []);
  const lampLensMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fff3d6' }), []);
  const bollardGeo = useMemo(() => new THREE.CylinderGeometry(0.11, 0.12, 0.85, 10), []);
  const barrierGeo = useMemo(() => new THREE.BoxGeometry(0.16, 0.72, 3.6), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (poleRef.current && armRef.current && lampHeadRef.current && lampLensRef.current) {
      streetlightSpecs.forEach((s, i) => {
        // Vertical pole
        dummy.position.set(s.x, 0.2 + 3.6, s.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleRef.current!.setMatrixAt(i, dummy.matrix);

        // Cantilever arm extending over the road edge
        dummy.position.set(s.x + s.facing * 1.15, 0.2 + 7.1, s.z);
        dummy.rotation.set(0, 0, s.facing * 0.12);
        dummy.updateMatrix();
        armRef.current!.setMatrixAt(i, dummy.matrix);

        // Luminaire housing
        dummy.position.set(s.x + s.facing * 2.2, 0.2 + 7.24, s.z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        lampHeadRef.current!.setMatrixAt(i, dummy.matrix);

        // Emissive warm-white LED lens
        dummy.position.set(s.x + s.facing * 2.2, 0.2 + 7.16, s.z);
        dummy.updateMatrix();
        lampLensRef.current!.setMatrixAt(i, dummy.matrix);
      });

      poleRef.current.instanceMatrix.needsUpdate = true;
      armRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
      lampLensRef.current.instanceMatrix.needsUpdate = true;
      poleRef.current.computeBoundingSphere();
      armRef.current.computeBoundingSphere();
      lampHeadRef.current.computeBoundingSphere();
      lampLensRef.current.computeBoundingSphere();
    }

    if (bollardRef.current) {
      bollardPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y + 0.425, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bollardRef.current.instanceMatrix.needsUpdate = true;
      bollardRef.current.computeBoundingSphere();
    }

    if (barrierRef.current) {
      barrierPositions.forEach(([x, y, z], i) => {
        dummy.position.set(x, y + 0.36, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        barrierRef.current!.setMatrixAt(i, dummy.matrix);
      });
      barrierRef.current.instanceMatrix.needsUpdate = true;
      barrierRef.current.computeBoundingSphere();
    }
  }, [streetlightSpecs, bollardPositions, barrierPositions]);

  useEffect(() => {
    return () => {
      signTexture.dispose();
      poleGeo.dispose();
      armGeo.dispose();
      lampHeadGeo.dispose();
      lampLensGeo.dispose();
      lampLensMat.dispose();
      bollardGeo.dispose();
      barrierGeo.dispose();
    };
  }, [signTexture, poleGeo, armGeo, lampHeadGeo, lampLensGeo, lampLensMat, bollardGeo, barrierGeo]);

  return (
    <group name="StreetDetails">
      {/* Instanced Streetlights */}
      <instancedMesh ref={poleRef} args={[poleGeo, materials.darkPoleMetal, streetlightSpecs.length]} castShadow />
      <instancedMesh ref={armRef} args={[armGeo, materials.darkPoleMetal, streetlightSpecs.length]} />
      <instancedMesh ref={lampHeadRef} args={[lampHeadGeo, materials.darkPoleMetal, streetlightSpecs.length]} />
      <instancedMesh ref={lampLensRef} args={[lampLensGeo, lampLensMat, streetlightSpecs.length]} />

      {/* Instanced Corner Bollards & Curb Barriers */}
      <instancedMesh ref={bollardRef} args={[bollardGeo, materials.chromeTrim, bollardPositions.length]} castShadow />
      <instancedMesh ref={barrierRef} args={[barrierGeo, materials.weatheredSteel, barrierPositions.length]} castShadow />

      {/* Cantilevered Traffic Signals at each cross-street intersection */}
      {ROAD_CONFIG.crossStreetZs.map((cz, idx) => (
        <group key={`signals-${cz}`}>
          {/* Right corner signal facing oncoming lanes */}
          <group position={[7.9, 0.2, cz + 8.6]}>
            <mesh position={[0, 3.2, 0]} material={materials.darkPoleMetal} castShadow>
              <cylinderGeometry args={[0.14, 0.18, 6.4, 10]} />
            </mesh>
            {/* Mast arm extending across right/center lanes */}
            <mesh position={[-4.2, 6.0, 0]} material={materials.darkPoleMetal} castShadow>
              <boxGeometry args={[8.6, 0.18, 0.18]} />
            </mesh>
            {/* Three overhead traffic signal heads aligned with the 3 running lanes */}
            {[-1.4, -4.0, -7.8].map((sx, si) => (
              <group key={`sighead-${si}`} position={[sx, 5.55, 0.18]}>
                <mesh material={materials.darkPoleMetal}>
                  <boxGeometry args={[0.42, 1.05, 0.34]} />
                </mesh>
                {/* Green / Amber / Red lenses */}
                <mesh position={[0, 0.3, 0.18]}>
                  <circleGeometry args={[0.11, 12]} />
                  <meshBasicMaterial color={idx === 1 ? '#ef4444' : '#374151'} />
                </mesh>
                <mesh position={[0, 0, 0.18]}>
                  <circleGeometry args={[0.11, 12]} />
                  <meshBasicMaterial color="#374151" />
                </mesh>
                <mesh position={[0, -0.3, 0.18]}>
                  <circleGeometry args={[0.11, 12]} />
                  <meshBasicMaterial color={idx !== 1 ? '#10b981' : '#374151'} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Left corner traffic signal */}
          <group position={[-7.9, 0.2, cz - 8.6]}>
            <mesh position={[0, 3.2, 0]} material={materials.darkPoleMetal} castShadow>
              <cylinderGeometry args={[0.14, 0.18, 6.4, 10]} />
            </mesh>
            <mesh position={[3.8, 6.0, 0]} material={materials.darkPoleMetal}>
              <boxGeometry args={[7.8, 0.18, 0.18]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Overhead Highway / Avenue Direction Gantry at z = -88 */}
      <group position={[0, 0.2, -88]}>
        {/* Left & Right truss legs */}
        <mesh position={[-8.8, 4.1, 0]} material={materials.weatheredSteel} castShadow>
          <boxGeometry args={[0.42, 8.2, 0.42]} />
        </mesh>
        <mesh position={[8.8, 4.1, 0]} material={materials.weatheredSteel} castShadow>
          <boxGeometry args={[0.42, 8.2, 0.42]} />
        </mesh>
        {/* Overhead steel truss bridge */}
        <mesh position={[0, 7.9, 0]} material={materials.weatheredSteel} castShadow>
          <boxGeometry args={[18.2, 0.65, 0.55]} />
        </mesh>
        {/* Main directional signboard */}
        <mesh position={[0, 7.9, 0.34]}>
          <planeGeometry args={[12.8, 2.8]} />
          <meshStandardMaterial map={signTexture} roughness={0.38} metalness={0.25} />
        </mesh>
      </group>

      {/* Modern Glass & Steel Transit Shelters along Right Sidewalk */}
      {[-16, -104, -206].map((sz, i) => (
        <group key={`shelter-${i}`} position={[11.4, 0.2, sz]}>
          {/* Steel frame uprights */}
          <mesh position={[0, 1.45, -1.9]} material={materials.darkPoleMetal} castShadow>
            <boxGeometry args={[1.6, 2.9, 0.1]} />
          </mesh>
          <mesh position={[0, 1.45, 1.9]} material={materials.darkPoleMetal} castShadow>
            <boxGeometry args={[1.6, 2.9, 0.1]} />
          </mesh>
          {/* Cantilevered shelter roof */}
          <mesh position={[-0.2, 2.95, 0]} material={materials.weatheredSteel} castShadow>
            <boxGeometry args={[2.2, 0.16, 4.4]} />
          </mesh>
          {/* Back glass wall */}
          <mesh position={[0.72, 1.45, 0]} material={materials.balconyGlass}>
            <boxGeometry args={[0.08, 2.6, 3.7]} />
          </mesh>
          {/* Waiting bench */}
          <mesh position={[0.1, 0.48, 0]} material={materials.chromeTrim}>
            <boxGeometry args={[0.55, 0.12, 2.4]} />
          </mesh>
        </group>
      ))}

      {/* Street-side utility cabinets, fire hydrants & traffic signs */}
      {[-28, -96, -196, -228].map((pz, i) => (
        <group key={`props-${i}`}>
          {/* Utility electrical transformer box on sidewalk */}
          <mesh position={[12.8, 0.2 + 0.65, pz]} material={materials.buildingConcreteLight} castShadow>
            <boxGeometry args={[1.1, 1.3, 1.6]} />
          </mesh>
          {/* Red Fire Hydrant near right curb */}
          <group position={[7.9, 0.2, pz + 4.5]}>
            <mesh position={[0, 0.38, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.16, 0.76, 10]} />
              <meshStandardMaterial color="#dc2626" roughness={0.38} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <sphereGeometry args={[0.15, 10, 8]} />
              <meshStandardMaterial color="#dc2626" roughness={0.38} metalness={0.3} />
            </mesh>
          </group>
          {/* Speed limit / regulatory post sign */}
          <group position={[7.7, 0.2, pz - 4.0]}>
            <mesh position={[0, 1.6, 0]} material={materials.chromeTrim}>
              <cylinderGeometry args={[0.04, 0.04, 3.2, 8]} />
            </mesh>
            <mesh position={[0, 2.9, 0.05]}>
              <boxGeometry args={[0.68, 0.84, 0.04]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.15} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
