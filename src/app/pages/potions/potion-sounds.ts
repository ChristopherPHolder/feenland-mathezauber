import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type Buses } from '../../core/audio/audio-engine';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type PotionSound =
  | 'start'
  | 'pick'
  | 'spell'
  | 'pour'
  | 'undo'
  | 'fizzle'
  | 'moon'
  | 'brew'
  | 'perfect'
  | 'fever'
  | 'sand'
  | 'best';

export interface PotionCue {
  /**
   * Seconds until the cauldron takes the potion: in 3D the last bottle flies over and pours
   * first, so the glugs, the splash and the verdict wait for it. 0 for the flat picture.
   */
  readonly pour?: number;
  /** Stars won on a brewed potion: one ping as each pops into the reward card. */
  readonly stars?: number;
  /** A sound that waits for something else, in seconds. */
  readonly delay?: number;
}

/** In the reward card, when the first star pops in and the gap to the next (potion-reward.ts). */
const STAR_START = 0.35;
const STAR_STEP = 0.25;
/** In 3D, when the last bottle sets off and when its stream starts and lands (potion-world.ts). */
const SET_OFF = 0.55;
const STREAM = SET_OFF + 0.55;
const LAND = SET_OFF + 0.72;

/** Steps of the major scale. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;

/**
 * The potion workshop's own sounds, through the shared engine: a cauldron that lights with a
 * whoomp and bubbles, glass bottles that clink, glugging pours and a splash, a magic poof and
 * a bright chord for a brewed potion, a star ping as each star pops into the card, a kind
 * grey "pffft" and the owl's hoot for a fizzle, and the hourglass running out. The pour and
 * the verdict wait for the 3D bottle when there is one. Component-scoped; follows the
 * effects switch.
 */
@Injectable()
export class PotionSounds {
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

