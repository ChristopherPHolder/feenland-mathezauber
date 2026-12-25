import type { Score } from '../../core/audio/score';

/**
 * The Pop-up Book: an old reading corner in the evening. The story is told in fives, because it always
 * takes a breath before the page is turned: an ocarina begins "once upon a time", a clarinet knows how
 * it goes on, and when the pictures jump up, both of them tell it together.
 */
export const POPUP_MUSIC: Score = {
  bpm: 116,
  stepsPerBar: 10,
  stepsPerBeat: 2,
  tonic: 58,
  minor: true,
  parts: {
    ocarina: {
      instrument: 'ocarina',
      as: 'line',
      volume: 0.75,
      pan: -0.15,
      space: 0.4,
      mellow: 2600,
    },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.7,
      pan: 0.2,
      space: 0.35,
      legato: true,
    },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '0.1.2.3.2.|0.2.3.2.1.',
      at: 53,
      volume: 0.5,
      pan: 0.35,
      space: 0.4,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R.....5...|R.....5.a.',
      at: 36,
      volume: 0.85,
      space: 0.2,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x.o...x.',
      at: 56,
      volume: 0.42,
      pan: -0.4,
      space: 0.25,
      strum: 0.018,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 58,
      volume: 0.18,
      space: 0.5,
      attack: 0.4,
      from: 2,
    },
  },
  drums: {
    page: { drum: 'framedrum', pattern: 'x.....o...', volume: 0.36, from: 1 },
    clock: { drum: 'wood', pattern: '..o...o.o.|..........', volume: 0.07, pan: 0.4, from: 1 },
    paper: { drum: 'eggshaker', pattern: 'o.x.o.x.x.', volume: 0.2, pan: -0.3, from: 2 },
  },
  sections: {
    intro: { chords: 'Bbm | F7', dynamics: 0.8 },
    // Once upon a time …
    A: {
      chords: 'Bbm | Gb | Ebm | F7 | Bbm | Db | F7 | Bbm',
      play: {
        ocarina:
          'F4:2 Bb4:2 Db5:2 C5:2 Bb4:2 | Bb4:4 Gb4:2 Db4:4 | Eb4:2 Gb4:2 Bb4:2 Ab4:2 Gb4:2 | A4:6 r:4 | F4:2 Bb4:2 Db5:2 C5:2 Bb4:2 | Ab4:4 F4:2 Db4:4 | Eb4:2 F4:2 A4:2 C5:2 A4:2 | Bb4:6 r:4',
        clarinet: 'r:10 | r:10 | r:10 | r:6 C4:2 Eb4:2 | Db4:6 r:4 | r:10 | r:10 | r:6 Db4:2 F4:2',
      },
    },
    // … there was somebody who knew how it goes on.
    B: {
      chords: 'Gb | Db | Ebm | Bbm | Gb | Ab7 | Db | F7',
      dynamics: 0.88,
      play: {
        clarinet:
          'Bb3:2 Db4:2 Gb4:4 F4:2 | F4:6 Ab4:4 | Gb4:2 F4:2 Eb4:2 Bb3:4 | Db4:6 r:4 | Bb3:2 Db4:2 Gb4:4 Ab4:2 | C5:4 Bb4:2 Ab4:4 | F4:6 Ab4:2 F4:2 | A4:4 G4:2 F4:4',
        ocarina: 'r:10 | r:10 | r:10 | r:6 F4:2 Bb4:2 | Db5:4 r:6 | r:10 | r:6 Db5:2 Ab4:2 | r:10',
      },
    },
    // And up they jump.
    C: {
      chords: 'Db | Gb | Db | Ab7 | Bbm | Ebm | F7 | Bbm',
      play: {
        ocarina:
          'Ab4:2 Db5:2 F5:2 Eb5:2 Db5:2 | Db5:4 Bb4:2 Gb4:4 | F4:2 Ab4:2 Db5:2 C5:2 Ab4:2 | C5:6 r:4 | Db5:2 C5:2 Bb4:2 F4:4 | Gb4:2 Bb4:2 Eb5:2 Db5:2 Bb4:2 | C5:4 A4:2 F4:4 | Bb4:6 r:4',
        clarinet:
          'F4:6 Ab4:4 | Gb4:6 Db4:4 | Ab4:6 F4:4 | Eb4:6 C4:4 | Db4:6 F4:4 | Eb4:6 Gb4:4 | F4:6 Eb4:4 | Db4:6 r:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
