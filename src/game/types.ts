import type { CharacterAnimId } from '../character/types';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

export type LaneIndex = -1 | 0 | 1;

export type ObstacleCategory = 'low' | 'high' | 'large';

export type ObstacleKind =
  | 'barrier'
  | 'cones'
  | 'debris'
  | 'overheadSign'
  | 'hangingBarrier'
  | 'parkedVan'
  | 'movingBus'
  | 'constructionRig';

export type CollectibleKind = 'coin' | 'crystal' | 'token';

export type PowerUpKind =
  | 'magnet'
  | 'shield'
  | 'speedBoost'
  | 'coinMultiplier'
  | 'hoverboard';

export type GraphicsQuality = 'auto' | 'high' | 'medium';

export interface CharacterPersonaSpec {
  id: string;
  name: string;
  title: string;
  description: string;
  cost: number;
  skinBase: string;
  skinShadow: string;
  hairColor: string;
  hairHighlight: string;
  eyeColor: string;
  hasCheekStripes: boolean;
  hasVisor: boolean;
}

export interface OutfitSpec {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  jacketPrimary: string;
  jacketSecondary: string;
  pantsBase: string;
  accentGlow: string;
  shoeAccent: string;
}

export interface UpgradeSpec {
  id: PowerUpKind | 'doubleJump';
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
}

export interface MissionProgress {
  id: string;
  title: string;
  type: 'distance' | 'coins' | 'crystals' | 'slides' | 'jumps' | 'powerups' | 'score';
  target: number;
  current: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  doubleJumpEnabled: boolean;
  cameraShakeEnabled: boolean;
}

export interface SaveData {
  bestScore: number;
  bestDistance: number;
  totalCoins: number;
  totalCrystals: number;
  totalRuns: number;
  unlockedCharacters: string[];
  selectedCharacterId: string;
  unlockedOutfits: string[];
  selectedOutfitId: string;
  upgrades: Record<string, number>;
  missions: MissionProgress[];
  settings: GameSettings;
}

export interface ActivePowerUpState {
  kind: PowerUpKind;
  remaining: number;
  duration: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  distance: number;
  coins: number;
  crystals: number;
  tokens: number;
  speed: number;
  multiplier: number;
  lane: LaneIndex;
  activePowerUps: ActivePowerUpState[];
  hasShield: boolean;
  hasHoverboard: boolean;
  isNewBest: boolean;
  activeAnim: CharacterAnimId;
  fps: number;
}

export interface ActiveObstacle {
  id: number;
  kind: ObstacleKind;
  category: ObstacleCategory;
  lane: LaneIndex;
  z: number;
  speedOffset: number; // >0 if approaching toward player (movingBus)
  width: number;
  height: number;
  depth: number;
  bottomY: number;
  active: boolean;
  hitProcessed: boolean;
}

export interface ActiveCollectible {
  id: number;
  kind: 'collectible' | 'powerup';
  collectibleKind?: CollectibleKind;
  powerUpKind?: PowerUpKind;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  active: boolean;
  magnetized: boolean;
}
