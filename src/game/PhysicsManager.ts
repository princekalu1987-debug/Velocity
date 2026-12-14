export interface PhysicsState {
  y: number;
  vy: number;
  isGrounded: boolean;
  jumpsUsed: number;
  isSliding: boolean;
  slideTimer: number;
  landingTimer: number;
  forwardSpeed: number;
  distance: number;
}

export interface PhysicsStepEvents {
  landed: boolean;
  slideEnded: boolean;
}

const GRAVITY = -35.0;
const FAST_FALL_GRAVITY = -78.0;
const JUMP_VELOCITY = 13.6;
const DOUBLE_JUMP_VELOCITY = 12.2;
const SLIDE_DURATION = 0.72;
const LANDING_DURATION = 0.16;

const BASE_SPEED = 17.5;
const MAX_BASE_SPEED = 36.0;
const SPEED_ACCEL_PER_SEC = 0.24;
const BOOST_BONUS_SPEED = 11.5;

export class PhysicsManager {
  public state: PhysicsState = {
    y: 0,
    vy: 0,
    isGrounded: true,
    jumpsUsed: 0,
    isSliding: false,
    slideTimer: 0,
    landingTimer: 0,
    forwardSpeed: BASE_SPEED,
    distance: 0,
  };

  private fastFalling = false;

  public reset(): void {
    this.state.y = 0;
    this.state.vy = 0;
    this.state.isGrounded = true;
    this.state.jumpsUsed = 0;
    this.state.isSliding = false;
    this.state.slideTimer = 0;
    this.state.landingTimer = 0;
    this.state.forwardSpeed = BASE_SPEED;
    this.state.distance = 0;
    this.fastFalling = false;
  }

  public tryJump(allowDoubleJump: boolean): 'jump' | 'doubleJump' | null {
    if (this.state.isGrounded) {
      this.state.isGrounded = false;
      this.state.vy = JUMP_VELOCITY;
      this.state.jumpsUsed = 1;
      this.state.isSliding = false;
      this.state.slideTimer = 0;
      this.state.landingTimer = 0;
      this.fastFalling = false;
      return 'jump';
    }

    if (allowDoubleJump && this.state.jumpsUsed < 2) {
      this.state.vy = DOUBLE_JUMP_VELOCITY;
      this.state.jumpsUsed = 2;
      this.state.isSliding = false;
      this.state.slideTimer = 0;
      this.fastFalling = false;
      return 'doubleJump';
    }

    return null;
  }

  public trySlide(): boolean {
    if (!this.state.isGrounded) {
      // Mid-air fast-fall slam queues immediate slide on touchdown
      this.fastFalling = true;
      this.state.vy = Math.min(this.state.vy, -19.5);
      return false;
    }

    if (this.state.isSliding) {
      // Refresh slide window subtly if pressed near end
      if (this.state.slideTimer < 0.25) {
        this.state.slideTimer = SLIDE_DURATION;
        return true;
      }
      return false;
    }

    this.state.isSliding = true;
    this.state.slideTimer = SLIDE_DURATION;
    return true;
  }

  public step(delta: number, elapsedRunTime: number, hasSpeedBoost: boolean): PhysicsStepEvents {
    const events: PhysicsStepEvents = {
      landed: false,
      slideEnded: false,
    };

    // Progressive speed curve with temporary overdrive boost
    const naturalSpeed = Math.min(MAX_BASE_SPEED, BASE_SPEED + elapsedRunTime * SPEED_ACCEL_PER_SEC);
    const targetSpeed = naturalSpeed + (hasSpeedBoost ? BOOST_BONUS_SPEED : 0);
    const accelRate = targetSpeed > this.state.forwardSpeed ? 7.5 : 4.5;
    this.state.forwardSpeed += (targetSpeed - this.state.forwardSpeed) * Math.min(1, delta * accelRate);

    this.state.distance += this.state.forwardSpeed * delta;

    // Vertical kinematics
    if (!this.state.isGrounded) {
      const g = this.fastFalling ? FAST_FALL_GRAVITY : GRAVITY;
      this.state.vy += g * delta;
      this.state.y += this.state.vy * delta;

      if (this.state.y <= 0) {
        this.state.y = 0;
        this.state.vy = 0;
        this.state.isGrounded = true;
        this.state.jumpsUsed = 0;
        events.landed = true;

        if (this.fastFalling) {
          this.fastFalling = false;
          this.state.isSliding = true;
          this.state.slideTimer = SLIDE_DURATION;
        } else {
          this.state.landingTimer = LANDING_DURATION;
        }
      }
    }

    if (this.state.landingTimer > 0) {
      this.state.landingTimer = Math.max(0, this.state.landingTimer - delta);
    }

    if (this.state.isSliding) {
      this.state.slideTimer -= delta;
      if (this.state.slideTimer <= 0) {
        this.state.slideTimer = 0;
        this.state.isSliding = false;
        events.slideEnded = true;
      }
    }

    return events;
  }
}