  play(kind: PotionSound, cue: PotionCue = {}) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.engine
      .ready()
      .then((buses) => {
        if (!buses || this.destroyed || !this.settings.audio().effects) return;
        const t = buses.context.currentTime + 0.02 + (cue.delay ?? 0);
        this.voice(kind, buses, this.output(buses), t, cue);
      })
      .catch(() => undefined);
  }

  /** E, the potion tune's key, wherever the band is. */
  private get tonic() {
    return this.music?.tonic ?? 64;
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

  private voice(kind: PotionSound, buses: Buses, out: AudioNode, t: number, cue: PotionCue) {
    const { synth } = buses;
    const tonic = this.tonic;
    switch (kind) {
      case 'start':
        // The fire catches under the cauldron, it starts to bubble, and the pizzicato tiptoes in.
        synth.whoosh(out, t, 0.45, 180, 900, 0.16);
        synth.drum('lowtom', out, t + 0.05, 0.5);
        this.bubbles(buses, out, t + 0.2, 0.8, 8);
        [0, 3, 7, 12].forEach((step, i) =>
          synth.note('pizz', out, t + 0.35 + i * 0.1, tonic + step, 0.2, 0.7),
        );
        synth.note('celesta', out, t + 0.75, tonic + 31, 0.3, 0.5);
        break;
      case 'pick':
        // A glass bottle lifted off the shelf: a clink and a little slosh.
        this.clink(buses, out, t, 1650, 0.8);
        synth.hiss(out, t + 0.05, 0.12, 900, 0.04, 'bandpass', 2, 0.03);
        break;
      case 'spell':
        // A wand flick: a swish and two twinkles. The same for every spell.
        synth.whoosh(out, t, 0.22, 900, 5000, 0.06);
        synth.note('celesta', out, t + 0.08, tonic + 24, 0.12, 0.45);
        synth.note('celesta', out, t + 0.14, tonic + 31, 0.2, 0.4);
        break;
      case 'pour':
        // One bottle glugs into the other, the mix bubbles and the new bottle pops up.
        this.glugs(buses, out, t, 4);
        this.bubbles(buses, out, t + 0.3, 0.3, 4);
        synth.slide(out, t + 0.42, 0.08, 320, 950, 0.07);
        this.clink(buses, out, t + 0.48, 1900, 0.5);
        break;
      case 'undo':
        // Back it goes: a rewinding swish and a glass ting stepping down.
        synth.whoosh(out, t, 0.25, 4200, 700, 0.07);
        this.clink(buses, out, t + 0.12, 2100, 0.45);
        this.clink(buses, out, t + 0.2, 1650, 0.35);
        break;
      case 'fizzle':
        this.fizzle(buses, out, t, cue.pour ?? 0);
        break;
      case 'moon':
        // No undo, no fizzle: the moon bonus rings in the rafters.
        [24, 28, 31, 36].forEach((step, i) =>
          synth.note('celesta', out, t + i * 0.07, tonic + step, 0.3, 0.45, i / 3 - 0.5),
        );
        synth.drum('triangle', out, t + 0.2, 0.6);
        break;
      case 'brew':
      case 'perfect':
      case 'fever':
        this.brew(buses, out, t, kind, cue);
        break;
      case 'sand':
        // The hourglass runs dry: a last trickle, a soft clock and the sparkle fading away.
        synth.whoosh(out, t, 0.55, 3200, 700, 0.07);
        synth.drum('tock', out, t + 0.45, 0.55);
        [31, 28, 24, 19].forEach((step, i) =>
          synth.note('celesta', out, t + 0.5 + i * 0.12, tonic + step, 0.25, 0.45 - i * 0.07),
        );
        break;
      case 'best':
        // A new best: the bottles on every shelf ring together.
        [0, 4, 7, 12, 16, 19].forEach((step, i) =>
          this.clink(buses, out, t + i * 0.08, 440 * 2 ** ((tonic + 12 + step - 69) / 12), 0.7),
        );
        synth.drum('triangle', out, t + 0.45, 0.8);
        synth.drum('tambourine', out, t + 0.45, 0.7);
        break;
    }
  }

  /**
   * A potion brewed: the pour (in 3D), a magic poof, a chord that grows from brewed to perfect
   * to rainbow fever, then a ping for each star and coins for the card.
   */
  private brew(
    buses: Buses,
    out: AudioNode,
    t: number,
    kind: 'brew' | 'perfect' | 'fever',
    cue: PotionCue,
  ) {
    const { synth } = buses;
    const tonic = this.tonic;
    const pour = cue.pour ?? 0;
    // Right away: the cork pops, so the tap is answered before the bottle flies.
    synth.slide(out, t, 0.07, 380, 1100, 0.08);
    synth.hiss(out, t, 0.03, 2600, 0.08, 'bandpass', 1.5);
    if (pour) this.pourIn(buses, out, t);
    const at = t + pour;
    // The cauldron flares: a poof, a boil and a bright chord in the tune's key, made major.
    synth.whoosh(out, at, 0.4, 300, 3500, 0.13);
    synth.drum('kick', out, at, 0.45);
    this.bubbles(buses, out, at + 0.05, 0.7, 10);
    for (const step of [-12, 0, 4, 7, 12])
      synth.note('harp', out, at + 0.04 + (step + 12) * 0.006, tonic + step, 0.5, 0.65);
    synth.note('celesta', out, at + 0.1, tonic + 28, 0.4, 0.6);
    if (kind !== 'brew') {
      [0, 4, 7, 12, 16].forEach((step, i) =>
        synth.note('glock', out, at + 0.12 + i * 0.05, tonic + 12 + step, 0.2, 0.55, i / 4 - 0.5),
      );
      synth.drum('triangle', out, at + 0.12, 0.5);
    }
    if (kind === 'fever') {
      // Rainbow fever: a harp glissando up two octaves with a tambourine.
      for (let i = 0; i < 15; i++) {
        const step = MAJOR[i % 7] + 12 * Math.floor(i / 7);
        synth.note('harp', out, at + 0.35 + i * 0.035, tonic + step, 0.2, 0.5, i / 7 - 1);
      }
      synth.drum('tambourine', out, at + 0.35, 0.8);
      synth.drum('tambourine', out, at + 0.6, 0.7);
      synth.drum('crash', out, at + 0.35, 0.3);
    }
    // The reward card: a ping as each star pops in, then the coins.
    const stars = Math.max(0, Math.min(3, cue.stars ?? 0));
    for (let i = 0; i < stars; i++) {
      const ping = at + STAR_START + i * STAR_STEP;
      synth.note('glock', out, ping, tonic + 24 + [0, 4, 7][i], 0.2, 0.75, i - 1);
      synth.note('celesta', out, ping, tonic + 36 + [0, 4, 7][i], 0.2, 0.3, i - 1);
    }
    const coins = at + STAR_START + stars * STAR_STEP + 0.1;
    for (let i = 0; i < 4; i++)
      this.clink(buses, out, coins + i * 0.05 + Math.random() * 0.02, 2400 + i * 300, 0.4);
  }

  /** In 3D the last bottle flies over and pours: a swish, glugs and a splash. */
  private pourIn(buses: Buses, out: AudioNode, t: number) {
    buses.synth.whoosh(out, t + SET_OFF, 0.45, 600, 1800, 0.06);
    this.glugs(buses, out, t + STREAM, 6);
    buses.synth.hiss(out, t + LAND, 0.25, 1100, 0.14, 'lowpass', 0.8, 0.01);
    buses.synth.hiss(out, t + LAND, 0.1, 3200, 0.06, 'bandpass', 1);
  }

  /**
   * A potion that cannot reach the target: a kind grey "pffft", slow bubbles going flat and
   * the owl's comforting hoot. Never a buzzer.
   */
  private fizzle(buses: Buses, out: AudioNode, t: number, pour: number) {
    const { synth } = buses;
    const tonic = this.tonic;
    if (pour) this.pourIn(buses, out, t);
    const at = t + pour;
    synth.whoosh(out, at, 0.7, 2600, 350, 0.1);
    synth.slide(out, at + 0.1, 0.5, 420, 170, 0.04, 'triangle');
    for (let i = 0; i < 3; i++)
      synth.slide(out, at + 0.25 + i * 0.18, 0.06, 200 + i * 20, 300, 0.03 + 0.01 * (2 - i));
    synth.note('pizz', out, at + 0.2, tonic + 7, 0.2, 0.45);
    synth.note('pizz', out, at + 0.4, tonic + 3, 0.3, 0.4);
    // Hoo-hoo.
    synth.slide(out, at + 0.75, 0.22, 560, 500, 0.05);
    synth.slide(out, at + 1.02, 0.3, 540, 470, 0.05);
  }

  /** Glugs: short bubbles of rising pitch, like liquid leaving a bottle neck. */
  private glugs(buses: Buses, out: AudioNode, t: number, count: number) {
    for (let i = 0; i < count; i++) {
      const at = t + i * 0.09 + Math.random() * 0.02;
      const from = 170 + Math.random() * 60;
      buses.synth.slide(out, at, 0.07, from, from * 2.1, 0.07);
      buses.synth.hiss(out, at, 0.05, 700, 0.03, 'lowpass', 1);
    }
  }

  /** The cauldron's bubbles: little pops at random pitches. */
  private bubbles(buses: Buses, out: AudioNode, t: number, seconds: number, count: number) {
    for (let i = 0; i < count; i++) {
      const at = t + Math.random() * seconds;
      const from = 260 + Math.random() * 520;
      buses.synth.slide(out, at, 0.045, from, from * 1.7, 0.035);
    }
  }

  /** Glass on glass: bright, slightly inharmonic partials. */
  private clink(buses: Buses, out: AudioNode, t: number, f: number, volume: number) {
    const { synth } = buses;
    synth.hiss(out, t, 0.005, 6500, 0.06 * volume, 'highpass', 0.7, 0.001);
    synth.partial(out, t, f, 0.11 * volume, 0.001, 0.4);
    synth.partial(out, t, f * 2.32, 0.05 * volume, 0.001, 0.22);
    synth.partial(out, t, f * 4.25, 0.025 * volume, 0.001, 0.1);
  }
}
