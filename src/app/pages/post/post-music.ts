import type { Score } from '../../core/audio/score';

/**
 * The dragon post: a jig with the wind behind it. The violin flies ahead, the guitar keeps the
 * wings beating, a clarinet reads the addresses, and a horn sounds when the village comes in sight.
 */
export const POST_MUSIC: Score = {
  bpm: 110,
  stepsPerBar: 6,
  stepsPerBeat: 3,
  tonic: 64,
  minor: false,
  parts: {
    violin: { instrument: 'violin', as: 'line', volume: 1.1, pan: 0.15, space: 0.3 },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.55, pan: -0.25, space: 0.3 },
    horn: { instrument: 'horn', as: 'line', volume: 0.65, pan: -0.4, space: 0.7 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'x.xo.x|x.xoxo',
      at: 57,
      volume: 0.42,
      pan: 0.4,
      strum: 0.01,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--5--|R--R-a', at: 28, volume: 0.7 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '012321',
      at: 64,
      volume: 0.36,
      pan: -0.45,
      space: 0.3,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.13,
      attack: 0.25,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    drum: { drum: 'framedrum', pattern: 'X.oo.x|X.oxoo', volume: 0.52, space: 0.15 },
    shaker: { drum: 'eggshaker', pattern: 'x.ox.o', volume: 0.36, pan: 0.4 },
    clap: { drum: 'framesmall', pattern: '...x..', volume: 0.36, pan: -0.3, from: 2 },
  },
  sections: {
    intro: { chords: 'E | E', dynamics: 0.85 },
    A: {
      chords: 'E | A | E | B | E | A | B | E | E | A | E | B | C#m | A | B | E',
      play: {
        violin:
          'B4 G#4 B4 E5:2 B4 | C#5 B4 A4 E4:3 | B4 G#4 B4 E5:2 G#5 | F#5:3 D#5 C#5 B4 | B4 G#4 B4 E5:2 B4 | C#5 E5 C#5 A4:3 | B4 A4 F#4 D#4 F#4 B4 | G#4:2 E4 E4:3 | ' +
          'B4 G#4 B4 E5:2 B4 | C#5 B4 A4 E4:3 | B4 G#4 B4 E5:2 G#5 | F#5:3 D#5 C#5 B4 | E5 D#5 C#5 G#4:2 C#5 | C#5 B4 A4 E5:2 C#5 | B4 A4 F#4 D#4 F#4 A4 | G#4:2 E4 E4:3',
        clarinet:
          'r:6 | r:3 A3 C#4 E4 | r:6 | r:3 F#4 D#4 B3 | r:6 | r:3 C#4 E4 A4 | F#4:3 D#4:3 | B3:6 | E4:3 G#4:3 | E4:6 | E4:3 G#4:3 | F#4:6 | E4:6 | E4:3 A4:3 | F#4:3 D#4:3 | B3:6',
        horn: 'r:90 | r:3 B3 E4:2',
      },
    },
    B: {
      chords: 'A | E/G# | F#m7 | B | A | E/G# | F#7 | B7',
      dynamics: 1.02,
      play: {
        horn: 'C#4:3 E4:3 | B3:6 | A3:3 C#4:3 | D#4:6 | E4:3 C#4:3 | E4:3 G#3:3 | F#3:3 A#3:3 | B3:6',
        clarinet:
          'r:6 | r:2 E4 G#4:2 B4 | r:6 | r:2 F#4 B4:2 D#5 | r:6 | r:2 E4 G#4:2 B4 | r:6 | r:2 D#4 F#4:2 A4',
        violin: 'E5:6 | E5:6 | C#5:6 | B4:6 | C#5:6 | B4:6 | A#4:6 | A4:3 F#4 A4 B4',
      },
    },
    C: {
      chords: 'C#m | G#m | A | E | F#m7 | C#m | A | B7sus4 B7',
      dynamics: 0.84,
      play: {
        clarinet:
          'E4:2 D#4 C#4:2 G#3 | B3:3 D#4:3 | C#4:2 E4 A4:2 G#4 | G#4:3 E4:3 | A4:2 G#4 F#4:2 E4 | G#4:3 E4:3 | C#4:2 E4 A4:2 C#5 | B4:3 A4:3',
        violin:
          'r:6 | r:3 D#5 B4 G#4 | r:6 | r:3 B4 G#4 E4 | r:6 | r:3 E5 C#5 G#4 | r:6 | E5:3 D#5:3',
        guitar: 'x--o--',
      },
      drums: { all: '', drum: 'x.....' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A', 'B'],
};
