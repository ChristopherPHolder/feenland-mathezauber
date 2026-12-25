import type { Score } from '../../core/audio/score';

/**
 * The Sleepy Robots: a workshop after closing time, in a five that limps like a clockwork with one
 * tooth missing. The balafon is the parts, all wood and rattle; the bassoon talks in its sleep, and
 * a tuba snores under the bench. Somewhere a clock ticks, and once everybody is up, somebody hammers.
 */
export const ROBOTS_MUSIC: Score = {
  bpm: 112,
  stepsPerBar: 10,
  stepsPerBeat: 2,
  tonic: 68,
  parts: {
    balafon: { instrument: 'balafon', as: 'line', volume: 0.85, pan: -0.15, space: 0.25 },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.7, pan: 0.25, space: 0.3 },
    plucks: {
      instrument: 'pizzicato',
      as: 'chords',
      pattern: '..x.x...x.|..x.x.o.x.',
      at: 56,
      volume: 0.4,
      pan: 0.35,
      space: 0.2,
    },
    tuba: {
      instrument: 'tuba',
      as: 'bass',
      pattern: 'R-----5---|R-----5-a-',
      at: 32,
      volume: 0.62,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 56,
      volume: 0.15,
      attack: 0.5,
      space: 0.5,
      from: 1,
    },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: 'x..o..x.o.',
      at: 62,
      volume: 0.34,
      pan: -0.4,
      strum: 0.012,
      space: 0.2,
      from: 2,
    },
  },
  drums: {
    clock: { drum: 'wood', pattern: 'x...o.x...', volume: 0.24, pan: 0.4 },
    box: { drum: 'cajonlow', pattern: 'x.....x...', volume: 0.36, from: 1 },
    ratchet: { drum: 'guiro', pattern: '..........|........o.', volume: 0.16, pan: -0.4, from: 1 },
    hammer: { drum: 'hammer', pattern: '....o.....', volume: 0.12, pan: 0.2, space: 0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Ab | Eb7',
      dynamics: 0.8,
      play: { bassoon: 'Ab3:6 Eb3:4 | r:10', balafon: 'r:10 | r:6 Eb4:2 G4:2' },
    },
    A: {
      chords: 'Ab | Ab | Db | Eb | Fm | Db | Eb7 | Ab',
      play: {
        balafon:
          'Eb4 r Ab4 r C5 r Bb4:2 Ab4:2 | C5 r Bb4 r Ab4 r Eb4:4 | F4 r Ab4 r Db5 r C5:2 Bb4:2 | Bb4 r G4 r Eb4 r G4:4 | Ab4 r C5 r Ab4 r F4:2 G4:2 | Ab4 r F4 r Db4:2 F4:2 Ab4:2 | G4 r Bb4 r Db5 r Bb4:2 G4:2 | Ab4:2 Eb4:2 Ab4:6',
        bassoon: 'r:10 | r:6 C4:2 Eb4:2 | r:10 | r:6 Bb3:4 | r:10 | r:10 | r:10 | r:6 C4:2 Ab3:2',
      },
    },
    B: {
      chords: 'Fm | Cm | Db | Ab | Fm | Cm | Bb7 | Eb7',
      dynamics: 0.9,
      play: {
        bassoon:
          'F3:3 G3 Ab3:2 C4:4 | Eb4:3 D4 C4:2 G3:4 | F3:3 Ab3 Db4:2 F4:4 | Eb4:4 C4:2 Ab3:4 | F3:3 G3 Ab3:2 C4:4 | Eb4:3 F4 Eb4:2 C4:4 | D4:3 C4 Bb3:2 F4:4 | Eb4:4 Db4:2 Bb3:4',
        balafon:
          'r:6 Ab4 r C5 r | r:6 G4 r Eb4 r | r:6 Ab4 r F4 r | r:6 C5 r Eb4 r | r:6 Ab4 r C5 r | r:6 G4 r C5 r | r:6 Bb4 r Ab4 r | r:6 G4 r Bb4 r',
      },
    },
    C: {
      chords: 'Db | Ab | Db | Ab | Bbm | Fm | Db | Eb7',
      play: {
        balafon:
          'Db5:2 Ab4:2 F4:2 Ab4:4 | C5:2 Ab4:2 Eb4:2 Ab4:4 | Db5:2 Ab4:2 F4:2 Ab4:2 Db5:2 | C5:4 Bb4:2 Ab4:4 | Bb4:2 F4:2 Db4:2 F4:4 | Ab4:2 F4:2 C4:2 F4:4 | Ab4:2 F4:2 Ab4:2 Db5:4 | Bb4:4 G4:2 Eb4:4',
        bassoon:
          'r:10 | r:6 Eb4:2 C4:2 | r:10 | r:6 Eb4:4 | r:10 | r:6 C4:4 | r:10 | r:6 Bb3:2 Db4:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
