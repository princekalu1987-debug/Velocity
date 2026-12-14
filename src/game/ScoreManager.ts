export class ScoreManager {
  public score = 0;
  public distance = 0;
  public coins = 0;
  public crystals = 0;
  public tokens = 0;
  public bonusScore = 0;
  public isNewBest = false;

  private bestScoreSnapshot = 0;

  public reset(bestScore: number): void {
    this.score = 0;
    this.distance = 0;
    this.coins = 0;
    this.crystals = 0;
    this.tokens = 0;
    this.bonusScore = 0;
    this.isNewBest = false;
    this.bestScoreSnapshot = bestScore;
  }

  public updateDistance(distanceMeters: number, multiplier: number, deltaDistance: number): void {
    this.distance = Math.floor(distanceMeters);
    this.bonusScore += deltaDistance * 3.5 * multiplier;
    this.recomputeScore();
  }

  public addCoin(multiplier: number): number {
    const gained = multiplier;
    this.coins += gained;
    this.bonusScore += 15 * multiplier;
    this.recomputeScore();
    return gained;
  }

  public addCrystal(multiplier: number): void {
    this.crystals += 1;
    this.bonusScore += 120 * multiplier;
    this.recomputeScore();
  }

  public addToken(multiplier: number): void {
    this.tokens += 1;
    this.bonusScore += 75 * multiplier;
    this.recomputeScore();
  }

  public addStuntBonus(kind: 'jump' | 'slide', multiplier: number): void {
    this.bonusScore += (kind === 'slide' ? 40 : 30) * multiplier;
    this.recomputeScore();
  }

  private recomputeScore(): void {
    this.score = Math.floor(this.bonusScore);
    if (this.bestScoreSnapshot > 0 && this.score > this.bestScoreSnapshot) {
      this.isNewBest = true;
    }
  }
}
