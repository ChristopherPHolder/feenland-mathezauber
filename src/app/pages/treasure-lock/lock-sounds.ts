import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { midiToHz } from '../../core/audio/notes';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import { coinsAt, KEY_START, KEY_STEP } from './lock-reward';
import { TREASURE_MUSIC } from './treasure-music';

export type LockSound = 'start' | 'hop' | 'thorn' | 'gem' | 'sand' | 'win' | 'best';
export type LockFanfare = 'open' | 'perfect' | 'fever';

/** What plays a note of the chest-opening sound. */
export type NoteRole = 'clunk' | 'tune' | 'bell' | 'coin';

/** One note: when it starts (seconds from now), how long it rings and how loud it is. */
export interface Note {
  readonly role: NoteRole;
  readonly frequency: number;
  readonly at: number;
  readonly length: number;
  readonly gain: number;
  readonly wave: OscillatorType;
  /** A quiet octave above, for the shine of a bell or a coin. */
  readonly shine?: boolean;
}

/** The treasure tune's key (G), so the chest sings along with the tune. */
const tonic = () => 60 + ((((TREASURE_MUSIC.tonic - 60) % 12) + 12) % 12);

const run = (
  role: NoteRole,
  frequencies: readonly number[],
  step: number,
  length: number,
  gain: number,
  wave: OscillatorType = 'sine',
  from = 0,
): Note[] =>
  frequencies.map((frequency, index) => ({
    role,
    frequency,
    at: from + index * step,
    length,
    gain,
    wave,
  }));

/** Steps above the tonic: a major arpeggio, brighter for a perfect chest and a fever. */
const FANFARES: Record<LockFanfare, readonly number[]> = {
  open: [0, 4, 7, 12],
  perfect: [0, 4, 7, 12, 16],
  fever: [4, 7, 11, 16, 19],
};

/** Each key rings a step higher, so three keys climb up the chord. */
const KEY_BELLS = [19, 23, 26];

/**
 * The sound of a chest opening: the lock clunks, a fanfare plays, a bell rings as each golden
 * key pops into the reward card, and the coins jingle when they arrive.
 */
export function rewardNotes(fanfare: LockFanfare, keys: number): Note[] {
  const r = tonic();
  const clunk: Note[] = [
    { role: 'clunk', frequency: 147, at: 0, length: 0.09, gain: 0.16, wave: 'triangle' },
    { role: 'clunk', frequency: 294, at: 0.06, length: 0.12, gain: 0.13, wave: 'triangle' },
  ];
  const steps = FANFARES[fanfare];
  const tune = run(
    'tune',
    steps.map((step) => midiToHz(r + step)),
    0.08,
    0.3,
    0.11,
    'sine',
    0.1,
  ).map((note, index) =>
    index === steps.length - 1 ? { ...note, length: 0.6, shine: true } : note,
  );
  const bells = KEY_BELLS.slice(0, keys).map<Note>((step, index) => ({
    role: 'bell',
    frequency: midiToHz(r + step),
    at: KEY_START + index * KEY_STEP,
    length: 0.55,
    gain: 0.1,
    wave: 'sine',
    shine: true,
  }));
  const jingle = run('coin', [2093, 2637, 3136, 2637], 0.05, 0.14, 0.05, 'sine', coinsAt(keys));
  return [...clunk, ...tune, ...bells, ...jingle];
}

const hzToMidi = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));

/**
 * The jungle's own sounds on the app's shared audio engine: Pip's hops, a prickly thorn, gem
 * chimes, sand trickling out of the hourglass and the chest lock clunking open. Component-scoped;
 * the music and the winner's fanfare come from `GameMusic`. Everything goes through one gain of
 * its own, so leaving the game cuts only these sounds.
 */
