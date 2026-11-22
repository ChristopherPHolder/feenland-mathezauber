import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type Buses } from '../../core/audio/audio-engine';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { Denomination, EURO, isNote } from './market-money';

export type MarketSound =
  | 'start'
  | 'coin'
  | 'back'
  | 'note'
  | 'noteBack'
  | 'till'
  | 'nope'
  | 'slip'
  | 'chime'
  | 'putBack'
  | 'basket'
  | 'basketOut'
  | 'sunset'
  | 'think'
  | 'best'
  | 'piggy'
  | 'win';

/** Steps of the major scale, for chimes that climb in the market tune's key. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;

/** The scale step `step` places above the tonic, wrapping into the next octave. */
const degree = (step: number) => MAJOR[step % 7] + 12 * Math.floor(step / 7);

/**
 * Semitones a coin's clink moves from the 1 € coin's: small coins ring higher, the 2 € coin
 * lower, so a child hears which coin went down.
 */
export function clinkLift(value: Denomination): number {
  return Math.round(Math.log2(EURO / value) * 4);
}

/** The 1 € coin's ring, in Hz. */
const CLINK = 2100;

/**
 * The market's own sounds, played through the shared engine: coins that clink and bounce at
 * their own pitch, rustling notes, the till's ka-ching, a wicker basket, a gentle "hmm-mm"
 * for a slip, a chime in the market tune's key that climbs with the streak, the evening bell
 * at sunset and Lumi's piggy bank. Component-scoped; follows the effects switch.
 */
@Injectable()
export class MarketSounds {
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

  /**
   * `lift` is a coin's semitones from the 1 € coin, the streak for `chime`, or how many are
   * in the basket; `delay` (seconds) lets a sound wait for a fanfare.
   */
  play(kind: MarketSound, lift = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.engine
      .ready()
      .then((buses) => {
        if (!buses || this.destroyed || !this.settings.audio().effects) return;
        this.voice(kind, buses, this.output(buses), buses.context.currentTime + 0.02 + delay, lift);
      })
      .catch(() => undefined);
  }

  /** A coin clinks at its own pitch; a note rustles. `back` is the softer sound of taking it back. */
  money(value: Denomination, back = false) {
    if (isNote(value)) return this.play(back ? 'noteBack' : 'note');
    this.play(back ? 'back' : 'coin', clinkLift(value));
  }

