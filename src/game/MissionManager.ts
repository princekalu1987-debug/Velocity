import type { SaveManager } from './SaveManager';
import type { MissionProgress } from './types';

export class MissionManager {
  private saveManager: SaveManager;
  private runCoins = 0;
  private runCrystals = 0;
  private runSlides = 0;
  private runJumps = 0;
  private runPowerUps = 0;
  private runMaxDistance = 0;
  private runMaxScore = 0;

  constructor(saveManager: SaveManager) {
    this.saveManager = saveManager;
  }

  public resetRun(): void {
    this.runCoins = 0;
    this.runCrystals = 0;
    this.runSlides = 0;
    this.runJumps = 0;
    this.runPowerUps = 0;
    this.runMaxDistance = 0;
    this.runMaxScore = 0;
  }

  public recordProgress(event: {
    distance?: number;
    score?: number;
    coinsGained?: number;
    crystalsGained?: number;
    slidesGained?: number;
    jumpsGained?: number;
    powerUpsGained?: number;
  }): void {
    if (event.distance !== undefined) this.runMaxDistance = Math.max(this.runMaxDistance, event.distance);
    if (event.score !== undefined) this.runMaxScore = Math.max(this.runMaxScore, event.score);
    if (event.coinsGained) this.runCoins += event.coinsGained;
    if (event.crystalsGained) this.runCrystals += event.crystalsGained;
    if (event.slidesGained) this.runSlides += event.slidesGained;
    if (event.jumpsGained) this.runJumps += event.jumpsGained;
    if (event.powerUpsGained) this.runPowerUps += event.powerUpsGained;
  }

  public commitRunToSave(): MissionProgress[] {
    const save = this.saveManager.getData();
    const updated = save.missions.map((m) => {
      if (m.claimed) return m;
      let nextCurrent = m.current;
      switch (m.type) {
        case 'distance':
          nextCurrent = Math.max(m.current, Math.floor(this.runMaxDistance));
          break;
        case 'score':
          nextCurrent = Math.max(m.current, Math.floor(this.runMaxScore));
          break;
        case 'coins':
          nextCurrent = m.current + this.runCoins;
          break;
        case 'crystals':
          nextCurrent = m.current + this.runCrystals;
          break;
        case 'slides':
          nextCurrent = m.current + this.runSlides;
          break;
        case 'jumps':
          nextCurrent = m.current + this.runJumps;
          break;
        case 'powerups':
          nextCurrent = m.current + this.runPowerUps;
          break;
      }
      return {
        ...m,
        current: Math.min(m.target, nextCurrent),
      };
    });

    this.saveManager.save({
      ...save,
      missions: updated,
    });
    return updated;
  }

  public claimMission(missionId: string): boolean {
    const save = this.saveManager.getData();
    const target = save.missions.find((m) => m.id === missionId);
    if (!target || target.claimed || target.current < target.target) return false;

    const updated = save.missions.map((m) =>
      m.id === missionId ? { ...m, claimed: true } : m,
    );
    this.saveManager.save({
      ...save,
      totalCoins: save.totalCoins + target.rewardCoins,
      missions: updated,
    });
    return true;
  }
}
