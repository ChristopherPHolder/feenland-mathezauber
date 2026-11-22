import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type AudioBuses, type Buses } from '../../core/audio/audio-engine';
import { applause, cheer, chime, sparkle } from '../../core/audio/stingers';
import { theme } from '../../core/audio/themes';
import { PlaytestStore } from '../../core/playtest-store';

export type RaceSound =
  | 'count'
  | 'go'
  | 'gallop'
  | 'rainbow'
  | 'stumble'
  | 'overtake'
  | 'stretch'
  | 'win'
  | 'finish'
  | 'best'
  | 'pick'
  | 'buy';

/** Cues that answer a tap: they cut whatever race sound is still ringing. */
const FRESH: ReadonlySet<RaceSound> = new Set([
  'gallop',
  'rainbow',
  'stumble',
  'count',
  'go',
  'pick',
]);

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/**
 * The race's own sounds on the app's shared audio engine: the starter's beeps and whistle,
 * hooves on the turf, the rainbow dash, a friendly stumble, overtaking, the bugle for the last
 * stretch and the crowd at the finish. Component-scoped; the music and the fanfares come from
 * `GameMusic`. Everything goes through one gain of its own, so a new answer can cut the last cue
 * without touching the music or anyone else's sounds.
 */
@Injectable()
export class RaceSounds {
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

  /** Starts the shared context inside a tap so the countdown is allowed to sound. */
  unlock() {
    if (this.destroyed) return;
    const buses = this.engine.get();
    if (buses && buses.context.state !== 'running')
      void buses.context.resume().catch(() => undefined);
  }

  /** `streak` lifts the right-answer chime; `delay` (seconds) holds a cue back, e.g. past a fanfare. */
  play(kind: RaceSound, streak = 0, delay = 0) {
    if (!this.settings.audio().effects || this.destroyed) return;
    if (FRESH.has(kind)) this.silence();
    void this.schedule(kind, streak, delay, this.generation).catch(() => undefined);
  }

  private async schedule(kind: RaceSound, streak: number, delay: number, generation: number) {
    const buses = await this.engine.ready();
    if (
      !buses ||
      this.destroyed ||
      !this.settings.audio().effects ||
      generation !== this.generation
    )
      return;
    const out = this.output(buses);
    const start = Math.max(buses.context.currentTime + 0.02 + delay, this.nextStart);
    // Celebrations queue just behind the answer cue instead of piling onto it.
    this.nextStart = start + Math.min(this.voice(kind, out, start, streak), 0.6);
  }

  /** The race's key (D major), so the chimes sit in the tune. */
  private get tonic() {
    return 60 + ((((theme('race').theme.tonic - 60) % 12) + 12) % 12);
  }

