import type { Score } from '../../core/audio/score';

/**
 * The wishing fair: a musette waltz at dusk. The accordion remembers something, the violin knows
 * what, and in the major part all the lights of the carousel go on.
 */
export const FAIR_MUSIC: Score = {
  bpm: 164,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 69,
  minor: true,
  parts: {
    accordion: {
      instrument: 'accordion',
      as: 'line',
      volume: 0.75,
      pan: -0.15,
      space: 0.3,
      mellow: 2600,
    },
    violin: {
      instrument: 'violin',
      as: 'line',
      volume: 0.65,
      pan: 0.25,
      space: 0.45,
      legato: true,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x.x.|..x.xo',
      at: 57,
      volume: 0.48,
      pan: 0.35,
      strum: 0.01,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-----|5-----', at: 33, volume: 0.72 },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.6, pan: -0.35, space: 0.4, from: 1 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.12,
      attack: 0.25,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    brush: { drum: 'eggshaker', pattern: 'o.x.x.', volume: 0.42, pan: 0.35 },
    skin: { drum: 'framesmall', pattern: 'x.....', volume: 0.38, pan: -0.2, space: 0.2 },
    jingles: { drum: 'jingles', pattern: '..x.x.|..x...', volume: 0.16, pan: -0.45, from: 2 },
  },
  sections: {
    intro: { chords: 'Am | E7 | Am | E7', dynamics: 0.8 },
    A: {
      chords: 'Am | Am | E7 | E7 | E7 | E7 | Am | Am | A7 | A7 | Dm | Dm | Am | E7 | Am | Am',
      play: {
        accordion:
          'E4:2 A4:2 C5:2 | B4 C5 B4 A4 E4:2 | D4:2 G#4:2 B4:2 | E4:6 | G#4:2 B4:2 D5:2 | C5 D5 C5 B4 G#4:2 | A4:2 C5:2 E5:2 | A4:4 r:2 | ' +
          'G4:2 C#5:2 E5:2 | D5 E5 D5 C#5 A4:2 | F4:2 A4:2 D5:2 | F5:4 D5:2 | E5:2 C5:2 A4:2 | G#4:2 B4:2 E4:2 | A4:6 | r:6',
        violin:
          'r:12 | r:6 | r:2 B4 G#4 E4 D4 | r:12 | r:6 | r:2 E5 C5 A4 E4 | r:12 | r:6 | r:2 A4 F4 D4 A4 | C5:6 | B4:6 | C5:4 A4:2 | E4:6',
        clarinet:
          'C4:6 | C4:6 | B3:6 | G#3:6 | D4:6 | D4:6 | C4:6 | E4:6 | E4:6 | G4:6 | F4:6 | A4:6 | E4:6 | D4:6 | C4:6 | r:6',
      },
    },
    B: {
      chords: 'A | A | E7 | E7 | Bm7 | E7 | A | A | A | A7 | D | Dm | A/E | E7 | A | E7',
      dynamics: 1.06,
      play: {
        violin:
          'C#5:4 E5:2 | A4:4 C#5:2 | B4:4 D5:2 | G#4:6 | F#4:2 B4:2 D5:2 | E5:4 D5:2 | C#5:6 | r:6 | ' +
          'C#5:4 E5:2 | G5:4 E5:2 | F#5:4 D5:2 | F5:4 D5:2 | E5:2 C#5:2 A4:2 | B4:2 G#4:2 E4:2 | A4:6 | r:6',
        accordion:
          'A4:6 | E4:6 | G#4:6 | E4:4 D4:2 | D4:6 | G#4:6 | A4:2 E4:2 C#4:2 | E4 F#4 A4 B4 C#5:2 | A4:6 | C#5:6 | A4:6 | A4:6 | C#4:6 | D4:6 | C#4:6 | E4 F#4 G#4 B4 D5:2',
        clarinet:
          'E4:6 | C#4:6 | D4:6 | B3:6 | F#4:6 | D4:6 | E4:6 | E4:6 | E4:6 | E4:6 | F#4:6 | F4:6 | E4:6 | G#4:6 | E4:6 | D4:6',
      },
    },
    C: {
      chords: 'F | F | C/E | C/E | Dm | Dm | E7 | E7',
      dynamics: 0.8,
      play: {
        clarinet: 'A4:4 C5:2 | F4:6 | G4:4 C5:2 | E4:6 | F4:4 A4:2 | D4:6 | E4:4 G#4:2 | B4:6',
        accordion:
          'r:6 | r:2 C5 A4 F4:2 | r:6 | r:2 G4 E4 C4:2 | r:6 | r:2 A4 F4 D4:2 | r:6 | r:2 E4 G#4 B4 D5',
        violin: 'C5:12 | G4:12 | A4:12 | G#4:12',
        guitar: '..x...',
      },
      drums: { all: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A', 'B'],
};
