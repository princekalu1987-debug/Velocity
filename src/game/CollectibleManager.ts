import * as THREE from 'three';
import { ROAD_CONFIG } from '../environment/constants';
import type { SpawnedWaveEvent } from './ObstacleManager';
import type { ActiveCollectible, CollectibleKind, LaneIndex, PowerUpKind } from './types';

export const COLLECTIBLE_POOL_SIZE = 128;

const POWERUP_KINDS: PowerUpKind[] = [
  'magnet',
  'shield',
  'speedBoost',
  'coinMultiplier',
  'hoverboard',
];

export class CollectibleManager {
  public pool: ActiveCollectible[] = [];
  private nextId = 1;
  private wavesSincePowerUp = 0;

  constructor() {
    for (let i = 0; i < COLLECTIBLE_POOL_SIZE; i++) {
      this.pool.push({
        id: 0,
        kind: 'collectible',
        collectibleKind: 'coin',
        lane: 0,
        x: 0,
        y: 0.9,
        z: 999,
        active: false,
        magnetized: false,
      });
    }
  }

  public reset(): void {
    this.wavesSincePowerUp = 0;
    for (const item of this.pool) {
      item.active = false;
      item.magnetized = false;
      item.z = 999;
    }
  }

  private allocateCollectible(
    collectibleKind: CollectibleKind,
    lane: LaneIndex,
    y: number,
    z: number,
  ): void {
    const slot = this.pool.find((c) => !c.active);
    if (!slot) return;
    slot.id = this.nextId++;
    slot.kind = 'collectible';
    slot.collectibleKind = collectibleKind;
    slot.powerUpKind = undefined;
    slot.lane = lane;
    slot.x = ROAD_CONFIG.laneCenters[lane + 1];
    slot.y = y;
    slot.z = z;
    slot.active = true;
    slot.magnetized = false;
  }

  private allocatePowerUp(powerUpKind: PowerUpKind, lane: LaneIndex, y: number, z: number): void {
    const slot = this.pool.find((c) => !c.active);
    if (!slot) return;
    slot.id = this.nextId++;
    slot.kind = 'powerup';
    slot.collectibleKind = undefined;
    slot.powerUpKind = powerUpKind;
    slot.lane = lane;
    slot.x = ROAD_CONFIG.laneCenters[lane + 1];
    slot.y = y;
    slot.z = z;
    slot.active = true;
    slot.magnetized = false;
  }

  public spawnForWaves(waves: SpawnedWaveEvent[]): void {
    for (const wave of waves) {
      this.wavesSincePowerUp += 1;

      const clearSlots = wave.slots.filter((s) => s.obstacleKind === null);
      const lowSlots = wave.slots.filter((s) => s.category === 'low');
      const highSlots = wave.slots.filter((s) => s.category === 'high');

      // 1. Place coin arcs over low jumpable obstacles
      if (lowSlots.length > 0 && Math.random() < 0.78) {
        const target = lowSlots[0];
        for (let i = -2; i <= 2; i++) {
          const arcY = 1.05 + (1 - (i * i) / 6) * 1.45;
          this.allocateCollectible('coin', target.lane, arcY, target.z + i * 2.1);
        }
      }

      // 2. Place low coin lines under high slide gates
      if (highSlots.length > 0 && Math.random() < 0.78) {
        const target = highSlots[0];
        for (let i = -1; i <= 1; i++) {
          this.allocateCollectible('coin', target.lane, 0.55, target.z + i * 2.2);
        }
      }

      // 3. Place lane coin trails or special crystal / token / power-up in a clear lane
      if (clearSlots.length > 0) {
        const chosen = clearSlots[Math.floor(Math.random() * clearSlots.length)];

        if (this.wavesSincePowerUp >= 5 && Math.random() < 0.55) {
          const pKind = POWERUP_KINDS[Math.floor(Math.random() * POWERUP_KINDS.length)];
          this.allocatePowerUp(pKind, chosen.lane, 1.15, wave.waveZ - 6);
          this.wavesSincePowerUp = 0;
        } else if (Math.random() < 0.22) {
          this.allocateCollectible('crystal', chosen.lane, 1.15, wave.waveZ);
        } else if (Math.random() < 0.18) {
          this.allocateCollectible('token', chosen.lane, 1.15, wave.waveZ);
        } else {
          const count = 4 + Math.floor(Math.random() * 2);
          for (let i = 0; i < count; i++) {
            this.allocateCollectible('coin', chosen.lane, 0.9, wave.waveZ - i * 2.4 + 4);
          }
        }
      }
    }
  }

  public step(
    delta: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    magnetRadius: number,
  ): void {
    const magnetRadiusSq = magnetRadius * magnetRadius;
    const pullTargetY = playerY + 0.95;

    for (const item of this.pool) {
      if (!item.active) continue;

      if (item.z > playerZ + 12) {
        item.active = false;
        continue;
      }

      if (magnetRadius > 0 && item.kind === 'collectible') {
        const dx = playerX - item.x;
        const dy = pullTargetY - item.y;
        const dz = playerZ - item.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (item.magnetized || distSq <= magnetRadiusSq) {
          item.magnetized = true;
          const pullRate = 14.0;
          item.x = THREE.MathUtils.damp(item.x, playerX, pullRate, delta);
          item.y = THREE.MathUtils.damp(item.y, pullTargetY, pullRate, delta);
          item.z = THREE.MathUtils.damp(item.z, playerZ, pullRate, delta);
        }
      }
    }
  }
}
