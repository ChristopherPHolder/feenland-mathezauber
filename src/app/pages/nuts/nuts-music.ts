import type { Score } from '../../core/audio/score';

/**
 * The Nut Machine: an old oak that has a clockwork inside. The marimba lets something roll down on the
 * left, and the thumb piano sends it on to the right, turn by turn like a switch that tips. A cello
 * hums along under the roots, a guitar walks through dry leaves, and wood clicks on wood all the time.
 */
export const NUTS_MUSIC: Score = {
  bpm: 114,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.14,
  tonic: 62,
  parts: {
    marimba: { instrument: 'marimba', as: 'line', volume: 1, pan: -0.4, space: 0.25 },
    thumbpiano: { instrument: 'thumbpiano', as: 'line', volume: 0.88, pan: 0.4, space: 0.25 },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0.2.3.2.|0.2.3.1.',
      at: 55,
      volume: 0.46,
      pan: 0.15,
      space: 0.2,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R...5...|R...5.a.',
      at: 38,
      volume: 0.9,
    },
    hum: {
      instrument: 'strings',
      as: 'line',
      volume: 0.3,
      pan: -0.1,
      space: 0.45,
      legato: true,
      from: 1,
    },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.56, pan: 0.1, space: 0.3, from: 1 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '0123.321|0123.4.2',
      at: 62,
      volume: 0.26,
      pan: 0.3,
      space: 0.4,
      from: 2,
    },
  },
  drums: {
    tick: { drum: 'wood', pattern: 'x...o...|x...o.g.', volume: 0.12, pan: -0.45, space: 0.2 },
    tock: { drum: 'sidestick', pattern: '..o...o.', volume: 0.1, pan: 0.45, space: 0.2, from: 1 },
    leaves: { drum: 'eggshaker', pattern: 'o.xoo.xo', volume: 0.13, from: 1 },
    trunk: { drum: 'cajonlow', pattern: 'x.......|x....o..', volume: 0.24, from: 1 },
    claps: { drum: 'handclap', pattern: '..x...x.', volume: 0.1, space: 0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'D | A',
      dynamics: 0.8,
      play: { marimba: 'D4 F#4 A4 F#4 D4:2 r:2 | r:8', thumbpiano: 'r:8 | C#4 E4 A4 E4 C#4:2 r:2' },
    },
    // One rolls down on the left, one on the right.
    A: {
      chords: 'D | D | G | D | Bm | Em | A | A | D | D | G | D | Em | A | D | D',
      play: {
        marimba:
          'D4 F#4 A4 F#4 D4:2 F#4:2 | A4:3 F#4 D4:4 | r:8 | r:8 | B3 D4 F#4 D4 B3:2 D4:2 | G4:3 E4 B3:4 | r:8 | r:8 | D4 F#4 A4 F#4 D4:2 F#4:2 | A4:3 B4 A4:4 | r:8 | r:8 | E4 G4 B4 G4 E4:2 G4:2 | r:8 | D4:4 A3:4 | D4:4 r:4',
        thumbpiano:
          'r:8 | r:8 | B3 D4 G4 D4 B3:2 D4:2 | F#4:3 D4 A3:4 | r:8 | r:8 | A3 C#4 E4 C#4 A3:2 C#4:2 | E4:3 C#4 A3:4 | r:8 | r:8 | B3 D4 G4 D4 B4:2 G4:2 | F#4:3 E4 D4:4 | r:8 | C#4 E4 A4 E4 C#4:2 E4:2 | r:2 F#4:2 r:2 A4:2 | F#4:4 r:4',
        bassoon:
          'r:8 | r:6 D3:2 | G2:4 B2:4 | D3:4 A2:4 | r:8 | r:6 E3:2 | A2:4 C#3:4 | A2:4 r:4 | r:8 | r:6 D3:2 | G2:4 B2:4 | D3:4 A2:4 | r:8 | A2:4 C#3:4 | D3:4 A2:4 | D3:4 r:4',
      },
    },
    // The tree hums, and the two of them only drop a nut now and then.
    B: {
      chords: 'G | D | Em | Bm | G | D | A | A',
      dynamics: 0.86,
      play: {
        hum: 'B3:4 D4:4 | F#4:6 E4:2 | E4:4 G4:4 | F#4:8 | G4:4 D4:4 | F#4:6 D4:2 | E4:4 C#4:4 | A3:8',
        marimba:
          'r:2 D4 G4 B4:4 | r:8 | r:2 E4 G4 B4:4 | r:8 | r:2 D4 G4 B4:4 | r:8 | r:2 E4 A4 C#5:4 | r:8',
        thumbpiano:
          'r:8 | r:2 A3 D4 F#4:4 | r:8 | r:2 B3 D4 F#4:4 | r:8 | r:2 A3 D4 F#4:4 | r:8 | r:2 C#4 E4 A4:4',
      },
    },
    // Both at once: what goes down on one side comes up on the other.
    C: {
      chords: 'Bm | Bm | G | G | D | D | A | A',
      play: {
        marimba:
          'F#4 D4 B3 D4 F#4:2 D4:2 | F#4:4 r:4 | G4 D4 B3 D4 G4:2 D4:2 | G4:4 r:4 | A4 F#4 D4 F#4 A4:2 F#4:2 | A4:4 r:4 | A4 E4 C#4 E4 A4:2 E4:2 | C#4:4 r:4',
        thumbpiano:
          'r:4 D4:2 F#4:2 | B3 D4 F#4 D4 B3:4 | r:4 D4:2 G4:2 | B3 D4 G4 D4 B3:4 | r:4 F#4:2 A4:2 | D4 F#4 A4 F#4 D4:4 | r:4 C#4:2 E4:2 | A3 C#4 E4 C#4 A3:4',
        hum: 'B3:8 | D4:8 | D4:8 | B3:8 | D4:8 | F#4:8 | E4:8 | C#4:8',
        bassoon:
          'B2:4 r:4 | B2:2 A2:2 F#2:4 | G2:4 r:4 | G2:2 A2:2 B2:4 | D3:4 r:4 | D3:2 C#3:2 B2:4 | A2:4 r:4 | A2:2 B2:2 C#3:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B'],
};
