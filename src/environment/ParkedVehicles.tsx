import { useMemo } from 'react';
import type { EnvironmentMaterialBank } from './materials';

interface ParkedVehiclesProps {
  materials: EnvironmentMaterialBank;
}

interface VehicleSpec {
  id: string;
  position: [number, number, number];
  rotationY: number;
  color: string;
  bodyType: 'sedan' | 'suv' | 'van';
}

// Vehicles parked cleanly along cross-street curb bays & left service apron (never inside the 3 active running lanes)
const VEHICLE_SPECS: VehicleSpec[] = [
  { id: 'v-01', position: [-10.8, 0.01, -57.6], rotationY: Math.PI / 2, color: '#1e3a5f', bodyType: 'sedan' },
  { id: 'v-02', position: [12.4, 0.01, -66.4], rotationY: -Math.PI / 2, color: '#cbd5e1', bodyType: 'suv' },
  { id: 'v-03', position: [20.5, 0.01, -57.6], rotationY: Math.PI / 2, color: '#7f1d1d', bodyType: 'sedan' },
  { id: 'v-04', position: [-19.5, 0.01, -66.4], rotationY: -Math.PI / 2, color: '#334155', bodyType: 'van' },
  { id: 'v-05', position: [13.0, 0.01, -157.5], rotationY: Math.PI / 2, color: '#0f766e', bodyType: 'sedan' },
  { id: 'v-06', position: [-13.5, 0.01, -166.5], rotationY: -Math.PI / 2, color: '#e2e8f0', bodyType: 'suv' },
  { id: 'v-07', position: [22.0, 0.01, -166.5], rotationY: -Math.PI / 2, color: '#475569', bodyType: 'van' },
  { id: 'v-08', position: [-12.0, 0.01, -247.5], rotationY: Math.PI / 2, color: '#991b1b', bodyType: 'suv' },
  { id: 'v-09', position: [14.5, 0.01, -256.5], rotationY: -Math.PI / 2, color: '#1e293b', bodyType: 'sedan' },
];

function CompositeVehicle({
  spec,
  materials,
}: {
  spec: VehicleSpec;
  materials: EnvironmentMaterialBank;
}) {
  const { position, rotationY, color, bodyType } = spec;
  const length = bodyType === 'van' ? 5.1 : bodyType === 'suv' ? 4.55 : 4.45;
  const width = bodyType === 'van' ? 1.98 : 1.88;
  const hullH = bodyType === 'van' ? 1.25 : bodyType === 'suv' ? 0.78 : 0.64;
  const cabinH = bodyType === 'van' ? 0.78 : bodyType === 'suv' ? 0.68 : 0.56;
  const cabinLen = bodyType === 'van' ? 3.55 : bodyType === 'suv' ? 2.65 : 2.15;
  const cabinOffsetZ = bodyType === 'van' ? -0.35 : -0.22;

  const paintMat = useMemo(
    () => ({
      color,
      roughness: 0.22,
      metalness: 0.65,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    }),
    [color],
  );

  const wheelPositions: Array<[number, number, number]> = [
    [-width / 2 + 0.06, 0.34, length * 0.31],
    [width / 2 - 0.06, 0.34, length * 0.31],
    [-width / 2 + 0.06, 0.34, -length * 0.31],
    [width / 2 - 0.06, 0.34, -length * 0.31],
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Lower body hull */}
      <mesh position={[0, 0.34 + hullH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, hullH, length]} />
        <meshPhysicalMaterial {...paintMat} />
      </mesh>

      {/* Dark lower bumper & rocker trim */}
      <mesh position={[0, 0.32, 0]} material={materials.darkPoleMetal}>
        <boxGeometry args={[width + 0.04, 0.2, length + 0.06]} />
      </mesh>

      {/* Upper cabin greenhouse */}
      <mesh position={[0, 0.34 + hullH + cabinH / 2 - 0.02, cabinOffsetZ]} castShadow>
        <boxGeometry args={[width * 0.86, cabinH, cabinLen]} />
        <meshPhysicalMaterial {...paintMat} />
      </mesh>

      {/* Tinted windshield & side windows */}
      <mesh position={[0, 0.34 + hullH + cabinH * 0.45, cabinOffsetZ]} material={materials.balconyGlass}>
        <boxGeometry args={[width * 0.88, cabinH * 0.72, cabinLen * 0.94]} />
      </mesh>

      {/* Side mirrors */}
      {[-1, 1].map((side) => (
        <mesh
          key={`mirror-${side}`}
          position={[side * (width / 2 + 0.09), 0.34 + hullH + 0.08, cabinOffsetZ + cabinLen * 0.32]}
          material={materials.darkPoleMetal}
        >
          <boxGeometry args={[0.18, 0.12, 0.14]} />
        </mesh>
      ))}

      {/* Headlights (front) & Tail lights (rear) */}
      {[-width * 0.34, width * 0.34].map((lx, i) => (
        <group key={`lights-${i}`}>
          <mesh position={[lx, 0.34 + hullH * 0.55, length / 2 + 0.02]}>
            <boxGeometry args={[0.36, 0.14, 0.04]} />
            <meshStandardMaterial color="#f8fafc" emissive="#fef3c7" emissiveIntensity={0.45} roughness={0.15} />
          </mesh>
          <mesh position={[lx, 0.34 + hullH * 0.62, -length / 2 - 0.02]}>
            <boxGeometry args={[0.38, 0.14, 0.04]} />
            <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={0.6} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* 4 Wheels with rubber tires + metallic alloy rims */}
      {wheelPositions.map(([wx, wy, wz], wi) => (
        <group key={`wheel-${wi}`} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={materials.darkPoleMetal} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.24, 14]} />
          </mesh>
          <mesh material={materials.chromeTrim}>
            <cylinderGeometry args={[0.2, 0.2, 0.26, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ParkedVehicles({ materials }: ParkedVehiclesProps) {
  return (
    <group name="ParkedVehicles">
      {VEHICLE_SPECS.map((spec) => (
        <CompositeVehicle key={spec.id} spec={spec} materials={materials} />
      ))}
    </group>
  );
}
