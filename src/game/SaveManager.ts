import { createInitialMissions } from './catalog';
import type { GameSettings, SaveData } from './types';

const STORAGE_KEY = 'velocity_game_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.5,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'auto',
  doubleJumpEnabled: true,
  cameraShakeEnabled: true,
};

export function createDefaultSaveData(): SaveData {
  return {
    bestScore: 0,
    bestDistance: 0,
    totalCoins: 100,
    totalCrystals: 0,
    totalRuns: 0,
    unlockedCharacters: ['nova'],
    selectedCharacterId: 'nova',
    unlockedOutfits: ['violet-pulse'],
    selectedOutfitId: 'violet-pulse',
    upgrades: {
      magnet: 1,
      shield: 1,
      speedBoost: 1,
      coinMultiplier: 1,
      hoverboard: 1,
    },
    missions: createInitialMissions(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSaveData();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const defaults = createDefaultSaveData();
      return {
        ...defaults,
        ...parsed,
        settings: {
          ...defaults.settings,
          ...(parsed.settings ?? {}),
        },
        upgrades: {
          ...defaults.upgrades,
          ...(parsed.upgrades ?? {}),
        },
        missions:
          Array.isArray(parsed.missions) && parsed.missions.length > 0
            ? parsed.missions
            : defaults.missions,
      };
    } catch {
      return createDefaultSaveData();
    }
  }

  public getData(): SaveData {
    return this.data;
  }

  public save(next?: SaveData): void {
    if (next) {
      this.data = next;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  public updateSettings(partial: Partial<GameSettings>): SaveData {
    this.data = {
      ...this.data,
      settings: {
        ...this.data.settings,
        ...partial,
      },
    };
    this.save();
    return this.data;
  }

  public resetProgress(): SaveData {
    this.data = createDefaultSaveData();
    this.save();
    return this.data;
  }
}
