import { ShedAudioConfig } from './exerciseTypes';
import { concertNoteFrequency, droneNoteForRoot } from './transposer';

export interface ShedAudioCallbacks {
  onBeat?: (beatIndex: number, barIndex: number) => void;
  onBar?: (barIndex: number) => void;
  onKeyStep?: (keyIndex: number) => void;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.12;

/**
 * Zero-dependency Web Audio metronome + concert root drone with lookahead
 * scheduling. All scheduling is derived from audioCtx.currentTime so BPM
 * changes are drift-free.
 */
export class ShedAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private nextNoteTime = 0;
  private beatIndex = 0; // absolute beat counter
  private config: ShedAudioConfig | null = null;
  private callbacks: ShedAudioCallbacks = {};
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneActive = false;
  private keyStepSizeBars = 0;
  private lastBarIndex = -1;
  private lastKeyIndex = -1;

  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  get isPlaying(): boolean {
    return this.timer !== null;
  }

  start(config: ShedAudioConfig, callbacks: ShedAudioCallbacks = {}): void {
    this.stop();
    this.config = { ...config };
    this.callbacks = callbacks;
    this.beatIndex = 0;
    this.lastBarIndex = -1;
    this.lastKeyIndex = -1;
    const ctx = this.ensureCtx();
    this.nextNoteTime = ctx.currentTime + 0.06;

    if (config.droneEnabled) this.startDrone(config.droneRootConcert, config.droneVolume);

    this.timer = window.setInterval(() => this.schedule(), LOOKAHEAD_MS);
    this.schedule();
  }

  /** Drift-free BPM update while playing. */
  updateConfig(patch: Partial<ShedAudioConfig>): void {
    if (!this.config) return;
    const prevDrone = this.config.droneEnabled;
    const prevRoot = this.config.droneRootConcert;
    const prevVol = this.config.droneVolume;
    this.config = { ...this.config, ...patch };

    if (this.config.droneEnabled && (!prevDrone || prevRoot !== this.config.droneRootConcert)) {
      this.startDrone(this.config.droneRootConcert, this.config.droneVolume);
    } else if (this.config.droneEnabled && prevVol !== this.config.droneVolume) {
      this.setDroneVolume(this.config.droneVolume);
    } else if (!this.config.droneEnabled && prevDrone) {
      this.stopDrone();
    }
  }

  setKeyStepSizeBars(bars: number): void {
    this.keyStepSizeBars = bars;
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.stopDrone();
    this.config = null;
    this.callbacks = {};
  }

  /** Full teardown — call on unmount. */
  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  // ---------- scheduling ----------

  private schedule(): void {
    const ctx = this.ctx;
    const cfg = this.config;
    if (!ctx || !cfg) return;

    const spb = 60 / cfg.bpm; // seconds per beat
    while (this.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
      this.scheduleBeat(this.nextNoteTime, spb);
      this.nextNoteTime += spb;
      this.beatIndex++;
    }
  }

  private scheduleBeat(time: number, spb: number): void {
    const cfg = this.config;
    const ctx = this.ctx;
    if (!cfg || !ctx || !this.masterGain) return;

    const beatInBar = this.beatIndex % 4;
    const barIndex = Math.floor(this.beatIndex / 4);

    // Silent-bar cue: mute click every Nth bar.
    const barIsSilent =
      cfg.silentEveryBars > 0 && barIndex > 0 && barIndex % cfg.silentEveryBars === 0;

    const shouldClick =
      cfg.clickPattern !== 'off' &&
      !barIsSilent &&
      (cfg.clickPattern === 'all-4' || beatInBar === 0 || beatInBar === 2);

    if (shouldClick) {
      const isAccent = beatInBar === 0;
      this.playClick(time, isAccent ? 2200 : 1600, isAccent ? 0.5 : 0.28, spb * 0.08);
    }

    // Bar boundary callback.
    if (beatInBar === 0 && barIndex !== this.lastBarIndex) {
      this.lastBarIndex = barIndex;
      this.callbacks.onBar?.(barIndex);
      if (this.keyStepSizeBars > 0 && barIndex % this.keyStepSizeBars === 0) {
        const keyIndex = barIndex / this.keyStepSizeBars;
        if (keyIndex !== this.lastKeyIndex) {
          this.lastKeyIndex = keyIndex;
          this.callbacks.onKeyStep?.(keyIndex);
        }
      }
    }

    this.callbacks.onBeat?.(beatInBar, barIndex);
  }

  private playClick(time: number, freq: number, gainVal: number, decay: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  }

  // ---------- drone ----------

  private startDrone(rootName: string, volume: number): void {
    const ctx = this.ensureCtx();
    this.stopDrone();

    const freq = concertNoteFrequency(droneNoteForRoot(rootName));
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    // Click-free fade-in.
    gain.gain.setTargetAtTime(Math.max(0.0001, volume * 0.18), ctx.currentTime, 0.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();

    this.droneOsc = osc;
    this.droneFilter = filter;
    this.droneGain = gain;
    this.droneActive = true;
  }

  private stopDrone(): void {
    if (!this.droneActive) return;
    const ctx = this.ctx;
    const osc = this.droneOsc;
    const gain = this.droneGain;
    if (ctx && gain) {
      // Click-free fade-out before stopping the oscillator.
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
      const stopAt = ctx.currentTime + 0.6;
      window.setTimeout(() => {
        try { osc?.stop(); } catch { /* already stopped */ }
        osc?.disconnect();
        gain.disconnect();
        this.droneFilter?.disconnect();
      }, 650);
    } else {
      try { osc?.stop(); } catch { /* noop */ }
    }
    this.droneOsc = null;
    this.droneFilter = null;
    this.droneGain = null;
    this.droneActive = false;
  }

  private setDroneVolume(volume: number): void {
    if (this.ctx && this.droneGain) {
      this.droneGain.gain.setTargetAtTime(Math.max(0.0001, volume * 0.18), this.ctx.currentTime, 0.1);
    }
  }
}
