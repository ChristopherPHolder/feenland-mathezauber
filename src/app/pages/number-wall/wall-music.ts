import type { Score } from '../../core/audio/score';

/**
 * The magic walls: the troll comes on tiptoe. Plucked strings creep up to the wall, bassoon and
 * tuba stomp about when they think nobody is looking, and the clarinet laughs at them both.
 */
export const WALL_MUSIC: Score = {
  bpm: 112,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.12,
  tonic: 60,
  volume: 1.2,
  minor: true,
  parts: {
    pizzicato: { instrument: 'pizzicato', as: 'line', volume: 1.15, pan: 0.1, space: 0.25 },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 1.05, pan: -0.25, space: 0.25 },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.8, pan: 0.3, space: 0.3 },
    harp: {
      instrument: 'harp',
      as: 'chords',
      pattern: '..x...x.',
      at: 58,
      volume: 0.42,
      pan: 0.4,
      strum: 0.01,
      space: 0.2,
    },
    tuba: {
      instrument: 'tuba',
      as: 'bass',
      pattern: 'R...5...|R...5.a.',
      at: 34,
      volume: 0.55,
      pan: -0.1,
      space: 0.15,
    },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.28,
      pan: -0.3,
      space: 0.45,
      legato: true,
      attack: 0.1,
      from: 2,
    },
  },
  drums: {
    boom: { drum: 'bassdrum', pattern: 'x...o...|x...o.o.', volume: 0.49, space: 0.2 },
    wood: { drum: 'wood', pattern: '..o...o.|..o.o.o.', volume: 0.32, pan: 0.35, tune: -3 },
    castanets: {
      drum: 'castanets',
      pattern: '......x.|....oox.',
      volume: 0.29,
      pan: -0.35,
      from: 2,
    },
  },
  sections: {
    intro: { chords: 'Cm | G7', dynamics: 0.8 },
    A: {
      chords: 'Cm | Cm | G7 | Cm | Fm | Cm | D7 G7 | Cm',
      play: {
        pizzicato:
          'C4 r Eb4 r G4 r Eb4 r | D4 Eb4 D4 C4 G3:2 r:2 | B3 r D4 r F4 r D4 r | Eb4 F4 Eb4 D4 C4:2 r:2 | C4 r F4 r Ab4 r F4 r | G4 Ab4 G4 F4 Eb4:2 r:2 | F#4:2 A4:2 G4:2 F4:2 | Eb4 D4 C4 r r:4',
        bassoon: 'r:8 | r:6 G3 F3 | r:8 | r:6 G3 Bb3 | r:8 | r:6 G3 F3 | r:8 | r:4 G3 F3 Eb3 D3',
        strings: 'G4:8 | Eb4:8 | F4:8 | Eb4:8 | F4:8 | Eb4:8 | F#4:4 F4:4 | Eb4:8',
      },
    },
    B: {
      chords: 'Cm | Ab | Fm | G7 | Cm | Ab | Db G7 | Cm',
      play: {
        bassoon:
          'C3:2 C3 D3 Eb3:2 G3:2 | Ab3:3 G3 Eb3:4 | F3:2 F3 G3 Ab3:2 C4:2 | B3:4 G3:4 | C4:2 B3 C4 Eb4:2 C4:2 | C4:3 Bb3 Ab3:4 | Ab3:2 F3:2 G3 F3 D3 B2 | C3:6 r:2',
        pizzicato:
          'r:8 | r:4 C4 Eb4 Ab4 C5 | r:8 | r:4 D4 F4 G4 B4 | r:8 | r:4 C4 Eb4 Ab4 C5 | r:8 | r:4 G4 r C5 r',
        tuba: 'R.R.5.R.',
        harp: '',
      },
      drums: { boom: 'X.o.x.o.' },
    },
    C: {
      chords: 'Eb | Bb | Cm | Gm | Ab | Eb | Fm7 | G7',
      dynamics: 0.88,
      play: {
        clarinet:
          'G4:3 F4 Eb4:2 Bb3:2 | D4:3 F4 Bb4:4 | C5:3 Bb4 G4:4 | Bb4:4 D4:4 | C4:2 Eb4:2 Ab4:2 C5:2 | Bb4:3 G4 Eb4:4 | Ab4:2 G4 F4 Eb4:2 C4:2 | D4:4 B3:4',
        strings: 'Bb3:8 | Bb3:8 | C4:8 | D4:8 | Eb4:8 | G4:8 | Ab4:8 | G4:8',
        harp: 'x.o.x.o.',
      },
    },
    A2: {
      chords: 'Cm | Cm | G7 | Cm | Fm | Cm | D7 G7 | Cm',
      dynamics: 1.05,
      play: {
        pizzicato:
          'C4 r Eb4 r G4 r Eb4 r | D4 Eb4 D4 C4 G3:2 r:2 | B3 r D4 r F4 r D4 r | Eb4 F4 Eb4 D4 C4:2 r:2 | C4 r F4 r Ab4 r F4 r | G4 Ab4 G4 F4 Eb4:2 r:2 | F#4:2 A4:2 G4:2 F4:2 | Eb4 D4 C4 r r:4',
        clarinet:
          'r:2 G4:2 r:2 C5:2 | r:4 Eb5 D5 C5 G4 | r:2 F4:2 r:2 B4:2 | r:4 C5 B4 C5:2 | r:2 Ab4:2 r:2 C5:2 | r:4 G4 Ab4 G4:2 | A4:2 C5:2 B4:2 D5:2 | C5:3 G4 Eb4:2 C4:2',
        bassoon:
          'C3 r r:2 G2 r r:2 | C3 r r:2 r:4 | G2 r r:2 D3 r r:2 | C3 r r:2 r:4 | F3 r r:2 C3 r r:2 | C3 r r:2 r:4 | D3:2 F#3:2 G3:2 B2:2 | C3:2 G2:2 C3:2 r:2',
        strings: 'Eb4:8 | G4:8 | D4:8 | G4:8 | Ab4:8 | G4:8 | A4:4 B4:4 | C5:8',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A2'],
};
