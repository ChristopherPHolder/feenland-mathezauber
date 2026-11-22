import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type AudioBuses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type MeadowSound =
  | 'start'
  | 'hop'
  | 'tick'
  | 'bundle'
  | 'oops'
  | 'grow'
  | 'right'
  | 'chime'
  | 'moth'
  | 'fireflies'
  | 'page'
  | 'last'
  | 'best';

/** The major pentatonic: every step of a climbing streak sounds right over the tune. */
const STEPS = [0, 2, 4, 7, 9];
const climb = (n: number) => STEPS[n % STEPS.length] + 12 * Math.floor(n / STEPS.length);

/**
 * The meadow's sounds, played on the app's shared audio engine in the key of the meadow tune:
 * birdsong and a harp to start, a pencil stroke for each tally mark (climbing through each
 * bundle of five, which gets a swish and a chord), a little hop, the bar growing, a right-answer
 * harp that climbs with the streak, Fern's page turning, the moon moth's shimmer, the fireflies,
 * the last page's flourish and the new-best one after the fanfare. Follows the effects switch;
 * the header's sound button switches music and effects together.
 */
@Injectable()
export class MeadowSounds {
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
   * `level` lifts the right-answer harp with the streak and, for `tick`, is the tally so far;
   * `delay` (seconds) lines a sound up behind another.
   */
  play(kind: MeadowSound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: MeadowSound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    this.voice(buses, kind, level, buses.context.currentTime + 0.02 + delay);
  }

  private voice(buses: AudioBuses, kind: MeadowSound, level: number, t: number) {
    const { synth, effects: out } = buses;
    const k = this.music.tonic;
    switch (kind) {
      case 'start':
        // Birds wake up and a harp sweeps up into the meadow.
        this.bird(buses, t, 0.5);
        this.bird(buses, t + 0.3, 0.4, 1.2);
        [0, 4, 7, 12, 16, 19].forEach((step, i) =>
          synth.note('harp', out, t + 0.2 + i * 0.06, k + step - 12, 0.3, 0.8, i / 6 - 0.3),
        );
        synth.note('flute', out, t + 0.6, k + 12, 0.45, 0.6);
        break;
      case 'hop':
        synth.slide(out, t, 0.12, 380, 760, 0.08, 'sine', 6);
        synth.drum('conga', out, t + 0.1, 0.2);
        break;
      case 'tick':
        // A pencil stroke, and a pluck that climbs through each bundle of five.
        synth.hiss(out, t, 0.05, 5200, 0.1, 'bandpass', 1.2, 0.008);
        synth.note('pluck', out, t, k + 12 + climb((Math.max(1, level) - 1) % 5), 0.1, 0.55);
        break;
      case 'bundle':
        // The fifth mark slashes across the bundle: a swish and a little chord.
        synth.whoosh(out, t, 0.14, 2400, 5200, 0.1);
        synth.note('harp', out, t + 0.06, k + 12, 0.3, 0.7, -0.2);
        synth.note('harp', out, t + 0.06, k + 16, 0.3, 0.6);
        synth.note('celesta', out, t + 0.06, k + 24, 0.3, 0.7, 0.2);
        break;
      case 'oops':
        // A soft "uh-oh" on the flute: kind, never a buzzer.
        synth.drum('tock', out, t, 0.35);
        synth.note('flute', out, t + 0.02, k + 7, 0.13, 0.6);
        synth.note('flute', out, t + 0.17, k + 3, 0.3, 0.55);
        break;
      case 'grow':
        // The bar or picture row grows.
        synth.slide(out, t, 0.12, 380, 520, 0.05, 'triangle');
        synth.note('pluck', out, t + 0.04, k + 7, 0.15, 0.5);
        break;
      case 'right': {
        // The right answer, a step higher for every answer in the streak.
        const n = Math.min(level, 9);
        synth.note('harp', out, t, k + 12 + climb(n), 0.2, 0.9, -0.2);
        synth.note('harp', out, t + 0.08, k + 12 + climb(n + 2), 0.2, 0.9, 0.2);
        synth.note('celesta', out, t + 0.16, k + 24 + climb(n), 0.4, 0.8);
        synth.note('bass', out, t + 0.16, k - 24, 0.3, 0.6);
        if (level >= 2) this.bird(buses, t + 0.3, 0.35);
        if (level >= 3) sparkle(buses, t + 0.25, k, Math.min(8, level + 2));
        break;
      }
      case 'chime':
        // Fern's page is done: a run on the celesta and a page flip.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('celesta', out, t + i * 0.07, k + 12 + step, 0.3, 0.8, i / 5 - 0.4),
        );
        synth.note('flute', out, t + 0.35, k + 19, 0.4, 0.5);
        synth.drum('triangle', out, t + 0.35, 0.6);
        break;
      case 'moth':
        // The moon moth: a shimmer of glass and the flutter of its wings.
        [24, 28, 31, 28, 33].forEach((step, i) =>
          synth.note('glass', out, t + i * 0.08, k + step, 0.15, 0.4, i % 2 ? 0.4 : -0.4),
        );
        for (let i = 0; i < 6; i++) synth.hiss(out, t + i * 0.05, 0.03, 900, 0.05, 'bandpass', 1);
        break;
      case 'fireflies':
        // The fireflies light up: twinkles all over.
        sparkle(buses, t, k, 10);
        [12, 16, 19, 24].forEach((step, i) =>
          synth.note('glass', out, t + i * 0.1, k + step, 0.3, 0.45),
        );
        break;
      case 'page':
        // Fern turns the page.
        synth.whoosh(out, t, 0.3, 1200, 3200, 0.1);
        synth.hiss(out, t + 0.26, 0.05, 2200, 0.08, 'bandpass', 0.8);
        break;
      case 'last':
        // The last page: a little drum roll and a horn.
        for (let r = 0; r < 0.5; r += 0.04) synth.drum('brush', out, t + r, 0.3 + r);
        synth.drum('timpani', out, t + 0.52, 0.6);
        synth.note('horn', out, t + 0.52, k, 0.6, 0.7);
        synth.note('horn', out, t + 0.52, k + 7, 0.6, 0.5);
        break;
      case 'best':
        // A new best score, after the fanfare.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('glock', out, t + i * 0.07, k + 12 + step, 0.25, 0.8, i / 5 - 0.4),
        );
        synth.drum('triangle', out, t + 0.35, 0.8);
        sparkle(buses, t + 0.4, k, 8);
        break;
    }
  }

  /** A little bird: two quick rising chirps; `pitch` makes a different bird. */
  private bird(buses: AudioBuses, t: number, loudness: number, pitch = 1) {
    const { synth, effects: out } = buses;
    synth.slide(out, t, 0.07, 2600 * pitch, 3600 * pitch, 0.1 * loudness);
    synth.slide(out, t + 0.11, 0.07, 2900 * pitch, 4100 * pitch, 0.1 * loudness);
  }
}
