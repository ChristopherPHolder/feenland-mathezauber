import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type AudioBuses, type Buses } from '../../core/audio/audio-engine';
import { chime, sparkle, streak as streakRun } from '../../core/audio/stingers';
import { theme } from '../../core/audio/themes';
import { PlaytestStore } from '../../core/playtest-store';

export type CrocodileSound =
  | 'start'
  | 'chomp'
  | 'wrong'
  | 'splash'
  | 'combo'
  | 'frenzy'
  | 'golden'
  | 'boss'
  | 'hat'
  | 'best'
  | 'swoop'
  | 'steal'
  | 'shoo';

/** Answer cues: they cut whatever pond sound is still ringing. */
const FRESH: ReadonlySet<CrocodileSound> = new Set(['chomp', 'splash', 'wrong', 'start']);

/**
 * The pond's own sounds on the app's shared audio engine: Kiki's chomps and gulps, splashes and
 * bubbles, the golden snack's shine, the big fish's drum roll, and the heron's wings and squawk.
 * Component-scoped; the calypso and the fanfares come from `GameMusic`. Everything goes through
 * one gain of its own, so a new answer can cut the last cue without touching the music.
 */
@Injectable()
export class CrocodileSounds {
  private readonly engine = inject(AudioEngine);
  private readonly settings = inject(PlaytestStore);
  private lane?: { readonly context: BaseAudioContext; readonly gain: GainNode };
  private nextStart = 0;
  private generation = 0;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.silence();
    });
  }

  /** The header's sound button: on while either the music or the effects are on. */
  get enabled() {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  toggle() {
    this.settings.toggleSound();
    if (!this.settings.audio().effects) this.silence();
  }

  /** `streak` lifts the right-answer chime; `delay` (seconds) holds a cue back, e.g. past a fanfare. */
  play(kind: CrocodileSound, streak = 0, delay = 0) {
    if (!this.settings.audio().effects || this.destroyed) return;
    // A new answer replaces stale feedback; reward jingles follow the answer cue.
    if (FRESH.has(kind)) this.silence();
    void this.schedule(kind, streak, delay, this.generation).catch(() => undefined);
  }

  private async schedule(kind: CrocodileSound, streak: number, delay: number, generation: number) {
    const buses = await this.engine.ready();
    if (
      !buses ||
      this.destroyed ||
      !this.settings.audio().effects ||
      generation !== this.generation
    )
      return;
    const start = Math.max(buses.context.currentTime + 0.02 + delay, this.nextStart);
    this.nextStart = start + Math.min(this.voice(kind, this.output(buses), start, streak), 0.6);
  }

  /** The pond's key (G major), so the chimes sit in the calypso. */
  private get tonic() {
    return 60 + ((((theme('pond').theme.tonic - 60) % 12) + 12) % 12);
  }

  /** Plays one cue and returns roughly how long it lasts, in seconds. */
  private voice(kind: CrocodileSound, b: Buses, t: number, streak: number): number {
    const { synth, effects: o } = b;
    const r = this.tonic;
    switch (kind) {
      case 'start':
        // Kiki slides into the water and snaps her jaws, ready for snacks.
        this.splash(b, t, 0.8);
        this.snap(b, t + 0.35, 0.7);
        this.snap(b, t + 0.5, 0.8);
        [0, 4, 7, 12].forEach((step, i) =>
          synth.note('steelpan', o, t + 0.6 + i * 0.07, r + step, 0.2, 0.8),
        );
        return 1;
      case 'chomp':
        // CHOMP, crunch, gulp, and the right-answer chime climbing with the combo.
        this.snap(b, t, 1);
        synth.hiss(o, t + 0.05, 0.12, 1400, 0.16, 'bandpass', 1.5, 0.004);
        synth.hiss(o, t + 0.14, 0.08, 2200, 0.1, 'bandpass', 1.8, 0.003);
        synth.slide(o, t + 0.24, 0.16, 320, 120, 0.11);
        chime(b, t + 0.3, r, streak);
        return 0.6;
      case 'splash':
        // Both sides the same: Kiki flops on her tummy with a splash and a happy bloop.
        this.splash(b, t, 1);
        this.bubbles(b, t + 0.25, 3);
        chime(b, t + 0.3, r, streak);
        return 0.6;
      case 'wrong':
        // A gentle "nuh-uh": a soft bump and two bubbles sinking. Never a buzzer.
        synth.drum('tock', o, t, 0.35);
        synth.slide(o, t + 0.02, 0.14, 520, 360, 0.06);
        synth.slide(o, t + 0.18, 0.2, 400, 240, 0.06);
        return 0.4;
      case 'combo':
        streakRun(b, t, r, 3);
        this.bubbles(b, t + 0.1, 4);
        return 0.6;
      case 'frenzy':
        // Feeding frenzy: three quick chomps, a whoosh and the run up the scale.
        [0, 0.12, 0.24].forEach((offset, i) => this.snap(b, t + offset, 0.7 + i * 0.15));
        synth.whoosh(o, t + 0.1, 0.5, 500, 5000, 0.1);
        streakRun(b, t + 0.3, r, 6);
        synth.drum('crash', o, t + 0.3, 0.4);
        return 0.9;
      case 'golden':
        // The golden snack glints: a coin ping and a shimmer up high.
        synth.partial(o, t, 2637, 0.08, 0.001, 0.5);
        synth.partial(o, t + 0.07, 3520, 0.07, 0.001, 0.6);
        synth.drum('triangle', o, t + 0.07, 0.7);
        sparkle(b, t + 0.1, r, 6);
        return 0.7;
      case 'boss': {
        // The big fish surfaces: a timpani roll, a playful "dun dun DUN" and a big splash.
        for (let roll = 0; roll < 0.5; roll += 0.06) synth.drum('timpani', o, t + roll, 0.2 + roll);
        const tune: [number, number, number][] = [
          [0.55, r - 12, 0.15],
          [0.75, r - 11, 0.15],
          [0.95, r - 5, 0.6],
        ];
        for (const [offset, midi, length] of tune) {
          synth.note('tuba', o, t + offset, midi - 12, length, 1);
          synth.note('brass', o, t + offset, midi, length, 0.6);
        }
        this.splash(b, t + 0.95, 1.2);
        return 1.6;
      }
      case 'hat':
        // A new hat: a harp swirl, sparkles and a little "ta-da".
        for (let i = 0; i < 8; i++)
          synth.note('harp', o, t + i * 0.04, r + [0, 4, 7, 12, 16, 19, 24, 28][i], 0.3, 0.6);
        sparkle(b, t + 0.3, r, 8);
        synth.note('glock', o, t + 0.45, r + 24, 0.4, 0.9);
        synth.note('glock', o, t + 0.45, r + 31, 0.4, 0.6);
        return 1;
      case 'best':
        // A new best score: bubbles, the record bell and a shower of sparkles.
        this.bubbles(b, t, 4);
        [12, 16, 19, 24].forEach((step, i) =>
          synth.note('glock', o, t + 0.1 + i * 0.1, r + step, 0.25, 0.8),
        );
        sparkle(b, t + 0.5, r, 8);
        return 1;
      case 'swoop':
        // The heron is coming: big slow wing beats and a far-off squawk.
        [0, 0.28, 0.56].forEach((offset) => synth.whoosh(o, t + offset, 0.24, 250, 700, 0.09));
        this.squawk(b, t + 0.75, 0.6);
        return 1.1;
      case 'steal':
        // The heron snatches the snack: a swoop, a beak clack and a sliding "aww".
        synth.whoosh(o, t, 0.35, 400, 1500, 0.11);
        synth.drum('woodblock', o, t + 0.25, 0.45);
        synth.slide(o, t + 0.35, 0.6, 660, 330, 0.05, 'sine', 10);
        return 0.9;
      case 'shoo':
        // Beaten to it: the heron flaps off in a huff, and the quick bonus pings.
        this.squawk(b, t, 0.8);
        [0.15, 0.32].forEach((offset) => synth.whoosh(o, t + offset, 0.18, 400, 1400, 0.08));
        synth.note('glock', o, t + 0.3, r + 19, 0.2, 0.7);
        synth.note('glock', o, t + 0.38, r + 24, 0.3, 0.8);
        return 0.6;
    }
  }

  /** Kiki's jaws: a woody clack with a low thump behind it. */
  private snap(b: Buses, at: number, volume: number) {
    b.synth.drum('woodblock', b.effects, at, 0.55 * volume);
    b.synth.drum('tock', b.effects, at + 0.012, 0.5 * volume);
    b.synth.drum('kick', b.effects, at, 0.45 * volume);
  }

  /** Water: a splash that falls from bright spray to a low slosh, and a plop. */
  private splash(b: Buses, at: number, volume: number) {
    const { synth, effects: o } = b;
    synth.slide(o, at, 0.05, 260, 900, 0.08 * volume);
    synth.whoosh(o, at, 0.5, 4200, 500, 0.16 * volume);
    synth.hiss(o, at + 0.02, 0.35, 1800, 0.08 * volume, 'highpass', 0.7, 0.01);
  }

  /** Bubbles rising: quick upward bloops. */
  private bubbles(b: Buses, at: number, count: number) {
    for (let i = 0; i < count; i++) {
      const from = 380 + i * 70;
      b.synth.slide(b.effects, at + i * 0.07, 0.07, from, from * 2.2, 0.05);
    }
  }

  /** The heron's squawk: a comic "kraak", soft enough for little ears. */
  private squawk(b: Buses, at: number, volume: number) {
    b.synth.slide(b.effects, at, 0.16, 760, 520, 0.05 * volume, 'triangle', 70);
    b.synth.slide(b.effects, at + 0.2, 0.12, 700, 560, 0.04 * volume, 'triangle', 70);
    b.synth.hiss(b.effects, at, 0.14, 1300, 0.05 * volume, 'bandpass', 3, 0.01);
  }

  /** This service's own gain on the effects bus. */
  private output(buses: AudioBuses): Buses {
    if (this.lane?.context !== buses.context) {
      const gain = buses.context.createGain();
      gain.connect(buses.effects);
      this.lane = { context: buses.context, gain };
    }
    return { ...buses, effects: this.lane.gain };
  }

  /** Cuts this service's sounds (and only those); the next cue gets a fresh gain. */
  private silence() {
    this.generation++;
    this.nextStart = 0;
    const lane = this.lane;
    this.lane = undefined;
    if (!lane) return;
    const now = lane.context.currentTime;
    lane.gain.gain.cancelScheduledValues(now);
    lane.gain.gain.setValueAtTime(lane.gain.gain.value, now);
    lane.gain.gain.linearRampToValueAtTime(0, now + 0.04);
    setTimeout(() => lane.gain.disconnect(), 200);
  }
}
