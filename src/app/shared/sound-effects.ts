import { DestroyRef, inject } from '@angular/core';
import { PlaytestStore } from '../core/playtest-store';

/** Draws one sound on a running audio context, starting at `at` (seconds on its clock). */
export type Cue = (context: AudioContext, at: number) => void;

/**
 * The base of every game's synthesised sound effects. It owns the parts that are the same in
 * every game, so a game's sound class only says what each cue sounds like:
 *
 * - one `AudioContext`, created on the first cue (browsers only allow it after a tap) and
 *   closed when the game's component is destroyed;
 * - the shared sound-effects switch (`enabled`, `toggle()`), which silences sounds when it
 *   turns off;
 * - `schedule(cue)`, which never throws and quietly skips the cue when sound is off, the game
 *   is gone, the browser has no Web Audio, or the context will not start;
 * - `silence()`, which stops every `track`ed sound and drops cues still waiting for the
 *   context to start, so stale feedback never plays over a new answer.
 *
 * Subclasses are component-scoped `@Injectable()`s, so leaving the game frees the audio.
 */
export abstract class SoundEffects {
  private readonly settings = inject(PlaytestStore);
  private context?: AudioContext;
  private readonly playing = new Set<AudioScheduledSourceNode>();
  private generation = 0;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.silence();
      void this.context?.close().catch(() => undefined);
    });
  }

  get enabled(): boolean {
    return this.settings.audio().effects;
  }

  toggle() {
    this.settings.toggle('effects');
    if (!this.enabled) this.silence();
  }

  /**
   * Plays `cue` as soon as the audio context runs, `lead` seconds ahead so its first note is
   * never clipped.
   */
  protected schedule(cue: Cue, lead = 0.02) {
    if (!this.enabled || this.destroyed || typeof AudioContext === 'undefined') return;
    const generation = this.generation;
    void this.running()
      .then((context) => {
        if (context && generation === this.generation) cue(context, context.currentTime + lead);
      })
      .catch(() => undefined);
  }

  /** Stops every tracked sound and drops cues that have not started yet. */
  protected silence() {
    this.generation++;
    for (const node of this.playing) {
      try {
        node.stop();
      } catch {
        /* It had not started yet, or already stopped. */
      }
    }
    this.playing.clear();
  }

  /** Registers a source node so `silence()` can cut it short. Returns the node. */
  protected track<T extends AudioScheduledSourceNode>(node: T): T {
    this.playing.add(node);
    node.addEventListener('ended', () => this.playing.delete(node), { once: true });
    return node;
  }

  /** The running context, or undefined once sound is off, the game is gone or it will not start. */
  private async running(): Promise<AudioContext | undefined> {
    this.context ??= new AudioContext();
    const context = this.context;
    if (context.state !== 'running') await context.resume();
    if (this.destroyed || !this.enabled || context.state !== 'running') return undefined;
    return context;
  }
}
