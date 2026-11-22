import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type AudioBuses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type PicnicSound =
  | 'start'
  | 'snip'
  | 'unsnip'
  | 'share'
  | 'munch'
  | 'heart'
  | 'oops'
  | 'deal'
  | 'tick'
  | 'ants'
  | 'trumpet'
  | 'cake'
  | 'best'
  | 'friend';

/** The major pentatonic: every step of a climbing streak sounds right over the tune. */
const STEPS = [0, 2, 4, 7, 9];
const climb = (n: number) => STEPS[n % STEPS.length] + 12 * Math.floor(n / STEPS.length);

/**
 * The picnic's sounds, played on the app's shared audio engine in the key of the picnic tune:
 * the basket opening with birdsong, scissors snipping, slices sliding onto plates with a clink,
 * friends munching, a heart chime that climbs with the streak, berries plinking onto plates,
 * the ants' tiny march, the golden-spoon fanfare, the cake's drum roll and the new-best and
 * new-friend flourishes after the fanfare. Follows the effects switch; the header's sound
 * button switches music and effects together.
 */
@Injectable()
export class PicnicSounds {
  private readonly settings = inject(PlaytestStore);
  private readonly engine = inject(AudioEngine);
  private readonly music = inject(GameMusic);
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  /** Whether the header shows the sound as on: any of music or effects. */
  get enabled() {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  toggle() {
    this.settings.toggleSound();
  }

  /**
   * `level` lifts the heart chime with the streak; for `deal` it is the handful and for `tick`
   * the seconds left. `delay` (seconds) lines a sound up behind another.
   */
  play(kind: PicnicSound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: PicnicSound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    this.voice(buses, kind, level, buses.context.currentTime + 0.02 + delay);
  }

  private voice(buses: AudioBuses, kind: PicnicSound, level: number, t: number) {
    const { synth, effects: out } = buses;
    const k = this.music.tonic;
    switch (kind) {
      case 'start':
        // The basket's lid creaks open, a bird sings, and the kalimba skips up.
        synth.whoosh(out, t, 0.25, 300, 900, 0.06);
        synth.drum('woodblock', out, t + 0.2, 0.35);
        this.bird(buses, t + 0.25, 0.4);
        [0, 4, 7, 12].forEach((step, i) =>
          synth.note('kalimba', out, t + 0.5 + i * 0.09, k + step, 0.2, 1, i / 4 - 0.3),
        );
        synth.note('whistle', out, t + 0.77, k + 16, 0.35, 0.6);
        synth.drum('shaker', out, t + 0.5, 0.6);
        synth.drum('shaker', out, t + 0.77, 0.8);
        break;
      case 'snip':
        // Scissors: snip-snip.
        for (const at of [t, t + 0.08]) {
          synth.hiss(out, at, 0.035, 4200, 0.2, 'bandpass', 1.5);
          synth.partial(out, at, 3600, 0.03, 0.001, 0.05, 'triangle');
        }
        break;
      case 'unsnip':
        // The cut mark springs back.
        synth.slide(out, t, 0.1, 700, 450, 0.08);
        synth.drum('tock', out, t, 0.2);
        break;
      case 'share':
        // The slices slide onto the plates and clink.
        synth.whoosh(out, t, 0.28, 600, 2000, 0.09);
        synth.note('glass', out, t + 0.2, k + 28, 0.1, 0.5, -0.4);
        synth.note('glass', out, t + 0.28, k + 31, 0.1, 0.5, 0.4);
        break;
      case 'munch':
        // The friends tuck in: nom, nom, nom, and a happy "mmm".
        for (let i = 0; i < 3; i++) {
          const at = t + 0.3 + i * 0.14;
          synth.hiss(out, at, 0.07, 700 + Math.random() * 500, 0.18, 'bandpass', 1);
          synth.partial(out, at, 180, 0.12, 0.004, 0.07, 'sine', 1.4);
        }
        synth.slide(out, t + 0.75, 0.35, 260, 330, 0.06, 'triangle', 8);
        break;
      case 'heart': {
        // A heart for a fair share, a step higher for every share in the streak.
        const n = Math.min(level, 9);
        synth.note('kalimba', out, t, k + 12 + climb(n), 0.15, 1, -0.2);
        synth.note('kalimba', out, t + 0.08, k + 12 + climb(n + 2), 0.15, 1, 0.2);
        synth.note('glock', out, t + 0.16, k + 24 + climb(n), 0.35, 0.8);
        synth.note('pluckbass', out, t + 0.16, k - 12, 0.3, 0.6);
        if (level >= 2) sparkle(buses, t + 0.25, k, Math.min(8, level + 2));
        break;
      }
      case 'oops':
        // A wobbly "uh-oh" on the whistle: kind, never a buzzer.
        synth.drum('tock', out, t, 0.35);
        synth.note('whistle', out, t + 0.02, k + 7, 0.13, 0.55);
        synth.note('whistle', out, t + 0.17, k + 3, 0.3, 0.5);
        break;
      case 'deal': {
        // Berries plink onto the plates, one plink per berry in the handful.
        const berries = Math.min(4, Math.max(1, level));
        for (let i = 0; i < berries; i++) {
          synth.note('pizz', out, t + i * 0.06, k + 24 + climb(i), 0.1, 0.8, i % 2 ? 0.3 : -0.3);
          synth.drum('tock', out, t + i * 0.06, 0.15);
        }
        break;
      }
      case 'tick':
        // The ants' last seconds: their tiny footsteps get closer.
        synth.drum(level <= 1 ? 'woodblock' : 'tock', out, t, 0.3 + Math.max(0, 3 - level) * 0.1);
        break;
      case 'ants':
        // The ants march in: tiny drums and a teeny tune. Cheeky, not scary.
        for (let i = 0; i < 8; i++) {
          synth.drum(i % 2 ? 'hat' : 'brush', out, t + i * 0.09, 0.5, i % 2 ? 0.3 : -0.3);
          if (i % 2 === 0)
            synth.note('pizz', out, t + i * 0.09, k + 19 + (i % 4 ? 2 : 0), 0.08, 0.5);
        }
        synth.note('whistle', out, t + 0.75, k + 7, 0.12, 0.45);
        synth.note('whistle', out, t + 0.9, k + 3, 0.25, 0.4);
        break;
      case 'trumpet':
        // The golden spoon: a trumpet call and sparkles.
        this.engine.duck(1.4, 0.4);
        [0, 4, 7].forEach((step, i) => synth.note('brass', out, t + i * 0.11, k + step, 0.1, 1));
        synth.note('brass', out, t + 0.33, k + 12, 0.6, 1.1);
        synth.note('brass', out, t + 0.33, k + 16, 0.6, 0.7);
        synth.drum('kick', out, t + 0.33, 0.7);
        synth.drum('crash', out, t + 0.33, 0.5);
        sparkle(buses, t + 0.4, k, 6);
        break;
      case 'cake':
        // The last share is the big cake: a drum roll and a horn.
        for (let r = 0; r < 0.6; r += 0.04) synth.drum('snare', out, t + r, 0.1 + r * 0.6);
        synth.drum('timpani', out, t + 0.62, 0.8);
        synth.note('horn', out, t + 0.62, k, 0.6, 0.8);
        synth.note('horn', out, t + 0.62, k + 7, 0.6, 0.6);
        synth.note('glock', out, t + 0.62, k + 24, 0.4, 0.7);
        break;
      case 'best':
        // A new best score, after the fanfare.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('glock', out, t + i * 0.07, k + 12 + step, 0.25, 0.8, i / 5 - 0.4),
        );
        synth.drum('triangle', out, t + 0.35, 0.8);
        sparkle(buses, t + 0.4, k, 8);
        break;
      case 'friend':
        // A new friend joins the picnic: a hop, a chirp and a twinkle.
        synth.slide(out, t, 0.18, 300, 700, 0.1, 'sine', 10);
        this.bird(buses, t + 0.2, 0.5);
        synth.note('celesta', out, t + 0.35, k + 24, 0.3, 0.8);
        synth.note('celesta', out, t + 0.43, k + 31, 0.4, 0.8);
        break;
    }
  }

  /** A little bird: two quick rising chirps. */
  private bird(buses: AudioBuses, t: number, loudness: number) {
    for (const [offset, from, to] of [
      [0, 2600, 3600],
      [0.11, 2900, 4100],
    ])
      buses.synth.slide(buses.effects, t + offset, 0.07, from, to, 0.1 * loudness);
  }
}