/** The shared stingers draw into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

@Injectable()
export class LockSounds extends SoundEffects {
  /** `delay` (seconds) holds a cue back, e.g. into the winner's fanfare. */
  play(kind: LockSound, delay = 0) {
    this.schedule((s, t) => this.voice(kind, bus(s), t), delay);
  }

  /** The chest-opening celebration, timed to the keys popping into the reward card. */
  reward(fanfare: LockFanfare, keys: number) {
    this.schedule((s, t) => {
      const b = bus(s);
      for (const note of rewardNotes(fanfare, keys)) this.ring(b, note, t + note.at);
      if (fanfare !== 'open') sparkle(b, t + 0.5, tonic(), fanfare === 'fever' ? 10 : 6);
    });
  }

  private voice(kind: LockSound, b: Buses, t: number) {
    const { synth, effects: o } = b;
    const r = tonic();
    switch (kind) {
      case 'start':
        // Jungle drums, a pan-flute call and the chest's lock rattling.
        [0, 0.12, 0.24, 0.3, 0.36].forEach((offset, i) =>
          synth.drum(i % 2 ? 'conga' : 'tom', o, t + offset, 0.6, i % 2 ? 0.3 : -0.3),
        );
        [0, 3, 7, 12].forEach((step, i) =>
          synth.note('flute', o, t + 0.42 + i * 0.12, r + step, 0.14, 0.9),
        );
        this.rattle(b, t + 0.9);
        return;
      case 'hop':
        // Pip hops: a springy boing and a soft landing on the stone.
        synth.slide(o, t, 0.12, 280, 720, 0.07);
        synth.note('kalimba', o, t + 0.02, r + 12, 0.1, 0.5);
        synth.drum('tock', o, t + 0.16, 0.3);
        return;
      case 'thorn':
        // Ouch, a thorn: a little prickle, a wobbly boing back and a soft bump. Never harsh.
        for (let i = 0; i < 3; i++)
          synth.hiss(o, t + i * 0.03, 0.02, 4200, 0.06, 'highpass', 1, 0.001);
        synth.slide(o, t + 0.08, 0.3, 620, 260, 0.06, 'triangle', 20);
        synth.drum('lowtom', o, t + 0.34, 0.35);
        return;
      case 'gem':
        // A gem: a glassy chime up the chord and a twinkle.
        [12, 16, 19, 24].forEach((step, i) =>
          synth.note('glass', o, t + i * 0.07, r + step, 0.25, 0.9, i % 2 ? 0.3 : -0.3),
        );
        synth.drum('triangle', o, t + 0.2, 0.7);
        sparkle(b, t + 0.25, r, 5);
        return;
      case 'sand':
        // The sand comes down: a rush, a soft thud, grains trickling to a stop, the flutter of
        // bats and a gentle "uh-oh".
        synth.whoosh(o, t, 0.5, 2400, 260, 0.13);
        synth.drum('lowtom', o, t + 0.28, 0.75);
        for (let i = 0; i < 7; i++) synth.hiss(o, t + 0.5 + i * 0.08, 0.04, 1100, 0.05);
        for (let i = 0; i < 18; i++)
          synth.hiss(
            o,
            t + i * 0.035,
            0.03,
            2600 + (i % 4) * 400,
            0.05 * (1 - i / 18),
            'bandpass',
            2,
            0.002,
          );
        synth.note('glock', o, t + 0.65, r + 19, 0.2, 0.4);
        synth.note('clarinet', o, t + 0.75, r + 3, 0.16, 0.7);
        synth.note('clarinet', o, t + 0.93, r - 2, 0.3, 0.65);
        return;
      case 'win':
        // The treasure pile: a cascade of coins pouring out, under the winner's fanfare.
        for (let i = 0; i < 24; i++) {
          const at = t + i * 0.045 + (i % 3) * 0.01;
          synth.note('bell', o, at, r + 12 + [0, 4, 7, 9, 12][(i * 7) % 5], 0.08, 0.28);
          synth.hiss(o, at, 0.02, 3600, 0.03, 'bandpass', 1, 0.001);
        }
        return;
      case 'best':
        // A new best: the record bell, then sparkles.
        [12, 16, 19, 24].forEach((step, i) =>
          synth.note('glock', o, t + i * 0.1, r + step, 0.25, 0.8),
        );
        sparkle(b, t + 0.4, r, 8);
        return;
    }
  }

  /** One note of the chest opening, on a real instrument for its part. */
  private ring(b: Buses, note: Note, at: number) {
    const { synth, effects: o } = b;
    switch (note.role) {
      case 'clunk':
        // The lock: a heavy wooden clunk and a metal click as the bolt slides back.
        synth.drum('lowtom', o, at, note.gain * 4);
        synth.drum('tock', o, at, note.gain * 3);
        synth.partial(o, at + 0.02, note.frequency * 8, note.gain * 0.4, 0.001, 0.05, 'square');
        if (note.at > 0) this.creak(b, at + 0.08);
        return;
      case 'tune': {
        const midi = hzToMidi(note.frequency);
        synth.note('brass', o, at, midi, note.length * 0.7, 0.75);
        synth.note('marimba', o, at, midi, note.length, 0.8);
        if (note.shine) synth.note('glock', o, at, midi + 12, note.length, 0.6);
        return;
      }
      case 'bell':
        synth.note('bell', o, at, hzToMidi(note.frequency), note.length, 0.9);
        return;
      case 'coin':
        synth.partial(o, at, note.frequency, note.gain * 1.4, 0.001, note.length);
        synth.partial(o, at, note.frequency * 1.5, note.gain * 0.6, 0.001, note.length * 0.6);
        return;
    }
  }

  /** The lid swinging up on old hinges: a short creak. */
  private creak(b: Buses, at: number) {
    b.synth.slide(b.effects, at, 0.25, 190, 260, 0.025, 'sawtooth', 30);
  }

  /** A locked chest rattling: quick wooden knocks and a chain jingle. */
  private rattle(b: Buses, at: number) {
    for (let i = 0; i < 4; i++) b.synth.drum('tock', b.effects, at + i * 0.05, 0.3 + (i % 2) * 0.2);
    b.synth.drum('tambourine', b.effects, at + 0.05, 0.4);
  }

  /** This service's own gain on the effects bus. */
}
