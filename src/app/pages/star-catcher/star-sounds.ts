import { Injectable } from '@angular/core';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type StarSound =
  | 'start'
  | 'appear'
  | 'catch'
  | 'golden'
  | 'bounce'
  | 'drain'
  | 'low'
  | 'comet'
  | 'finale'
  | 'constellation'
  | 'best';

export interface StarCue {
  /** 0 to 1: the tighter the catch, the more the star sparkles as it lands. */
  readonly closeness?: number;
  /** First-try catches in a row: the catch rings a step higher for each. */
  readonly streak?: number;
  /** A sound that waits for something else, in seconds. */
  readonly delay?: number;
}

/** Steps of the major scale. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;
const degree = (step: number) => MAJOR[step % 7] + 12 * Math.floor(step / 7);
/** The pentatonic steps the constellation's lines are drawn on. */
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/**
 * The night sky's own sounds, through the shared engine: Nova's lantern lighting, shooting
 * stars whooshing in with a glittering tail, a catch that lands in the lantern and rings a
 * step higher with every first-try catch, a golden bell, a gentle boing off the rim, the
 * stardust running out, the comet and the constellation drawing itself. Component-scoped;
 * follows the effects switch.
 */
@Injectable()
export class StarSounds extends SoundEffects {
  play(kind: StarSound, cue: StarCue = {}) {
    this.schedule((s, t) => this.voice(kind, s, t, cue), cue.delay);
  }

