import type { Score } from '../../core/audio/score';

/**
 * Play together: the village band on sports day. The clarinet and the trombone pull the tune to
 * and fro like the two ends of the rope, the tuba and the accordion keep everybody in step, and
 * when it gets close a trumpet and a xylophone cheer both sides on.
 */
export const TUG_MUSIC: Score = {
  bpm: 118,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 67,
  volume: 1.05,
  parts: {
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.85, pan: -0.35, space: 0.3 },
    trombone: { instrument: 'trombone', as: 'line', volume: 0.7, pan: 0.35, space: 0.3 },
    accordion: {
      instrument: 'accordion',
      as: 'chords',
      pattern: '..x...x.|..x...xo',
      at: 62,
      volume: 0.32,
      pan: 0.15,
      space: 0.2,
      mellow: 2600,
    },
    tuba: { instrument: 'tuba', as: 'bass', pattern: 'R...5...|R...5.a.', at: 36, volume: 0.75 },
    xylophone: {
      instrument: 'xylophone',
      as: 'arp',
      pattern: '0.1.2.1.|0.2.1.2.',
      at: 74,
      volume: 0.22,
      pan: -0.5,
      space: 0.3,
      from: 1,
    },
    trumpet: { instrument: 'trumpet', as: 'line', volume: 0.42, pan: 0.05, space: 0.5, from: 2 },
  },
  drums: {
    drum: { drum: 'bassdrum', pattern: 'x...x...', volume: 0.5, space: 0.2 },
    snare: { drum: 'marchsnare', pattern: '..x...xg|..x.g.xx', volume: 0.3, pan: 0.2, space: 0.2 },
    clap: { drum: 'handclap', pattern: '..x...x.', volume: 0.2, pan: -0.3, space: 0.4, from: 2 },
  },
  sections: {
    intro: {
      chords: 'G | D7',
      dynamics: 0.9,
      play: { trombone: 'G3:2 D3:2 G3:2 B3:2 | A3:2 F#3:2 D3:2 r:2' },
    },
    A: {
      chords: 'G | G | D7 | G | C | G | D7 | G',
      play: {
        clarinet:
          'G4 A4 B4:2 D5:2 B4:2 | r:8 | A4 B4 C5:2 D5:2 A4:2 | r:8 | E4 G4 C5:2 E5:2 C5:2 | D5:2 B4:2 G4:4 | F#4 A4 C5:2 B4 A4 F#4:2 | G4:4 r:4',
        trombone:
          'r:8 | G3 A3 B3:2 D4:2 B3:2 | r:8 | B3 A3 G3:2 D3:2 G3:2 | C3:4 E3:4 | D3:4 G3:4 | A3:4 D3:4 | G3:2 D3:2 G3:2 r:2',
        trumpet: 'r:24 | r:4 D4 G4 B4:2 | G4:4 C5:4 | B4:4 D4:4 | r:8 | r:2 D4 D4 G4:2 r:2',
      },
    },
    B: {
      chords: 'Em | B7 | C | G | Am | Em | A7 | D7',
      dynamics: 0.94,
      play: {
        clarinet:
          'E5:3 D5 B4:4 | D#5:3 C#5 B4:4 | C5:2 E5:2 G5:2 E5:2 | D5:4 B4:2 r:2 | C5:3 B4 A4:4 | B4:3 A4 G4:4 | C#5:2 E5:2 G5:2 E5:2 | D5:6 r:2',
        trombone:
          'r:4 E3 G3 B3:2 | r:4 D#3 F#3 B3:2 | r:4 E3 G3 C4:2 | r:4 D3 G3 B3:2 | r:4 E3 A3 C4:2 | r:4 E3 G3 B3:2 | r:4 E3 A3 C#4:2 | D4:2 C4:2 A3:2 F#3:2',
        trumpet: 'r:48 | A4:4 G4:4 | F#4:4 r:4',
      },
    },
    A2: {
      chords: 'G | G | D7 | G | C | G/D | D7 | G',
      dynamics: 1.05,
      play: {
        clarinet:
          'B4 C5 D5:2 G5:2 D5:2 | r:4 B4 A4 G4:2 | A4 C5 D5:2 F#5:2 D5:2 | r:4 D5 B4 G4:2 | E5 D5 C5:2 E5:2 G5:2 | D5:2 B4:2 G4:2 B4:2 | A4 B4 C5:2 A4 G4 F#4:2 | G4:4 r:4',
        trombone:
          'G3:4 B3:4 | G3 A3 B3:2 D4:2 B3:2 | F#3:4 A3:4 | B3 A3 G3:2 D3:2 G3:2 | E3:4 C4:4 | B3:4 D3:4 | C4:4 D3:4 | G3:2 D3:2 G3:2 r:2',
        trumpet:
          'D4:4 G4:4 | r:8 | D4:4 A4:4 | r:8 | G4:4 C5:4 | B4:4 G4:4 | r:8 | r:2 D4 D4 G4:2 r:2',
      },
    },
    C: {
      chords: 'C | G/B | Am | D7 | C | G/B | A7 | D7',
      dynamics: 0.84,
      play: {
        trombone:
          'E3:3 G3 C4:4 | D4:3 B3 G3:4 | A3:3 C4 E4:4 | D4:4 A3:4 | E3:3 G3 C4:4 | D4:3 B3 G3:4 | A3:2 C#4:2 E4:4 | D4:6 r:2',
        clarinet:
          'r:4 G4 C5 E5:2 | r:4 G4 B4 D5:2 | r:4 A4 C5 E5:2 | r:4 A4 C5 F#5:2 | r:4 G4 C5 E5:2 | r:4 G4 B4 D5:2 | r:4 A4 C#5 E5:2 | D5 E5 F#5 E5 D5 C5 A4:2',
        accordion: 'x---o---',
      },
      drums: { snare: '......g.' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
