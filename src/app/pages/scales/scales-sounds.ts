import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type ScalesSound =
  | 'start'
  | 'clunk'
  | 'lift'
  | 'creak'
  | 'level'
  | 'glug'
  | 'pour'
  | 'thud'
  | 'splash'
  | 'mmm'
  | 'blub'
  | 'oops'
  | 'tick'
  | 'bubble'
  | 'trumpet'
  | 'feast'
  | 'best'
  | 'dish';

/** The minor pentatonic, to match the kitchen's tune in A minor: every step sounds right. */
const STEPS = [0, 3, 5, 7, 10];
const climb = (n: number) => STEPS[n % STEPS.length] + 12 * Math.floor(n / STEPS.length);

/** The stingers' sparkle, played into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/**
 * The kitchen's sounds, played on the app's shared audio engine in the key of the kitchen tune:
 * the pot lid and a spoon to start, brass weights clanking onto the pans (heavier ones lower),
 * the beam creaking as it tips, a bell when it sits level (climbing with the streak), jugs
 * glugging, a splash into the pot, the soup bubbling over, the hearty-pot horn call, the
 * feast's gong and the new-best and new-dish flourishes after the fanfare. Follows the effects
 * switch; the header's sound button switches music and effects together.
 */
@Injectable()
export class ScalesSounds extends SoundEffects {
  /**
   * `level` lifts the bell with the streak, the clunk with the weight's size (0–1) and, for
   * `tick`, is the seconds left; `delay` (seconds) lines a sound up behind another.
   */
  play(kind: ScalesSound, level = 0, delay = 0) {
    this.schedule((s, t) => this.voice(kind, s, t, level), delay);
  }

