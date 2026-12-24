import type { Score } from '../../core/audio/score';

/**
 * The pattern weaver: a loom made of rhythm. Thumb piano, marimba and guitar each have a short
 * thread of their own, and only together do they make the cloth. A flute draws the long line over
 * it; every eight bars somebody changes one thread, just like in the game.
 */
export const WEAVER_MUSIC: Score = {
  bpm: 96,
  stepsPerBar: 12,
  stepsPerBeat: 3,
  tonic: 62,
  volume: 1.13,
  parts: {
    flute: { instrument: 'flute', as: 'line', volume: 0.7, pan: 0.05, space: 0.5, legato: true },
    thumb: { instrument: 'thumbpiano', as: 'line', volume: 0.8, pan: -0.35, space: 0.2 },
    marimba: { instrument: 'marimba', as: 'line', volume: 0.75, pan: 0.35, space: 0.25 },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0..2.1..2.1.|0..2.1.3.2.1',
      at: 57,
      volume: 0.6,
      pan: 0.15,
      space: 0.1,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R-----R--5--|R-----5--a--',
      at: 33,
      volume: 0.66,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.12,
      attack: 0.3,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'x.ox.ox.ox.o', volume: 0.42, pan: 0.4 },
    log: {
      drum: 'logdrum',
      pattern: 'x.....x..x..|x..x..x.....',
      volume: 0.32,
      pan: -0.2,
      space: 0.15,
    },
    clap: { drum: 'congahigh', pattern: '...x.....x..|...x....ox..', volume: 0.32, pan: -0.4 },
    sticks: { drum: 'wood', pattern: 'x..x.x..x.x.', volume: 0.14, pan: 0.5, from: 2, tune: -3 },
  },
  sections: {
    intro: {
      chords: 'D | D',
      dynamics: 0.85,
      play: {
        thumb: 'D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4 | D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4',
      },
    },
    A: {
      chords: 'D | G | D | A | D | G | A | D',
      play: {
        thumb:
          'D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4 | D4 G4 B4 D5 B4 G4 D4 G4 B4 D5 B4 G4 | D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4 | E4 A4 B4 C#5 B4 A4 E4 A4 B4 C#5 B4 A4 | ' +
          'D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4 | D4 G4 B4 D5 B4 G4 D4 G4 B4 D5 B4 G4 | E4 A4 B4 C#5 B4 A4 E4 A4 B4 C#5 B4 A4 | D4 F#4 A4 B4 A4 F#4 D4:3 r:3',
        flute:
          'A4:9 B4:3 | D5:6 B4:3 G4:3 | A4:9 F#4:3 | E4:9 r:3 | A4:9 B4:3 | D5:6 E5:3 D5:3 | C#5:6 B4:3 A4:3 | A4:9 r:3',
      },
    },
    B: {
      chords: 'Bm | G | D/F# | A | Bm | G | Em7 | A7sus4',
      dynamics: 0.96,
      play: {
        marimba:
          'B4:2 F#4 D5:2 B4 F#4:2 D4 F#4:3 | G4:2 D4 B4:2 G4 D4:2 B3 D4:3 | A4:2 F#4 D5:2 A4 F#4:2 D4 A4:3 | C#5:2 A4 E5:2 C#5 A4:2 E4 A4:3 | ' +
          'B4:2 F#4 D5:2 B4 F#5:2 D5 B4:3 | G4:2 D4 B4:2 G4 D5:2 B4 G4:3 | G4:2 E4 B4:2 G4 D5:2 B4 G4:3 | A4:2 E4 D5:2 A4 E5:2 D5 A4:3',
        thumb:
          'D4:3 F#4:3 B4:6 | D4:3 G4:3 B4:6 | D4:3 F#4:3 A4:6 | E4:3 A4:3 C#5:6 | D4:3 F#4:3 B4:6 | D4:3 G4:3 B4:6 | D4:3 G4:3 B4:6 | D4:3 E4:3 A4:6',
      },
    },
    C: {
      chords: 'D | G | D | A | Bm | G | A | D',
      dynamics: 1.05,
      play: {
        flute:
          'F#5:6 E5:3 D5:3 | B4:9 D5:3 | A4:6 D5:3 F#5:3 | E5:9 r:3 | D5:6 C#5:3 B4:3 | D5:6 B4:3 G4:3 | A4:6 C#5:3 E5:3 | D5:9 r:3',
        thumb:
          'D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4 | D4 G4 B4 D5 B4 G4 D4 G4 B4 D5 B4 G4 | D4 F#4 A4 B4 A4 F#4 D4 F#4 A4 B4 A4 F#4 | E4 A4 B4 C#5 B4 A4 E4 A4 B4 C#5 B4 A4 | ' +
          'D4 F#4 B4 D5 B4 F#4 D4 F#4 B4 D5 B4 F#4 | D4 G4 B4 D5 B4 G4 D4 G4 B4 D5 B4 G4 | E4 A4 B4 C#5 B4 A4 E4 A4 B4 C#5 B4 A4 | D4 F#4 A4 B4 A4 F#4 D4:3 r:3',
        marimba:
          'r:3 A4 r D5 r:3 A4 r F#5 | r:3 B4 r D5 r:3 G4 r B4 | r:3 A4 r D5 r:3 A4 r F#5 | r:3 A4 r C#5 r:3 E5 r A4 | r:3 B4 r D5 r:3 B4 r F#5 | r:3 B4 r D5 r:3 G4 r B4 | r:3 A4 r C#5 r:3 E5 r A4 | F#4:3 A4:3 D5:6',
      },
    },
    D: {
      chords: 'G | D/F# | Em7 | D | G | D/F# | Em7 | A7sus4',
      dynamics: 0.8,
      play: {
        marimba:
          'B4:6 D5:6 | A4:9 r:3 | G4:6 B4:6 | F#4:9 r:3 | B4:6 G5:6 | F#5:9 r:3 | E5:6 D5:6 | E4:6 A4:6',
        guitar: '0-1-2-3-2-1-',
        thumb:
          'r:6 G4 B4 D5 B4:3 | r:6 F#4 A4 D5 A4:3 | r:6 E4 G4 B4 G4:3 | r:6 D4 F#4 A4 F#4:3 | r:6 G4 B4 D5 B4:3 | r:6 F#4 A4 D5 A4:3 | r:6 E4 G4 B4 D5:3 | r:6 A4 B4 D5 E5:3',
      },
      drums: { all: '', shaker: 'o.....o.....' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'D'],
};
