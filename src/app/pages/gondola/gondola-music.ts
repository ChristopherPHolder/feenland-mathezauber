import type { Score } from '../../core/audio/score';

/**
 * The mountain gondola: a quiet Laendler on the way up. A guitar and a soft accordion sit in the
 * cabin, two horns call to each other across the valley, and at the top a violin gets the view.
 */
export const GONDOLA_MUSIC: Score = {
  bpm: 126,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 67,
  parts: {
    violin: { instrument: 'violin', as: 'line', volume: 0.75, pan: 0.2, space: 0.4, legato: true },
    accordion: {
      instrument: 'accordion',
      as: 'line',
      volume: 0.55,
      pan: -0.3,
      space: 0.25,
      mellow: 2400,
    },
    horn: { instrument: 'horn', as: 'line', volume: 0.75, pan: -0.45, space: 0.9 },
    echo: { instrument: 'horn', as: 'line', volume: 0.4, pan: 0.55, space: 1 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x-x-|..x-xo',
      at: 57,
      volume: 0.45,
      pan: 0.35,
      strum: 0.014,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-----|5-----', at: 31, volume: 0.68 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 59,
      volume: 0.13,
      attack: 0.3,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'x.o.o.', volume: 0.36, pan: 0.35 },
    skin: { drum: 'framesmall', pattern: 'x.....|x...o.', volume: 0.4, pan: -0.2, space: 0.2 },
    jingles: { drum: 'jingles', pattern: '..x.x.', volume: 0.17, pan: -0.4, from: 2 },
  },
  sections: {
    intro: {
      chords: 'G | G | C | D7',
      dynamics: 0.8,
      play: { horn: 'D4:2 G4:4 | r:6 | r:12', echo: 'r:6 | D4:2 G4:4 | r:12' },
    },
    A: {
      chords: 'G | G | C | G | D7 | D7 | G | G | G | G | C | Am | G/D | D7 | G | G',
      play: {
        violin:
          'B4:3 A4 G4:2 | D5:4 B4:2 | E5:3 D5 C5:2 | B4:4 r:2 | A4:3 B4 C5:2 | F#4:4 A4:2 | B4:3 A4 G4:2 | D4:4 r:2 | ' +
          'B4:3 A4 G4:2 | D5:4 G5:2 | E5:3 D5 C5:2 | A4:4 C5:2 | B4:3 D5 B4:2 | A4:3 F#4 A4:2 | G4:4 r:2 | r:6',
        accordion:
          'D4:6 | G4:6 | G4:6 | D4:4 G4:2 | F#4:6 | C4:6 | D4:6 | B3:4 r:2 | D4:6 | G4:6 | G4:6 | E4:6 | D4:6 | C4:6 | B3:6 | r:6',
        horn: 'r:90 | D4:2 G4:4',
        echo: 'r:42 | r:2 D4 G4 r:2 | r:48',
      },
    },
    B: {
      chords: 'Em | Bm | C | G | Am7 | G/B | C | D7',
      dynamics: 0.94,
      play: {
        accordion:
          'G4:3 F#4 E4:2 | D4:4 F#4:2 | E4:3 G4 C5:2 | B4:6 | C5:3 B4 A4:2 | D5:4 B4:2 | E4:3 G4 C5:2 | A4:3 F#4:3',
        violin:
          'r:6 | r:2 B4:2 D5:2 | r:6 | r:2 D5:2 G5:2 | r:6 | r:2 G4:2 D5:2 | r:6 | r:2 D5:2 C5:2',
        horn: 'E4:6 | D4:6 | C4:6 | D4:6 | C4:6 | D4:6 | E4:6 | D4:6',
        echo: '',
      },
    },
    C: {
      chords: 'C | G/B | Am | G | C | G/B | A7 | D7 | C | G/B | Am | Em | C | D | G | D7',
      dynamics: 1.05,
      play: {
        violin:
          'G4:2 C5:2 E5:2 | D5:6 | C5:3 B4 A4:2 | B4:6 | G4:2 C5:2 E5:2 | G5:4 D5:2 | C#5:3 E5 A4:2 | D5:6 | ' +
          'E5:2 G5:2 E5:2 | D5:4 B4:2 | C5:3 D5 E5:2 | B4:6 | C5:2 E5:2 G5:2 | F#5:4 A4:2 | B4:3 A4 G4:2 | F#4:4 r:2',
        horn: 'E4:6 | D4:6 | E4:6 | D4:6 | E4:6 | D4:6 | E4:6 | F#4:6 | E4:6 | D4:6 | E4:6 | G4:6 | E4:6 | D4:6 | D4:6 | C4:6',
        accordion:
          'C4:6 | B3:6 | C4:6 | D4:6 | C4:6 | G4:6 | G4:6 | A4:6 | G4:6 | G4:6 | A4:6 | G4:6 | G4:6 | A4:6 | D4:6 | A3:6',
        echo: '',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A'],
};
