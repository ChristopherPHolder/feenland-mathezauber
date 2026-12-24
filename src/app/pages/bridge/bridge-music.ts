import type { Score } from '../../core/audio/score';

/**
 * The beaver bridge: folk music at the river, played by whoever brought something. A guitar picks,
 * a violin leads with short bows, a harmonica sits on a log and answers, and sticks keep time.
 */
export const BRIDGE_MUSIC: Score = {
  bpm: 108,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.1,
  tonic: 67,
  volume: 1.2,
  parts: {
    violin: { instrument: 'violin', as: 'line', volume: 0.75, pan: 0.2, space: 0.25 },
    harmonica: {
      instrument: 'harmonica',
      as: 'line',
      volume: 0.85,
      pan: -0.3,
      space: 0.35,
      mellow: 2000,
    },
    picking: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0213021.|02130213',
      at: 59,
      volume: 0.6,
      pan: -0.15,
      space: 0.1,
    },
    strum: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: '..x...xo',
      at: 67,
      volume: 0.28,
      pan: 0.45,
      strum: 0.012,
      from: 1,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5---|R---5-a-', at: 31, volume: 0.7 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.28,
      space: 0.45,
      legato: true,
      attack: 0.12,
      from: 2,
    },
  },
  drums: {
    kick: { drum: 'cajonlow', pattern: 'x...x..o', volume: 0.42 },
    slap: { drum: 'cajonhigh', pattern: '..x...x.', volume: 0.3, pan: 0.2 },
    sticks: {
      drum: 'claves',
      pattern: '....o..o|..o...o.',
      volume: 0.12,
      pan: -0.45,
      space: 0.3,
      tune: -5,
    },
    shaker: { drum: 'eggshaker', pattern: 'x.xox.xo', volume: 0.32, pan: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'G | G', dynamics: 0.85 },
    A: {
      chords: 'G | Em | C | D | G | Em | C D | G',
      play: {
        violin:
          'D4 G4 A4 B4 D5:2 B4:2 | G4:2 A4 G4 E4:4 | E4 G4 A4 C5 E5:2 C5:2 | A4:2 B4 A4 F#4:4 | D4 G4 A4 B4 D5:2 G5:2 | E5 D5 B4 G4 E4:4 | C5 B4 A4 G4 F#4:2 A4:2 | G4:6 r:2',
        harmonica:
          'r:8 | r:4 r B3 E4 G4 | r:8 | r:4 r A4 F#4 D4 | r:8 | r:4 r G4 B4 G4 | r:8 | r:2 D4 G4 B4:2 A4 G4',
        strings: 'B3:8 | B3:8 | C4:8 | D4:8 | D4:8 | E4:8 | E4:4 D4:4 | D4:8',
      },
    },
    B: {
      chords: 'C | G/B | Am7 | G | C | G/B | A7 | D7',
      dynamics: 0.94,
      play: {
        harmonica:
          'E4:3 G4 C5:4 | B4:3 A4 G4:4 | A4:2 C5:2 B4 A4 E4:2 | D4:6 r:2 | E4:3 G4 C5:4 | D5:3 B4 G4:4 | A4:2 C#5:2 E4 G4 A4:2 | F#4:4 A4:4',
        violin:
          'r:8 | r:4 r G4 B4 D5 | r:8 | r:2 B4 A4 G4 A4 B4 D5 | r:8 | r:4 r D5 B4 G4 | r:8 | r:2 D5 C5 A4 F#4 D4:2',
        strings: 'G4:8 | G4:8 | E4:8 | G4:8 | G4:8 | G4:8 | G4:8 | F#4:8',
      },
    },
    A2: {
      chords: 'G | Em | C | D | G | Em | C D | G',
      dynamics: 1.05,
      play: {
        violin:
          'D4 G4 A4 B4 D5:2 B4:2 | G4:2 A4 G4 E4:4 | E4 G4 A4 C5 E5:2 C5:2 | A4:2 B4 A4 F#4:4 | D4 G4 A4 B4 D5:2 G5:2 | E5 D5 B4 G4 E4:4 | C5 B4 A4 G4 F#4:2 A4:2 | G4:6 r:2',
        harmonica:
          'B3 D4 E4 G4 B4:2 G4:2 | E4:2 E4 D4 B3:4 | C4 E4 G4 G4 C5:2 G4:2 | F#4:2 G4 F#4 D4:4 | B3 D4 E4 G4 B4:2 B4:2 | G4 G4 G4 E4 B3:4 | E4 D4 C4 E4 D4:2 F#4:2 | D4:6 r:2',
        strings: 'G4:8 | G4:8 | G4:8 | A4:8 | B4:8 | B4:8 | G4:4 A4:4 | G4:8',
      },
    },
    C: {
      chords: 'Em | D | C | G | Em | D | C | D',
      dynamics: 0.8,
      play: {
        violin:
          'E4:3 G4 B4:4 | A4:3 F#4 D4:4 | E4:2 G4:2 C5:4 | B4:6 r:2 | E5:3 D5 B4:4 | A4:3 B4 F#4:4 | G4:2 E4:2 C5:4 | A4:4 D5:4',
        strum: '',
        harmonica: 'r:32 | G3:8 | A3:8 | G3:8 | A3:8',
      },
      drums: { all: '', kick: 'x.......', sticks: '....o..o' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C', 'A2'],
};
