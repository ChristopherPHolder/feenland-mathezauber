import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject, Service } from '@angular/core';
import { PlaytestStore } from '../playtest-store';
import { createMixer, EFFECTS_LEVEL, MUSIC_LEVEL, type Buses, type Mixer } from './mixer';

export type { Buses } from './mixer';

export interface AudioBuses extends Buses {
  readonly context: AudioContext;
}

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
  private mixer?: Mixer;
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
      this.fade(this.mixer?.musicLevel, music ? MUSIC_LEVEL : 0, context.currentTime, 0.25);
      this.fade(this.mixer?.effectsLevel, effects ? EFFECTS_LEVEL : 0, context.currentTime, 0.05);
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
      this.mixer = createMixer(context);
      const { music: musicOn, effects: effectsOn } = this.settings.audio();
      this.mixer.musicLevel.gain.value = musicOn ? MUSIC_LEVEL : 0;
      this.mixer.effectsLevel.gain.value = effectsOn ? EFFECTS_LEVEL : 0;
      this.buses = { ...this.mixer.buses, context };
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
    if (!context) return;
    const now = context.currentTime;
    for (const gain of this.mixer?.ducked ?? []) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.08);
      gain.gain.setValueAtTime(level, now + seconds);
      gain.gain.linearRampToValueAtTime(1, now + seconds + 0.6);
    }
  }

  private fade(gain: GainNode | undefined, to: number, now: number, seconds: number) {
    if (!gain) return;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + seconds);
  }
}
