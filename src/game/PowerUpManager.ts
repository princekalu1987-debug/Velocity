import type { ActivePowerUpState, PowerUpKind } from './types';

const BASE_DURATIONS: Record<PowerUpKind, number> = {
  magnet: 9.0,
  shield: 12.0,
  speedBoost: 5.5,
  coinMultiplier: 10.0,
  hoverboard: 11.0,
};

export class PowerUpManager {
  private active = new Map<PowerUpKind, ActivePowerUpState>();
  public invulnerableTimer = 0;

  public reset(): void {
    this.active.clear();
    this.invulnerableTimer = 0;
  }

  public activate(kind: PowerUpKind, upgradeLevel = 1): void {
    const bonusSeconds = Math.max(0, upgradeLevel - 1) * 2.0;
    const duration = BASE_DURATIONS[kind] + bonusSeconds;
    this.active.set(kind, {
      kind,
      remaining: duration,
      duration,
    });
  }

  public step(delta: number): void {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - delta);
    }

    for (const [kind, state] of this.active.entries()) {
      state.remaining -= delta;
      if (state.remaining <= 0) {
        this.active.delete(kind);
      }
    }
  }

  public has(kind: PowerUpKind): boolean {
    return this.active.has(kind);
  }

  public consumeProtection(): boolean {
    if (this.invulnerableTimer > 0) return true;

    if (this.active.has('speedBoost')) {
      // Speed boost rams cleanly through obstacles
      return true;
    }

    if (this.active.has('shield')) {
      this.active.delete('shield');
      this.invulnerableTimer = 1.35;
      return true;
    }

    if (this.active.has('hoverboard')) {
      this.active.delete('hoverboard');
      this.invulnerableTimer = 1.35;
      return true;
    }

    return false;
  }

  public getMultiplier(): number {
    return this.active.has('coinMultiplier') ? 2 : 1;
  }

  public getMagnetRadius(upgradeLevel = 1): number {
    if (!this.active.has('magnet')) return 0;
    return 7.5 + Math.max(0, upgradeLevel - 1) * 1.4;
  }

  public getActiveList(): ActivePowerUpState[] {
    return Array.from(this.active.values());
  }
}
