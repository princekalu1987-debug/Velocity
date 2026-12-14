import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROAD_CONFIG } from '../environment/constants';
import type { ActiveObstacle, ObstacleKind } from './types';

interface ObstaclesRendererProps {
  obstaclesRef: React.MutableRefObject<ActiveObstacle[]>;
}

const ALL_KINDS: ObstacleKind[] = [
  'barrier',
  'cones',
  'debris',
  'overheadSign',
  'hangingBarrier',
  'parkedVan',
  'movingBus',
  'constructionRig',
];

function createHazardStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#18181b';
    for (let x = -128; x < 384; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 24, 0);
      ctx.lineTo(x + 152, 128);
      ctx.lineTo(x + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function ObstaclesRenderer({ obstaclesRef }: ObstaclesRendererProps) {
  const slotRefs = useRef<Array<THREE.Group | null>>([]);
  const kindGroupRefs = useRef<Array<Partial<Record<ObstacleKind, THREE.Group | null>>>>([]);
  const hazardTex = useMemo(() => createHazardStripeTexture(), []);

  const mats = useMemo(() => {
    const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45, metalness: 0.2 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.78 });
    const concrete = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85, metalness: 0.05 });
    const coneOrange = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.35, metalness: 0.1 });
    const whiteReflect = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#e2e8f0',
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    const vanBody = new THREE.MeshPhysicalMaterial({
      color: '#334155',
      roughness: 0.25,
      metalness: 0.65,
      clearcoat: 0.85,
    });
    const busBody = new THREE.MeshPhysicalMaterial({
      color: '#1d4ed8',
      roughness: 0.22,
      metalness: 0.55,
      clearcoat: 0.9,
    });
    const busTrim = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.4 });
    const glass = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.15,
      roughness: 0.12,
      metalness: 0.8,
    });
    const rigYellow = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.36, metalness: 0.45 });
    const amberGlow = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const redGlow = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const headLight = new THREE.MeshBasicMaterial({ color: '#fef9c3' });

    return {
      hazardMat,
      darkSteel,
      concrete,
      coneOrange,
      whiteReflect,
      vanBody,
      busBody,
      busTrim,
      glass,
      rigYellow,
      amberGlow,
      redGlow,
      headLight,
      dispose: () => {
        hazardMat.dispose();
        darkSteel.dispose();
        concrete.dispose();
        coneOrange.dispose();
        whiteReflect.dispose();
        vanBody.dispose();
        busBody.dispose();
        busTrim.dispose();
        glass.dispose();
        rigYellow.dispose();
        amberGlow.dispose();
        redGlow.dispose();
        headLight.dispose();
      },
    };
  }, [hazardTex]);

  useEffect(() => {
    return () => {
      mats.dispose();
      hazardTex.dispose();
    };
  }, [mats, hazardTex]);

  useFrame(() => {
    const pool = obstaclesRef.current;
    for (let i = 0; i < pool.length; i++) {
      const obs = pool[i];
      const slot = slotRefs.current[i];
      if (!slot) continue;

      if (!obs.active) {
        slot.visible = false;
        continue;
      }

      slot.visible = true;
      slot.position.set(ROAD_CONFIG.laneCenters[obs.lane + 1], 0, obs.z);

      const kindMap = kindGroupRefs.current[i];
      if (kindMap) {
        for (const k of ALL_KINDS) {
          const g = kindMap[k];
          if (g) g.visible = k === obs.kind;
        }
      }
    }
  });

  const poolLength = obstaclesRef.current.length || 24;

  return (
    <group name="ObstaclesPool">
      {Array.from({ length: poolLength }).map((_, idx) => {
        if (!kindGroupRefs.current[idx]) kindGroupRefs.current[idx] = {};
        const setKindRef = (k: ObstacleKind) => (el: THREE.Group | null) => {
          kindGroupRefs.current[idx][k] = el;
        };

        return (
          <group
            key={`obs-slot-${idx}`}
            ref={(el) => {
              slotRefs.current[idx] = el;
            }}
            visible={false}
          >
            {/* 1. LOW: Road Barrier */}
            <group ref={setKindRef('barrier')}>
              <mesh position={[0, 0.56, 0]} material={mats.hazardMat} castShadow>
                <boxGeometry args={[2.75, 0.56, 0.28]} />
              </mesh>
              {[-1.1, 1.1].map((px, i) => (
                <group key={`bar-leg-${i}`} position={[px, 0, 0]}>
                  <mesh position={[0, 0.45, 0]} material={mats.darkSteel} castShadow>
                    <boxGeometry args={[0.14, 0.9, 0.65]} />
                  </mesh>
                  <mesh position={[0, 0.98, 0]} material={mats.amberGlow}>
                    <boxGeometry args={[0.2, 0.12, 0.2]} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* 2. LOW: Traffic Cones Cluster */}
            <group ref={setKindRef('cones')}>
              {[-0.85, 0, 0.85].map((cx, i) => (
                <group key={`cone-${i}`} position={[cx, 0, (i % 2) * 0.22 - 0.1]}>
                  <mesh position={[0, 0.04, 0]} material={mats.darkSteel}>
                    <boxGeometry args={[0.48, 0.08, 0.48]} />
                  </mesh>
                  <mesh position={[0, 0.45, 0]} material={mats.coneOrange} castShadow>
                    <cylinderGeometry args={[0.07, 0.22, 0.78, 12]} />
                  </mesh>
                  <mesh position={[0, 0.5, 0]} material={mats.whiteReflect}>
                    <cylinderGeometry args={[0.11, 0.15, 0.18, 12]} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* 3. LOW: Concrete Debris & Pipes */}
            <group ref={setKindRef('debris')}>
              <mesh position={[0, 0.38, 0]} material={mats.concrete} castShadow>
                <boxGeometry args={[2.5, 0.76, 0.62]} />
              </mesh>
              <mesh position={[0, 0.84, 0]} material={mats.hazardMat}>
                <boxGeometry args={[2.45, 0.16, 0.64]} />
              </mesh>
            </group>

            {/* 4. HIGH (SLIDE): Overhead Warning Sign Gate */}
            <group ref={setKindRef('overheadSign')}>
              {[-1.55, 1.55].map((px, i) => (
                <mesh key={`os-post-${i}`} position={[px, 1.45, 0]} material={mats.darkSteel} castShadow>
                  <boxGeometry args={[0.2, 2.9, 0.24]} />
                </mesh>
              ))}
              <mesh position={[0, 1.85, 0]} material={mats.hazardMat} castShadow>
                <boxGeometry args={[3.2, 1.52, 0.34]} />
              </mesh>
              <mesh position={[0, 1.15, 0.2]} material={mats.redGlow}>
                <boxGeometry args={[2.8, 0.12, 0.06]} />
              </mesh>
            </group>

            {/* 5. HIGH (SLIDE): Hanging Hazard Beam */}
            <group ref={setKindRef('hangingBarrier')}>
              {[-1.55, 1.55].map((px, i) => (
                <mesh key={`hb-post-${i}`} position={[px, 1.45, 0]} material={mats.darkSteel} castShadow>
                  <cylinderGeometry args={[0.1, 0.12, 2.9, 8]} />
                </mesh>
              ))}
              <mesh position={[0, 1.82, 0]} material={mats.darkSteel} castShadow>
                <boxGeometry args={[3.25, 1.44, 0.42]} />
              </mesh>
              <mesh position={[0, 1.32, 0.22]} material={mats.hazardMat}>
                <boxGeometry args={[3.1, 0.38, 0.06]} />
              </mesh>
            </group>

            {/* 6. LARGE: Parked Utility Van */}
            <group ref={setKindRef('parkedVan')}>
              <mesh position={[0, 1.18, 0]} material={mats.vanBody} castShadow receiveShadow>
                <boxGeometry args={[2.25, 1.65, 5.2]} />
              </mesh>
              <mesh position={[0, 1.68, 2.58]} material={mats.glass}>
                <boxGeometry args={[1.95, 0.68, 0.08]} />
              </mesh>
              <mesh position={[0, 2.08, 0]} material={mats.hazardMat}>
                <boxGeometry args={[2.28, 0.18, 5.24]} />
              </mesh>
              {[-0.75, 0.75].map((lx, i) => (
                <mesh key={`vl-${i}`} position={[lx, 0.72, 2.62]} material={mats.redGlow}>
                  <boxGeometry args={[0.42, 0.18, 0.05]} />
                </mesh>
              ))}
            </group>

            {/* 7. LARGE: Moving Express Transit Bus */}
            <group ref={setKindRef('movingBus')}>
              <mesh position={[0, 1.58, 0]} material={mats.busBody} castShadow receiveShadow>
                <boxGeometry args={[2.52, 2.48, 10.0]} />
              </mesh>
              <mesh position={[0, 2.86, 0]} material={mats.busTrim}>
                <boxGeometry args={[2.32, 0.24, 9.6]} />
              </mesh>
              {/* Front Windshield facing player (+Z) */}
              <mesh position={[0, 1.98, 5.02]} material={mats.glass}>
                <boxGeometry args={[2.22, 1.15, 0.08]} />
              </mesh>
              {/* Side windows */}
              <mesh position={[0, 1.98, 0]} material={mats.glass}>
                <boxGeometry args={[2.55, 0.95, 8.6]} />
              </mesh>
              {/* Bright oncoming headlights */}
              {[-0.85, 0.85].map((lx, i) => (
                <mesh key={`bh-${i}`} position={[lx, 0.72, 5.02]} material={mats.headLight}>
                  <boxGeometry args={[0.46, 0.22, 0.06]} />
                </mesh>
              ))}
              {/* Glowing route destination sign */}
              <mesh position={[0, 2.65, 5.03]} material={mats.amberGlow}>
                <boxGeometry args={[1.6, 0.24, 0.05]} />
              </mesh>
            </group>

            {/* 8. LARGE: Construction Rig */}
            <group ref={setKindRef('constructionRig')}>
              <mesh position={[0, 0.95, 0]} material={mats.rigYellow} castShadow>
                <boxGeometry args={[2.45, 1.35, 5.4]} />
              </mesh>
              <mesh position={[0, 2.02, 1.2]} material={mats.glass} castShadow>
                <boxGeometry args={[1.9, 1.1, 1.8]} />
              </mesh>
              <mesh position={[0, 1.95, -1.2]} material={mats.darkSteel} castShadow>
                <boxGeometry args={[1.4, 1.2, 2.6]} />
              </mesh>
              <mesh position={[0, 2.68, 1.2]} material={mats.amberGlow}>
                <cylinderGeometry args={[0.16, 0.2, 0.26, 10]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
