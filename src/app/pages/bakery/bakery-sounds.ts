import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type AudioBuses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type BakerySound =
  | 'start'
  | 'knife'
  | 'chop'
  | 'slide'
  | 'pop'
  | 'oops'
  | 'oven'
  | 'ding'
  | 'crunch'
  | 'boing'
  | 'timer'
  | 'tick'
  | 'trumpet'
  | 'cake'
  | 'best'
  | 'treat';

/** The major pentatonic: every step of a climbing streak sounds right over the tune. */
const STEPS = [0, 2, 4, 7, 9];
const climb = (n: number) => STEPS[n % STEPS.length] + 12 * Math.floor(n / STEPS.length);

/**
 * The bakery's sounds, played on the app's shared audio engine in the key of the bakery tune:
 * the shop bell, the knife on the board, trays sliding, the oven door and its bell (climbing
 * with the streak), the dragon's crunch, the twins' boing-boing, the oven timer, the golden-oven
 * trumpet, the cake's drum roll and the new-best and treat flourishes after the fanfare.
 * Follows the effects switch; the header's sound button switches music and effects together.
 */
@Injectable()
export class BakerySounds {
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
   * `level` lifts the oven bell with the streak (for `tick`, it is the seconds left); `delay`
   * (seconds) lines a sound up behind another, such as the new-best flourish after the fanfare.
   */
  play(kind: BakerySound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: BakerySound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    this.voice(buses, kind, level, buses.context.currentTime + 0.02 + delay);
  }

