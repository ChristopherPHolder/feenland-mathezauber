import type { Score } from '../../core/audio/score';

/**
 * The crocodile's pond: a lazy river in the afternoon. The bassoon is the crocodile, slow, deep and
 * very pleased with itself; the marimba hops from stone to stone around it.
 */
export const POND_MUSIC: Score = {
  bpm: 100,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.16,
  tonic: 67,
  volume: 1.18,
  parts: {
    bassoon: { instrument: 'bassoon', as: 'line', volume: 1.1, pan: -0.15, space: 0.2 },
    marimba: { instrument: 'marimba', as: 'line', volume: 0.85, pan: 0.25, space: 0.25 },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.5, pan: 0.1, space: 0.35, from: 2 },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: '..x-.ox-|..x-.oxo',
      at: 66,
      volume: 0.36,
      pan: 0.4,
      strum: 0.012,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--5--R-|R--5--a-', at: 31, volume: 0.62 },
  },
  drums: {
    low: { drum: 'congalow', pattern: 'x..o..x.', volume: 0.55, pan: -0.3 },
    high: { drum: 'congahigh', pattern: '..o.x..o', volume: 0.45, pan: -0.4 },
    guiro: { drum: 'guiro', pattern: 'x.....o.|x.o...o.', volume: 0.21, pan: 0.45 },
    shaker: { drum: 'eggshaker', pattern: 'o.xoo.xo', volume: 0.3, pan: 0.35, from: 2 },
  },
  sections: {
    intro: { chords: 'G | D7', dynamics: 0.85 },
    A: {
      chords: 'G | G | C | D7 | G | Em | Am7 D7 | G',
      play: {
        bassoon:
          'r D3 G3 B3 D4:2 B3:2 | A3 B3 A3 G3 E3:2 D3:2 | r E3 G3 C4 E4:2 C4:2 | D4:3 C4 A3:4 | r D3 G3 B3 D4:2 E4:2 | D4 B3 G3 B3 E3:4 | A3 C4 E4 C4 D4 C4 A3 F#3 | G3:6 r:2',
        marimba:
          'r:8 | r:4 r B4 D5 B4 | r:8 | r:4 r F#4 A4 D5 | r:8 | r:4 r G4 B4 E5 | r:8 | r:2 B4 D5 G5:2 D5 B4',
      },
    },
    B: {
      chords: 'Em | Bm | C | G | Am7 | G/B | C | D7',
      dynamics: 0.94,
      play: {
        marimba:
          'r B4 E5 B4 G4:2 B4:2 | F#4:2 B4 F#4 D4:4 | r G4 C5 E5 D5:2 C5:2 | B4:4 r:4 | r C5 E5 C5 A4:2 G4:2 | B4:2 D5 B4 G4:4 | E4 G4 C5 E5 D5 C5 A4 G4 | A4:2 F#4:2 D4:2 r:2',
        bassoon:
          'r:8 | r:4 B2:2 D3:2 | r:8 | r G3 B3 D4 B3:2 G3:2 | r:8 | r:4 B2:2 D3:2 | r:8 | r:2 D3 E3 F#3:2 A3:2',
        clarinet: 'G4:8 | F#4:8 | E4:8 | D4:8 | E4:8 | D4:8 | E4:8 | F#4:8',
      },
    },
    A2: {
      chords: 'G | G | C | D7 | G | Em | Am7 D7 | G',
      play: {
        bassoon:
          'r D3 G3 B3 D4:2 B3:2 | A3 B3 A3 G3 E3:2 D3:2 | r E3 G3 C4 E4:2 C4:2 | D4:3 C4 A3:4 | r D3 G3 B3 D4:2 E4:2 | D4 B3 G3 B3 E3:4 | A3 C4 E4 C4 D4 C4 A3 F#3 | G3:6 r:2',
        marimba:
          'r B4 D5 G5 B4:2 D5:2 | C5 D5 C5 B4 G4:2 B4:2 | r G4 C5 E5 C5:2 E5:2 | F#5:3 E5 C5:4 | r B4 D5 G5 B4:2 G5:2 | G5 E5 B4 D5 G4:4 | C5 E5 A5 E5 F#5 E5 C5 A4 | B4:6 r:2',
        clarinet: 'D4:8 | B3:8 | C4:8 | C4:8 | D4:8 | B3:8 | C4:8 | B3:8',
      },
    },
    C: {
      chords: 'C | C#dim7 | G/D | E7 | A7 | D7 | G | D7',
      dynamics: 0.86,
      play: {
        bassoon:
          'E3:3 G3 C4:4 | E4:3 C#4 Bb3:4 | D4:2 B3:2 G3:4 | G#3:2 B3:2 E3:4 | A3:2 C#4 E4 G3:4 | F#3:2 A3 C4 D3:4 | G3:2 r B2 D3:2 G2:2 | r:8',
        marimba:
          'r:4 r C5 E5 G5 | r:4 r Bb4 E5 G5 | r:4 r D5 G5 B5 | r:4 r B4 D5 E5 | r:4 r A4 C#5 E5 | r:4 r F#4 C5 D5 | r:4 r B4 D5 G5 | F#5:2 D5:2 C5:2 A4:2',
        ukulele: 'x---o---',
      },
      drums: { guiro: '', shaker: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
