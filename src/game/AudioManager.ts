import type { GameSettings } from './types';

export type SoundEffectId =
  | 'footstep'
  | 'jump'
  | 'doubleJump'
  | 'land'
  | 'slide'
  | 'lane'
  | 'coin'
  | 'crystal'
  | 'powerup'
  | 'shieldBreak'
  | 'hit'
  | 'gameover'
  | 'uiClick';

const BASS_NOTES = [55.0, 55.0, 65.41, 73.42, 55.0, 55.0, 82.41, 73.42];
const LEAD_NOTES = [220, 261.63, 329.63, 440, 392, 329.63, 293.66, 261.63];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicTimer: number | null = null;
  private stepIndex = 0;
  private musicActive = false;

  private settings: GameSettings;

  constructor(initialSettings: GameSettings) {
    this.settings = { ...initialSettings };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.28, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.55, now, 0.02);
  }

  public startMusic(): void {
    if (this.musicActive) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.musicActive = true;
    this.stepIndex = 0;

    this.musicTimer = window.setInterval(() => {
      if (!this.musicActive || !this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.settings.muted || this.settings.masterVolume <= 0.01 || this.settings.musicVolume <= 0.01) {
        return;
      }

      const now = this.ctx.currentTime;
      const idx = this.stepIndex % BASS_NOTES.length;

      // Driving synthwave bass pulse
      const bassOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassEnv = this.ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(BASS_NOTES[idx], now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(340, now);
      bassFilter.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      bassEnv.gain.setValueAtTime(0.001, now);
      bassEnv.gain.linearRampToValueAtTime(0.32, now + 0.015);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      bassOsc.connect(bassFilter);
      bassFilter.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.18);

      // Subtle off-beat arpeggio sparkle
      if (this.stepIndex % 2 === 1) {
        const leadOsc = this.ctx.createOscillator();
        const leadEnv = this.ctx.createGain();
        leadOsc.type = 'triangle';
        leadOsc.frequency.setValueAtTime(LEAD_NOTES[(this.stepIndex >> 1) % LEAD_NOTES.length], now);
        leadEnv.gain.setValueAtTime(0.001, now);
        leadEnv.gain.linearRampToValueAtTime(0.14, now + 0.02);
        leadEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        leadOsc.connect(leadEnv);
        leadEnv.connect(this.musicGain);
        leadOsc.start(now);
        leadOsc.stop(now + 0.17);
      }

      this.stepIndex++;
    }, 175);
  }

  public stopMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public play(sfx: SoundEffectId): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (this.settings.muted || this.settings.masterVolume <= 0.01 || this.settings.sfxVolume <= 0.01) {
      return;
    }

    const now = ctx.currentTime;

    const tone = (
      type: OscillatorType,
      fStart: number,
      fEnd: number,
      duration: number,
      gainPeak: number,
      delay = 0,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, fEnd), now + delay + duration);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (sfx) {
      case 'footstep':
        tone('triangle', 120, 58, 0.055, 0.11);
        break;
      case 'jump':
        tone('sine', 240, 560, 0.16, 0.25);
        break;
      case 'doubleJump':
        tone('sine', 360, 780, 0.16, 0.25);
        tone('triangle', 520, 960, 0.12, 0.14, 0.05);
        break;
      case 'land':
        tone('triangle', 135, 48, 0.1, 0.26);
        break;
      case 'slide':
        tone('sawtooth', 260, 110, 0.18, 0.14);
        break;
      case 'lane':
        tone('sine', 300, 420, 0.075, 0.14);
        break;
      case 'coin':
        tone('sine', 880, 1320, 0.11, 0.22);
        break;
      case 'crystal':
        tone('triangle', 740, 1480, 0.16, 0.26);
        tone('sine', 1110, 1760, 0.16, 0.2, 0.06);
        break;
      case 'powerup':
        tone('triangle', 440, 880, 0.15, 0.26);
        tone('triangle', 660, 1320, 0.18, 0.24, 0.08);
        break;
      case 'shieldBreak':
        tone('sawtooth', 520, 140, 0.25, 0.3);
        break;
      case 'hit':
        tone('sawtooth', 170, 42, 0.28, 0.42);
        break;
      case 'gameover':
        tone('sawtooth', 280, 140, 0.22, 0.26);
        tone('sawtooth', 190, 72, 0.38, 0.3, 0.18);
        break;
      case 'uiClick':
        tone('sine', 620, 820, 0.05, 0.16);
        break;
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
