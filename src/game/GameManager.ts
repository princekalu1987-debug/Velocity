import * as THREE from 'three';
import type { CharacterAppearance } from '../character/types';
import type { RunnerVisualState } from '../character/VelocityRunner';
import { AudioManager } from './AudioManager';
import type { CameraTargetState } from './CameraController';
import { CHARACTER_PERSONAS, OUTFIT_CATALOG, UPGRADE_CATALOG } from './catalog';
import { CharacterAnimationController } from './CharacterAnimationController';
import { CollectibleManager } from './CollectibleManager';
import { CollisionSystem } from './CollisionSystem';
import { MissionManager } from './MissionManager';
import { ObstacleManager } from './ObstacleManager';
import { ParticleController } from './ParticleManager';
import { PerformanceManager } from './PerformanceManager';
import { PhysicsManager } from './PhysicsManager';
import { PlayerController, type PlayerActionType } from './PlayerController';
import { PowerUpManager } from './PowerUpManager';
import { SaveManager } from './SaveManager';
import { ScoreManager } from './ScoreManager';
import type { GamePhase, GameSettings, HudSnapshot, SaveData } from './types';

export class GameManager {
  public readonly saveManager: SaveManager;
  public readonly physics: PhysicsManager;
  public readonly player: PlayerController;
  public readonly animController: CharacterAnimationController;
  public readonly obstacles: ObstacleManager;
  public readonly collectibles: CollectibleManager;
  public readonly collision: CollisionSystem;
  public readonly powerUps: PowerUpManager;
  public readonly score: ScoreManager;
  public readonly missions: MissionManager;
  public readonly audio: AudioManager;
  public readonly particles: ParticleController;
  public readonly performance: PerformanceManager;

  public phase: GamePhase = 'menu';
  public elapsedRunTime = 0;

  // Mutable 60 FPS visual refs consumed directly inside R3F useFrame loops
  public readonly playerZRef = { current: 0 };
  public readonly runnerVisualRef: { current: RunnerVisualState } = {
    current: {
      x: 0,
      y: 0,
      z: 0,
      bankRoll: 0,
      rotationY: 0.25,
      anim: 'Idle',
      playbackSpeed: 1,
      hasShield: false,
      hasHoverboard: false,
      invulnerable: false,
      paused: false,
    },
  };
  public readonly cameraStateRef: { current: CameraTargetState } = {
    current: {
      phase: 'menu',
      playerX: 0,
      playerY: 0,
      playerZ: 0,
      speed: 17.5,
      hasSpeedBoost: false,
      cameraShakeEnabled: true,
      shakeTimer: 0,
      shakeIntensity: 0.22,
    },
  };
  public readonly obstaclesRef: { current: ObstacleManager['pool'] };
  public readonly collectiblesRef: { current: CollectibleManager['pool'] };

  private footstepClock = 0;
  private boostTrailClock = 0;
  private uiEmitClock = 0;
  private runCommitted = false;

  private onHudListeners = new Set<(hud: HudSnapshot) => void>();
  private onSaveListeners = new Set<(save: SaveData) => void>();

  constructor() {
    this.saveManager = new SaveManager();
    this.physics = new PhysicsManager();
    this.player = new PlayerController();
    this.animController = new CharacterAnimationController();
    this.obstacles = new ObstacleManager();
    this.collectibles = new CollectibleManager();
    this.collision = new CollisionSystem();
    this.powerUps = new PowerUpManager();
    this.score = new ScoreManager();
    this.missions = new MissionManager(this.saveManager);
    this.audio = new AudioManager(this.saveManager.getData().settings);
    this.particles = new ParticleController();
    this.performance = new PerformanceManager();

    this.obstaclesRef = { current: this.obstacles.pool };
    this.collectiblesRef = { current: this.collectibles.pool };
    this.cameraStateRef.current.cameraShakeEnabled = this.saveManager.getData().settings.cameraShakeEnabled;
  }

  public subscribeHud(listener: (hud: HudSnapshot) => void): () => void {
    this.onHudListeners.add(listener);
    listener(this.getHudSnapshot());
    return () => {
      this.onHudListeners.delete(listener);
    };
  }

  public subscribeSave(listener: (save: SaveData) => void): () => void {
    this.onSaveListeners.add(listener);
    listener(this.saveManager.getData());
    return () => {
      this.onSaveListeners.delete(listener);
    };
  }

  private emitHud(): void {
    const snap = this.getHudSnapshot();
    this.onHudListeners.forEach((fn) => fn(snap));
  }

