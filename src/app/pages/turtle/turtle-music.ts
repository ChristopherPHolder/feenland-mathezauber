import type { Score } from '../../core/audio/score';

/**
 * Turtle Land: a calypso for somebody who is two hundred years old and in no hurry. The hang is
 * the shell, warm and round, with rain and sunshine drumming on it; the ukulele sits on top and
 * sways, the trombone is Matilda herself, and an ocarina looks out for the next island. The shakers
 * only come along once the building starts.
 */
export const TURTLE_MUSIC: Score = {
  bpm: 96,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.12,
  tonic: 61,
  parts: {
    hang: { instrument: 'hang', as: 'line', volume: 1.19, pan: -0.1, space: 0.35 },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: '..x..xo.|..x..x.o',
      at: 61,
      volume: 0.55,
      pan: 0.35,
      strum: 0.014,
      space: 0.2,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--5--O-|R--5--a-', at: 32, volume: 0.95 },
    trombone: {
      instrument: 'trombone',
      as: 'line',
      volume: 0.58,
      pan: 0.15,
      space: 0.35,
      legato: true,
    },
    ocarina: { instrument: 'ocarina', as: 'line', volume: 0.45, pan: -0.35, space: 0.5 },
    marimba: {
      instrument: 'marimba',
      as: 'arp',
      pattern: '0..1..2.|0..2..1.',
      at: 58,
      volume: 0.48,
      pan: -0.4,
      space: 0.3,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 58,
      volume: 0.21,
      attack: 0.4,
      space: 0.5,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'xoxoxoxo', volume: 0.26, pan: 0.3 },
    tom: { drum: 'tomlow', pattern: 'x..o..x.|x..o..xo', volume: 0.32, from: 2 },
  },
  sections: {
    intro: { chords: 'Db | Ab', dynamics: 0.8 },
    A: {
      chords: 'Db | Gb | Ab | Db | Db | Gb | Ab | Db',
      play: {
        hang: 'F4:3 Ab4:3 F4:2 | Bb4:3 Ab4:3 Gb4:2 | Eb4:3 C4:3 Eb4:2 | F4:6 r:2 | F4:3 Ab4:3 Db5:2 | Bb4:3 Db5:3 Bb4:2 | Ab4:3 Gb4 Eb4:2 C4:2 | Db4:6 r:2',
      },
    },
    B: {
      chords: 'Bbm | Gb | Db | Ab | Bbm | Gb | Ab | Ab',
      dynamics: 0.88,
      play: {
        trombone:
          'Db4:3 Bb3:3 Db4:2 | Bb3:4 Db4:4 | Ab3:4 F4:4 | Eb4:6 r:2 | Db4:3 F4:3 Db4:2 | Bb3:4 Gb4:4 | Eb4:3 C4:3 Ab3:2 | Ab3:6 r:2',
        hang: 'r:8 | r:6 Bb4 Gb4 | r:8 | r:4 Ab4 C5 Ab4:2 | r:8 | r:6 Db5 Bb4 | r:8 | r:4 C5 Ab4 Eb4:2',
      },
    },
    C: {
      chords: 'Gb | Db | Ebm | Ab | Gb | Db | Ab | Db',
      dynamics: 0.95,
      play: {
        ocarina:
          'Bb4:4 Gb4:4 | Ab4:6 r:2 | Gb4:3 Bb4:3 Gb4:2 | Ab4:6 r:2 | Bb4:4 Db5:4 | Ab4:4 F4:4 | Eb4:3 Ab4:3 Eb4:2 | F4:6 r:2',
        hang: 'r:8 | r:6 F4 Ab4 | r:8 | r:6 Eb4 C4 | r:8 | r:6 F4 Db4 | r:8 | Db4:2 F4:2 Ab4:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B', 'A'],
};
