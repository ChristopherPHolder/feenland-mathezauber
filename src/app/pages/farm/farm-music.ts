import type { Score } from '../../core/audio/score';

/**
 * The Growing Farm: a warm evening on the steps of the barn. Somebody picks an old guitar, the hens
 * peck along on plucked strings, a harmonica remembers another song, and behind the fence the cow
 * joins in on the tuba, a little late and very pleased.
 */
export const FARM_MUSIC: Score = {
  bpm: 94,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.24,
  tonic: 65,
  volume: 1.3,
  parts: {
    guitar: { instrument: 'guitar', as: 'line', volume: 0.95, pan: -0.12, space: 0.22 },
    harmonica: { instrument: 'harmonica', as: 'line', volume: 0.42, pan: 0.2, space: 0.35, mellow: 1900 }, // prettier-ignore
    pecks: { instrument: 'pizzicato', as: 'line', volume: 0.6, pan: 0.38, space: 0.25 },
    tuba: { instrument: 'tuba', as: 'line', volume: 0.6, pan: -0.3, space: 0.3 },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5---|R---5-a-', at: 30, volume: 0.62 },
    ukulele: { instrument: 'ukulele', as: 'chords', pattern: '--x---x-|--x--ox-', at: 62, strum: 0.014, volume: 0.24, pan: -0.42, from: 1 }, // prettier-ignore
    strings: { instrument: 'strings', as: 'pad', at: 60, volume: 0.09, space: 0.5, attack: 0.3, from: 2 }, // prettier-ignore
  },
  drums: {
    boots: { drum: 'cajonlow', pattern: 'x...x...', volume: 0.3 },
    straw: { drum: 'eggshaker', pattern: '..x...x.|..x..ox.', volume: 0.26, pan: 0.35 },
    clap: { drum: 'handclap', pattern: '..x...x.', volume: 0.13, pan: 0.2, space: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'F | C7', dynamics: 0.82, play: { guitar: 'F3 A3 C4 A3 F4:4 | G3 Bb3 C4 Bb3 G3:4' } }, // prettier-ignore
    // The old guitar.
    A: {
      chords: 'F | Bb | F | C7 | F | Bb | C7 | F',
      play: {
        guitar:
          'A3 C4 F4:2 A4:2 F4:2 | Bb4:3 A4 F4:2 D4:2 | C4:2 F4 G4 A4:2 F4:2 | G4:3 E4 C4:4 | A3 C4 F4:2 A4:2 C5:2 | Bb4:3 A4 F4:2 D4:2 | E4:2 G4:2 Bb4:2 G4:2 | F4:6 r:2',
        pecks:
          'r:8 | r:4 D4 F4 r:2 | r:8 | r:5 E4 G4 E4 | r:8 | r:4 D4 F4 r:2 | r:8 | r:2 A3 C4 F4 r:3',
      },
    },
    // The harmonica remembers.
    B: {
      chords: 'Dm | Bb | F | C7 | Dm | Gm | Bb C7 | F',
      dynamics: 0.9,
      play: {
        harmonica:
          'A4:4 F4:2 A4:2 | Bb4:4 F4:4 | A4:3 G4 F4:4 | E4:4 G4:4 | A4:4 F4:2 D4:2 | G4:3 A4 Bb4:4 | D4:2 F4:2 E4:2 G4:2 | F4:6 r:2',
        guitar:
          'r:8 | r:4 D4 F4 D4:2 | r:8 | r:4 C4 E4 G4:2 | r:8 | r:4 D4 G4 D4:2 | r:8 | r:4 C4 A3 F3:2',
      },
    },
    // The cow has a verse of its own, and the hens answer.
    C: {
      chords: 'Bb | F | Gm | C7 | Bb | F | Gm C7 | F',
      dynamics: 1.04,
      play: {
        tuba: 'Bb2:3 D3 F3:4 | A2:3 C3 F3:4 | G2:2 Bb2:2 D3:4 | C3:2 E3:2 G3:2 E3:2 | Bb2:3 D3 F3:4 | C3:2 A2:2 F2:4 | G2:2 Bb2:2 C3:2 E3:2 | F3:4 r:4',
        pecks:
          'r:4 D4 F4 Bb4:2 | r:4 C4 F4 A4:2 | r:4 D4 G4 Bb4:2 | r:4 E4 G4 Bb4:2 | r:4 D4 F4 Bb4:2 | r:4 C4 F4 A4:2 | r:4 E4 G4 C5:2 | r:2 A4:2 F4:2 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
