import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface ParticleBurstRequest {
  x: number;
  y: number;
  z: number;
  color: string;
  count: number;
  speed: number;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 180;
const _dummy = new THREE.Object3D();

export class ParticleController {
  private slots: ParticleSlot[] = [];

  constructor() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.5,
        size: 0.1,
        color: new THREE.Color('#fbbf24'),
      });
    }
  }

  public reset(): void {
    for (const s of this.slots) s.active = false;
  }

  public emit(req: ParticleBurstRequest): void {
    let spawned = 0;
    for (const s of this.slots) {
      if (s.active) continue;
      s.active = true;
      s.x = req.x + (Math.random() - 0.5) * 0.3;
      s.y = req.y + (Math.random() - 0.5) * 0.3;
      s.z = req.z + (Math.random() - 0.5) * 0.3;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.25) * Math.PI;
      const spd = req.speed * (0.55 + Math.random() * 0.75);
      s.vx = Math.cos(theta) * Math.cos(phi) * spd;
      s.vy = Math.abs(Math.sin(phi)) * spd + 1.2;
      s.vz = Math.sin(theta) * Math.cos(phi) * spd;
      s.age = 0;
      s.life = 0.28 + Math.random() * 0.25;
      s.size = 0.08 + Math.random() * 0.08;
      s.color.set(req.color);
      spawned++;
      if (spawned >= req.count) break;
    }
  }

  public getSlots(): ParticleSlot[] {
    return this.slots;
  }
}

export function ParticleManager({ controller }: { controller: ParticleController }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.OctahedronGeometry(1, 0), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
      }),
    [],
  );

  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.setColorAt(0, new THREE.Color('#ffffff'));
      if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
    }
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const mesh = meshRef.current;
    if (!mesh) return;

    const slots = controller.getSlots();
    let count = 0;

    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!s.active) continue;

      s.age += delta;
      if (s.age >= s.life) {
        s.active = false;
        continue;
      }

      s.vy -= 14 * delta;
      s.x += s.vx * delta;
      s.y += s.vy * delta;
      s.z += s.vz * delta;

      if (count < MAX_PARTICLES) {
        const t = 1 - s.age / s.life;
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(s.age * 8, s.age * 6, 0);
        _dummy.scale.setScalar(s.size * t);
        _dummy.updateMatrix();
        mesh.setMatrixAt(count, _dummy.matrix);
        mesh.setColorAt(count, s.color);
        count++;
      }
    }

    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, MAX_PARTICLES]} frustumCulled={false} />;
}
