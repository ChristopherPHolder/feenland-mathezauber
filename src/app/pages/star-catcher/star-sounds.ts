import { DestroyRef, inject, Injectable } from '@angular/core';
import { AudioEngine, type Buses } from '../../core/audio/audio-engine';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type StarSound =
  | 'start'
  | 'appear'
  | 'catch'
  | 'golden'
  | 'bounce'
  | 'drain'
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
export class StarSounds {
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

  play(kind: StarSound, cue: StarCue = {}) {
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

  /** C, the lullaby's key, wherever the band is. */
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

  private voice(kind: StarSound, buses: Buses, out: AudioNode, t: number, cue: StarCue) {
    const { synth } = buses;
    const tonic = this.tonic;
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
        synth.slide(out, t, 0.5, 2600, 1300, 0.018);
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
        // The stardust is spent: a falling shimmer, softly.
        synth.whoosh(out, t, 0.6, 4200, 600, 0.05);
        [19, 16, 12].forEach((step, i) =>
          synth.note('celesta', out, t + 0.1 + i * 0.14, tonic + step + 12, 0.3, 0.4 - i * 0.08),
        );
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
