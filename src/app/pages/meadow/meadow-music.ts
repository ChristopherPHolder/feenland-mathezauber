import type { Score } from '../../core/audio/score';

/**
 * The meadow: lying in the grass and counting. A ukulele strums, a thumb piano hums a tune that
 * goes round and round like a bumble bee, and an ocarina looks over the grass from time to time.
 */
export const MEADOW_MUSIC: Score = {
  bpm: 92,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.2,
  tonic: 65,
  volume: 1.33,
  parts: {
    thumbpiano: { instrument: 'thumbpiano', as: 'line', volume: 1, pan: -0.2, space: 0.25 },
    ocarina: {
      instrument: 'ocarina',
      as: 'line',
      volume: 0.42,
      pan: 0.25,
      space: 0.45,
      mellow: 2000,
    },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: 'x-ox-ox-|x-ox-oxo',
      at: 66,
      volume: 0.36,
      pan: 0.4,
      strum: 0.014,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--R5---|R--5--a-', at: 29, volume: 0.62 },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.55,
      pan: 0.1,
      space: 0.4,
      legato: true,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.11,
      attack: 0.3,
      space: 0.5,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'x.oox.oo', volume: 0.34, pan: 0.35 },
    kick: { drum: 'cajonlow', pattern: 'x...o...|x..o....', volume: 0.36 },
    clap: { drum: 'handclap', pattern: '....x...', volume: 0.16, pan: -0.3, space: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'F | F', dynamics: 0.85 },
    A: {
      chords: 'F | Bb | F | C | F | Bb | C7 | F',
      play: {
        thumbpiano:
          'A4:2 C5 A4 F4:2 A4:2 | Bb4 A4 G4 F4 D4:4 | A4:2 C5 A4 F4:2 G4 A4 | G4:6 r:2 | A4:2 C5 A4 F4:2 A4:2 | Bb4 C5 D5 Bb4 F4:4 | E4:2 G4 Bb4 A4:2 G4:2 | F4:6 r:2',
        ocarina: 'r:24 | r:4 r C5 D5 E5 | F5:4 r:4 | r:16 | r:4 r C5 A4 C5',
        clarinet: 'C4:8 | D4:8 | C4:8 | E4:8 | C4:8 | D4:8 | C4:8 | A3:8',
      },
    },
    B: {
      chords: 'Dm | Am | Bb | F | Gm7 | C7 | F Dm | Gm7 C7',
      dynamics: 0.95,
      play: {
        ocarina:
          'A4:3 D5 F5:2 E5 D5 | C5:4 A4:4 | Bb4:3 D5 F5:2 D5:2 | C5:6 r:2 | Bb4:2 D5:2 F5:2 D5:2 | E5:3 D5 C5:4 | A4:2 C5:2 F5:2 D5:2 | Bb4:4 C5:4',
        thumbpiano:
          'D4 F4 A4 F4 D4 F4 A4 F4 | C4 E4 A4 E4 C4 E4 A4 E4 | D4 F4 Bb4 F4 D4 F4 Bb4 F4 | C4 F4 A4 F4 C4 F4 A4 C5 | D4 F4 G4 Bb4 D4 F4 G4 Bb4 | C4 E4 G4 Bb4 C4 E4 G4 Bb4 | C4 F4 A4 C5 D4 F4 A4 D5 | D4 G4 Bb4 D5 C5 Bb4 G4 E4',
        clarinet: 'F4:8 | E4:8 | D4:8 | F4:8 | D4:8 | E4:8 | C4:4 D4:4 | F4:4 E4:4',
      },
    },
    A2: {
      chords: 'F | Bb | F | C | F | Bb | C7 | F',
      play: {
        thumbpiano:
          'A4:2 C5 A4 F4:2 A4:2 | Bb4 A4 G4 F4 D4:4 | A4:2 C5 A4 F4:2 G4 A4 | G4:6 r:2 | A4:2 C5 A4 F4:2 A4:2 | Bb4 C5 D5 Bb4 F4:4 | E4:2 G4 Bb4 A4:2 G4:2 | F4:6 r:2',
        clarinet:
          'F4:2 A4 F4 C4:2 F4:2 | D4:4 F4:2 D4:2 | F4:2 A4 F4 C4:2 E4 F4 | E4:6 r:2 | F4:2 A4 F4 C4:2 F4:2 | G4 A4 Bb4 F4 D4:4 | C4:2 E4 G4 E4:2 E4:2 | A3:6 r:2',
        ocarina: 'r:8 | r:4 F5:4 | r:8 | r:4 E5:2 C5:2 | r:8 | r:4 D5:4 | C5:8 | r:4 C5:2 A4:2',
      },
    },
    C: {
      chords: 'Bb | C | Am | Dm | Bb | C | F | C7',
      dynamics: 0.82,
      play: {
        clarinet:
          'D4:2 F4 G4 Bb4:4 | G4:3 E4 C4:4 | E4:2 A4:2 C5:4 | A4:3 F4 D4:4 | D4:2 F4 G4 Bb4:4 | C5:3 Bb4 G4:4 | A4:3 G4 F4:4 | E4:6 r:2',
        thumbpiano:
          'r:4 r D5 F5 D5 | r:4 r C5 E5 C5 | r:4 r C5 E5 C5 | r:4 r A4 D5 A4 | r:4 r D5 F5 D5 | r:4 r G4 C5 E5 | r:4 r A4 C5 F5 | G5 E5 C5 Bb4 G4 E4 C4:2',
        ukulele: 'x---o---',
      },
      drums: { all: '', shaker: 'o...o...' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
