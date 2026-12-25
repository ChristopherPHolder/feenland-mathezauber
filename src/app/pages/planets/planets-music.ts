import type { Score } from '../../core/audio/score';

/**
 * The Runaway Planets: a slow waltz, because everything out there goes round and round. One lonely
 * trumpet calls into a very large room, the harp runs along the paths, and a steel hang answers like
 * a planet far away. The choir is the dark between them, and only the last stretch has a pulse.
 */
export const PLANETS_MUSIC: Score = {
  bpm: 72,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 63,
  parts: {
    trumpet: {
      instrument: 'trumpet',
      as: 'line',
      volume: 0.42,
      pan: -0.1,
      space: 0.75,
      mellow: 1700,
      legato: true,
    },
    hang: { instrument: 'hang', as: 'line', volume: 0.6, pan: 0.35, space: 0.6 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '012321|123432',
      at: 55,
      volume: 0.42,
      pan: -0.35,
      space: 0.5,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-----|R---5-', at: 32, volume: 0.6 },
    choir: { instrument: 'choir', as: 'pad', at: 56, volume: 0.13, space: 0.9, attack: 0.8 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 55,
      volume: 0.15,
      attack: 0.7,
      space: 0.7,
      from: 1,
    },
    pluck: {
      instrument: 'pizzicato',
      as: 'chords',
      pattern: '..x.x.',
      at: 58,
      volume: 0.3,
      pan: 0.45,
      space: 0.4,
      from: 2,
    },
  },
  drums: {
    heart: { drum: 'framedrum', pattern: 'x.....', volume: 0.3, space: 0.5, from: 1 },
    dust: { drum: 'eggshaker', pattern: '..o.o.', volume: 0.16, pan: 0.4, space: 0.4, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Eb | Ab',
      dynamics: 0.8,
      play: { hang: 'G4:2 Bb4:4 | C5:4 Ab4:2' },
    },
    A: {
      chords: 'Eb | Cm | Ab | Bb7 | Gm | Ab | Bb7 | Eb',
      play: {
        trumpet:
          'Bb3:4 Eb4:2 | G4:4 F4 Eb4 | C4:4 Eb4:2 | D4:6 | Bb3:2 D4:2 G4:2 | Ab4:4 G4 F4 | F4:2 D4:2 Bb3:2 | Eb4:6',
        hang: 'r:6 | r:6 | r:6 | r:2 F4:2 Bb4:2 | r:6 | r:6 | r:6 | r:2 G4:2 Bb4:2',
      },
    },
    B: {
      chords: 'Ab | Eb | Fm | Cm | Ab | Eb | Fm | Bb7',
      dynamics: 0.88,
      play: {
        hang: 'C5:2 Ab4:2 Eb4:2 | G4:4 Bb4:2 | Ab4:2 F4:2 C4:2 | G4:4 Eb4:2 | Ab4:2 C5:4 | Bb4:2 G4:4 | Ab4:4 C5:2 | Bb4:4 F4:2',
        trumpet: 'r:6 | r:6 | r:6 | r:2 C4:2 Eb4:2 | r:6 | r:6 | r:6 | r:2 D4:2 F4:2',
      },
    },
    C: {
      chords: 'Cm | Gm | Ab | Eb | Fm | Cm | Bb7 | Eb',
      play: {
        trumpet:
          'G4:4 Eb4:2 | D4:4 G4:2 | C5:4 Bb4 Ab4 | G4:6 | Ab4:4 F4:2 | Eb4:4 G4:2 | F4:2 Ab4:2 D4:2 | Eb4:6',
        hang: 'r:6 | r:2 Bb4:4 | r:6 | r:2 Bb4:2 G4:2 | r:6 | r:2 C5:4 | r:6 | r:2 G4:2 Eb4:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A', 'B', 'C'],
};