  private emitSave(): void {
    const data = this.saveManager.getData();
    this.onSaveListeners.forEach((fn) => fn(data));
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      phase: this.phase,
      score: this.score.score,
      distance: this.score.distance,
      coins: this.score.coins,
      crystals: this.score.crystals,
      tokens: this.score.tokens,
      speed: Math.round(this.physics.state.forwardSpeed),
      multiplier: this.powerUps.getMultiplier(),
      lane: this.player.state.lane,
      activePowerUps: this.powerUps.getActiveList().map((p) => ({ ...p })),
      hasShield: this.powerUps.has('shield'),
      hasHoverboard: this.powerUps.has('hoverboard'),
      isNewBest: this.score.isNewBest,
      activeAnim: this.runnerVisualRef.current.anim,
      fps: this.performance.currentFps,
    };
  }

  public getCurrentAppearance(): CharacterAppearance {
    const save = this.saveManager.getData();
    const persona =
      CHARACTER_PERSONAS.find((c) => c.id === save.selectedCharacterId) ?? CHARACTER_PERSONAS[0];
    const outfit =
      OUTFIT_CATALOG.find((o) => o.id === save.selectedOutfitId) ?? OUTFIT_CATALOG[0];

    return {
      skinBase: persona.skinBase,
      skinShadow: persona.skinShadow,
      hairColor: persona.hairColor,
      hairHighlight: persona.hairHighlight,
      eyeColor: persona.eyeColor,
      hasCheekStripes: persona.hasCheekStripes,
      hasVisor: persona.hasVisor,
      jacketPrimary: outfit.jacketPrimary,
      jacketSecondary: outfit.jacketSecondary,
      pantsBase: outfit.pantsBase,
      accentGlow: outfit.accentGlow,
      shoeAccent: outfit.shoeAccent,
    };
  }

  public startRun(): void {
    this.audio.unlock();
    this.audio.play('uiClick');
    this.audio.startMusic();

    this.phase = 'playing';
    this.elapsedRunTime = 0;
    this.runCommitted = false;
    this.footstepClock = 0;
    this.boostTrailClock = 0;

    this.physics.reset();
    this.player.reset();
    this.obstacles.reset();
    this.collectibles.reset();
    this.powerUps.reset();
    this.particles.reset();
    this.missions.resetRun();
    this.score.reset(this.saveManager.getData().bestScore);

    this.playerZRef.current = 0;
    this.runnerVisualRef.current = {
      x: 0,
      y: 0,
      z: 0,
      bankRoll: 0,
      rotationY: Math.PI,
      anim: 'Running',
      playbackSpeed: 1,
      hasShield: false,
      hasHoverboard: false,
      invulnerable: false,
      paused: false,
    };
    this.cameraStateRef.current.phase = 'playing';
    this.cameraStateRef.current.playerX = 0;
    this.cameraStateRef.current.playerY = 0;
    this.cameraStateRef.current.playerZ = 0;
    this.cameraStateRef.current.shakeTimer = 0;

    // Seed initial waves ahead so first 2 seconds feel lively right away
    const initialWaves = this.obstacles.step(0, 0, this.physics.state.forwardSpeed);
    this.collectibles.spawnForWaves(initialWaves);

    this.emitHud();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.runnerVisualRef.current.paused = true;
    this.cameraStateRef.current.phase = 'paused';
    this.audio.play('uiClick');
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.runnerVisualRef.current.paused = false;
    this.cameraStateRef.current.phase = 'playing';
    this.audio.play('uiClick');
    this.emitHud();
  }

  public returnToMenu(): void {
    this.audio.play('uiClick');
    this.audio.stopMusic();
    this.phase = 'menu';
    this.physics.reset();
    this.player.reset();
    this.obstacles.reset();
    this.collectibles.reset();
    this.powerUps.reset();
    this.particles.reset();

    this.playerZRef.current = 0;
    this.runnerVisualRef.current = {
      x: 0,
      y: 0,
      z: 0,
      bankRoll: 0,
      rotationY: 0.25,
      anim: 'Idle',
      playbackSpeed: 1,
      hasShield: false,
      hasHoverboard: false,
      invulnerable: false,
      paused: false,
    };
    this.cameraStateRef.current.phase = 'menu';
    this.cameraStateRef.current.playerX = 0;
    this.cameraStateRef.current.playerY = 0;
    this.cameraStateRef.current.playerZ = 0;
    this.cameraStateRef.current.shakeTimer = 0;

    this.emitHud();
  }

  public handleInputAction(action: PlayerActionType): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.player.enqueueAction(action);
  }

  private processInputBuffer(): void {
    const save = this.saveManager.getData();
    let action = this.player.shiftQueuedAction();
    while (action) {
      if (action === 'left') {
        if (this.player.switchLane(-1)) {
          this.audio.play('lane');
        }
      } else if (action === 'right') {
        if (this.player.switchLane(1)) {
          this.audio.play('lane');
        }
      } else if (action === 'jump') {
        const res = this.physics.tryJump(save.settings.doubleJumpEnabled);
        if (res === 'jump') {
          this.audio.play('jump');
          this.missions.recordProgress({ jumpsGained: 1 });
          this.particles.emit({
            x: this.player.state.x,
            y: 0.15,
            z: this.playerZRef.current,
            color: '#a855f7',
            count: 7,
            speed: 3.4,
          });
        } else if (res === 'doubleJump') {
          this.audio.play('doubleJump');
          this.missions.recordProgress({ jumpsGained: 1 });
          this.particles.emit({
            x: this.player.state.x,
            y: this.physics.state.y + 0.15,
            z: this.playerZRef.current,
            color: '#22d3ee',
            count: 10,
            speed: 4.5,
          });
        }
      } else if (action === 'slide') {
        if (this.physics.trySlide()) {
          this.audio.play('slide');
          this.missions.recordProgress({ slidesGained: 1 });
        }
      }
      action = this.player.shiftQueuedAction();
    }
  }

  private triggerGameOver(): void {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.audio.stopMusic();
    this.audio.play('hit');
    this.audio.play('gameover');

    this.cameraStateRef.current.phase = 'gameover';
    this.cameraStateRef.current.shakeTimer = 0.32;
    this.cameraStateRef.current.shakeIntensity = 0.28;

    this.runnerVisualRef.current.anim = 'HitReaction';
    this.runnerVisualRef.current.playbackSpeed = 1.0;
    this.runnerVisualRef.current.hasShield = false;
    this.runnerVisualRef.current.hasHoverboard = false;
    this.runnerVisualRef.current.invulnerable = false;

    this.particles.emit({
      x: this.player.state.x,
      y: this.physics.state.y + 0.9,
      z: this.playerZRef.current,
      color: '#ef4444',
      count: 24,
      speed: 7.5,
    });

    if (!this.runCommitted) {
      this.runCommitted = true;
      const save = this.saveManager.getData();
      this.saveManager.save({
        ...save,
        bestScore: Math.max(save.bestScore, this.score.score),
        bestDistance: Math.max(save.bestDistance, this.score.distance),
        totalCoins: save.totalCoins + this.score.coins,
        totalCrystals: save.totalCrystals + this.score.crystals,
        totalRuns: save.totalRuns + 1,
      });
      this.missions.commitRunToSave();
      this.emitSave();
    }

    this.emitHud();
  }

  public stepFrame(rawDelta: number): void {
    const delta = Math.min(rawDelta, 0.05);
    this.performance.sample(delta);

    if (this.phase === 'menu') {
      // Gentle showcase rotation on main menu
      this.runnerVisualRef.current.rotationY = THREE.MathUtils.damp(
        this.runnerVisualRef.current.rotationY,
        0.24,
        5,
        delta,
      );
      this.runnerVisualRef.current.anim = 'Idle';
      return;
    }

    if (this.phase === 'paused' || this.phase === 'gameover') {
      return;
    }

    // 1. Input & Power-ups
    this.elapsedRunTime += delta;
    this.processInputBuffer();
    this.powerUps.step(delta);

    const hasSpeedBoost = this.powerUps.has('speedBoost');
    const hasHoverboard = this.powerUps.has('hoverboard');
    const hasShield = this.powerUps.has('shield');
    const save = this.saveManager.getData();

    // 2. Player lateral & vertical physics
    const prevDistance = this.physics.state.distance;
    const physEvents = this.physics.step(delta, this.elapsedRunTime, hasSpeedBoost);
    this.player.step(delta);

    const playerZ = -this.physics.state.distance;
    this.playerZRef.current = playerZ;

    if (physEvents.landed) {
      this.audio.play('land');
      this.particles.emit({
        x: this.player.state.x,
        y: 0.1,
        z: playerZ,
        color: '#cbd5e1',
        count: 6,
        speed: 2.8,
      });
    }

    // 3. Score progression
    const deltaDist = this.physics.state.distance - prevDistance;
    const multiplier = this.powerUps.getMultiplier();
    this.score.updateDistance(this.physics.state.distance, multiplier, deltaDist);
    this.missions.recordProgress({
      distance: this.score.distance,
      score: this.score.score,
    });

    // 4. World waves & collectible magnet step
    const spawnedWaves = this.obstacles.step(delta, playerZ, this.physics.state.forwardSpeed);
    if (spawnedWaves.length > 0) {
      this.collectibles.spawnForWaves(spawnedWaves);
    }

    const magnetLvl = save.upgrades.magnet ?? 1;
    const magnetRadius = this.powerUps.getMagnetRadius(magnetLvl);
    this.collectibles.step(delta, this.player.state.x, this.physics.state.y, playerZ, magnetRadius);

    // 5. Collision & Pickup Evaluation
    const collisions = this.collision.evaluate(
      {
        x: this.player.state.x,
        y: this.physics.state.y,
        z: playerZ,
        isSliding: this.physics.state.isSliding,
      },
      this.obstacles.pool,
      this.collectibles.pool,
    );

    for (const stunt of collisions.stuntClears) {
      this.score.addStuntBonus(stunt, multiplier);
    }

    for (const item of collisions.collectedItems) {
      if (item.kind === 'collectible') {
        if (item.collectibleKind === 'coin') {
          const gained = this.score.addCoin(multiplier);
          this.missions.recordProgress({ coinsGained: gained });
          this.audio.play('coin');
          this.particles.emit({
            x: item.x,
            y: item.y,
            z: item.z,
            color: '#fbbf24',
            count: 7,
            speed: 4.2,
          });
        } else if (item.collectibleKind === 'crystal') {
          this.score.addCrystal(multiplier);
          this.missions.recordProgress({ crystalsGained: 1 });
          this.audio.play('crystal');
          this.particles.emit({
            x: item.x,
            y: item.y,
            z: item.z,
            color: '#22d3ee',
            count: 14,
            speed: 5.5,
          });
        } else if (item.collectibleKind === 'token') {
          this.score.addToken(multiplier);
          this.audio.play('crystal');
          this.particles.emit({
            x: item.x,
            y: item.y,
            z: item.z,
            color: '#c084fc',
            count: 12,
            speed: 5.0,
          });
        }
      } else if (item.kind === 'powerup' && item.powerUpKind) {
        const upgLevel = save.upgrades[item.powerUpKind] ?? 1;
        this.powerUps.activate(item.powerUpKind, upgLevel);
        this.missions.recordProgress({ powerUpsGained: 1 });
        this.audio.play('powerup');
        this.particles.emit({
          x: item.x,
          y: item.y,
          z: item.z,
          color: '#38bdf8',
          count: 18,
          speed: 6.2,
        });
      }
    }

    if (collisions.hitObstacle) {
      const protectedHit = this.powerUps.consumeProtection();
      if (protectedHit) {
        collisions.hitObstacle.active = false;
        this.audio.play('shieldBreak');
        this.cameraStateRef.current.shakeTimer = 0.24;
        this.cameraStateRef.current.shakeIntensity = 0.18;
        this.particles.emit({
          x: this.player.state.x,
          y: this.physics.state.y + 1.0,
          z: playerZ - 0.5,
          color: '#38bdf8',
          count: 20,
          speed: 7.0,
        });
      } else {
        this.triggerGameOver();
        return;
      }
    }

    // 6. Footsteps & Boost trail VFX
    if (this.physics.state.isGrounded && !this.physics.state.isSliding && !hasHoverboard) {
      this.footstepClock += delta * (this.physics.state.forwardSpeed / 17.5);
      if (this.footstepClock >= 0.34) {
        this.footstepClock = 0;
        this.audio.play('footstep');
      }
    }

    if (hasSpeedBoost || hasHoverboard) {
      this.boostTrailClock += delta;
      if (this.boostTrailClock >= 0.06) {
        this.boostTrailClock = 0;
        this.particles.emit({
          x: this.player.state.x,
          y: this.physics.state.y + 0.25,
          z: playerZ + 0.4,
          color: hasSpeedBoost ? '#f97316' : '#a855f7',
          count: 2,
          speed: 2.2,
        });
      }
    }

    // 7. Resolve Animation & Update Mutable Visual/Camera Refs
    const animCmd = this.animController.resolve({
      phase: this.phase,
      isGrounded: this.physics.state.isGrounded,
      verticalVelocity: this.physics.state.vy,
      isSliding: this.physics.state.isSliding,
      laneChangeTimer: this.player.state.laneChangeTimer,
      laneChangeDir: this.player.state.laneChangeDir,
      landingTimer: this.physics.state.landingTimer,
      forwardSpeed: this.physics.state.forwardSpeed,
      hasSpeedBoost,
      hasHoverboard,
    });

    this.runnerVisualRef.current.x = this.player.state.x;
    this.runnerVisualRef.current.y = this.physics.state.y;
    this.runnerVisualRef.current.z = playerZ;
    this.runnerVisualRef.current.bankRoll = this.player.state.bankRoll;
    this.runnerVisualRef.current.rotationY = THREE.MathUtils.damp(
      this.runnerVisualRef.current.rotationY,
      Math.PI,
      14,
      delta,
    );
    this.runnerVisualRef.current.anim = animCmd.anim;
    this.runnerVisualRef.current.playbackSpeed = animCmd.playbackSpeed;
    this.runnerVisualRef.current.hasShield = hasShield;
    this.runnerVisualRef.current.hasHoverboard = hasHoverboard;
    this.runnerVisualRef.current.invulnerable = this.powerUps.invulnerableTimer > 0;
    this.runnerVisualRef.current.paused = false;

    this.cameraStateRef.current.playerX = this.player.state.x;
    this.cameraStateRef.current.playerY = this.physics.state.y;
    this.cameraStateRef.current.playerZ = playerZ;
    this.cameraStateRef.current.speed = this.physics.state.forwardSpeed;
    this.cameraStateRef.current.hasSpeedBoost = hasSpeedBoost;

    // 8. Push throttled HUD snapshot (~15 Hz) so React UI stays crisp without overhead
    this.uiEmitClock += delta;
    if (this.uiEmitClock >= 0.065) {
      this.uiEmitClock = 0;
      this.emitHud();
    }
  }

  // --- Progression, Shop, Missions, Customization & Settings Actions ---

  public selectOrUnlockCharacter(characterId: string): boolean {
    this.audio.unlock();
    const spec = CHARACTER_PERSONAS.find((c) => c.id === characterId);
    if (!spec) return false;
    const save = this.saveManager.getData();

    if (save.unlockedCharacters.includes(characterId)) {
      this.saveManager.save({ ...save, selectedCharacterId: characterId });
      this.audio.play('uiClick');
      this.emitSave();
      return true;
    }

    if (save.totalCoins < spec.cost) return false;
    this.saveManager.save({
      ...save,
      totalCoins: save.totalCoins - spec.cost,
      unlockedCharacters: [...save.unlockedCharacters, characterId],
      selectedCharacterId: characterId,
    });
    this.audio.play('powerup');
    this.emitSave();
    return true;
  }

  public selectOrUnlockOutfit(outfitId: string): boolean {
    this.audio.unlock();
    const spec = OUTFIT_CATALOG.find((o) => o.id === outfitId);
    if (!spec) return false;
    const save = this.saveManager.getData();

    if (save.unlockedOutfits.includes(outfitId)) {
      this.saveManager.save({ ...save, selectedOutfitId: outfitId });
      this.audio.play('uiClick');
      this.emitSave();
      return true;
    }

    if (save.totalCoins < spec.cost) return false;
    this.saveManager.save({
      ...save,
      totalCoins: save.totalCoins - spec.cost,
      unlockedOutfits: [...save.unlockedOutfits, outfitId],
      selectedOutfitId: outfitId,
    });
    this.audio.play('powerup');
    this.emitSave();
    return true;
  }

  public buyUpgrade(upgradeId: string): boolean {
    this.audio.unlock();
    const spec = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!spec) return false;
    const save = this.saveManager.getData();
    const currentLevel = save.upgrades[upgradeId] ?? 1;
    if (currentLevel >= spec.maxLevel) return false;

    const cost = spec.baseCost * currentLevel;
    if (save.totalCoins < cost) return false;

    this.saveManager.save({
      ...save,
      totalCoins: save.totalCoins - cost,
      upgrades: {
        ...save.upgrades,
        [upgradeId]: currentLevel + 1,
      },
    });
    this.audio.play('powerup');
    this.emitSave();
    return true;
  }

  public claimMission(missionId: string): boolean {
    this.audio.unlock();
    const ok = this.missions.claimMission(missionId);
    if (ok) {
      this.audio.play('crystal');
      this.emitSave();
    }
    return ok;
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.audio.unlock();
    const next = this.saveManager.updateSettings(partial);
    this.audio.updateSettings(next.settings);
    this.cameraStateRef.current.cameraShakeEnabled = next.settings.cameraShakeEnabled;
    this.emitSave();
  }

  public resetProgress(): void {
    this.audio.play('uiClick');
    const next = this.saveManager.resetProgress();
    this.audio.updateSettings(next.settings);
    this.cameraStateRef.current.cameraShakeEnabled = next.settings.cameraShakeEnabled;
    this.emitSave();
  }
}
