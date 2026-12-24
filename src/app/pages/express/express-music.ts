import type { Score } from '../../core/audio/score';

/**
 * The Riddle Express: a small band in the dining car. The saxophone leans out of the window and
 * tells where it is going, plucked strings answer from the back, and the accordion takes over at
 * the halfway house. Shaker and brushes are the wheels: they only start once the train does. A
 * horn is the whistle, and has the long view from the bridge to itself.
 */
export const EXPRESS_MUSIC: Score = {
  bpm: 132,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.12,
  tonic: 62,
  volume: 1.2,
  parts: {
    sax: { instrument: 'sax', as: 'line', volume: 0.95, pan: -0.12, space: 0.25 },
    pizz: { instrument: 'pizzicato', as: 'line', volume: 0.8, pan: 0.3, space: 0.3 },
    accordion: { instrument: 'accordion', as: 'line', volume: 0.7, pan: 0.18, space: 0.3 },
    horn: { instrument: 'horn', as: 'line', volume: 0.7, pan: -0.3, space: 0.5, legato: true },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.45,
      pan: -0.35,
      space: 0.5,
      from: 2,
      legato: true,
      attack: 0.12,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x-..x-|..x-.ox-',
      at: 57,
      volume: 0.4,
      pan: 0.38,
      strum: 0.012,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R---5---|R---5-a-',
      at: 33,
      volume: 0.62,
    },
  },
  drums: {
    wheels: { drum: 'eggshaker', pattern: 'x.oox.oo', volume: 0.36, pan: 0.4 },
    brushes: { drum: 'snaredrum', pattern: 'g.ggo.gg', volume: 0.16, pan: -0.2, space: 0.2 },
    pistons: { drum: 'cajonlow', pattern: 'x...x...|x...x..g', volume: 0.42 },
    block: { drum: 'wood', pattern: '..x...x.|..x..ox.', volume: 0.2, pan: -0.35, from: 2 },
  },
  sections: {
    intro: {
      chords: 'D | A7 | D | A7',
      dynamics: 0.85,
      play: {
        horn: 'r:2 F#3 A3 D4:4 | r:8 | r:2 F#3 A3 D4:4 | r:8',
        pizz: 'r:8 | r A3 C#4 E4 G4:2 E4:2 | r:8 | A3:2 C#4:2 E4:2 r:2',
      },
    },
    A: {
      chords: 'D | D | G | D | Bm | Em | A7 | D',
      play: {
        sax:
          'F#4 F#4 A4 A4 B4:2 A4:2 | F#4:2 E4:2 D4:4 | G4 G4 B4 B4 D5:2 B4:2 | A4:6 r:2 | ' +
          'B4 B4 D5 D5 C#5:2 B4:2 | G4:2 B4:2 E4:4 | E4 F#4 G4 A4 C#5:2 B4 A4 | D4:4 r:4',
        pizz:
          'r:8 | r:4 r A3 D4 F#4 | r:8 | r:4 r A3 D4 F#4 | ' +
          'r:8 | r:4 r G3 B3 E4 | r:8 | r:4 A3 D4 F#4:2',
        strings: 'A3:8 | A3:8 | B3:8 | A3:8 | F#3:8 | G3:8 | G3:8 | F#3:8',
      },
    },
    A2: {
      chords: 'D | D | G | D | Bm | Em | A7 | D',
      play: {
        sax:
          'F#4 F#4 A4 A4 D5:2 A4:2 | B4:2 A4:2 F#4:4 | G4 G4 B4 B4 D5:2 B4:2 | A4:3 F#4 D4:4 | ' +
          'B4 B4 D5 D5 C#5:2 B4:2 | E5:2 D5 B4 G4:4 | E4 G4 A4 C#5 E5:2 C#5:2 | D5:4 r:4',
        accordion:
          'D4:4 F#4:4 | r:8 | B3:4 G4:4 | r:4 A3:4 | D4:4 F#4:4 | r:8 | C#4:4 G4:4 | F#4:6 r:2',
        pizz: 'r:8 | r:4 r A3 D4 F#4 | r:8 | r:8 | r:8 | r:4 r B3 E4 G4 | r:8 | r:4 A3 D4 F#4:2',
        strings: 'A3:8 | A3:8 | B3:8 | A3:8 | F#3:8 | G3:8 | G3:8 | A3:8',
      },
    },
    B: {
      chords: 'G | D/F# | Em | A7 | G | D/F# | E7 | A7',
      dynamics: 0.94,
      play: {
        accordion:
          'B3:2 D4:2 G4:4 | A4:3 F#4 D4:4 | G4 F#4 G4 A4 B4:4 | A4:2 E4:2 C#4:4 | ' +
          'B3:2 D4:2 G4:2 B4:2 | A4:3 F#4 D4:4 | E4 F#4 G#4 B4 D5:2 B4:2 | C#5:2 A4:2 E4:2 r:2',
        sax: 'r:8 | r:5 A3 D4 F#4 | r:8 | r:5 C#4 E4 A4 | r:8 | r:5 A3 D4 F#4 | r:8 | r:8',
        pizz: 'D3 r G3 r B3 r G3 r | r:8 | E3 r G3 r B3 r G3 r | r:8 | D3 r G3 r B3 r G3 r | r:8 | E3 r G#3 r B3 r G#3 r | r:8',
        strings: 'D4:8 | D4:8 | B3:8 | C#4:8 | D4:8 | D4:8 | B3:8 | A3:8',
      },
    },
    C: {
      chords: 'Bm | G | D | A | Bm | G | Em7 A7 | A7',
      dynamics: 0.84,
      play: {
        horn:
          'F#4:3 E4 D4:4 | B3:3 D4 G4:4 | F#4:4 A3:4 | E4:6 r:2 | ' +
          'F#4:3 E4 D4:4 | D4:3 B3 G3:4 | G3:2 B3:2 C#4:2 E4:2 | E4:6 r:2',
        pizz:
          'r:2 F#3 B3 r:4 | r:2 G3 B3 r:4 | r:2 F#3 A3 r:4 | r:2 E3 A3 C#4 E4 A4:2 | ' +
          'r:2 F#3 B3 r:4 | r:2 G3 B3 r:4 | r:8 | r:2 G3 A3 C#4 E4 G4:2',
        strings: 'B3:8 | B3:8 | A3:8 | A3:8 | B3:8 | B3:8 | B3:4 A3:4 | A3:8',
        guitar: 'x---o---',
      },
      drums: { block: '', brushes: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'A2', 'B', 'A2', 'C'],
};