  private voice(buses: AudioBuses, kind: BakerySound, level: number, t: number) {
    const { synth, effects: out } = buses;
    const k = this.music.tonic;
    switch (kind) {
      case 'start':
        // The bell over the shop door, then a run up to the oven.
        for (let i = 0; i < 6; i++)
          synth.note('bell', out, t + i * 0.055, k + 24 + (i % 2) * 4, 0.05, 0.5 - i * 0.05, 0.3);
        [0, 4, 7, 12].forEach((step, i) =>
          synth.note('marimba', out, t + 0.35 + i * 0.08, k + step, 0.15, 0.9, -0.1),
        );
        synth.note('clarinet', out, t + 0.67, k + 16, 0.35, 0.7);
        synth.drum('tambourine', out, t + 0.35, 0.6);
        synth.drum('tambourine', out, t + 0.67, 0.9);
        break;
      case 'knife':
        // The blade glints as it moves to the next gap.
        synth.partial(out, t, 3400, 0.03, 0.001, 0.05, 'triangle');
        synth.hiss(out, t, 0.03, 7000, 0.04, 'highpass');
        synth.drum('tock', out, t, 0.15);
        break;
      case 'chop':
        // Through the dough and onto the board, with the blade ringing.
        synth.hiss(out, t, 0.05, 3200, 0.22, 'bandpass', 1.2);
        synth.partial(out, t + 0.03, 150, 0.35, 0.002, 0.14, 'sine', 1.8);
        synth.drum('tock', out, t + 0.03, 0.55);
        synth.partial(out, t + 0.03, 2900, 0.025, 0.001, 0.25);
        break;
      case 'slide':
        // A tray sliding across the counter and bumping to a stop.
        synth.whoosh(out, t, 0.32, 500, 1800, 0.12);
        synth.hiss(out, t, 0.28, 260, 0.08, 'lowpass', 0.7, 0.04);
        synth.drum('tock', out, t + 0.3, 0.3);
        break;
      case 'pop':
        // A piece named right: a pop and a bright plink.
        synth.slide(out, t, 0.07, 420, 1100, 0.12);
        synth.note('marimba', out, t + 0.04, k + 19, 0.15, 0.8, -0.2);
        synth.note('marimba', out, t + 0.12, k + 24, 0.25, 0.9, 0.2);
        break;
      case 'oops':
        // A soft "uh-oh" on the clarinet: kind, never a buzzer.
        synth.drum('tock', out, t, 0.4);
        synth.note('clarinet', out, t + 0.02, k + 7, 0.13, 0.6);
        synth.note('clarinet', out, t + 0.17, k + 3, 0.3, 0.55);
        break;
      case 'oven':
        // The oven door creaks open, a breath of hot air, and it thumps shut.
        synth.slide(out, t, 0.22, 170, 230, 0.05, 'triangle', 6);
        synth.whoosh(out, t + 0.08, 0.45, 300, 1200, 0.1);
        synth.drum('lowtom', out, t + 0.42, 0.55);
        synth.drum('tock', out, t + 0.42, 0.35);
        break;
      case 'ding': {
        // The oven bell, a step higher for every tray in the streak.
        const n = Math.min(level, 9);
        synth.note('marimba', out, t, k + 12 + climb(n), 0.12, 0.9, -0.2);
        synth.note('marimba', out, t + 0.08, k + 12 + climb(n + 2), 0.12, 0.9);
        synth.note('bell', out, t + 0.16, k + 24 + climb(n), 0.4, 0.9, 0.2);
        synth.note('pluckbass', out, t + 0.16, k - 12, 0.3, 0.6);
        if (level >= 2) sparkle(buses, t + 0.25, k, Math.min(8, level + 2));
        break;
      }
      case 'crunch':
        // The dragon crunches the extra row: four bites and a happy "mmm".
        for (let i = 0; i < 4; i++) {
          const at = t + i * 0.13;
          synth.hiss(out, at, 0.06, 1600 + Math.random() * 1400, 0.24, 'bandpass', 0.9);
          synth.hiss(out, at + 0.025, 0.04, 2800 + Math.random() * 1200, 0.14, 'bandpass', 1.5);
          synth.partial(out, at, 110, 0.18, 0.003, 0.08, 'sine', 1.5);
        }
        synth.slide(out, t + 0.56, 0.4, 150, 230, 0.08, 'triangle', 9);
        synth.note('marimba', out, t + 0.6, k + 19, 0.2, 0.7);
        synth.note('marimba', out, t + 0.68, k + 24, 0.3, 0.8);
        break;
      case 'boing':
        // The twins: boing-boing.
        synth.slide(out, t, 0.22, 180, 520, 0.12, 'sine', 14);
        synth.slide(out, t + 0.24, 0.22, 210, 600, 0.12, 'sine', 14);
        synth.drum('conga', out, t, 0.4, -0.3);
        synth.drum('conga', out, t + 0.24, 0.4, 0.3);
        break;
      case 'timer':
        // The oven timer rings and a puff of smoke: crispy, "oh!", never an alarm.
        for (let i = 0; i < 8; i++) synth.partial(out, t + i * 0.07, 2350, 0.08, 0.002, 0.09);
        synth.note('bell', out, t, k + 31, 0.2, 0.4);
        synth.whoosh(out, t + 0.5, 0.5, 900, 300, 0.07);
        synth.note('clarinet', out, t + 0.6, k + 4, 0.15, 0.5);
        synth.note('clarinet', out, t + 0.78, k, 0.3, 0.45);
        break;
      case 'tick':
        // The oven timer's last seconds.
        synth.drum(level <= 1 ? 'woodblock' : 'tock', out, t, 0.3 + Math.max(0, 3 - level) * 0.1);
        break;
      case 'trumpet':
        // The golden oven: a trumpet call and sparkles.
        this.engine.duck(1.4, 0.4);
        [0, 4, 7].forEach((step, i) => synth.note('brass', out, t + i * 0.11, k + step, 0.1, 1));
        synth.note('brass', out, t + 0.33, k + 12, 0.6, 1.1);
        synth.note('brass', out, t + 0.33, k + 16, 0.6, 0.7);
        synth.drum('kick', out, t + 0.33, 0.7);
        synth.drum('crash', out, t + 0.33, 0.5);
        sparkle(buses, t + 0.4, k, 6);
        break;
      case 'cake':
        // The last order is the big cake: a drum roll and a horn.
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
      case 'treat':
        // A treat flies onto the shop board.
        synth.whoosh(out, t, 0.35, 600, 3200, 0.08);
        synth.slide(out, t + 0.2, 0.1, 500, 1300, 0.1);
        synth.note('celesta', out, t + 0.28, k + 24, 0.3, 0.8);
        synth.note('celesta', out, t + 0.36, k + 31, 0.4, 0.8);
        break;
    }
  }
}