  private get tonic() {
    return this.music?.tonic ?? 60;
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

  private voice(kind: MarketSound, buses: Buses, out: AudioNode, t: number, lift: number) {
    const { synth } = buses;
    const tonic = this.tonic;
    switch (kind) {
      case 'start': {
        // The shop door's bell, then the accordion says hello.
        for (let i = 0; i < 6; i++)
          synth.note('glock', out, t + i * 0.065, tonic + (i % 2 ? 31 : 36), 0.1, 0.55 - i * 0.07);
        synth.drum('triangle', out, t, 0.5);
        synth.drum('tock', out, t, 0.4);
        for (const step of [0, 4, 7, 12])
          synth.note('accordion', out, t + 0.42, tonic + step, 0.32, 0.4);
        synth.note('pluckbass', out, t + 0.42, tonic - 12, 0.3, 0.7);
        break;
      }
      case 'coin':
        this.coin(buses, out, t, lift);
        break;
      case 'back':
        // Slid off the tray: a little scrape and one quiet ring.
        synth.whoosh(out, t, 0.12, 2500, 5200, 0.05);
        this.clink(buses, out, t + 0.07, this.clinkHz(lift) * 1.06, 0.45);
        break;
      case 'note':
      case 'noteBack':
        this.rustle(buses, out, t, kind === 'noteBack');
        break;
      case 'till': {
        // Ka-ching: the key, the drawer's ratchet sliding out, the bell and the coins inside.
        synth.drum('tock', out, t, 0.7);
        for (let i = 0; i < 5; i++)
          synth.hiss(out, t + 0.05 + i * 0.024, 0.012, 3200 - i * 150, 0.14, 'bandpass', 4);
        synth.whoosh(out, t + 0.08, 0.22, 400, 1600, 0.08);
        synth.drum('lowtom', out, t + 0.3, 0.45);
        synth.note('bell', out, t + 0.2, tonic + 31, 0.4, 0.75, -0.2);
        synth.note('bell', out, t + 0.2, tonic + 36, 0.4, 0.75, 0.2);
        synth.drum('triangle', out, t + 0.2, 0.7);
        for (let i = 0; i < 5; i++)
          this.clink(
            buses,
            out,
            t + 0.32 + i * 0.05 + Math.random() * 0.03,
            CLINK * (1 + Math.random() * 0.8),
            0.35,
          );
        break;
      }
      case 'nope':
      case 'slip': {
        // "Hmm-mm": two soft wooden notes stepping down. Never a buzzer.
        const low = kind === 'slip' ? -2 : 0;
        synth.drum('tock', out, t, 0.35);
        synth.note('marimba', out, t + 0.02, tonic + 16 + low, 0.14, 0.5);
        synth.note('marimba', out, t + 0.2, tonic + 12 + low, 0.3, 0.45);
        synth.note('accordion', out, t + 0.2, tonic + low, 0.25, 0.18);
        break;
      }
      case 'chime': {
        // Right! A bright ting in the tune's key, a step higher with every first-try answer.
        const step = Math.max(0, Math.min(lift, 9));
        synth.note('celesta', out, t, tonic + 24 + degree(step), 0.2, 0.85, -0.2);
        synth.note('glock', out, t + 0.08, tonic + 24 + degree(step + 2), 0.3, 0.8, 0.2);
        synth.note('marimba', out, t + 0.08, tonic + 12 + degree(step), 0.3, 0.55);
        synth.note('accordion', out, t + 0.08, tonic + 12 + degree(step), 0.25, 0.25);
        synth.drum('shaker', out, t, 0.6);
        if (step >= 3) {
          synth.drum('tambourine', out, t + 0.08, 0.7);
          for (let i = 0; i < 4; i++)
            synth.note('celesta', out, t + 0.2 + i * 0.05, tonic + 36 + degree(i * 2), 0.15, 0.4);
        }
        if (step >= 5) synth.drum('triangle', out, t + 0.3, 0.7);
        break;
      }
      case 'putBack':
        // Back on the shelf: a wooden knock and a little "boop" down.
        synth.drum('tock', out, t, 0.55);
        synth.slide(out, t + 0.03, 0.22, 620, 330, 0.06, 'triangle');
        synth.note('pluck', out, t + 0.05, tonic + 7, 0.2, 0.4);
        break;
      case 'basket': {
        // Into the wicker basket, a little higher with each one.
        const count = Math.max(0, Math.min(lift - 1, 7));
        synth.drum('conga', out, t, 0.55);
        synth.hiss(out, t, 0.06, 1100, 0.07, 'bandpass', 1.4);
        synth.note('pluck', out, t + 0.03, tonic + 12 + degree(count), 0.2, 0.6);
        break;
      }
      case 'basketOut':
        synth.drum('conga', out, t, 0.4);
        synth.slide(out, t + 0.02, 0.18, 700, 420, 0.05, 'triangle');
        break;
      case 'sunset': {
        // The evening bell, a falling flute and the first crickets. The shop stays open.
        synth.note('bell', out, t, tonic - 12, 1.2, 0.55);
        [19, 16, 14, 12].forEach((step, i) =>
          synth.note('flute', out, t + 0.15 + i * 0.22, tonic + step, i === 3 ? 0.6 : 0.2, 0.7),
        );
        for (const step of [0, 4, 7]) synth.note('harp', out, t + 0.81, tonic + step, 0.5, 0.45);
        for (let chirp = 0; chirp < 3; chirp++)
          for (let i = 0; i < 3; i++)
            synth.partial(out, t + 1.3 + chirp * 0.32 + i * 0.03, 4300, 0.025, 0.002, 0.018);
        break;
      }
      case 'think':
        // A soft "hmm?" when the guide halo comes back after a quiet while.
        synth.note('kalimba', out, t, tonic + 16, 0.2, 0.35);
        synth.note('kalimba', out, t + 0.16, tonic + 21, 0.35, 0.35);
        break;
      case 'best':
        // A new best: the bells ring out over the market.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('bell', out, t + i * 0.1, tonic + 24 + step, 0.3, 0.6, i / 4 - 0.5),
        );
        synth.drum('triangle', out, t + 0.4, 0.8);
        synth.drum('tambourine', out, t + 0.4, 0.7);
        break;
      case 'piggy':
        // Pocket money drops into the jar: plink, plink, plonk, and a happy oink.
        for (let i = 0; i < 4; i++) {
          this.clink(buses, out, t + i * 0.13, CLINK * (1.3 - i * 0.1), 0.6);
          synth.partial(out, t + i * 0.13, 640 - i * 30, 0.06, 0.002, 0.18);
        }
        synth.slide(out, t + 0.62, 0.09, 330, 240, 0.05, 'sawtooth');
        synth.slide(out, t + 0.76, 0.12, 360, 230, 0.05, 'sawtooth');
        break;
      case 'win': {
        // A present unwrapped: paper rips, a pop and a ta-da with sparkles.
        for (let i = 0; i < 7; i++)
          synth.hiss(out, t + i * 0.03, 0.03, 1800 + i * 450, 0.12, 'bandpass', 1.2);
        synth.slide(out, t + 0.24, 0.1, 300, 900, 0.08);
        const at = t + 0.36;
        for (const step of [0, 4, 7, 12]) synth.note('brass', out, at, tonic + step, 0.5, 0.75);
        synth.drum('crash', out, at, 0.4);
        synth.drum('kick', out, at, 0.6);
        for (let i = 0; i < 8; i++)
          synth.note(
            'celesta',
            out,
            at + 0.1 + i * 0.06,
            tonic + 24 + degree(Math.floor(Math.random() * 8)),
            0.15,
            0.45,
            Math.random() * 1.2 - 0.6,
          );
        break;
      }
    }
  }

