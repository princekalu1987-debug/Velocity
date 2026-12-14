import type { CharacterAnimId } from '../character/types';
import type { GamePhase } from './types';

export interface AnimationQueryInput {
  phase: GamePhase;
  isGrounded: boolean;
  verticalVelocity: number;
  isSliding: boolean;
  laneChangeTimer: number;
  laneChangeDir: -1 | 0 | 1;
  landingTimer: number;
  forwardSpeed: number;
  hasSpeedBoost: boolean;
  hasHoverboard: boolean;
}

export interface AnimationCommand {
  anim: CharacterAnimId;
  playbackSpeed: number;
}

export class CharacterAnimationController {
  public resolve(input: AnimationQueryInput): AnimationCommand {
    if (input.phase === 'menu') {
      return { anim: 'Idle', playbackSpeed: 1.0 };
    }

    if (input.phase === 'gameover') {
      return { anim: 'HitReaction', playbackSpeed: 1.0 };
    }

    // In-air states take top priority during active gameplay
    if (!input.isGrounded) {
      if (input.verticalVelocity > 1.2) {
        return { anim: 'Jumping', playbackSpeed: 1.15 };
      }
      return { anim: 'Falling', playbackSpeed: 1.05 };
    }

    // Grounded slide
    if (input.isSliding) {
      return { anim: 'Sliding', playbackSpeed: 1.1 };
    }

    // Hoverboard surfing pose uses streamlined sprint/idle lean
    if (input.hasHoverboard) {
      if (input.laneChangeTimer > 0 && input.laneChangeDir !== 0) {
        return {
          anim: input.laneChangeDir < 0 ? 'LeftLane' : 'RightLane',
          playbackSpeed: 1.25,
        };
      }
      return { anim: 'Idle', playbackSpeed: 1.0 };
    }

    // Crisp lane dodge clip while banking sideways
    if (input.laneChangeTimer > 0 && input.laneChangeDir !== 0) {
      return {
        anim: input.laneChangeDir < 0 ? 'LeftLane' : 'RightLane',
        playbackSpeed: 1.35,
      };
    }

    // Brief compression on landing
    if (input.landingTimer > 0) {
      return { anim: 'Landing', playbackSpeed: 1.4 };
    }

    // Speed-scaled Running vs Sprinting locomotion
    if (input.hasSpeedBoost || input.forwardSpeed >= 24.5) {
      const sprintScale = Math.min(1.55, 0.9 + (input.forwardSpeed - 22) * 0.032);
      return { anim: 'Sprinting', playbackSpeed: sprintScale };
    }

    const runScale = Math.min(1.45, 0.85 + (input.forwardSpeed - 15) * 0.045);
    return { anim: 'Running', playbackSpeed: runScale };
  }
}
