import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject, Service } from '@angular/core';
import { PlaytestStore } from '../playtest-store';
import { Synth } from './synth';

/** Where sounds go. Offline renders (specs, sound checks) pass an OfflineAudioContext. */
export interface Buses {
  readonly context: BaseAudioContext;
  readonly synth: Synth;
  /** Background music: follows the music switch and ducks under fanfares. */
  readonly music: AudioNode;
  /** Sound effects and fanfares: follow the effects switch. */
  readonly effects: AudioNode;
}

export interface AudioBuses extends Buses {
  readonly context: AudioContext;
}

const MUSIC_LEVEL = 0.55;
const EFFECTS_LEVEL = 1;

/**
 * The app's one AudioContext, shared by every game. Music and effects each have a bus with
 * a little room reverb, both meet in a limiter so a fanfare over the music never distorts, and
 * the switches in settings fade the buses instead of each game checking them.
 *
 * Browsers only let audio start inside a tap, so the engine also listens for the first taps
 * and keys anywhere and resumes the context then. A hidden tab suspends it.
 */
@Service()
export class AudioEngine {
  private readonly document = inject(DOCUMENT);
  private readonly settings = inject(PlaytestStore);
  private buses?: AudioBuses | null;
  private musicGain?: GainNode;
  private duckGain?: GainNode;
  private effectsGain?: GainNode;
  private hiddenSuspend = false;

  constructor() {
    const window = this.document.defaultView;
    const unlock = () => {
      const buses = this.get();
      if (buses && buses.context.state !== 'running') {
        void buses.context.resume().catch(() => undefined);
      }
    };
    const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
    for (const type of gestures) {
      window?.addEventListener(type, unlock, { capture: true, passive: true });
    }
    const visibility = () => {
      const context = this.buses?.context;
      if (!context) return;
      if (this.document.visibilityState === 'hidden') {
        if (context.state === 'running') {
          this.hiddenSuspend = true;
          void context.suspend().catch(() => undefined);
        }
      } else if (this.hiddenSuspend) {
        this.hiddenSuspend = false;
        void context.resume().catch(() => undefined);
      }
    };
    this.document.addEventListener('visibilitychange', visibility);
    inject(DestroyRef).onDestroy(() => {
      for (const type of gestures) window?.removeEventListener(type, unlock, { capture: true });
      this.document.removeEventListener('visibilitychange', visibility);
      void this.buses?.context.close().catch(() => undefined);
    });
    effect(() => {
      const { music, effects } = this.settings.audio();
      const context = this.buses?.context;
      if (!context) return;
      this.fade(this.musicGain, music ? MUSIC_LEVEL : 0, context.currentTime, 0.25);
      this.fade(this.effectsGain, effects ? EFFECTS_LEVEL : 0, context.currentTime, 0.05);
    });
  }

  get musicOn() {
    return this.settings.audio().music;
  }

  get effectsOn() {
    return this.settings.audio().effects;
  }

  /** The context and buses, created on first use; undefined where Web Audio is missing. */
  get(): AudioBuses | undefined {
    if (this.buses !== undefined) return this.buses ?? undefined;
    this.buses = null;
    try {
      if (typeof AudioContext === 'undefined') return undefined;
      const context = new AudioContext({ latencyHint: 'interactive' });
      const synth = new Synth(context);
      const master = context.createGain();
      master.gain.value = 0.9;
      let output: AudioNode = context.destination;
      if (typeof context.createDynamicsCompressor === 'function') {
        const limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 8;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.2;
        limiter.connect(context.destination);
        output = limiter;
      }
      master.connect(output);
      const { music: musicOn, effects: effectsOn } = this.settings.audio();
      this.duckGain = context.createGain();
      this.musicGain = context.createGain();
      this.musicGain.gain.value = musicOn ? MUSIC_LEVEL : 0;
      this.duckGain.connect(this.musicGain).connect(master);
      this.effectsGain = context.createGain();
      this.effectsGain.gain.value = effectsOn ? EFFECTS_LEVEL : 0;
      this.effectsGain.connect(master);
      const room = this.room(context, master);
      if (room) {
        const musicSend = context.createGain();
        musicSend.gain.value = 0.32;
        this.duckGain.connect(musicSend).connect(room);
        const effectsSend = context.createGain();
        effectsSend.gain.value = 0.2;
        this.effectsGain.connect(effectsSend).connect(room);
      }
      this.buses = { context, synth, music: this.duckGain, effects: this.effectsGain };
    } catch {
      this.buses = null;
    }
    return this.buses ?? undefined;
  }

  /**
   * The buses once the context runs. Resolves undefined when audio is unavailable or the
   * browser still refuses to start it (no tap yet).
   */
  async ready(): Promise<AudioBuses | undefined> {
    const buses = this.get();
    if (!buses) return undefined;
    if (buses.context.state !== 'running') {
      try {
        await buses.context.resume();
      } catch {
        return undefined;
      }
    }
    return buses.context.state === 'running' ? buses : undefined;
  }

  /** Lowers the music under a fanfare or a spoken line, then brings it back. */
  duck(seconds: number, level = 0.25) {
    const context = this.buses?.context;
    const gain = this.duckGain;
    if (!context || !gain) return;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.08);
    gain.gain.setValueAtTime(level, now + seconds);
    gain.gain.linearRampToValueAtTime(1, now + seconds + 0.6);
  }

  private fade(gain: GainNode | undefined, to: number, now: number, seconds: number) {
    if (!gain) return;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + seconds);
  }

  /** A short, soft room so the synths sound like they are played somewhere, not in a box. */
  private room(context: AudioContext, output: AudioNode): AudioNode | undefined {
    if (typeof context.createConvolver !== 'function') return undefined;
    try {
      const seconds = 1.8;
      const length = Math.floor(context.sampleRate * seconds);
      const impulse = context.createBuffer(2, length, context.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) {
          const t = i / length;
          data[i] = (Math.random() * 2 - 1) * (1 - t) ** 3.2 * (i < 200 ? i / 200 : 1);
        }
      }
      const convolver = context.createConvolver();
      convolver.buffer = impulse;
      const tone = context.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 5200;
      const level = context.createGain();
      level.gain.value = 0.55;
      convolver.connect(tone).connect(level).connect(output);
      return convolver;
    } catch {
      return undefined;
    }
  }
}
