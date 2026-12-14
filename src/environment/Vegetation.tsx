import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROAD_CONFIG } from './constants';
import type { EnvironmentMaterialBank } from './materials';

interface VegetationProps {
  materials: EnvironmentMaterialBank;
}

interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

export function Vegetation({ materials }: VegetationProps) {
  const planterRef = useRef<THREE.InstancedMesh>(null);
  const soilRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const branchRef = useRef<THREE.InstancedMesh>(null);
  const crownMainRef = useRef<THREE.InstancedMesh>(null);
  const crownUpperRef = useRef<THREE.InstancedMesh>(null);
  const crownSideRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);

  const treeSpecs = useMemo<TreePlacement[]>(() => {
    const arr: TreePlacement[] = [];
    let seed = 3317;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let z = 20; z >= -266; z -= 18) {
      const nearCross = ROAD_CONFIG.crossStreetZs.some((cz) => Math.abs(z - cz) < 12.5);
      if (nearCross) continue;

      // Right sidewalk avenue trees
      arr.push({
        x: 10.2,
        z,
        scale: 0.88 + rand() * 0.28,
        rotY: rand() * Math.PI * 2,
      });

      // Left sidewalk avenue trees (between curb and viaduct piers)
      arr.push({
        x: -10.4,
        z: z - 5,
        scale: 0.86 + rand() * 0.26,
        rotY: rand() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  // Low rectangular hedge planters near block ends
  const shrubSpecs = useMemo(() => {
    const arr: Array<{ x: number; z: number; sx: number }> = [];
    for (let z = 12; z >= -260; z -= 22) {
      const nearCross = ROAD_CONFIG.crossStreetZs.some((cz) => Math.abs(z - cz) < 11.5);
      if (nearCross) continue;
      arr.push({ x: 13.1, z, sx: 1.0 });
      arr.push({ x: -13.1, z: z - 6, sx: 0.95 });
    }
    return arr;
  }, []);

  const planterGeo = useMemo(() => new THREE.BoxGeometry(2.1, 0.42, 2.1), []);
  const soilGeo = useMemo(() => new THREE.BoxGeometry(1.78, 0.36, 1.78), []);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.14, 0.24, 3.1, 8), []);
  const branchGeo = useMemo(() => new THREE.CylinderGeometry(0.06, 0.11, 1.6, 6), []);
  const crownGeo = useMemo(() => new THREE.DodecahedronGeometry(1.45, 1), []);
  const shrubGeo = useMemo(() => new THREE.BoxGeometry(1.1, 0.65, 3.2), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const leafPalette = ['#2d5a36', '#366840', '#274f30', '#3f7245', '#325f3b'];

    treeSpecs.forEach((t, i) => {
      const baseY = 0.2;
      const s = t.scale;

      // Stone tree planter
      if (planterRef.current) {
        dummy.position.set(t.x, baseY + 0.21, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        planterRef.current.setMatrixAt(i, dummy.matrix);
      }

      // Soil bed
      if (soilRef.current) {
        dummy.position.set(t.x, baseY + 0.26, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        soilRef.current.setMatrixAt(i, dummy.matrix);
      }

      // Tapered tree trunk
      if (trunkRef.current) {
        dummy.position.set(t.x, baseY + 0.42 + 1.5 * s, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);
      }

      // Angled secondary branch
      if (branchRef.current) {
        dummy.position.set(
          t.x + Math.cos(t.rotY) * 0.42 * s,
          baseY + 2.9 * s,
          t.z + Math.sin(t.rotY) * 0.42 * s,
        );
        dummy.rotation.set(0.35, t.rotY, 0.42);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        branchRef.current.setMatrixAt(i, dummy.matrix);
      }

      // 3-cluster organic canopy
      const leafColor = leafPalette[i % leafPalette.length];

      if (crownMainRef.current) {
        dummy.position.set(t.x, baseY + 4.35 * s, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.set(1.15 * s, 0.92 * s, 1.15 * s);
        dummy.updateMatrix();
        crownMainRef.current.setMatrixAt(i, dummy.matrix);
        crownMainRef.current.setColorAt(i, color.set(leafColor));
      }

      if (crownUpperRef.current) {
        dummy.position.set(
          t.x + Math.sin(t.rotY) * 0.45 * s,
          baseY + 5.25 * s,
          t.z + Math.cos(t.rotY) * 0.45 * s,
        );
        dummy.rotation.set(0.2, t.rotY + 1.1, 0.1);
        dummy.scale.set(0.84 * s, 0.78 * s, 0.84 * s);
        dummy.updateMatrix();
        crownUpperRef.current.setMatrixAt(i, dummy.matrix);
        crownUpperRef.current.setColorAt(i, color.set(leafPalette[(i + 1) % leafPalette.length]));
      }

      if (crownSideRef.current) {
        dummy.position.set(
          t.x - Math.cos(t.rotY) * 0.65 * s,
          baseY + 4.05 * s,
          t.z - Math.sin(t.rotY) * 0.65 * s,
        );
        dummy.rotation.set(-0.15, t.rotY + 2.1, -0.2);
        dummy.scale.set(0.8 * s, 0.72 * s, 0.8 * s);
        dummy.updateMatrix();
        crownSideRef.current.setMatrixAt(i, dummy.matrix);
        crownSideRef.current.setColorAt(i, color.set(leafPalette[(i + 2) % leafPalette.length]));
      }
    });

    [planterRef, soilRef, trunkRef, branchRef, crownMainRef, crownUpperRef, crownSideRef].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        ref.current.computeBoundingSphere();
      }
    });

    if (shrubRef.current) {
      shrubSpecs.forEach((sh, i) => {
        dummy.position.set(sh.x, 0.2 + 0.325, sh.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sh.sx, 1, 1);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, dummy.matrix);
        shrubRef.current!.setColorAt(i, color.set(i % 2 === 0 ? '#2f5e39' : '#3a6c43'));
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
      if (shrubRef.current.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
      shrubRef.current.computeBoundingSphere();
    }
  }, [treeSpecs, shrubSpecs]);

  useEffect(() => {
    return () => {
      planterGeo.dispose();
      soilGeo.dispose();
      trunkGeo.dispose();
      branchGeo.dispose();
      crownGeo.dispose();
      shrubGeo.dispose();
    };
  }, [planterGeo, soilGeo, trunkGeo, branchGeo, crownGeo, shrubGeo]);

  return (
    <group name="UrbanVegetation">
      <instancedMesh ref={planterRef} args={[planterGeo, materials.planterStone, treeSpecs.length]} castShadow receiveShadow />
      <instancedMesh ref={soilRef} args={[soilGeo, materials.soilDark, treeSpecs.length]} />
      <instancedMesh ref={trunkRef} args={[trunkGeo, materials.treeBark, treeSpecs.length]} castShadow />
      <instancedMesh ref={branchRef} args={[branchGeo, materials.treeBark, treeSpecs.length]} castShadow />
      <instancedMesh ref={crownMainRef} args={[crownGeo, materials.foliageLeaf, treeSpecs.length]} castShadow receiveShadow />
      <instancedMesh ref={crownUpperRef} args={[crownGeo, materials.foliageLeaf, treeSpecs.length]} castShadow />
      <instancedMesh ref={crownSideRef} args={[crownGeo, materials.foliageLeaf, treeSpecs.length]} castShadow />
      <instancedMesh ref={shrubRef} args={[shrubGeo, materials.foliageLeaf, shrubSpecs.length]} castShadow receiveShadow />
    </group>
  );
}