  private clinkHz(lift: number) {
    return CLINK * 2 ** (Math.max(-8, Math.min(lift, 14)) / 12);
  }

  /** A coin lands on the wooden tray, bounces twice and settles. */
  private coin(buses: Buses, out: AudioNode, t: number, lift: number) {
    const f = this.clinkHz(lift);
    buses.synth.drum('tock', out, t, 0.18);
    this.clink(buses, out, t, f, 1);
    this.clink(buses, out, t + 0.075, f * 1.012, 0.45);
    this.clink(buses, out, t + 0.12, f * 0.994, 0.2);
  }

  /** One metallic ring: inharmonic partials over a short tick. */
  private clink(buses: Buses, out: AudioNode, t: number, f: number, volume: number) {
    const { synth } = buses;
    synth.hiss(out, t, 0.006, 7000, 0.09 * volume, 'highpass', 0.7, 0.001);
    synth.partial(out, t, f, 0.13 * volume, 0.001, 0.32);
    synth.partial(out, t, f * 2.76, 0.07 * volume, 0.001, 0.2);
    synth.partial(out, t, f * 5.4, 0.04 * volume, 0.001, 0.1);
    synth.partial(out, t, f * 8.93, 0.02 * volume, 0.001, 0.05);
  }

  /** A note laid down (or picked up): three paper crinkles and a soft flap. */
  private rustle(buses: Buses, out: AudioNode, t: number, back: boolean) {
    const { synth } = buses;
    const volume = back ? 0.07 : 0.11;
    for (let i = 0; i < 3; i++)
      synth.hiss(out, t + i * 0.045, 0.05, 2400 + Math.random() * 2200, volume, 'bandpass', 0.9);
    synth.hiss(out, t + (back ? 0 : 0.1), 0.1, 700, volume * 0.8, 'lowpass', 0.7, 0.01);
    if (back) synth.whoosh(out, t, 0.18, 1500, 4000, 0.04);
  }
}
