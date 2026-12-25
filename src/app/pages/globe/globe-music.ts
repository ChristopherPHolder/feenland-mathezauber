import type { Score } from '../../core/audio/score';

/**
 * Around the World: a lazy ukulele in the basket of a balloon, with nothing under it but air. Ria
 * picks a tune to pass the time, and wherever the wind takes her somebody down there joins in: a
 * wooden balafon from a village square, a clarinet from an open window. Then it is quiet again, and
 * the balloon drifts on.
 */
export const GLOBE_MUSIC: Score = {
  bpm: 90,
  volume: 1.18,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.3,
  tonic: 70,
  parts: {
    ukulele: { instrument: 'ukulele', as: 'line', volume: 0.95, pan: -0.1, space: 0.25 },
    balafon: { instrument: 'balafon', as: 'line', volume: 0.5, pan: 0.35, space: 0.4 },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.42,
      pan: 0.2,
      space: 0.55,
      mellow: 1800,
      legato: true,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x-..x-|..x-.ox-',
      at: 55,
      volume: 0.38,
      pan: -0.35,
      strum: 0.014,
      space: 0.25,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R---5---|R--.5-a-',
      at: 34,
      volume: 0.62,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.15,
      attack: 0.7,
      space: 0.7,
      from: 1,
    },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '01234321',
      at: 58,
      volume: 0.3,
      pan: 0.45,
      space: 0.5,
      from: 2,
    },
  },
  drums: {
    drum: { drum: 'framedrum', pattern: 'x...x...|x...x.o.', volume: 0.26, space: 0.3 },
    shaker: { drum: 'eggshaker', pattern: 'o.xoo.xo', volume: 0.17, pan: 0.35, space: 0.3 },
  },
  sections: {
    intro: {
      chords: 'Bb | Eb',
      dynamics: 0.8,
      play: { ukulele: 'D4 F4 Bb4 F4 D4 F4 Bb4:2 | Eb4 G4 Bb4 G4 Eb4 G4 Bb4:2' },
    },
    A: {
      chords: 'Bb | Gm | Eb | F7 | Bb | Gm | Eb F7 | Bb',
      play: {
        ukulele:
          'D4:2 F4 Bb4:3 A4:2 | G4:2 Bb4 D4:3 r:2 | Eb4:2 G4 Bb4:3 G4:2 | A4:2 F4 C4:3 r:2 | D4:2 F4 Bb4:3 C5:2 | D5:2 Bb4 G4:3 r:2 | Eb4 G4 Bb4:2 A4 F4 Eb4:2 | D4:3 F4 Bb4:2 r:2',
        clarinet: 'r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | r:4 D4:2 F4:2',
      },
    },
    B: {
      chords: 'Eb | Bb | Cm | F7 | Eb | Bb | Cm F7 | Bb',
      dynamics: 0.88,
      play: {
        balafon:
          'G4 Bb4 r Eb4 G4 r Bb4:2 | F4 D4 r Bb3 D4 r F4:2 | Eb4 G4 r C4 Eb4 r G4:2 | F4 A4 r C4 F4:2 r:2 | G4 Bb4 r Eb4 G4 r Bb4:2 | D4 F4 r Bb4 F4 r D4:2 | Eb4 G4 C4:2 F4 A4 C4:2 | D4 F4 Bb3:2 r:4',
        ukulele:
          'r:8 | r:4 r:2 Bb4 D5 | r:8 | r:4 r:2 A4 C5 | r:8 | r:4 r:2 Bb4 D5 | r:8 | r:4 F4 Bb4 D5:2',
      },
    },
    C: {
      chords: 'Gm | Dm | Eb | Bb | Gm | Dm | Eb F7 | Bb',
      play: {
        clarinet:
          'D4:4 G4:3 A4 | F4:6 r:2 | G4:4 Bb4:3 G4 | F4:6 r:2 | Bb4:4 A4:2 G4:2 | A4:4 F4:4 | G4:2 Bb4:2 A4:2 C4:2 | D4:6 r:2',
        ukulele:
          'r:8 | r:4 A4 F4 D4:2 | r:8 | r:4 D4 F4 Bb4:2 | r:8 | r:4 D4 F4 A4:2 | r:8 | r:4 F4 D4 Bb3:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
