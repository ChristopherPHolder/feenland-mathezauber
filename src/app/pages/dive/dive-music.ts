import type { Score } from '../../core/audio/score';

/**
 * The deep dive: a slow waltz that sways like a boat on a rope. The marimba bubbles the tune, the
 * clarinet answers out of the dark, the vibraphone glimmers like far lights, and the choir only
 * comes in where it is deepest.
 */
export const DIVE_MUSIC: Score = {
  bpm: 106,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  swing: 0.08,
  tonic: 58,
  parts: {
    marimba: { instrument: 'marimba', as: 'line', volume: 0.78, pan: -0.15, space: 0.4 },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.42,
      pan: 0.3,
      space: 0.5,
      legato: true,
    },
    vibes: {
      instrument: 'vibes',
      as: 'arp',
      pattern: '0.1.2.|..2.1.',
      at: 58,
      volume: 0.34,
      pan: 0.35,
      space: 0.5,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-----|R---5-', at: 34, volume: 0.66 },
    choir: {
      instrument: 'choir',
      as: 'pad',
      at: 58,
      volume: 0.12,
      attack: 0.5,
      space: 0.6,
      from: 1,
    },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '..1.2.|..2.3.',
      at: 62,
      volume: 0.3,
      pan: -0.4,
      space: 0.4,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'o.x.x.', volume: 0.2, pan: -0.3, from: 1 },
    tom: { drum: 'tomlow', pattern: 'x.....|x...o.', volume: 0.22, from: 2 },
  },
  sections: {
    intro: { chords: 'Bb | F', dynamics: 0.8 },
    A: {
      chords: 'Bb | Gm | Eb | F | Bb | Gm | Eb F | Bb',
      play: {
        marimba:
          'F4:2 Bb4 C5 D5:2 | D5:2 C5 Bb4 G4:2 | G4:2 Bb4:2 Eb5:2 | C5:4 r:2 | F4:2 Bb4 C5 D5:2 | F5:2 D5 Bb4 G4:2 | Bb4:2 G4 A4 C5:2 | Bb4:4 r:2',
      },
    },
    B: {
      chords: 'Eb | Bb | Cm | Gm | Eb | Bb | Cm | F',
      dynamics: 0.9,
      play: {
        clarinet:
          'G4:4 Bb4:2 | F4:4 D4:2 | Eb4:4 G4:2 | D4:4 r:2 | G4:4 Bb4:2 | D5:4 Bb4:2 | G4:2 Eb4:2 C4:2 | F4:4 r:2',
        marimba:
          'r:2 r:2 Eb5 G5 | r:2 r:2 D5 F5 | r:2 r:2 C5 Eb5 | r:2 r:2 Bb4 D5 | r:2 r:2 Eb5 G5 | r:2 r:2 F5 D5 | r:2 r:2 Eb5 C5 | r:2 A4:2 C5:2',
      },
    },
    C: {
      chords: 'Gm | Dm | Eb | Bb | Gm | Dm | Eb | F',
      dynamics: 0.95,
      play: {
        marimba:
          'G4:2 Bb4:2 D5:2 | F5:2 D5:2 A4:2 | Bb4:2 G4:2 Eb4:2 | F4:4 r:2 | G4:2 Bb4:2 D5:2 | F5:2 D5:2 A4:2 | G4:2 Bb4:2 Eb5:2 | C5:4 r:2',
        clarinet: 'r:6 | r:4 A3:2 | r:6 | r:4 D4:2 | r:6 | r:4 A3:2 | Bb3:6 | A3:4 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B', 'A'],
};
