import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type Buses } from '../../core/audio/audio-engine';
import { applause, cheer } from '../../core/audio/stingers';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { RISE } from './firework-frame';

export type FireworkSound =
  | 'start'
  | 'whoosh'
  | 'pop'
  | 'aah'
  | 'fizzle'
  | 'peek'
  | 'spotter'
  | 'bigShow'
  | 'finale'
  | 'show'
  | 'shape'
  | 'best';

export interface FireworkCue {
  /** First looks in a row: the right-answer chime climbs a step for each. */
  readonly streak?: number;
  /** A sound that waits for something else, in seconds. */
  readonly delay?: number;
}

/** Steps of the major scale. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;
const degree = (step: number) => MAJOR[step % 7] + 12 * Math.floor(step / 7);

/**
 * The festival's own sounds, through the shared engine: a fuse that sizzles, rockets that
 * whistle up, bursts with a soft boom and a crackle, the crowd's "aah" and a chime that climbs
 * with the first-look streak, a dud's gentle fizzle, the telescope, a brass call for the Big
 * show and the finale, and a sky full of rockets for the show at the end.
 *
 * A burst never tells the answer: its crackles are random and never one per spark.
 * Component-scoped; follows the effects switch.
 */
@Injectable()
export class FireworkSounds {
  private readonly settings = inject(PlaytestStore);
  private readonly engine = inject(AudioEngine);
  private readonly music = inject(GameMusic, { optional: true });
  private context?: BaseAudioContext;
  private out?: GainNode;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.release();
    });
  }

  /** The header's sound button: lit while music or effects play. */
  get enabled() {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  toggle() {
    this.settings.toggleSound();
  }

  play(kind: FireworkSound, cue: FireworkCue = {}) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.engine
      .ready()
      .then((buses) => {
        if (!buses || this.destroyed || !this.settings.audio().effects) return;
        const t = buses.context.currentTime + 0.02 + (cue.delay ?? 0);
        this.voice(kind, { ...buses, effects: this.output(buses) }, t, cue);
      })
      .catch(() => undefined);
  }

  /** F, the festival tune's key, wherever the band is. */
  private get tonic() {
    return this.music?.tonic ?? 65;
  }

  private output(buses: Buses): AudioNode {
    if (!this.out || this.context !== buses.context) {
      this.context = buses.context;
      this.out = buses.context.createGain();
      this.out.connect(buses.effects);
    }
    return this.out;
  }

  /** Fades out what this game still has ringing; the shared context stays open. */
  private release() {
    const out = this.out;
    const context = this.context;
    if (!out || !context) return;
    const now = context.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(0, now + 0.12);
    setTimeout(() => out.disconnect(), 200);
    this.out = undefined;
  }

  /** `buses.effects` is this game's own output here. */
  private voice(kind: FireworkSound, buses: Buses, t: number, cue: FireworkCue) {
    const { synth, effects: out } = buses;
    const tonic = this.tonic;
    switch (kind) {
      case 'start':
        // Flick lights the fuse: a strike, a sizzle and a drum roll into the festival.
        synth.hiss(out, t, 0.06, 3500, 0.12, 'bandpass', 1.2);
        this.sizzle(buses, t + 0.05, 0.7);
        for (let i = 0; i < 10; i++) synth.drum('snare', out, t + 0.2 + i * 0.04, 0.12 + i * 0.03);
        [0, 4, 7, 12].forEach((step, i) =>
          synth.note('glock', out, t + 0.62 + i * 0.07, tonic + 12 + step, 0.25, 0.7),
        );
        synth.drum('crash', out, t + 0.62, 0.35);
        break;
      case 'whoosh':
        this.rocket(buses, t, RISE, 0);
        break;
      case 'pop':
        this.burst(buses, t, 1);
        break;
      case 'aah': {
        // Right! The crowd goes "aah" and a chime rings a step higher for each first look.
        const step = Math.max(0, Math.min((cue.streak ?? 1) - 1, 9));
        this.crowd(buses, t, 1.1, 5, 0.5);
        synth.note('glock', out, t, tonic + 12 + degree(step), 0.25, 0.85, -0.2);
        synth.note('glock', out, t + 0.09, tonic + 12 + degree(step + 2), 0.35, 0.85, 0.2);
        synth.note('marimba', out, t + 0.09, tonic + degree(step), 0.3, 0.55);
        if (step >= 2) synth.drum('tambourine', out, t + 0.09, 0.6);
        applause(buses, t + 0.2, 0.9, 0.25 + Math.min(step, 6) * 0.04);
        break;
      }
      case 'fizzle':
        // A dud: it hisses out and droops. Gentle, never a buzzer.
        synth.whoosh(out, t, 0.6, 2400, 350, 0.08);
        synth.slide(out, t + 0.1, 0.45, 520, 230, 0.04, 'triangle');
        synth.note('kalimba', out, t + 0.15, tonic + 7, 0.2, 0.45);
        synth.note('kalimba', out, t + 0.33, tonic + 4, 0.35, 0.4);
        break;
      case 'peek':
        // The telescope: a brass click and a glint.
        synth.drum('tock', out, t, 0.5);
        synth.drum('snap', out, t + 0.06, 0.4);
        synth.note('celesta', out, t + 0.1, tonic + 31, 0.15, 0.4);
        synth.note('celesta', out, t + 0.16, tonic + 36, 0.25, 0.35);
        break;
      case 'spotter':
        // "I saw it!": a bright ding-ding for the spotter points.
        synth.note('bell', out, t, tonic + 24, 0.2, 0.6);
        synth.note('bell', out, t + 0.1, tonic + 31, 0.35, 0.6);
        synth.drum('triangle', out, t + 0.1, 0.6);
        break;
      case 'bigShow':
        // The Big show: a brass call over a snare roll, a cymbal and the crowd.
        for (let i = 0; i < 12; i++) synth.drum('snare', out, t + i * 0.035, 0.12 + i * 0.04);
        [0, 4, 7].forEach((step, i) =>
          synth.note('brass', out, t + 0.42 + i * 0.12, tonic + step, i === 2 ? 0.5 : 0.1, 0.9),
        );
        synth.note('brass', out, t + 0.66, tonic + 12, 0.5, 0.7);
        synth.drum('crash', out, t + 0.66, 0.6);
        synth.drum('kick', out, t + 0.66, 0.8);
        cheer(buses, t + 0.7, 4);
        break;
      case 'finale':
        // The finale: timpani rolling up to a held brass chord.
        for (let i = 0; i < 14; i++) synth.drum('timpani', out, t + i * 0.06, 0.2 + i * 0.04);
        for (const step of [-12, 0, 4, 7, 12])
          synth.note('brass', out, t + 0.9, tonic + step, 0.7, 0.7);
        synth.drum('crash', out, t + 0.9, 0.6);
        this.crowd(buses, t + 0.9, 1.2, 6, 0.6);
        break;
      case 'show':
        // The whole sky at once: rockets whistling up and bursting, left and right.
        for (let i = 0; i < 7; i++) {
          const at = t + i * 0.55 + Math.random() * 0.15;
          const rise = 0.6 + Math.random() * 0.25;
          this.rocket(buses, at, rise, i % 2 ? 0.5 : -0.5);
          this.burst(buses, at + rise, 0.7 + Math.random() * 0.3);
        }
        this.crowd(buses, t + 1.2, 2.2, 8, 0.7);
        break;
      case 'shape':
        // A new shape for the book: a page turns and it twinkles in.
        synth.whoosh(out, t, 0.25, 1200, 3500, 0.06);
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('celesta', out, t + 0.15 + i * 0.07, tonic + 24 + step, 0.25, 0.5),
        );
        break;
      case 'best':
        // A new best: bells ring out and the children cheer.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('bell', out, t + i * 0.1, tonic + 19 + step, 0.3, 0.55, i / 4 - 0.5),
        );
        synth.drum('triangle', out, t + 0.4, 0.8);
        cheer(buses, t + 0.4, 4);
        break;
    }
  }

  /** A rocket going up: a thump, a rising whistle and a rushing tail. */
  private rocket(buses: Buses, t: number, rise: number, pan: number) {
    const { synth, effects: out } = buses;
    synth.drum('lowtom', out, t, 0.35, pan);
    synth.whoosh(out, t, rise, 400, 3200, 0.07);
    synth.slide(out, t + 0.03, rise - 0.05, 650 + Math.random() * 150, 2300, 0.035, 'sine', 25);
  }

  /**
   * A burst: a soft boom, a crack and a crackle that spreads out, with a few glittering sparks.
   * The crackles are random; never one per spark, so a burst cannot be counted by ear.
   */
  private burst(buses: Buses, t: number, size: number) {
    const { synth, effects: out } = buses;
    const tonic = this.tonic;
    synth.drum('kick', out, t, 0.6 * size);
    synth.drum('lowtom', out, t, 0.45 * size);
    synth.hiss(out, t, 0.6, 260, 0.22 * size, 'lowpass', 0.7, 0.004);
    synth.hiss(out, t, 0.04, 2400, 0.2 * size, 'bandpass', 0.9);
    const crackles = 9 + Math.floor(Math.random() * 9);
    for (let i = 0; i < crackles; i++)
      synth.hiss(
        out,
        t + 0.25 + Math.random() * 0.9,
        0.012 + Math.random() * 0.015,
        3000 + Math.random() * 4000,
        (0.05 + Math.random() * 0.06) * size,
        'bandpass',
        2,
        0.001,
      );
    for (let i = 0; i < 3; i++)
      synth.note(
        'celesta',
        out,
        t + 0.15 + Math.random() * 0.5,
        tonic + 31 + degree(Math.floor(Math.random() * 7)),
        0.15,
        0.25 * size,
        Math.random() * 1.4 - 0.7,
      );
  }

  /** A burning fuse: dense, flickering high noise. */
  private sizzle(buses: Buses, t: number, seconds: number) {
    for (let at = 0; at < seconds; at += 0.025)
      buses.synth.hiss(
        buses.effects,
        t + at + Math.random() * 0.01,
        0.02,
        5000 + Math.random() * 3000,
        0.03 + Math.random() * 0.03,
        'bandpass',
        1.5,
        0.001,
      );
  }

  /**
   * A crowd going "ooh… aah": soft vowel-shaped voices that swell and fall. Bigger crowds for
   * bigger moments.
   */
  private crowd(buses: Buses, at: number, seconds: number, voices: number, loudness: number) {
    const c = buses.context;
    for (let v = 0; v < voices; v++) {
      const start = at + Math.random() * 0.15;
      const base = 180 + Math.random() * 160;
      const source = c.createOscillator();
      source.type = 'sawtooth';
      source.frequency.setValueAtTime(base, start);
      source.frequency.linearRampToValueAtTime(base * 1.12, start + seconds * 0.35);
      source.frequency.linearRampToValueAtTime(base * 0.92, start + seconds);
      const gain = c.createGain();
      const peak = (0.05 * loudness) / Math.sqrt(voices / 4);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + seconds * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      // "oo" opening into "aah": both formants rise.
      const formants = [
        [400, 800, 5, 1],
        [900, 1250, 7, 0.5],
      ].map(([from, to, q, level]) => {
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = q;
        filter.frequency.setValueAtTime(from, start);
        filter.frequency.linearRampToValueAtTime(to, start + seconds * 0.4);
        const amount = c.createGain();
        amount.gain.value = level;
        source.connect(filter).connect(amount).connect(gain);
        return [filter, amount];
      });
      gain.connect(buses.effects);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        for (const nodes of formants) for (const node of nodes) node.disconnect();
      };
      source.start(start);
      source.stop(start + seconds + 0.05);
    }
  }
}
