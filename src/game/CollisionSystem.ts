import { ROAD_CONFIG } from '../environment/constants';
import type { ActiveCollectible, ActiveObstacle } from './types';

export interface PlayerHitbox {
  x: number;
  y: number;
  z: number;
  isSliding: boolean;
}

export interface CollisionResults {
  hitObstacle: ActiveObstacle | null;
  collectedItems: ActiveCollectible[];
  stuntClears: Array<'jump' | 'slide'>;
}

const PLAYER_HALF_WIDTH = 0.29;
const PLAYER_HALF_DEPTH = 0.26;
const STAND_HEIGHT = 1.66;
const SLIDE_HEIGHT = 0.76;

export class CollisionSystem {
  public evaluate(
    player: PlayerHitbox,
    obstacles: ActiveObstacle[],
    collectibles: ActiveCollectible[],
  ): CollisionResults {
    const results: CollisionResults = {
      hitObstacle: null,
      collectedItems: [],
      stuntClears: [],
    };

    const pMinX = player.x - PLAYER_HALF_WIDTH;
    const pMaxX = player.x + PLAYER_HALF_WIDTH;
    const pMinY = player.y;
    const pMaxY = player.y + (player.isSliding ? SLIDE_HEIGHT : STAND_HEIGHT);
    const pMinZ = player.z - PLAYER_HALF_DEPTH;
    const pMaxZ = player.z + PLAYER_HALF_DEPTH;

    // 1. Evaluate obstacle AABB intersections + stunt clears
    for (const obs of obstacles) {
      if (!obs.active) continue;

      const obsX = ROAD_CONFIG.laneCenters[obs.lane + 1];
      // Slight inner forgiveness margin so grazing edges doesn't feel unfair
      const halfW = Math.max(0.25, obs.width * 0.5 - 0.14);
      const halfD = Math.max(0.2, obs.depth * 0.5 - 0.12);

      const oMinX = obsX - halfW;
      const oMaxX = obsX + halfW;
      const oMinY = obs.bottomY;
      const oMaxY = obs.bottomY + obs.height;
      const oMinZ = obs.z - halfD;
      const oMaxZ = obs.z + halfD;

      const overlapX = pMinX <= oMaxX && pMaxX >= oMinX;
      const overlapY = pMinY < oMaxY && pMaxY > oMinY;
      const overlapZ = pMinZ <= oMaxZ && pMaxZ >= oMinZ;

      if (overlapX && overlapY && overlapZ && !obs.hitProcessed) {
        obs.hitProcessed = true;
        results.hitObstacle = obs;
      } else if (!obs.hitProcessed && obs.z - halfD > player.z + 0.65) {
        // Obstacle cleanly passed behind player: check if player performed jump/slide stunt in its lane
        if (Math.abs(player.x - obsX) < 1.2) {
          if (obs.category === 'low' && player.y > 0.35) {
            obs.hitProcessed = true;
            results.stuntClears.push('jump');
          } else if (obs.category === 'high' && player.isSliding) {
            obs.hitProcessed = true;
            results.stuntClears.push('slide');
          } else {
            obs.hitProcessed = true;
          }
        } else {
          obs.hitProcessed = true;
        }
      }
    }

    // 2. Evaluate collectibles & power-up pickups
    const playerCenterY = player.y + (player.isSliding ? 0.42 : 0.9);
    for (const item of collectibles) {
      if (!item.active) continue;

      const dx = Math.abs(player.x - item.x);
      const dy = Math.abs(playerCenterY - item.y);
      const dz = Math.abs(player.z - item.z);

      const pickupRadiusXZ = item.kind === 'powerup' ? 1.25 : 1.05;
      const pickupRadiusY = item.kind === 'powerup' ? 1.4 : 1.25;

      if (dx <= pickupRadiusXZ && dz <= pickupRadiusXZ && dy <= pickupRadiusY) {
        item.active = false;
        results.collectedItems.push(item);
      }
    }

    return results;
  }
}
