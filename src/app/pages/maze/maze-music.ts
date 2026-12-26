import type { Score } from '../../core/audio/score';

/**
 * The Wandering Library: an old reading room, long after closing time. Four string players have
 * stayed behind and play a waltz for the shelves, which dance to it when nobody looks. Somebody
 * tiptoes along on plucked strings, a guitar turns the pages, and a wall clock is not quite in step.
 */
export const MAZE_MUSIC: Score = {
  bpm: 116,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 67,
  volume: 1.35,
  minor: true,
  parts: {
    strings: { instrument: 'strings', as: 'line', volume: 0.62, pan: -0.14, space: 0.35, mellow: 2100, legato: true }, // prettier-ignore
    tiptoe: { instrument: 'pizzicato', as: 'line', volume: 0.8, pan: 0.26, space: 0.25 },
    guitar: { instrument: 'guitar', as: 'chords', pattern: '--o-o-|--o-x-', at: 57, strum: 0.016, volume: 0.42, pan: -0.3, space: 0.2 }, // prettier-ignore
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-----|5-----', at: 30, volume: 0.62 },
    chimes: { instrument: 'handchimes', as: 'line', volume: 0.2, pan: 0.42, space: 0.55, from: 1 },
    vibes: { instrument: 'vibes', as: 'arp', pattern: '0-1-2-|2-1-0-', at: 58, volume: 0.24, pan: 0.34, space: 0.4, from: 2 }, // prettier-ignore
  },
  drums: {
    clock: { drum: 'wood', pattern: 'o-----|---o--', volume: 0.1, pan: 0.4 },
    brush: { drum: 'eggshaker', pattern: '--x-o-', volume: 0.12, pan: -0.35 },
  },
  sections: {
    intro: {
      chords: 'Gm | D7',
      dynamics: 0.8,
      play: { tiptoe: 'G3 r D4 r Bb3 r | A3 r D4 r F#3 r' },
    },
    // The shelves dance.
    A: {
      chords: 'Gm | Cm | D7 | Gm | Eb | Cm | D7 | Gm',
      play: {
        strings:
          'D4:2 G4:2 A4:2 | Bb4:3 A4 G4:2 | F#4:2 A4:2 D4:2 | G4:5 r | G4:2 Bb4:2 C5:2 | C5:3 Bb4 G4:2 | A4:2 F#4:2 D4:2 | G4:5 r',
        tiptoe: 'r:6 | r:6 | r:6 | r:2 D4 r Bb3 r | r:6 | r:6 | r:6 | r:2 Bb3 r D4 r',
        chimes: 'r:6 | r:6 | r:6 | r:4 D5:2 | r:6 | r:6 | r:6 | r:4 G4:2',
      },
    },
    // Somebody tiptoes past.
    B: {
      chords: 'Bb | F | Gm | D7 | Bb | Eb | Cm D7 | Gm',
      dynamics: 0.88,
      play: {
        tiptoe:
          'Bb3 r D4 r F4 r | A3 r C4 r F4 r | G4 r D4 r Bb3 r | A3 r D4 r F#4 r | F4 r D4 r Bb3 r | G4 r Eb4 r Bb3 r | C4 r Eb4 F#4 r D4 | G4 r D4 r G3 r',
        strings: 'r:6 | r:6 | r:6 | r:6 | D4:4 F4:2 | G4:4 Bb4:2 | G4:3 F#4:3 | G4:5 r',
      },
    },
    // A door opens, and there is another hall behind it.
    C: {
      chords: 'Eb | Bb | Cm | Gm | Eb | F | D7 | Gm',
      dynamics: 1.06,
      play: {
        strings:
          'Bb4:4 G4:2 | F4:4 D4:2 | Eb4:2 G4:2 C5:2 | Bb4:5 r | G4:2 Bb4:2 Eb4:2 | A4:4 F4:2 | F#4:2 A4:2 C5:2 | Bb4:2 G4:3 r',
        tiptoe:
          'r:4 Bb3 r | r:4 Bb3 r | r:4 G3 r | r:2 D4 r G3 r | r:4 Bb3 r | r:4 A3 r | r:4 D4 r | r:2 D4 r G3 r',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B'],
};
