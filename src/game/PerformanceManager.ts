export class PerformanceManager {
  private accumTime = 0;
  private frameCount = 0;
  public currentFps = 60;

  public sample(delta: number): number {
    this.accumTime += delta;
    this.frameCount += 1;
    if (this.accumTime >= 0.5) {
      this.currentFps = Math.round(this.frameCount / this.accumTime);
      this.accumTime = 0;
      this.frameCount = 0;
    }
    return this.currentFps;
  }
}
