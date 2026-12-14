import type { ActiveObstacle, LaneIndex, ObstacleCategory, ObstacleKind } from './types';

export interface WaveLaneSlot {
  lane: LaneIndex;
  z: number;
  obstacleKind: ObstacleKind | null;
  category: ObstacleCategory | null;
}

export interface SpawnedWaveEvent {
  waveZ: number;
  slots: WaveLaneSlot[];
}

interface ObstacleDimensions {
  category: ObstacleCategory;
  width: number;
  height: number;
  depth: number;
  bottomY: number;
  speedOffset: number;
}

const OBSTACLE_SPECS: Record<ObstacleKind, ObstacleDimensions> = {
  barrier: { category: 'low', width: 2.75, height: 1.02, depth: 0.72, bottomY: 0, speedOffset: 0 },
  cones: { category: 'low', width: 2.4, height: 0.85, depth: 0.85, bottomY: 0, speedOffset: 0 },
  debris: { category: 'low', width: 2.55, height: 0.92, depth: 1.05, bottomY: 0, speedOffset: 0 },
  overheadSign: { category: 'high', width: 3.1, height: 1.55, depth: 0.55, bottomY: 1.06, speedOffset: 0 },
  hangingBarrier: { category: 'high', width: 3.1, height: 1.48, depth: 0.65, bottomY: 1.06, speedOffset: 0 },
  parkedVan: { category: 'large', width: 2.35, height: 2.42, depth: 5.4, bottomY: 0, speedOffset: 0 },
  movingBus: { category: 'large', width: 2.55, height: 3.0, depth: 10.2, bottomY: 0, speedOffset: 7.5 },
  constructionRig: { category: 'large', width: 2.55, height: 2.7, depth: 5.6, bottomY: 0, speedOffset: 0 },
};

const ALL_LANES: LaneIndex[] = [-1, 0, 1];
const LOW_KINDS: ObstacleKind[] = ['barrier', 'cones', 'debris'];
const HIGH_KINDS: ObstacleKind[] = ['overheadSign', 'hangingBarrier'];
const LARGE_STATIC_KINDS: ObstacleKind[] = ['parkedVan', 'constructionRig'];

export const OBSTACLE_POOL_SIZE = 24;

export class ObstacleManager {
  public pool: ActiveObstacle[] = [];
  private nextId = 1;
  private nextWaveZ = -48;
  private waveCount = 0;

  constructor() {
    for (let i = 0; i < OBSTACLE_POOL_SIZE; i++) {
      this.pool.push({
        id: 0,
        kind: 'barrier',
        category: 'low',
        lane: 0,
        z: 999,
        speedOffset: 0,
        width: 2.6,
        height: 1.0,
        depth: 0.7,
        bottomY: 0,
        active: false,
        hitProcessed: false,
      });
    }
  }

  public reset(): void {
    this.nextWaveZ = -46;
    this.waveCount = 0;
    for (const obs of this.pool) {
      obs.active = false;
      obs.hitProcessed = false;
      obs.z = 999;
    }
  }

  private allocate(kind: ObstacleKind, lane: LaneIndex, z: number): ActiveObstacle | null {
    const slot = this.pool.find((o) => !o.active);
    if (!slot) return null;
    const spec = OBSTACLE_SPECS[kind];
    slot.id = this.nextId++;
    slot.kind = kind;
    slot.category = spec.category;
    slot.lane = lane;
    slot.z = z;
    slot.speedOffset = spec.speedOffset;
    slot.width = spec.width;
    slot.height = spec.height;
    slot.depth = spec.depth;
    slot.bottomY = spec.bottomY;
    slot.active = true;
    slot.hitProcessed = false;
    return slot;
  }

