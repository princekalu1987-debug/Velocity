import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLLECTIBLE_POOL_SIZE } from './CollectibleManager';
import type { ActiveCollectible, PowerUpKind } from './types';

interface CollectiblesRendererProps {
  collectiblesRef: React.MutableRefObject<ActiveCollectible[]>;
}

const POWERUP_COLORS: Record<PowerUpKind, string> = {
  magnet: '#ec4899',
  shield: '#38bdf8',
  speedBoost: '#f97316',
  coinMultiplier: '#facc15',
  hoverboard: '#a855f7',
};

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function CollectiblesRenderer({ collectiblesRef }: CollectiblesRendererProps) {
  const coinRef = useRef<THREE.InstancedMesh>(null);
  const crystalRef = useRef<THREE.InstancedMesh>(null);
  const tokenRef = useRef<THREE.InstancedMesh>(null);
  const powerCoreRef = useRef<THREE.InstancedMesh>(null);
  const powerRingRef = useRef<THREE.InstancedMesh>(null);

  const geos = useMemo(() => {
    const coinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 18);
    coinGeo.rotateX(Math.PI / 2);
    const crystalGeo = new THREE.OctahedronGeometry(0.44, 0);
    const tokenGeo = new THREE.TorusGeometry(0.35, 0.1, 8, 18);
    const powerCoreGeo = new THREE.IcosahedronGeometry(0.42, 1);
    const powerRingGeo = new THREE.TorusGeometry(0.68, 0.045, 6, 20);
    return { coinGeo, crystalGeo, tokenGeo, powerCoreGeo, powerRingGeo };
  }, []);

  const mats = useMemo(() => {
    const coinMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#d97706',
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.92,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#22d3ee',
      emissive: '#0891b2',
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    const tokenMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#9333ea',
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.85,
    });
    const powerCoreMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffffff',
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.4,
    });
    const powerRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
    });
    return { coinMat, crystalMat, tokenMat, powerCoreMat, powerRingMat };
  }, []);

  useEffect(() => {
    if (powerCoreRef.current) {
      powerCoreRef.current.setColorAt(0, new THREE.Color('#ffffff'));
      if (powerCoreRef.current.instanceColor) powerCoreRef.current.instanceColor.needsUpdate = true;
    }
    if (powerRingRef.current) {
      powerRingRef.current.setColorAt(0, new THREE.Color('#ffffff'));
      if (powerRingRef.current.instanceColor) powerRingRef.current.instanceColor.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [geos, mats]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pool = collectiblesRef.current;

    let coinCount = 0;
    let crystalCount = 0;
    let tokenCount = 0;
    let powerCount = 0;

    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      if (!item.active) continue;

      const bob = Math.sin(t * 3.6 + item.id * 0.45) * 0.09;

      if (item.kind === 'collectible') {
        if (item.collectibleKind === 'coin' && coinRef.current && coinCount < COLLECTIBLE_POOL_SIZE) {
          _dummy.position.set(item.x, item.y + bob, item.z);
          _dummy.rotation.set(0, t * 3.2 + item.id * 0.3, 0);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          coinRef.current.setMatrixAt(coinCount++, _dummy.matrix);
        } else if (item.collectibleKind === 'crystal' && crystalRef.current && crystalCount < 32) {
          _dummy.position.set(item.x, item.y + bob, item.z);
          _dummy.rotation.set(0.3, t * 2.5 + item.id, 0);
          _dummy.scale.set(0.9, 1.3, 0.9);
          _dummy.updateMatrix();
          crystalRef.current.setMatrixAt(crystalCount++, _dummy.matrix);
        } else if (item.collectibleKind === 'token' && tokenRef.current && tokenCount < 32) {
          _dummy.position.set(item.x, item.y + bob, item.z);
          _dummy.rotation.set(0, t * 2.8 + item.id, 0);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          tokenRef.current.setMatrixAt(tokenCount++, _dummy.matrix);
        }
      } else if (item.kind === 'powerup' && powerCoreRef.current && powerRingRef.current && powerCount < 16) {
        const hex = POWERUP_COLORS[item.powerUpKind ?? 'magnet'];
        _color.set(hex);

        _dummy.position.set(item.x, item.y + bob * 1.4, item.z);
        _dummy.rotation.set(t * 1.6, t * 2.4, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        powerCoreRef.current.setMatrixAt(powerCount, _dummy.matrix);
        powerCoreRef.current.setColorAt(powerCount, _color);

        _dummy.rotation.set(Math.PI / 2 + Math.sin(t * 2) * 0.35, t * 2.1, 0);
        _dummy.updateMatrix();
        powerRingRef.current.setMatrixAt(powerCount, _dummy.matrix);
        powerRingRef.current.setColorAt(powerCount, _color);
        powerCount++;
      }
    }

    if (coinRef.current) {
      coinRef.current.count = coinCount;
      coinRef.current.instanceMatrix.needsUpdate = true;
    }
    if (crystalRef.current) {
      crystalRef.current.count = crystalCount;
      crystalRef.current.instanceMatrix.needsUpdate = true;
    }
    if (tokenRef.current) {
      tokenRef.current.count = tokenCount;
      tokenRef.current.instanceMatrix.needsUpdate = true;
    }
    if (powerCoreRef.current && powerRingRef.current) {
      powerCoreRef.current.count = powerCount;
      powerCoreRef.current.instanceMatrix.needsUpdate = true;
      if (powerCoreRef.current.instanceColor) powerCoreRef.current.instanceColor.needsUpdate = true;
      powerRingRef.current.count = powerCount;
      powerRingRef.current.instanceMatrix.needsUpdate = true;
      if (powerRingRef.current.instanceColor) powerRingRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group name="CollectiblesRenderer">
      <instancedMesh ref={coinRef} args={[geos.coinGeo, mats.coinMat, COLLECTIBLE_POOL_SIZE]} frustumCulled={false} />
      <instancedMesh ref={crystalRef} args={[geos.crystalGeo, mats.crystalMat, 32]} frustumCulled={false} />
      <instancedMesh ref={tokenRef} args={[geos.tokenGeo, mats.tokenMat, 32]} frustumCulled={false} />
      <instancedMesh ref={powerCoreRef} args={[geos.powerCoreGeo, mats.powerCoreMat, 16]} frustumCulled={false} />
      <instancedMesh ref={powerRingRef} args={[geos.powerRingGeo, mats.powerRingMat, 16]} frustumCulled={false} />
    </group>
  );
}
