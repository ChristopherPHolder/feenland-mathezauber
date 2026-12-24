import type { Score } from '../../core/audio/score';

/**
 * The gem mine: a work song. A harmonica plays the blues over a slow shuffle, the marimba answers
 * like pickaxes on stone, and in the quiet part a horn calls from the far end of the tunnel.
 */
export const MINE_MUSIC: Score = {
  bpm: 98,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.33,
  tonic: 57,
  volume: 1.3,
  parts: {
    harmonica: {
      instrument: 'harmonica',
      as: 'line',
      volume: 0.8,
      pan: -0.15,
      space: 0.3,
      mellow: 2200,
    },
    marimba: { instrument: 'marimba', as: 'line', volume: 0.95, pan: 0.25, space: 0.25 },
    horn: { instrument: 'horn', as: 'line', volume: 0.75, pan: -0.35, space: 0.8 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'x-.ox-.o|x-.ox-oo',
      at: 55,
      volume: 0.36,
      pan: 0.4,
      strum: 0.012,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-R35-a-|R-3-5-a-', at: 33, volume: 0.62 },
    organ: {
      instrument: 'organ',
      as: 'pad',
      at: 57,
      volume: 0.13,
      attack: 0.2,
      space: 0.3,
      from: 2,
    },
  },
  drums: {
    kick: { drum: 'cajonlow', pattern: 'x...x..o', volume: 0.5 },
    stick: { drum: 'sidestick', pattern: '..x...x.', volume: 0.42, pan: -0.15, space: 0.2 },
    shaker: { drum: 'maracas', pattern: 'x.oox.oo', volume: 0.24, pan: 0.4 },
    hammer: {
      drum: 'hammer',
      pattern: '......x.|........',
      volume: 0.15,
      pan: -0.45,
      space: 0.7,
      from: 2,
      tune: -5,
    },
  },
  sections: {
    intro: {
      chords: 'A7 | A7',
      dynamics: 0.85,
      play: { marimba: 'r:4 A3:2 C4 C#4 | E4:2 A4 r r:4' },
    },
    A: {
      chords: 'A7 | D9 | A7 | A7 | D9 | D9 | A7 | F#7 | Bm7 | E7 | A7 F#7 | Bm7 E7',
      play: {
        harmonica:
          'E4 G4 A4:3 r:3 | r:2 C5 A4 F#4:2 D4:2 | E4 G4 A4:3 r:3 | r:2 C#5 A4 G4:2 E4:2 | F#4 A4 C5:3 r:3 | r:2 D5 C5 A4:2 F#4:2 | E4 G4 A4:4 r:2 | C#5:3 A4 E4:4 | B4:3 D5 A4:4 | G#4:3 B4 E4:4 | A4:3 G4 E4:4 | D4:2 E4 r:5',
        marimba:
          'r:5 E4 G4 E4 | r:8 | r:5 E4 G4 A4 | r:8 | r:5 D4 F#4 A4 | r:8 | r:6 E4 G4 | A#4:2 r:6 | r:6 F#4 A4 | r:8 | r:8 | r:3 B4 G#4 E4 D4 B3',
      },
    },
    B: {
      chords: 'D7 | A7 | D7 | A7 | D7 | C#7 F#7 | B7 | E7',
      dynamics: 0.95,
      play: {
        marimba:
          'A4:2 F#4 A4 C5:2 A4:2 | G4:2 E4 G4 A4:4 | A4:2 F#4 A4 D5:2 C5:2 | C#5:4 r:4 | A4:2 F#4 A4 C5:2 D5:2 | B4:2 G#4:2 A#4:2 C#5:2 | D#5:3 B4 A4:4 | G#4:2 B4 D5 E5:4',
        harmonica: 'r:8 | r:8 | r:8 | r:2 E4 G4 A4:4 | r:8 | r:8 | r:4 F#4:4 | E4:4 r:4',
      },
    },
    C: {
      chords: 'Fmaj7 | G | A | A | Fmaj7 | G | E7sus4 | E7',
      dynamics: 0.8,
      play: {
        horn: 'C4:4 A3:4 | D4:3 B3 G3:4 | C#4:4 E4:4 | A3:6 r:2 | C4:4 E4:4 | D4:4 B3:4 | A3:4 B3:4 | G#3:6 r:2',
        marimba:
          'r:8 | r:4 r B4 G4 D4 | r:8 | r:4 r E4 A4 C#5 | r:8 | r:4 r D4 G4 B4 | r:8 | r:4 G#4 B4 D5 E5',
        guitar: 'x---o---',
        bass: 'R---5---',
      },
      drums: { all: '', kick: 'x.......' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C'],
};
