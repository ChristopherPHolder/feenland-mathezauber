import type { Score } from '../../core/audio/score';

/**
 * The fairy picnic: a parlour rag on a blanket, taken easily. The piano plays both hands, a clarinet
 * joins in with its mouth full, and in the trio the tuba is allowed to have the tune.
 */
export const PICNIC_MUSIC: Score = {
  bpm: 86,
  stepsPerBar: 8,
  stepsPerBeat: 4,
  tonic: 60,
  volume: 1.12,
  parts: {
    piano: { instrument: 'piano', as: 'line', volume: 0.95, pan: 0.15, space: 0.2 },
    left: {
      instrument: 'piano',
      as: 'chords',
      pattern: '..x...x.',
      at: 55,
      volume: 0.36,
      pan: -0.15,
      space: 0.15,
    },
    low: {
      instrument: 'piano',
      as: 'bass',
      pattern: 'R...5...|R...5.a.',
      at: 36,
      volume: 0.6,
      pan: -0.25,
    },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.7, pan: 0.35, space: 0.3, from: 1 },
    tuba: { instrument: 'tuba', as: 'line', volume: 0.7, pan: -0.3, space: 0.2, from: 0 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x...x.',
      at: 60,
      volume: 0.3,
      pan: -0.45,
      strum: 0.01,
      from: 1,
    },
  },
  drums: {
    wood: { drum: 'wood', pattern: 'x..x..x.|..x.x...', volume: 0.2, pan: 0.4, tune: -4 },
    brush: { drum: 'eggshaker', pattern: '..x...x.', volume: 0.4, pan: -0.35 },
    kick: { drum: 'cajonlow', pattern: 'x...x...', volume: 0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'C | C | D7 | G7',
      dynamics: 0.9,
      play: {
        piano: 'G4 A4 G4 E4 C4 D4 E4 G4 | r:8 | F#4 A4 C5 A4 F#4 A4 D4:2 | G4:2 F4:2 D4:2 B3:2',
        left: '',
        guitar: '',
      },
    },
    A: {
      chords: 'C | C | G7 | G7 | C | A7 | D7 | G7 | C | C7 | F | F#dim7 | C/G | A7 | D7 G7 | C',
      play: {
        piano:
          'E4 G4 C5 E4 G4 C5:2 G4 | A4 G4 E4 D4 E4:3 r | F4 G4 B4 F4 G4 B4:2 A4 | G4 F4 D4 B3 D4:3 r | E4 G4 C5 E4 G4 C5:2 D5 | E5 C#5 A4 G4 A4:3 r | F#4 A4 C5 F#4 A4 C5:2 A4 | B4:2 D5 B4 G4:3 r | ' +
          'E4 G4 C5 E4 G4 C5:2 G4 | A4 G4 Bb4 G4 E4:3 r | F4 A4 C5 F4 A4 C5:2 A4 | C5 A4 F#4 A4 Eb5:3 r | E5 C5 G4 E5:2 C5 G4:2 | A4 C#5 E5 C#5 G4:4 | F#4 A4 C5:2 B4 D5 F4:2 | C5:2 G4 E4 C4:3 r',
        clarinet:
          'r:8 | r:4 r G4 E4 C4 | r:8 | r:4 r D4 F4 G4 | r:8 | r:4 r E4 G4 C#5 | r:8 | r:4 r B3 D4 F4 | r:8 | r:4 r Bb3 E4 G4 | A4:4 F4:4 | F#4:4 A4:4 | G4:8 | E4:4 C#4:4 | D4:4 D4:4 | E4:6 r:2',
      },
    },
    B: {
      chords: 'F | F | C7 | C7 | C7 | C7 | F | F | F | F7 | Bb | Bdim7 | F/C | D7 | Gm7 C7 | F',
      dynamics: 0.9,
      play: {
        tuba:
          'F2:3 A2 C3:4 | A2:2 C3:2 F3:4 | E3:3 C3 G2:4 | Bb2:2 G2:2 C3:4 | C3:3 E3 G3:4 | Bb3:2 G3:2 E3:4 | F3:2 C3:2 A2:4 | F2:4 r:4 | ' +
          'F2:3 A2 C3:4 | A2:2 C3:2 Eb3:4 | D3:3 F3 Bb3:4 | Ab3:2 F3:2 D3:4 | C3:2 F3:2 A3:4 | F#3:2 A3:2 D3:4 | G3:2 D3:2 C3:2 E3:2 | F3:4 F2:4',
        piano:
          'r:4 r A4 C5 F5 | r:4 r C5 A4 F4 | r:4 r Bb4 C5 E5 | r:4 r E5 C5 Bb4 | r:4 r G4 Bb4 E5 | r:4 r C5 Bb4 G4 | r:4 r A4 C5 F5 | A5 F5 C5 A4 F4:2 r:2 | ' +
          'r:4 r A4 C5 F5 | r:4 r C5 A4 Eb4 | r:4 r Bb4 D5 F5 | r:4 r D5 B4 Ab4 | r:4 r A4 C5 F5 | r:4 r C5 A4 F#4 | r:2 Bb4 D5 r Bb4 G4 E4 | F4 A4 C5 F5 F4:2 r:2',
        clarinet:
          'C4:8 | C4:8 | C4:8 | E4:8 | E4:8 | G4:8 | F4:8 | A4:8 | C4:8 | Eb4:8 | F4:8 | F4:8 | F4:8 | F#4:8 | G4:4 E4:4 | F4:6 r:2',
        low: '',
      },
      drums: { wood: '..x...x.' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A'],
};
