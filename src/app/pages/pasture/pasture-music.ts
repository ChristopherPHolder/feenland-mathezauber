import type { Score } from '../../core/audio/score';

/**
 * The dragon meadows: a work day on the hill. The trombone is the big dragon who strolls along and
 * leans on every fence, the clarinet is the small one who runs ahead, and in the evening the
 * violin looks back over the finished meadow. The log drum knocks in the posts.
 */
export const PASTURE_MUSIC: Score = {
  bpm: 114,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.18,
  tonic: 62,
  volume: 1.2,
  parts: {
    trombone: { instrument: 'trombone', as: 'line', volume: 0.85, pan: 0.15, space: 0.3 },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.7, pan: -0.25, space: 0.3 },
    violin: {
      instrument: 'violin',
      as: 'line',
      volume: 0.6,
      pan: -0.1,
      space: 0.4,
      mellow: 3400,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x-..x-|..x-.ox-',
      at: 57,
      volume: 0.5,
      pan: 0.4,
      strum: 0.012,
    },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: 'x.ox.ox.',
      at: 66,
      volume: 0.26,
      pan: -0.45,
      strum: 0.012,
      from: 2,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5---|R---5-a-', at: 33, volume: 0.75 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 62,
      volume: 0.09,
      space: 0.5,
      attack: 0.3,
      from: 2,
    },
  },
  drums: {
    kick: { drum: 'cajonlow', pattern: 'x...x...', volume: 0.4 },
    shaker: { drum: 'eggshaker', pattern: 'o.xoo.xo', volume: 0.4, pan: 0.35 },
    posts: { drum: 'logdrum', pattern: '........|......xx', volume: 0.45, pan: -0.35, space: 0.3 },
    clap: { drum: 'handclap', pattern: '..x...x.', volume: 0.16, pan: 0.2, space: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'D | A7', dynamics: 0.85 },
    A: {
      chords: 'D | G | D | A7 | D | G | A7 | D',
      play: {
        trombone:
          'F#3:2 A3:2 D4:2 A3:2 | B3:3 A3 G3:4 | A3:2 F#3:2 D3:2 F#3:2 | E3:4 r:4 | F#3:2 A3:2 D4:2 F#4:2 | D4:3 C#4 B3:4 | A3:2 C#4:2 E4:2 C#4:2 | D4:6 r:2',
        clarinet:
          'r:8 | r:4 r B4 D5 B4 | r:8 | r:2 C#5 E5 C#5 A4 G4 E4 | r:8 | r:4 r B4 D5 G5 | r:8 | r:2 F#5 D5 A4:2 r:2',
      },
    },
    B: {
      chords: 'Bm | F#m | G | D | Em | A7 | D Bm | Em A7',
      dynamics: 0.95,
      play: {
        clarinet:
          'D5:2 B4 C#5 D5:2 F#5:2 | C#5:3 A4 F#4:4 | B4:2 G4 A4 B4:2 D5:2 | A4:6 r:2 | G4:2 B4:2 E5:2 D5 B4 | C#5:3 B4 A4:4 | F#4:2 A4:2 D5:2 B4:2 | G4:2 B4:2 C#5:2 E5:2',
        trombone:
          'B3:4 F#3:4 | A3:4 F#3:4 | G3:4 D3:4 | F#3:4 A3:4 | G3:4 B3:4 | E3:4 C#3:4 | D3:4 F#3:4 | E3:4 A3:4',
      },
    },
    A2: {
      chords: 'D | G | D | A7 | D | G | A7 | D',
      play: {
        violin:
          'F#4:2 A4:2 D5:2 A4:2 | B4:3 A4 G4:4 | A4:2 F#4:2 D4:2 F#4:2 | E4:4 r:4 | F#4:2 A4:2 D5:2 F#5:2 | D5:3 C#5 B4:4 | A4:2 C#5:2 E5:2 C#5:2 | D5:6 r:2',
        trombone:
          'D3:4 F#3:4 | G3:3 F#3 D3:4 | F#3:4 D3:4 | C#3:2 E3:2 A3:2 G3:2 | F#3:4 D3:4 | G3:3 A3 B3:4 | C#4:4 A3:4 | F#3:2 A3:2 D3:2 r:2',
        clarinet:
          'r:8 | r:8 | r:8 | r:4 C#5 E5 C#5 A4 | D4:4 A4:4 | B4:3 A4 G4:4 | E4:4 G4:4 | F#4:6 r:2',
      },
    },
    C: {
      chords: 'G | D/F# | Em7 | D | G | D | A7sus4 | A7',
      dynamics: 0.82,
      play: {
        violin:
          'D5:4 B4:4 | A4:4 F#4:4 | G4:2 B4:2 D5:4 | A4:6 r:2 | B4:2 D5:2 G5:4 | F#5:3 E5 D5:4 | E5:4 D5:4 | C#5:4 A4:4',
        clarinet:
          'r:8 | r:4 r D4 F#4 A4 | r:8 | r:2 F#4 A4 D5:4 | r:8 | r:4 r F#4 A4 F#4 | A4:4 G4:4 | E4:4 C#4:2 r:2',
        guitar: 'x---o---',
      },
      drums: { kick: 'x.......', shaker: 'o...o...', clap: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
