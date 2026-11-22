import { DestroyRef, inject } from '@angular/core';
import { AudioEngine } from '../core/audio/audio-engine';
import type { Synth } from '../core/audio/synth';
import { PlaytestStore } from '../core/playtest-store';
import { GameMusic } from './game-music';

/** Where a game's cue plays: the shared synth, and the game's own channel into the effects bus. */
export interface SoundOut {
  readonly context: BaseAudioContext;
  readonly synth: Synth;
  /** The game's channel. Connect every node here, never to the context's destination. */
  readonly out: AudioNode;
  /** The tonic of the game's tune (a midi note near middle C), so effects play in its key. */
  readonly tonic: number;
  /** Whether the game's tune is in a minor key. */
  readonly minor: boolean;
}

/** Draws one sound, starting at `at` (seconds on the audio clock). */
export type Cue = (sound: SoundOut, at: number) => void;

/**
 * The base of every game's sound effects. It owns what is the same in every game, so a game's
 * sound class only says what each cue sounds like:
 *
 * - the app's one audio context (`AudioEngine`), which a cue waits for: browsers only start it
 *   after a tap;
 * - a channel of the game's own into the effects bus, faded out when the game's component is
 *   destroyed or `silence()` cuts stale feedback short; the shared context stays open;
 * - the header's sound button: `enabled` is lit while music or effects play, `toggle()` switches
 *   both, and cues only play while the effects switch is on;
 * - `schedule(cue, delay)`, which never throws and quietly skips the cue when sound is off, the
 *   game is gone, the browser has no Web Audio, or the context will not start.
 *
 * Subclasses are component-scoped `@Injectable()`s provided next to `GameMusic`.
 */
export abstract class SoundEffects {
  private readonly settings = inject(PlaytestStore);
  private readonly engine = inject(AudioEngine);
  private readonly music = inject(GameMusic, { optional: true });
  private channel?: { node: GainNode; context: BaseAudioContext };
  private generation = 0;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.silence();
    });
  }

  /** The header's sound button: lit while music or effects play. */
  get enabled(): boolean {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  /** The header's sound button: music and effects off together, or both on. */
  toggle() {
    this.settings.toggleSound();
    if (!this.settings.audio().effects) this.silence();
  }

  /** Starts the shared context inside a tap, so cues that come later without one may sound. */
  unlock() {
    const buses = this.engine.get();
    if (buses && buses.context.state !== 'running') {
      void buses.context.resume().catch(() => undefined);
    }
  }

  /**
   * Plays `cue` as soon as the audio context runs, `delay` seconds from now (plus a few
   * milliseconds so its first note is never clipped).
   */
  protected schedule(cue: Cue, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    const generation = this.generation;
    void this.engine
      .ready()
      .then((buses) => {
        if (!buses || this.destroyed || generation !== this.generation) return;
        if (!this.settings.audio().effects) return;
        if (!this.channel || this.channel.context !== buses.context) {
          const node = buses.context.createGain();
          node.connect(buses.effects);
          this.channel = { node, context: buses.context };
        }
        const sound: SoundOut = {
          context: buses.context,
          synth: buses.synth,
          out: this.channel.node,
          tonic: this.music?.tonic ?? 60,
          minor: this.music?.minor ?? false,
        };
        cue(sound, buses.context.currentTime + 0.02 + Math.max(0, delay));
      })
      .catch(() => undefined);
  }

  /** Fades out everything this game still has ringing and drops cues that have not started. */
  protected silence() {
    this.generation++;
    const channel = this.channel;
    this.channel = undefined;
    if (!channel) return;
    const { node, context } = channel;
    const now = context.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(node.gain.value, now);
    node.gain.linearRampToValueAtTime(0, now + 0.08);
    setTimeout(() => node.disconnect(), 150);
  }
}