  private pickRandom<T>(arr: readonly T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  public step(delta: number, playerZ: number, playerSpeed: number): SpawnedWaveEvent[] {
    const spawnedWaves: SpawnedWaveEvent[] = [];

    // Advance dynamic moving obstacles (buses driving toward player) & recycle passed obstacles
    for (const obs of this.pool) {
      if (!obs.active) continue;
      if (obs.speedOffset > 0) {
        obs.z += obs.speedOffset * delta;
      }
      if (obs.z > playerZ + 18) {
        obs.active = false;
      }
    }

    // Spawn ahead up to 175m in front of player
    const horizonZ = playerZ - 175;
    while (this.nextWaveZ > horizonZ) {
      const wave = this.spawnWave(this.nextWaveZ, playerSpeed);
      spawnedWaves.push(wave);

      // Fair spacing scales smoothly with speed (minimum ~24m, wider if wave had a moving bus)
      const hasBus = wave.slots.some((s) => s.obstacleKind === 'movingBus');
      const baseGap = Math.max(24, Math.min(44, 15.5 + playerSpeed * 0.65));
      const busBonus = hasBus ? 10 : 0;
      this.nextWaveZ -= baseGap + busBonus + Math.random() * 5;
    }

    return spawnedWaves;
  }

  private spawnWave(waveZ: number, playerSpeed: number): SpawnedWaveEvent {
    this.waveCount += 1;
    const difficulty = Math.min(1, Math.max(0, (playerSpeed - 17.5) / 18.5));

    // Guarantee at least one completely open or jump/slide-clearable path per wave
    const shuffledLanes = [...ALL_LANES].sort(() => Math.random() - 0.5);
    const safeLane = shuffledLanes[0];
    const secondLane = shuffledLanes[1];
    const thirdLane = shuffledLanes[2];

    const slots: WaveLaneSlot[] = ALL_LANES.map((lane) => ({
      lane,
      z: waveZ,
      obstacleKind: null,
      category: null,
    }));

    const assign = (lane: LaneIndex, kind: ObstacleKind, zOffset = 0) => {
      const created = this.allocate(kind, lane, waveZ + zOffset);
      if (!created) return;
      const entry = slots.find((s) => s.lane === lane);
      if (entry) {
        entry.obstacleKind = kind;
        entry.category = created.category;
      }
    };

    const roll = Math.random();

    if (this.waveCount <= 2) {
      // Friendly opening waves: single low or high obstacle so controls feel crisp immediately
      const kind = this.waveCount === 1 ? 'barrier' : 'overheadSign';
      assign(secondLane, kind);
    } else if (roll < 0.25) {
      // Single or double low hurdle across 2 lanes, 1 lane wide open
      assign(secondLane, this.pickRandom(LOW_KINDS));
      if (Math.random() < 0.45 + difficulty * 0.35) {
        assign(thirdLane, this.pickRandom(LOW_KINDS));
      }
    } else if (roll < 0.48) {
      // Overhead slide gate + flanking obstacle, leaving 1 lane free
      assign(secondLane, this.pickRandom(HIGH_KINDS));
      if (Math.random() < 0.55) {
        assign(thirdLane, this.pickRandom(LARGE_STATIC_KINDS));
      }
    } else if (roll < 0.72) {
      // Classic Subway-style two large vehicles / rigs blocking 2 lanes, forcing a crisp lane switch
      assign(secondLane, this.pickRandom(LARGE_STATIC_KINDS));
      if (Math.random() < 0.65 + difficulty * 0.25) {
        assign(thirdLane, Math.random() < 0.5 ? this.pickRandom(LOW_KINDS) : this.pickRandom(LARGE_STATIC_KINDS));
      }
    } else if (roll < 0.88) {
      // Oncoming Express Moving Bus in one lane + optional low hurdle in another (safeLane always clear!)
      assign(secondLane, 'movingBus', -14);
      if (Math.random() < 0.5 + difficulty * 0.3) {
        assign(thirdLane, this.pickRandom(HIGH_KINDS));
      }
    } else {
      // Skill combo: safeLane gets a jump/slide skill obstacle while other 2 lanes are large blockers!
      assign(secondLane, this.pickRandom(LARGE_STATIC_KINDS));
      assign(thirdLane, this.pickRandom(LARGE_STATIC_KINDS));
      assign(safeLane, Math.random() < 0.5 ? this.pickRandom(LOW_KINDS) : this.pickRandom(HIGH_KINDS));
    }

    return { waveZ, slots };
  }
}
