import type { Score } from '../../core/audio/score';

/**
 * Agent Chameleon: somebody goes on tiptoe over the boards of an attic at midnight. The bass sneaks up
 * the stairs, a trumpet with a hat on whispers a question, plucked strings hide behind the boxes, and
 * the vibraphone is the moon in the window.
 */
export const AGENT_MUSIC: Score = {
  bpm: 121,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.3,
  tonic: 64,
  minor: true,
  volume: 1.32,
  parts: {
    trumpet: { instrument: 'trumpet', as: 'line', volume: 0.5, pan: -0.12, space: 0.4, mellow: 1500 }, // prettier-ignore
    tiptoe: { instrument: 'pizzicato', as: 'line', volume: 0.62, pan: 0.34, space: 0.25 },
    vibes: { instrument: 'vibes', as: 'line', volume: 0.5, pan: 0.2, space: 0.45, mellow: 1900 },
    walk: { instrument: 'bass', as: 'line', volume: 0.85, pan: -0.05, space: 0.12 },
    piano: { instrument: 'piano', as: 'chords', pattern: '---x----|-----x--', at: 57, volume: 0.2, pan: -0.35, space: 0.3, from: 1 }, // prettier-ignore
    strings: { instrument: 'strings', as: 'pad', at: 57, volume: 0.09, space: 0.55, attack: 0.4, from: 2 }, // prettier-ignore
  },
  drums: {
    boards: { drum: 'cajonlow', pattern: 'x---x---|x---x-o-', volume: 0.2 },
    clock: { drum: 'eggshaker', pattern: '--x---x-|--x--ox-', volume: 0.26, pan: 0.35 },
    snap: { drum: 'handclap', pattern: '--x---x-', volume: 0.1, pan: -0.25, space: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'Em | Em', dynamics: 0.8, play: { walk: 'E2:2 G2:2 A2:2 Bb2:2 | B2:2 Bb2:2 A2:2 G2:2' } }, // prettier-ignore
    // The question of the trumpet, and quick feet behind the boxes.
    A: {
      chords: 'Em | Em | Am | Em | C7 | B7 | Em | B7',
      play: {
        walk: 'E2:2 G2:2 A2:2 Bb2:2 | B2:2 Bb2:2 A2:2 G2:2 | A2:2 C3:2 D3:2 Eb3:2 | E3:2 D3:2 B2:2 G2:2 | C3:2 E3:2 G2:2 Bb2:2 | B2:2 A2:2 F#2:2 D#2:2 | E2:2 G2:2 A2:2 Bb2:2 | B2:2 F#2:2 B2:2 D#2:2',
        trumpet:
          'E4:3 G4 A4:2 Bb4:2 | B4:4 r:4 | A4:3 C5 B4:2 A4:2 | G4:4 r:4 | E4:3 G4 Bb4:2 G4:2 | A4:2 F#4:2 D#4:4 | E4:6 r:2 | r:8',
        tiptoe:
          'r:8 | r:4 G4 B4 G4:2 | r:8 | r:4 E4 G4 B3:2 | r:8 | r:8 | r:4 G4 F#4 E4:2 | F#4 A4 F#4 D#4 B3:4',
      },
    },
    // The moon looks in.
    B: {
      chords: 'C | G | Am | B7 | C | G | F#m7b5 | B7',
      dynamics: 0.9,
      play: {
        walk: 'C3:4 G2:4 | G2:4 D3:4 | A2:4 E3:4 | B2:4 F#2:4 | C3:4 G2:4 | G2:4 B2:4 | F#2:4 C3:4 | B2:2 A2:2 F#2:2 D#2:2',
        vibes:
          'E4:3 G4 C5:4 | B4:3 G4 D4:4 | C4:3 E4 A4:4 | F#4:4 D#4:4 | E4:3 G4 C5:4 | B4:3 A4 G4:4 | A4:3 C5 A4:4 | F#4:6 r:2',
        tiptoe:
          'r:4 r:2 E4:2 | r:4 r:2 D4:2 | r:4 r:2 C4:2 | r:4 B3 D#4 F#4:2 | r:8 | r:4 r:2 D4:2 | r:4 r:2 C4:2 | r:4 A4 F#4 D#4:2',
      },
    },
    // Caught! Both of them at once, round and round the attic.
    C: {
      chords: 'Em | A7 | Em | A7 | C7 | B7 | Em | Em',
      dynamics: 1.05,
      play: {
        walk: 'E2:2 B2:2 D3:2 B2:2 | A2:2 C#3:2 E3:2 C#3:2 | E2:2 B2:2 D3:2 B2:2 | A2:2 C#3:2 E3:2 G2:2 | C3:2 G2:2 Bb2:2 C3:2 | B2:2 A2:2 F#2:2 D#2:2 | E2:2 G2:2 B2:2 D3:2 | E3:2 D3:2 B2:2 G2:2',
        tiptoe:
          'E4 G4 B4 G4 E4 G4 B4:2 | E4 G4 A4 G4 E4 G4 A4:2 | E4 G4 B4 G4 E4 G4 B4:2 | A4 G4 E4 C#4 E4:4 | r:8 | r:8 | E4 G4 B4 G4 E4 B3 G3:2 | r:8',
        trumpet:
          'r:8 | r:4 C#4:2 E4:2 | r:8 | r:4 G4:2 E4:2 | Bb4:3 G4 E4:4 | A4:3 F#4 D#4:4 | E4:4 r:4 | r:2 G4:2 F#4:2 E4:2',
        vibes: 'r:8 | r:8 | r:8 | r:8 | E4:4 G4:4 | F#4:4 A4:4 | G4:8 | r:8',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
