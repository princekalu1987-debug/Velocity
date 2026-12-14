import * as THREE from 'three';
import { ROAD_CONFIG } from '../environment/constants';
import type { LaneIndex } from './types';

export type PlayerActionType = 'left' | 'right' | 'jump' | 'slide';

export interface PlayerMovementState {
  lane: LaneIndex;
  x: number;
  lateralVelocity: number;
  bankRoll: number;
  laneChangeTimer: number;
  laneChangeDir: -1 | 0 | 1;
}

const LANE_CENTERS = ROAD_CONFIG.laneCenters; // [-4, 0, +4]
const LANE_SWITCH_DURATION = 0.24;

export class PlayerController {
  public state: PlayerMovementState = {
    lane: 0,
    x: 0,
    lateralVelocity: 0,
    bankRoll: 0,
    laneChangeTimer: 0,
    laneChangeDir: 0,
  };

  private queuedActions: PlayerActionType[] = [];

  public reset(): void {
    this.state.lane = 0;
    this.state.x = 0;
    this.state.lateralVelocity = 0;
    this.state.bankRoll = 0;
    this.state.laneChangeTimer = 0;
    this.state.laneChangeDir = 0;
    this.queuedActions.length = 0;
  }

  public enqueueAction(action: PlayerActionType): void {
    // Keep buffer bounded so rapid taps feel snappy without stale backlog
    if (this.queuedActions.length >= 2) {
      this.queuedActions.shift();
    }
    this.queuedActions.push(action);
  }

  public shiftQueuedAction(): PlayerActionType | undefined {
    return this.queuedActions.shift();
  }

  public switchLane(dir: -1 | 1): boolean {
    const nextLane = Math.max(-1, Math.min(1, this.state.lane + dir)) as LaneIndex;
    if (nextLane === this.state.lane) return false;
    this.state.lane = nextLane;
    this.state.laneChangeDir = dir;
    this.state.laneChangeTimer = LANE_SWITCH_DURATION;
    return true;
  }

  public step(delta: number): void {
    const targetX = LANE_CENTERS[this.state.lane + 1];
    const prevX = this.state.x;
    const nextX = THREE.MathUtils.damp(prevX, targetX, 16.5, delta);
    this.state.x = nextX;
    this.state.lateralVelocity = delta > 0.0001 ? (nextX - prevX) / delta : 0;

    // Bank into the turn: character faces -Z (rotationY = Math.PI), so bankRoll < 0 leans left (-X)
    const desiredBank = THREE.MathUtils.clamp(this.state.lateralVelocity * 0.016, -0.22, 0.22);
    this.state.bankRoll = THREE.MathUtils.damp(this.state.bankRoll, desiredBank, 14, delta);

    if (this.state.laneChangeTimer > 0) {
      this.state.laneChangeTimer = Math.max(0, this.state.laneChangeTimer - delta);
      if (this.state.laneChangeTimer === 0) {
        this.state.laneChangeDir = 0;
      }
    }
  }
}