  private voice(kind: StarSound, s: SoundOut, t: number, cue: StarCue) {
    const { synth, out, tonic } = s;
    switch (kind) {
      case 'start':
        // Nova strikes a match, the lantern glows, and the sky answers.
        synth.hiss(out, t, 0.08, 3800, 0.1, 'bandpass', 1.2);
        synth.whoosh(out, t + 0.06, 0.4, 250, 1400, 0.08);
        synth.note('pad', out, t + 0.12, tonic, 0.8, 0.35);
        synth.note('pad', out, t + 0.12, tonic + 7, 0.8, 0.3);
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('celesta', out, t + 0.2 + i * 0.09, tonic + 12 + step, 0.3, 0.7, i / 4 - 0.5),
        );
        synth.drum('triangle', out, t + 0.56, 0.5);
        break;
      case 'appear':
        // A shooting star: a falling whoosh with a glittering tail.
        synth.whoosh(out, t, 0.65, 6500, 1200, 0.06);
        synth.slide(out, t, 0.5, 1100, 550, 0.02);
        for (let i = 0; i < 4; i++)
          synth.note(
            'celesta',
            out,
            t + 0.1 + i * 0.09,
            tonic + 36 + degree(Math.floor(Math.random() * 7)),
            0.12,
            0.3 - i * 0.05,
            0.6 - i * 0.35,
          );
        break;
      case 'catch': {
        // Into the lantern: a soft whump, then a ting a step higher for every catch in a row.
        const step = Math.max(0, Math.min((cue.streak ?? 1) - 1, 9));
        const closeness = Math.max(0, Math.min(1, cue.closeness ?? 0.5));
        synth.hiss(out, t, 0.12, 600, 0.08, 'lowpass', 0.8, 0.01);
        synth.note('celesta', out, t, tonic + 24 + degree(step), 0.3, 0.85, -0.15);
        synth.note('glock', out, t + 0.07, tonic + 24 + degree(step + 2), 0.35, 0.75, 0.15);
        synth.note('harp', out, t + 0.07, tonic + 12 + degree(step), 0.4, 0.55);
        const glints = 2 + Math.round(closeness * 4);
        for (let i = 0; i < glints; i++)
          synth.note(
            'celesta',
            out,
            t + 0.18 + i * 0.05,
            tonic + 36 + degree(step + i * 2),
            0.12,
            0.3,
            Math.random() - 0.5,
          );
        break;
      }
      case 'golden':
        // A golden star: a bright bell, a harp glissando and a shimmer.
        synth.note('bell', out, t, tonic + 36, 0.5, 0.8);
        synth.drum('triangle', out, t, 0.8);
        for (let i = 0; i < 10; i++)
          synth.note('harp', out, t + 0.1 + i * 0.035, tonic + 12 + degree(i), 0.2, 0.5, i / 5 - 1);
        for (let i = 0; i < 6; i++)
          synth.note(
            'celesta',
            out,
            t + 0.45 + i * 0.06,
            tonic + 36 + degree(Math.floor(Math.random() * 8)),
            0.15,
            0.35,
            Math.random() * 1.2 - 0.6,
          );
        break;
      case 'bounce':
        // Off the rim: a soft boing, and the star floats back up. Never a buzzer.
        synth.drum('tock', out, t, 0.3);
        synth.slide(out, t, 0.2, 340, 210, 0.07, 'triangle');
        synth.slide(out, t + 0.18, 0.14, 270, 220, 0.04, 'triangle');
        synth.slide(out, t + 0.38, 0.35, 500, 1100, 0.02);
        break;
      case 'drain':
        // The stardust is spent: the star drops past the net, thuds onto the bridge, and a dazed
        // little shimmer trickles down after it.
        synth.whoosh(out, t, 0.28, 3200, 500, 0.06);
        synth.slide(out, t + 0.26, 0.24, 150, 52, 0.16);
        synth.hiss(out, t + 0.26, 0.16, 420, 0.07, 'lowpass');
        [19, 16, 12].forEach((step, i) =>
          synth.note('celesta', out, t + 0.42 + i * 0.14, tonic + step + 12, 0.3, 0.4 - i * 0.08),
        );
        break;
      case 'low':
        // The dust sputters: two dry glitters and a soft drop. A nudge, not an alarm.
        synth.hiss(out, t, 0.07, 5200, 0.03, 'bandpass', 2);
        synth.hiss(out, t + 0.13, 0.05, 4400, 0.02, 'bandpass', 2);
        synth.note('celesta', out, t + 0.04, tonic + 28, 0.12, 0.3, 0.2);
        synth.note('celesta', out, t + 0.17, tonic + 24, 0.18, 0.25, -0.2);
        break;
      case 'comet':
        // The comet lights up: a rising rush, a glockenspiel run and a soft cymbal.
        synth.whoosh(out, t, 0.6, 300, 6500, 0.1);
        for (let i = 0; i < 8; i++)
          synth.note(
            'glock',
            out,
            t + 0.2 + i * 0.045,
            tonic + 24 + degree(i),
            0.2,
            0.6,
            i / 4 - 1,
          );
        synth.drum('crash', out, t + 0.55, 0.35);
        synth.drum('tambourine', out, t + 0.55, 0.7);
        break;
      case 'finale':
        // The big last stars: a timpani swell under a rising harp.
        synth.drum('timpani', out, t, 0.5);
        synth.drum('timpani', out, t + 0.18, 0.7);
        for (let i = 0; i < 8; i++)
          synth.note('harp', out, t + 0.1 + i * 0.05, tonic + degree(i + 3), 0.25, 0.5);
        synth.note('bell', out, t + 0.5, tonic + 24, 0.5, 0.6);
        break;
      case 'constellation':
        // The picture draws itself: one twinkle per line, swept across the sky.
        PENTATONIC.forEach((step, i) =>
          synth.note(
            'celesta',
            out,
            t + i * 0.09,
            tonic + 24 + step,
            0.3,
            0.55,
            (i / (PENTATONIC.length - 1)) * 1.6 - 0.8,
          ),
        );
        synth.whoosh(out, t, 1, 2000, 7000, 0.04);
        break;
      case 'best':
        // A new best: the night sky rings.
        [0, 4, 7, 12, 16].forEach((step, i) =>
          synth.note('bell', out, t + i * 0.1, tonic + 24 + step, 0.3, 0.55, i / 4 - 0.5),
        );
        synth.drum('triangle', out, t + 0.4, 0.8);
        break;
    }
  }
}
