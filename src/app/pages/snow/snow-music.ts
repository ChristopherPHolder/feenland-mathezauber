import type { Score } from '../../core/audio/score';

/**
 * Snow Dogs: a sledge on its way through a white valley. Somebody on the back of it plays the
 * harmonica, a guitar keeps the paws in step, and sleigh bells ring on every trot. A bassoon grumbles
 * along like the biggest dog of the team, and once everything is found a xylophone skips on top.
 */
export const SNOW_MUSIC: Score = {
  bpm: 130,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.18,
  tonic: 64,
  parts: {
    harmonica: { instrument: 'harmonica', as: 'line', volume: 0.7, pan: -0.12, space: 0.3 },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0.2.1.2.|0.2.3.2.',
      at: 59,
      volume: 0.5,
      pan: 0.3,
      space: 0.2,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R...5...|R...5.a.', at: 40, volume: 0.75 },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.6, pan: 0.35, space: 0.3, from: 1 },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: '..x...x.|..x...xo',
      at: 62,
      volume: 0.34,
      pan: -0.4,
      strum: 0.02,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.13,
      attack: 0.5,
      space: 0.5,
      from: 1,
    },
    xylophone: {
      instrument: 'xylophone',
      as: 'arp',
      pattern: '3.2.3.4.|3.2.1.2.',
      at: 66,
      volume: 0.24,
      pan: 0.45,
      mellow: 2400,
      space: 0.3,
      from: 2,
    },
  },
  drums: {
    bells: { drum: 'sleighbells', pattern: 'x.o.x.o.', volume: 0.2, pan: -0.2, space: 0.3 },
    paws: { drum: 'framesmall', pattern: 'x.gox.g.|x.gox.go', volume: 0.26 },
    sledge: { drum: 'bassdrum', pattern: 'x.......|x...o...', volume: 0.3 },
    claps: { drum: 'handclap', pattern: '..x...x.', volume: 0.12, space: 0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'E | B',
      dynamics: 0.8,
      play: { harmonica: 'B3:2 E4:2 G#4:4 | F#4:2 D#4:2 B3:4' },
    },
    A: {
      chords: 'E | E | A | E | C#m | F#m | B | B',
      play: {
        harmonica:
          'B3 E4 E4 F#4 G#4:2 E4:2 | G#4 F#4 E4:2 B3:4 | C#4 E4 E4 F#4 A4:2 F#4:2 | G#4:4 r:4 | E4 G#4 G#4 A4 B4:2 G#4:2 | A4 G#4 F#4:2 C#4:4 | D#4:2 F#4:2 A4 G#4 F#4 D#4 | B3:6 r:2',
        bassoon:
          'r:8 | r:4 G#2 A2 B2:2 | r:8 | r:4 B2 G#2 E2:2 | r:8 | r:4 F#2 G#2 A2:2 | r:8 | r:2 B2 C#3 D#3 F#3 B2:2',
      },
    },
    B: {
      chords: 'A | E | B | C#m | A | E | F#m B | E',
      play: {
        harmonica:
          'A4:3 G#4 E4:4 | G#4:3 F#4 E4:4 | F#4:2 F#4 G#4 F#4:2 D#4:2 | E4:4 C#4:4 | A4:3 B4 C#5:4 | B4:3 G#4 E4:4 | F#4:2 A4:2 G#4 F#4 D#4:2 | E4:6 r:2',
        bassoon:
          'A2:2 C#3:2 E3:2 C#3:2 | B2:2 G#2:2 E2:4 | B2:2 D#3:2 F#3:2 D#3:2 | C#3:2 G#2:2 C#3:4 | A2:2 C#3:2 E3:2 C#3:2 | B2:2 G#2:2 E2:4 | F#2:2 A2:2 B2:4 | E2:6 r:2',
      },
    },
    C: {
      chords: 'C#m | G#m | A | E | C#m | G#m | F#m | B',
      dynamics: 0.84,
      play: {
        harmonica:
          'r:8 | r:2 B3:2 D#4:2 G#4:2 | A4:6 G#4 F#4 | G#4:8 | r:8 | r:2 B3:2 D#4:2 G#4:2 | A4:4 F#4:2 C#4:2 | D#4:4 F#4:4',
        bassoon:
          'C#3:3 D#3 E3:2 G#3:2 | D#3:6 r:2 | r:8 | r:4 E3:2 B2:2 | C#3:3 D#3 E3:2 G#3:2 | D#3:6 r:2 | r:8 | B2:6 r:2',
      },
      drums: { sledge: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B'],
};