  private voice(kind: ScalesSound, s: SoundOut, t: number, level: number) {
    const { synth, out } = s;
    const k = s.tonic;
    switch (kind) {
      case 'start':
        // The pot lid comes off, a spoon taps the rim, and the kalimba runs up.
        synth.drum('tock', out, t, 0.5);
        synth.note('bell', out, t + 0.05, k + 12, 0.1, 0.35);
        synth.whoosh(out, t + 0.05, 0.4, 400, 1600, 0.06);
        synth.drum('anvil', out, t + 0.3, 0.25);
        synth.drum('anvil', out, t + 0.42, 0.2);
        [0, 3, 7, 12].forEach((step, i) =>
          synth.note('kalimba', out, t + 0.55 + i * 0.09, k + step, 0.2, 1, i / 4 - 0.3),
        );
        synth.note('flute', out, t + 0.82, k + 15, 0.4, 0.6);
        break;
      case 'clunk': {
        // A brass weight on the pan: heavier ones clank lower and land with more thud.
        const heavy = Math.max(0, Math.min(1, level));
        const f = 900 - heavy * 450;
        [1, 2.4, 3.9].forEach((ratio, i) =>
          synth.partial(out, t, f * ratio, 0.07 / (i + 1), 0.001, 0.35 / (i + 1)),
        );
        synth.partial(out, t, 120 - heavy * 40, 0.15 + heavy * 0.2, 0.003, 0.14, 'sine', 1.6);
        synth.drum('tock', out, t, 0.3 + heavy * 0.3);
        // The pan's chains rattle.
        for (let i = 0; i < 3; i++)
          synth.hiss(out, t + 0.04 + i * 0.035, 0.02, 5200 + i * 600, 0.04, 'bandpass', 3);
        break;
      }
      case 'lift':
        // The weight lifts off with a little tink.
        synth.slide(out, t, 0.08, 500, 800, 0.06, 'triangle');
        synth.partial(out, t + 0.05, 1900, 0.04, 0.001, 0.2);
        break;
      case 'creak':
        // The beam tips over: a wooden ratchet creak and a soft bump. Not a mistake buzzer.
        for (let i = 0; i < 7; i++)
          synth.drum('tock', out, t + i * 0.045 + i * i * 0.004, 0.18 - i * 0.015);
        synth.slide(out, t, 0.4, 160, 110, 0.05, 'triangle', 4);
        synth.drum('lowtom', out, t + 0.42, 0.4);
        synth.note('kalimba', out, t + 0.45, k - 2, 0.2, 0.5);
        synth.note('kalimba', out, t + 0.6, k - 5, 0.3, 0.45);
        break;
      case 'level': {
        // The beam sits level: the pans chime, a step higher for every dish in the streak.
        const n = Math.min(level, 9);
        synth.note('kalimba', out, t, k + climb(n), 0.15, 1, -0.2);
        synth.note('kalimba', out, t + 0.08, k + climb(n + 2), 0.15, 1, 0.2);
        synth.note('bell', out, t + 0.16, k + 12 + climb(n), 0.4, 0.8);
        synth.note('strings', out, t + 0.16, k - 12, 0.5, 0.35);
        synth.drum('triangle', out, t + 0.16, 0.5);
        if (level >= 2) sparkle(bus(s), t + 0.25, k, Math.min(8, level + 2));
        break;
      }
      case 'glug':
        // Water glugs out of the jug: three bloops and a trickle.
        for (let i = 0; i < 3; i++) {
          const from = 200 + i * 35 + Math.random() * 30;
          synth.slide(out, t + i * 0.11, 0.09, from, from * 2.2, 0.12);
        }
        synth.hiss(out, t, 0.35, 1400, 0.05, 'bandpass', 2, 0.05);
        break;
      case 'pour':
        // A stream of water whose pitch rises as the pot fills, with a few gulps from the jug.
        synth.whoosh(out, t, 0.85, 700, 1500, 0.1);
        for (let i = 0; i < 4; i++) {
          const from = 200 + i * 35;
          synth.slide(out, t + 0.05 + i * 0.17, 0.09, from, from * 1.8, 0.08);
        }
        break;
      case 'thud':
        // The pans settling: a soft low knock, felt more than heard.
        synth.partial(out, t, 120, 0.16, 0.003, 0.22, 'sine', 0.5);
        synth.drum('tock', out, t, 0.25);
        synth.hiss(out, t, 0.08, 300, 0.06, 'lowpass');
        break;
      case 'blub': {
        // One fat bubble popping at the top of the soup.
        const from = 140 + Math.random() * 60;
        synth.slide(out, t, 0.09, from, from * 3, 0.09);
        synth.hiss(out, t + 0.07, 0.02, 1800, 0.03, 'bandpass', 2);
        break;
      }
      case 'mmm': {
        // Bramble sniffs twice, then hums happily, a little higher for every dish in the streak.
        synth.hiss(out, t, 0.09, 2600, 0.05, 'bandpass', 1.5);
        synth.hiss(out, t + 0.14, 0.12, 2400, 0.05, 'bandpass', 1.5);
        const hum = k - 12 + climb(Math.min(level, 4));
        synth.note('clarinet', out, t + 0.32, hum, 0.25, 0.6);
        synth.note('clarinet', out, t + 0.58, hum + 3, 0.35, 0.55);
        break;
      }
      case 'splash':
        // Into the pot: a splash and a few droplets.
        synth.whoosh(out, t, 0.4, 2400, 500, 0.16);
        synth.partial(out, t, 260, 0.1, 0.003, 0.15, 'sine', 0.6);
        for (let i = 0; i < 4; i++)
          synth.slide(out, t + 0.12 + i * 0.07 + Math.random() * 0.03, 0.05, 900, 1800, 0.04);
        break;
      case 'oops':
        // A soft "uh-oh": kind, never a buzzer.
        synth.drum('tock', out, t, 0.4);
        synth.note('clarinet', out, t + 0.02, k + 3, 0.13, 0.6);
        synth.note('clarinet', out, t + 0.17, k - 2, 0.3, 0.55);
        break;
      case 'tick':
        // The soup's last seconds.
        synth.drum(level <= 1 ? 'woodblock' : 'tock', out, t, 0.3 + Math.max(0, 3 - level) * 0.1);
        break;
      case 'bubble':
        // The soup bubbles over: blurps, the lid rattling and a gentle "oh!".
        for (let i = 0; i < 9; i++) {
          const from = 140 + Math.random() * 160;
          synth.slide(out, t + i * 0.07 + Math.random() * 0.03, 0.07, from, from * 2.5, 0.1);
        }
        for (let i = 0; i < 6; i++)
          synth.drum('tock', out, t + 0.1 + i * 0.06, 0.2, i % 2 ? 0.3 : -0.3);
        synth.hiss(out, t + 0.2, 0.5, 3000, 0.05, 'highpass', 0.7, 0.1);
        synth.note('clarinet', out, t + 0.7, k + 3, 0.15, 0.5);
        synth.note('clarinet', out, t + 0.88, k, 0.3, 0.45);
        break;
      case 'trumpet':
        // The hearty pot: a horn call and sparkles.
        [0, 3, 7].forEach((step, i) => synth.note('brass', out, t + i * 0.11, k + step, 0.1, 1));
        synth.note('brass', out, t + 0.33, k + 12, 0.6, 1.1);
        synth.note('horn', out, t + 0.33, k + 7, 0.6, 0.8);
        synth.drum('timpani', out, t + 0.33, 0.7);
        synth.drum('crash', out, t + 0.33, 0.45);
        sparkle(bus(s), t + 0.4, k, 6);
        break;
      case 'feast':
        // The last line is the feast: a drum roll and the big spoon on the pot.
        for (let r = 0; r < 0.6; r += 0.04) synth.drum('snare', out, t + r, 0.1 + r * 0.6);
        synth.drum('timpani', out, t + 0.62, 0.9);
        synth.drum('anvil', out, t + 0.62, 0.4);
        synth.note('horn', out, t + 0.62, k - 12, 0.7, 0.8);
        synth.note('horn', out, t + 0.62, k - 5, 0.7, 0.6);
        break;
      case 'best':
        // A new best score, after the fanfare.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('glock', out, t + i * 0.07, k + 12 + step, 0.25, 0.8, i / 5 - 0.4),
        );
        synth.drum('triangle', out, t + 0.35, 0.8);
        sparkle(bus(s), t + 0.4, k, 8);
        break;
      case 'dish':
        // A new dish for the shelf: a pop, a clink of china and a twinkle.
        synth.slide(out, t, 0.1, 500, 1300, 0.1);
        synth.note('glass', out, t + 0.1, k + 24, 0.2, 0.7);
        synth.note('celesta', out, t + 0.2, k + 28, 0.3, 0.8);
        synth.note('celesta', out, t + 0.28, k + 31, 0.4, 0.8);
        break;
    }
  }
}