  /** Plays one cue and returns roughly how long it lasts, in seconds. */
  private voice(kind: RaceSound, b: Buses, t: number, streak: number): number {
    const { synth, effects: o } = b;
    const r = this.tonic;
    switch (kind) {
      case 'count':
        // The starter's light: a clear beep, a woodblock, and a pony stamping at the gate.
        synth.note('bell', o, t, r + 19, 0.15, 0.5);
        synth.partial(o, t, 880, 0.08, 0.004, 0.18, 'triangle');
        synth.drum('woodblock', o, t, 0.8);
        this.hoof(b, t + 0.18, 0.5, -0.3);
        return 0.4;
      case 'go':
        // The starting whistle, a bright brass "go!", a whinny and the hooves away.
        synth.slide(o, t, 0.45, 2650, 2850, 0.07, 'sine', 140);
        synth.slide(o, t, 0.45, 2100, 2250, 0.03, 'sine', 120);
        for (const step of [0, 4, 7, 12]) synth.note('brass', o, t + 0.05, r + step, 0.4, 0.85);
        synth.drum('crash', o, t + 0.05, 0.55);
        synth.drum('kick', o, t + 0.05, 0.9);
        this.whinny(b, t + 0.3, 0.9);
        this.gallop(b, t + 0.45, 3, 1);
        return 1.6;
      case 'gallop':
        this.gallop(b, t, 1, 0.9);
        synth.whoosh(o, t, 0.3, 600, 2200, 0.05);
        chime(b, t + 0.05, r, streak);
        return 0.5;
      case 'rainbow': {
        // The rainbow dash: a rising whoosh, a harp glissando up the rainbow and sparkles.
        synth.whoosh(o, t, 0.7, 350, 7000, 0.14);
        synth.slide(o, t, 0.5, 300, 1200, 0.04, 'sine', 30);
        for (let i = 0; i < 10; i++) {
          const step = MAJOR[i % 7] + 12 * Math.floor(i / 7);
          synth.note('harp', o, t + i * 0.035, r + 12 + step, 0.3, 0.6, i / 10 - 0.5);
        }
        sparkle(b, t + 0.35, r, 6);
        this.gallop(b, t, 2, 1.1, 0.8);
        chime(b, t + 0.1, r, streak);
        return 0.9;
      }
      case 'stumble':
        // A soft "whoops": a scuffle in the grass, a bump and a puff, never a buzzer.
        synth.hiss(o, t, 0.2, 520, 0.1, 'lowpass', 0.8, 0.01);
        synth.drum('lowtom', o, t + 0.04, 0.4);
        synth.slide(o, t + 0.06, 0.32, 460, 230, 0.06, 'triangle');
        synth.hiss(o, t + 0.32, 0.22, 950, 0.05, 'bandpass', 1.4, 0.03);
        return 0.6;
      case 'overtake': {
        // Whooshing past from left to right, and a little brass "ta-daa".
        const c = b.context;
        const panner = typeof c.createStereoPanner === 'function' ? c.createStereoPanner() : null;
        if (panner) {
          panner.pan.setValueAtTime(-0.9, t);
          panner.pan.linearRampToValueAtTime(0.9, t + 0.5);
          panner.connect(o);
          setTimeout(() => panner.disconnect(), 1500);
        }
        synth.whoosh(panner ?? o, t, 0.5, 900, 2600, 0.12);
        synth.note('brass', o, t + 0.2, r + 7, 0.08, 0.8);
        synth.note('brass', o, t + 0.31, r + 12, 0.3, 0.9);
        synth.drum('tambourine', o, t + 0.31, 0.7);
        return 0.7;
      }
      case 'stretch': {
        // The bugle's "charge!" for the last stretch, a snare roll and the crowd getting loud.
        const call: [number, number, number][] = [
          [0, r - 5, 0.1],
          [0.13, r, 0.1],
          [0.26, r + 4, 0.1],
          [0.39, r + 7, 0.22],
          [0.66, r + 4, 0.1],
          [0.79, r + 7, 0.5],
        ];
        for (const [offset, midi, length] of call)
          synth.note('brass', o, t + offset, midi, length, 0.9);
        for (let roll = 0; roll < 0.6; roll += 0.05)
          synth.drum('snare', o, t + roll, 0.12 + roll * 0.4);
        synth.drum('crash', o, t + 0.79, 0.5);
        applause(b, t + 0.2, 2.2, 0.45);
        return 1.4;
      }
      case 'win':
        // First over the line: the finish bell, a whinny and the whole crowd cheering.
        for (const offset of [0, 0.22, 0.44]) synth.note('bell', o, t + offset, r + 24, 0.2, 0.7);
        synth.drum('crash', o, t, 0.6);
        cheer(b, t + 0.1, 8);
        applause(b, t, 3, 0.9);
        this.whinny(b, t + 0.5, 1);
        return 1.2;
      case 'finish':
        // Over the line behind a friend: one ring of the bell, kind applause and a happy whinny.
        synth.note('bell', o, t, r + 19, 0.3, 0.6);
        applause(b, t, 2, 0.55);
        this.whinny(b, t + 0.4, 0.7);
        return 1;
      case 'best':
        // A new best time: the record bell and a shower of sparkles.
        for (const [offset, step] of [
          [0, 12],
          [0.1, 16],
          [0.2, 19],
          [0.3, 24],
        ])
          synth.note('glock', o, t + offset, r + step, 0.25, 0.8);
        synth.drum('triangle', o, t + 0.3, 0.8);
        sparkle(b, t + 0.35, r, 8);
        return 1;
      case 'pick':
        // The Stable: a bright pop for every change.
        synth.slide(o, t, 0.08, 500, 1100, 0.05);
        synth.note('kalimba', o, t + 0.03, r + 12, 0.15, 0.8);
        synth.note('kalimba', o, t + 0.1, r + 19, 0.2, 0.7);
        return 0.3;
      case 'buy':
        // A purchase: coins clink, a little fanfare and a delighted whinny.
        for (let i = 0; i < 6; i++)
          synth.partial(o, t + i * 0.045, 3200 + (i % 3) * 600, 0.05, 0.001, 0.12);
        [12, 16, 19, 24].forEach((step, i) =>
          synth.note('glock', o, t + 0.15 + i * 0.08, r + step, 0.25, 0.8),
        );
        sparkle(b, t + 0.5, r, 5);
        this.whinny(b, t + 0.45, 0.6);
        return 1;
    }
  }

  /** One hoof on the turf: a dull thud, a click and a puff of dirt. */
  private hoof(b: Buses, at: number, velocity: number, pan = 0) {
    b.synth.drum('conga', b.effects, at, 0.55 * velocity, pan);
    b.synth.drum('tock', b.effects, at, 0.18 * velocity, pan);
    b.synth.hiss(b.effects, at, 0.04, 900, 0.06 * velocity, 'lowpass');
  }

  /** Galloping strides: three footfalls and a lift, "da-da-dum … da-da-dum". */
  private gallop(b: Buses, at: number, strides: number, velocity: number, stride = 0.36) {
    for (let s = 0; s < strides; s++)
      [0, 0.07, 0.15].forEach((offset, i) =>
        this.hoof(b, at + s * stride + offset, velocity * (i === 2 ? 1 : 0.75), i - 1),
      );
  }

  /** A pony's whinny: a trilled rise and fall, and a snort to finish. */
  private whinny(b: Buses, at: number, volume: number) {
    const { synth, effects: o } = b;
    synth.slide(o, at, 0.18, 620, 1150, 0.055 * volume, 'triangle', 60);
    synth.slide(o, at + 0.16, 0.55, 1150, 520, 0.055 * volume, 'triangle', 90);
    synth.hiss(o, at + 0.72, 0.2, 800, 0.05 * volume, 'bandpass', 1.2, 0.02);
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
