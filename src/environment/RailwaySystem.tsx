import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OVERPASS_CONFIG, TUNNEL_CONFIG, VIADUCT_CONFIG } from './constants';
import type { EnvironmentMaterialBank } from './materials';

interface RailwaySystemProps {
  materials: EnvironmentMaterialBank;
}

const VIADUCT_PIER_ZS = [16, -12, -40, -84, -112, -142, -184, -212, -238, -274, -302];

export function StationaryTrain({
  carCount,
  position,
  rotationY = 0,
  materials,
  accentColor = '#0ea5e9',
}: {
  carCount: number;
  position: [number, number, number];
  rotationY?: number;
  materials: EnvironmentMaterialBank;
  accentColor?: string;
}) {
  const carLength = 17.6;
  const carGap = 0.65;
  const step = carLength + carGap;

  const trainBodyMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#dde3ea',
        roughness: 0.24,
        metalness: 0.72,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      }),
    [],
  );

  const trainAccentMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: accentColor,
        roughness: 0.28,
        metalness: 0.45,
        clearcoat: 0.7,
      }),
    [accentColor],
  );

  const cabinWindowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1b2634',
        emissive: '#ffe9b8',
        emissiveIntensity: 0.32,
        roughness: 0.1,
        metalness: 0.5,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      trainBodyMat.dispose();
      trainAccentMat.dispose();
      cabinWindowMat.dispose();
    };
  }, [trainBodyMat, trainAccentMat, cabinWindowMat]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({ length: carCount }).map((_, idx) => {
        const zCenter = -idx * step;
        const isFront = idx === 0;
        const isRear = idx === carCount - 1;

        return (
          <group key={`car-${idx}`} position={[0, 0, zCenter]}>
            {/* Underframe chassis */}
            <mesh position={[0, 0.58, 0]} material={materials.darkPoleMetal} castShadow>
              <boxGeometry args={[2.56, 0.38, carLength - 0.3]} />
            </mesh>

            {/* Front & rear bogie trucks + wheelsets sitting on rail */}
            {[-5.6, 5.6].map((bz, bi) => (
              <group key={`bogie-${bi}`} position={[0, 0.28, bz]}>
                <mesh material={materials.darkPoleMetal} castShadow>
                  <boxGeometry args={[2.1, 0.32, 2.4]} />
                </mesh>
                {[-0.75, 0.75].map((wz, wi) =>
                  [-0.78, 0.78].map((wx, wsi) => (
                    <mesh
                      key={`wheel-${wi}-${wsi}`}
                      position={[wx, -0.02, wz]}
                      rotation={[0, 0, Math.PI / 2]}
                      material={materials.railSteel}
                    >
                      <cylinderGeometry args={[0.3, 0.3, 0.14, 14]} />
                    </mesh>
                  )),
                )}
              </group>
            ))}

            {/* Main carbody shell */}
            <mesh position={[0, 2.05, 0]} material={trainBodyMat} castShadow receiveShadow>
              <boxGeometry args={[2.76, 2.6, carLength]} />
            </mesh>

            {/* Roof crown */}
            <mesh position={[0, 3.45, 0]} material={materials.buildingConcreteDark} castShadow>
              <boxGeometry args={[2.32, 0.26, carLength - 0.5]} />
            </mesh>

            {/* Metallic livery stripe along both sides */}
            <mesh position={[0, 1.38, 0]} material={trainAccentMat}>
              <boxGeometry args={[2.8, 0.28, carLength + 0.02]} />
            </mesh>

            {/* Continuous recessed passenger window band */}
            <mesh position={[0, 2.34, 0]} material={cabinWindowMat}>
              <boxGeometry args={[2.79, 0.88, carLength - 1.6]} />
            </mesh>

            {/* Vertical window mullions */}
            {[-6, -3, 0, 3, 6].map((mz, mi) => (
              <mesh key={`mullion-${mi}`} position={[0, 2.34, mz]} material={trainBodyMat}>
                <boxGeometry args={[2.81, 0.92, 0.22]} />
              </mesh>
            ))}

            {/* Roof HVAC pods */}
            {[-4.2, 4.2].map((hz, hi) => (
              <mesh key={`hvac-${hi}`} position={[0, 3.7, hz]} material={materials.buildingConcreteLight}>
                <boxGeometry args={[1.5, 0.28, 2.6]} />
              </mesh>
            ))}

            {/* Articulated pantograph on middle cars */}
            {idx === 1 && (
              <group position={[0, 3.65, 0]}>
                <mesh position={[0, 0.45, 0]} rotation={[0.45, 0, 0]} material={materials.chromeTrim}>
                  <boxGeometry args={[0.1, 1.1, 0.1]} />
                </mesh>
                <mesh position={[0, 0.95, 0.35]} material={materials.chromeTrim}>
                  <boxGeometry args={[1.6, 0.08, 0.14]} />
                </mesh>
              </group>
            )}

            {/* Accordion gangway between cars */}
            {!isRear && (
              <mesh position={[0, 1.98, -carLength / 2 - carGap / 2]} material={materials.darkPoleMetal}>
                <boxGeometry args={[2.1, 2.3, carGap + 0.1]} />
              </mesh>
            )}

            {/* Sloped aerodynamic cab nose + headlights on front/rear */}
            {(isFront || isRear) && (
              <group
                position={[0, 0, isFront ? carLength / 2 : -carLength / 2]}
                rotation={[0, isRear ? Math.PI : 0, 0]}
              >
                <mesh position={[0, 1.65, 0.72]} rotation={[-0.28, 0, 0]} material={trainBodyMat} castShadow>
                  <boxGeometry args={[2.68, 2.1, 1.7]} />
                </mesh>
                <mesh position={[0, 2.25, 1.18]} rotation={[-0.28, 0, 0]} material={cabinWindowMat}>
                  <boxGeometry args={[2.2, 0.95, 0.88]} />
                </mesh>
                {/* Nose bumper */}
                <mesh position={[0, 0.75, 1.35]} material={materials.darkPoleMetal}>
                  <boxGeometry args={[2.6, 0.42, 0.9]} />
                </mesh>
                {/* Headlights / Tail lights */}
                {[-0.85, 0.85].map((lx, li) => (
                  <mesh key={`lamp-${li}`} position={[lx, 1.12, 1.62]}>
                    <boxGeometry args={[0.38, 0.18, 0.08]} />
                    <meshBasicMaterial color={isFront ? '#fef3c7' : '#ef4444'} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

export function RailwaySystem({ materials }: RailwaySystemProps) {
  const sleepersRef = useRef<THREE.InstancedMesh>(null);
  const overpassSleepersRef = useRef<THREE.InstancedMesh>(null);
  const tunnelLightsRef = useRef<THREE.InstancedMesh>(null);

  const viaductLen = VIADUCT_CONFIG.zStart - VIADUCT_CONFIG.zEnd;
  const viaductCenterZ = (VIADUCT_CONFIG.zStart + VIADUCT_CONFIG.zEnd) / 2;

  // Viaduct sleepers positions (both tracks)
  const viaductSleepers = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let z = VIADUCT_CONFIG.zStart - 1; z >= VIADUCT_CONFIG.zEnd + 1; z -= 0.95) {
      for (const tx of VIADUCT_CONFIG.trackOffsetsX) {
        pts.push([VIADUCT_CONFIG.centerX + tx, VIADUCT_CONFIG.deckY + 0.18, z]);
      }
    }
    return pts;
  }, []);

  // Overpass sleepers (running along X)
  const overpassSleepers = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let x = -30; x <= 30; x += 0.95) {
      for (const tz of [-1.6, 1.6]) {
        pts.push([x, OVERPASS_CONFIG.deckY + 0.18, OVERPASS_CONFIG.centerZ + tz]);
      }
    }
    return pts;
  }, []);

  // Tunnel ceiling LED light strips
  const tunnelLightZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = TUNNEL_CONFIG.portalZ - 4; z >= TUNNEL_CONFIG.portalZ - TUNNEL_CONFIG.length + 4; z -= 6.5) {
      zs.push(z);
    }
    return zs;
  }, []);

  const sleeperGeo = useMemo(() => new THREE.BoxGeometry(2.2, 0.14, 0.28), []);
  const tunnelLightGeo = useMemo(() => new THREE.BoxGeometry(1.8, 0.14, 2.8), []);
  const tunnelLightMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffe8bd',
      }),
    [],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (sleepersRef.current) {
      viaductSleepers.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        sleepersRef.current!.setMatrixAt(i, dummy.matrix);
      });
      sleepersRef.current.instanceMatrix.needsUpdate = true;
      sleepersRef.current.computeBoundingSphere();
    }

    if (overpassSleepersRef.current) {
      overpassSleepers.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        overpassSleepersRef.current!.setMatrixAt(i, dummy.matrix);
      });
      overpassSleepersRef.current.instanceMatrix.needsUpdate = true;
      overpassSleepersRef.current.computeBoundingSphere();
    }

    if (tunnelLightsRef.current) {
      tunnelLightZs.forEach((z, i) => {
        dummy.position.set(0, TUNNEL_CONFIG.archHeight - 0.45, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tunnelLightsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      tunnelLightsRef.current.instanceMatrix.needsUpdate = true;
      tunnelLightsRef.current.computeBoundingSphere();
    }
  }, [viaductSleepers, overpassSleepers, tunnelLightZs]);

  useEffect(() => {
    return () => {
      sleeperGeo.dispose();
      tunnelLightGeo.dispose();
      tunnelLightMat.dispose();
    };
  }, [sleeperGeo, tunnelLightGeo, tunnelLightMat]);

  return (
    <group name="TransportInfrastructure">
      {/* 1. ELEVATED METRO VIADUCT (parallel left corridor) */}
      <group name="ElevatedViaduct">
        {/* Concrete box-girder deck */}
        <mesh
          position={[VIADUCT_CONFIG.centerX, VIADUCT_CONFIG.deckY - 0.55, viaductCenterZ]}
          material={materials.viaductConcrete}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[VIADUCT_CONFIG.deckWidth, 1.1, viaductLen]} />
        </mesh>

        {/* Under-girder spine */}
        <mesh
          position={[VIADUCT_CONFIG.centerX, VIADUCT_CONFIG.deckY - 1.35, viaductCenterZ]}
          material={materials.viaductConcrete}
          castShadow
        >
          <boxGeometry args={[3.4, 0.75, viaductLen]} />
        </mesh>

        {/* Acoustic concrete side parapets */}
        {[-1, 1].map((side) => (
          <group key={`parapet-${side}`}>
            <mesh
              position={[
                VIADUCT_CONFIG.centerX + side * (VIADUCT_CONFIG.deckWidth / 2 - 0.18),
                VIADUCT_CONFIG.deckY + 0.52,
                viaductCenterZ,
              ]}
              material={materials.viaductConcrete}
              castShadow
            >
              <boxGeometry args={[0.32, 1.05, viaductLen]} />
            </mesh>
            {/* Top safety handrail */}
            <mesh
              position={[
                VIADUCT_CONFIG.centerX + side * (VIADUCT_CONFIG.deckWidth / 2 - 0.18),
                VIADUCT_CONFIG.deckY + 1.22,
                viaductCenterZ,
              ]}
              material={materials.weatheredSteel}
            >
              <boxGeometry args={[0.1, 0.1, viaductLen]} />
            </mesh>
          </group>
        ))}

        {/* Ballast trackbed */}
        <mesh
          position={[VIADUCT_CONFIG.centerX, VIADUCT_CONFIG.deckY + 0.08, viaductCenterZ]}
          material={materials.railBallast}
          receiveShadow
        >
          <boxGeometry args={[VIADUCT_CONFIG.deckWidth - 1.1, 0.16, viaductLen]} />
        </mesh>

        {/* Steel rails (4 continuous I-rails) */}
        {VIADUCT_CONFIG.trackOffsetsX.map((tx) =>
          [-0.72, 0.72].map((rx, ri) => (
            <mesh
              key={`vrail-${tx}-${ri}`}
              position={[VIADUCT_CONFIG.centerX + tx + rx, VIADUCT_CONFIG.deckY + 0.3, viaductCenterZ]}
              material={materials.railSteel}
            >
              <boxGeometry args={[0.1, 0.14, viaductLen]} />
            </mesh>
          )),
        )}

        {/* Instanced sleepers */}
        <instancedMesh
          ref={sleepersRef}
          args={[sleeperGeo, materials.sleeperConcrete, viaductSleepers.length]}
          receiveShadow
        />

        {/* Sculpted concrete support piers & overhead catenary gantries */}
        {VIADUCT_PIER_ZS.map((pz) => (
          <group key={`vpier-${pz}`} position={[VIADUCT_CONFIG.centerX, 0, pz]}>
            {/* Pier plinth base */}
            <mesh position={[0, 0.45, 0]} material={materials.buildingConcreteDark} castShadow receiveShadow>
              <boxGeometry args={[2.4, 0.9, 2.8]} />
            </mesh>
            {/* Pier column */}
            <mesh position={[0, (VIADUCT_CONFIG.deckY - 1.5) / 2, 0]} material={materials.viaductConcrete} castShadow>
              <boxGeometry args={[1.65, VIADUCT_CONFIG.deckY - 1.4, 1.9]} />
            </mesh>
            {/* Capital hammerhead crossbeam */}
            <mesh position={[0, VIADUCT_CONFIG.deckY - 1.45, 0]} material={materials.viaductConcrete} castShadow>
              <boxGeometry args={[5.8, 0.9, 1.8]} />
            </mesh>

            {/* Catenary gantry portal */}
            <mesh position={[-3.35, VIADUCT_CONFIG.deckY + 2.8, 0]} material={materials.weatheredSteel}>
              <boxGeometry args={[0.2, 5.4, 0.2]} />
            </mesh>
            <mesh position={[3.35, VIADUCT_CONFIG.deckY + 2.8, 0]} material={materials.weatheredSteel}>
              <boxGeometry args={[0.2, 5.4, 0.2]} />
            </mesh>
            <mesh position={[0, VIADUCT_CONFIG.deckY + 5.4, 0]} material={materials.weatheredSteel}>
              <boxGeometry args={[7.1, 0.24, 0.22]} />
            </mesh>
          </group>
        ))}

        {/* Overhead catenary contact wires */}
        {VIADUCT_CONFIG.trackOffsetsX.map((tx) => (
          <mesh
            key={`catenary-${tx}`}
            position={[VIADUCT_CONFIG.centerX + tx, VIADUCT_CONFIG.deckY + 4.85, viaductCenterZ]}
            material={materials.chromeTrim}
          >
            <boxGeometry args={[0.04, 0.04, viaductLen]} />
          </mesh>
        ))}

        {/* Stationary 4-Car Commuter Train on inner viaduct track */}
        <StationaryTrain
          carCount={4}
          position={[
            VIADUCT_CONFIG.centerX + VIADUCT_CONFIG.trackOffsetsX[1],
            VIADUCT_CONFIG.deckY + 0.37,
            -26,
          ]}
          materials={materials}
          accentColor="#0284c7"
        />
      </group>

      {/* 2. CROSSING STEEL TRUSS RAILWAY OVERPASS BRIDGE */}
      <group name="CrossingRailwayBridge">
        {/* Concrete bridge abutments on outer sidewalks (keeping all 3 lanes + main walk clear) */}
        {[-1, 1].map((side) => (
          <group
            key={`bridge-pier-${side}`}
            position={[side * OVERPASS_CONFIG.pierOffsetX, 0, OVERPASS_CONFIG.centerZ]}
          >
            <mesh position={[0, 0.6, 0]} material={materials.buildingConcreteDark} castShadow>
              <boxGeometry args={[2.8, 1.2, 7.8]} />
            </mesh>
            <mesh position={[0, OVERPASS_CONFIG.clearanceY / 2, 0]} material={materials.viaductConcrete} castShadow>
              <boxGeometry args={[2.1, OVERPASS_CONFIG.clearanceY, 6.8]} />
            </mesh>
          </group>
        ))}

        {/* Main bridge concrete & steel deck spanning the 3-lane avenue */}
        <mesh
          position={[0, OVERPASS_CONFIG.deckY - 0.45, OVERPASS_CONFIG.centerZ]}
          material={materials.viaductConcrete}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[64, 0.9, OVERPASS_CONFIG.deckWidth]} />
        </mesh>

        {/* Ballast bed across bridge */}
        <mesh
          position={[0, OVERPASS_CONFIG.deckY + 0.08, OVERPASS_CONFIG.centerZ]}
          material={materials.railBallast}
        >
          <boxGeometry args={[64, 0.16, OVERPASS_CONFIG.deckWidth - 1.2]} />
        </mesh>

        {/* Twin steel tracks running along X */}
        {[-1.6, 1.6].map((tz) =>
          [-0.72, 0.72].map((rz, ri) => (
            <mesh
              key={`orails-${tz}-${ri}`}
              position={[0, OVERPASS_CONFIG.deckY + 0.3, OVERPASS_CONFIG.centerZ + tz + rz]}
              material={materials.railSteel}
            >
              <boxGeometry args={[64, 0.14, 0.1]} />
            </mesh>
          )),
        )}

        <instancedMesh
          ref={overpassSleepersRef}
          args={[sleeperGeo, materials.sleeperConcrete, overpassSleepers.length]}
        />

        {/* Steel Warren Truss Girders spanning the road */}
        {[-OVERPASS_CONFIG.deckWidth / 2 + 0.2, OVERPASS_CONFIG.deckWidth / 2 - 0.2].map((fz, fi) => (
          <group key={`truss-${fi}`} position={[0, OVERPASS_CONFIG.deckY, OVERPASS_CONFIG.centerZ + fz]}>
            {/* Top chord */}
            <mesh position={[0, 4.1, 0]} material={materials.weatheredSteel} castShadow>
              <boxGeometry args={[OVERPASS_CONFIG.spanWidth, 0.38, 0.42]} />
            </mesh>
            {/* Bottom chord */}
            <mesh position={[0, 0.25, 0]} material={materials.weatheredSteel} castShadow>
              <boxGeometry args={[OVERPASS_CONFIG.spanWidth, 0.36, 0.42]} />
            </mesh>
            {/* Vertical posts & diagonal web members */}
            {[-15, -10, -5, 0, 5, 10, 15].map((px, pi) => (
              <mesh key={`vpost-${pi}`} position={[px, 2.15, 0]} material={materials.weatheredSteel} castShadow>
                <boxGeometry args={[0.3, 3.85, 0.34]} />
              </mesh>
            ))}
            {[-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].map((dx, di) => (
              <mesh
                key={`diag-${di}`}
                position={[dx, 2.15, 0]}
                rotation={[0, 0, di % 2 === 0 ? 0.88 : -0.88]}
                material={materials.weatheredSteel}
                castShadow
              >
                <boxGeometry args={[0.24, 5.8, 0.26]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Overhead truss cross-bracing */}
        {[-12, -6, 0, 6, 12].map((bx, bi) => (
          <mesh
            key={`xbrace-${bi}`}
            position={[bx, OVERPASS_CONFIG.deckY + 4.1, OVERPASS_CONFIG.centerZ]}
            material={materials.weatheredSteel}
          >
            <boxGeometry args={[0.32, 0.28, OVERPASS_CONFIG.deckWidth]} />
          </mesh>
        ))}

        {/* Stationary 3-Car Express Train crossing the overpass bridge */}
        <StationaryTrain
          carCount={3}
          position={[20, OVERPASS_CONFIG.deckY + 0.37, OVERPASS_CONFIG.centerZ - 1.6]}
          rotationY={Math.PI / 2}
          materials={materials}
          accentColor="#d97706"
        />
      </group>

      {/* 3. METROPOLITAN TUNNEL PORTAL & UNDERPASS */}
      <group name="MetropolitanTunnel">
        {/* Left & Right brutalist concrete portal buttresses */}
        {[-1, 1].map((side) => (
          <mesh
            key={`tbuttress-${side}`}
            position={[
              side * (TUNNEL_CONFIG.archWidth / 2 + 1.4),
              TUNNEL_CONFIG.archHeight / 2,
              TUNNEL_CONFIG.portalZ - TUNNEL_CONFIG.length / 2,
            ]}
            material={materials.viaductConcrete}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[2.8, TUNNEL_CONFIG.archHeight + 1.2, TUNNEL_CONFIG.length]} />
          </mesh>
        ))}

        {/* Tunnel roof slab */}
        <mesh
          position={[0, TUNNEL_CONFIG.archHeight + 0.85, TUNNEL_CONFIG.portalZ - TUNNEL_CONFIG.length / 2]}
          material={materials.buildingConcreteDark}
          castShadow
        >
          <boxGeometry args={[TUNNEL_CONFIG.archWidth + 5.6, 1.7, TUNNEL_CONFIG.length]} />
        </mesh>

        {/* Architectural beveled portal fascia */}
        <mesh
          position={[0, TUNNEL_CONFIG.archHeight + 0.9, TUNNEL_CONFIG.portalZ + 0.6]}
          material={materials.buildingConcreteLight}
          castShadow
        >
          <boxGeometry args={[TUNNEL_CONFIG.archWidth + 6.4, 2.2, 1.4]} />
        </mesh>

        {/* Interior acoustic ribs along tunnel ceiling */}
        {tunnelLightZs.map((z, i) => (
          <mesh key={`trib-${i}`} position={[0, TUNNEL_CONFIG.archHeight - 0.15, z]} material={materials.buildingConcreteDark}>
            <boxGeometry args={[TUNNEL_CONFIG.archWidth, 0.35, 0.5]} />
          </mesh>
        ))}

        {/* Warm interior tunnel ceiling LED strips */}
        <instancedMesh
          ref={tunnelLightsRef}
          args={[tunnelLightGeo, tunnelLightMat, tunnelLightZs.length]}
        />

        {/* Lane-open green chevron beacons above the 3 running lanes at tunnel mouth */}
        {[-4.0, 0.0, 4.0].map((lx, i) => (
          <group key={`tbeacon-${i}`} position={[lx, TUNNEL_CONFIG.archHeight - 0.45, TUNNEL_CONFIG.portalZ + 1.38]}>
            <mesh material={materials.darkPoleMetal}>
              <boxGeometry args={[1.1, 0.65, 0.16]} />
            </mesh>
            <mesh position={[0, 0, 0.1]}>
              <boxGeometry args={[0.62, 0.32, 0.04]} />
              <meshBasicMaterial color="#10b981" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
