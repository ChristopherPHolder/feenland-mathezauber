import type { Score } from '../../core/audio/score';

/**
 * The glass workshop: evening light through coloured panes. A harp keeps turning, wet fingers go
 * round the rims of wine glasses, and an oboe takes its time over it all. No hurry, no drum kit:
 * only a soft frame drum, like a heartbeat, while the child is building.
 */
export const GLASS_MUSIC: Score = {
  bpm: 88,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 64,
  volume: 1.02,
  minor: true,
  parts: {
    oboe: { instrument: 'oboe', as: 'line', volume: 0.75, pan: -0.15, space: 0.5, legato: true },
    vibes: { instrument: 'vibes', as: 'line', volume: 0.75, pan: 0.25, space: 0.5 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '012321|013231',
      at: 59,
      volume: 0.66,
      pan: 0.3,
      space: 0.4,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R-----|R---5-',
      at: 28,
      volume: 0.55,
      space: 0.1,
    },
    glasses: {
      instrument: 'wineglass',
      as: 'line',
      volume: 0.2,
      pan: -0.4,
      space: 0.7,
      legato: true,
      attack: 0.5,
      mellow: 2400,
    },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.32,
      space: 0.6,
      legato: true,
      attack: 0.25,
      from: 1,
    },
    choir: {
      instrument: 'choir',
      as: 'pad',
      at: 62,
      volume: 0.17,
      space: 0.8,
      attack: 0.5,
      from: 2,
    },
  },
  drums: {
    heart: { drum: 'framedrum', pattern: 'x...o.', volume: 0.45, space: 0.4 },
    shaker: { drum: 'eggshaker', pattern: 'o.o.o.', volume: 0.25, pan: 0.4, space: 0.3 },
  },
  sections: {
    intro: { chords: 'Em7 | A', dynamics: 0.8 },
    A: {
      chords: 'Em7 | A | Em7 | A | Cmaj7 | G | D | D',
      play: {
        oboe: 'B4:4 A4:2 | C#5:4 A4:2 | B4:2 G4:2 F#4:2 | E4:6 | E4:2 G4:2 B4:2 | D5:4 B4:2 | A4:4 F#4:2 | A4:6',
        glasses: 'E5:12 | E5:12 | E5:6 | D5:6 | D5:12',
        strings: 'G3:6 | A3:6 | G3:6 | A3:6 | G3:6 | B3:6 | A3:12',
      },
    },
    B: {
      chords: 'G | D/F# | Em7 | Cmaj7 | G/B | Am7 | D7sus4 | D7',
      dynamics: 0.94,
      play: {
        vibes:
          'D5:3 B4 G4:2 | F#4:4 A4:2 | G4:3 A4 B4:2 | E5:6 | D5:3 B4 G4:2 | C5:4 E5:2 | G4:3 A4 C5:2 | A4:3 F#4:3',
        oboe: 'r:24 | r:4 D4:2 | E4:4 A4:2 | G4:6 | F#4:6',
        glasses: 'r:24 | D5:6 | E5:6 | D5:12',
        strings: 'B3:6 | A3:6 | B3:6 | B3:6 | D4:6 | C4:6 | C4:12',
      },
    },
    A2: {
      chords: 'Em7 | A | Em7 | A | Cmaj7 | G | D | D',
      dynamics: 1.05,
      play: {
        oboe: 'B4:4 A4:2 | C#5:4 A4:2 | B4:2 G4:2 F#4:2 | E4:6 | E4:2 G4:2 B4:2 | D5:4 B4:2 | A4:4 F#4:2 | A4:6',
        vibes:
          'r:2 G5:2 E5:2 | r:2 E5:2 C#5:2 | r:2 D5:2 B4:2 | r:2 A4:2 C#5:2 | r:2 B4:2 E5:2 | r:2 G5:2 D5:2 | r:2 D5:2 A4:2 | F#5:2 D5:2 A4:2',
        strings: 'E4:6 | E4:6 | D4:6 | C#4:6 | G4:6 | G4:6 | F#4:6 | D4:6',
        glasses: 'E5:12 | E5:12 | E5:6 | D5:6 | D5:12',
      },
    },
    C: {
      chords: 'Cmaj7 | Cmaj7 | Bm7 | Bm7 | Am7 | Am7 | Bsus4 | B7',
      dynamics: 0.8,
      play: {
        vibes: 'E5:6 | B4:4 G4:2 | D5:6 | A4:4 F#4:2 | C5:6 | G4:4 E4:2 | F#4:4 E4:2 | D#4:6',
        strings: 'G4:12 | F#4:12 | E4:12 | E4:6 | D#4:6',
        glasses: 'E5:12 | D5:12 | E5:12 | E5:6 | D#5:6',
      },
      drums: { shaker: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
