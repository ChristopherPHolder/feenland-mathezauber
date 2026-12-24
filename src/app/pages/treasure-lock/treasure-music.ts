import type { Score } from '../../core/audio/score';

/**
 * The treasure lock: a very friendly heist. A double bass goes ahead on tiptoe, the vibraphone keeps
 * watch, and clarinet and trombone creep past in step and stop whenever a floorboard creaks.
 */
export const TREASURE_MUSIC: Score = {
  bpm: 116,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.33,
  tonic: 67,
  volume: 1.12,
  minor: true,
  parts: {
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.95, pan: -0.25, space: 0.3 },
    trombone: {
      instrument: 'trombone',
      as: 'line',
      volume: 0.6,
      pan: 0.25,
      space: 0.3,
      mellow: 1500,
    },
    vibes: {
      instrument: 'vibes',
      as: 'chords',
      pattern: '..x.....|..x..o..',
      at: 65,
      volume: 0.36,
      pan: 0.35,
      strum: 0.008,
      space: 0.35,
    },
    lead: { instrument: 'vibes', as: 'line', volume: 0.75, pan: 0.2, space: 0.35 },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-5-O-5-|R-3-5-a-', at: 31, volume: 0.75 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'o.x.o.x.',
      at: 55,
      volume: 0.25,
      pan: -0.4,
      strum: 0.008,
      from: 2,
    },
  },
  drums: {
    hat: { drum: 'hihat', pattern: '..x...x.', volume: 0.32, pan: 0.3 },
    stick: { drum: 'sidestick', pattern: '......x.', volume: 0.34, pan: -0.15, space: 0.3 },
    floor: {
      drum: 'wood',
      pattern: '........|.....o..',
      volume: 0.22,
      pan: 0.45,
      space: 0.4,
      tune: -8,
    },
    kick: { drum: 'cajonlow', pattern: 'x...o...', volume: 0.35, from: 2 },
  },
  sections: {
    intro: { chords: 'Gm6 | D7', dynamics: 0.85 },
    A: {
      chords: 'Gm6 | Gm6 | Cm7 | D7 | Gm6 | Ebmaj7 | Am7b5 D7 | Gm6',
      play: {
        clarinet:
          'r:2 D4 F#4 G4:2 r:2 | r Bb4 A4 G4 E4:2 D4:2 | r:2 Eb4 G4 Bb4:2 r:2 | r C5 A4 F#4 D4:2 r:2 | r:2 D4 F#4 G4:2 Bb4:2 | D5:3 Bb4 G4:4 | C5 A4 G4 Eb4 F#4:2 A4:2 | G4:4 r:4',
        trombone:
          'r:2 Bb3 D4 Bb3:2 r:2 | r G3 F#3 G3 Bb3:2 G3:2 | r:2 C4 Eb4 G3:2 r:2 | r A3 F#3 D4 C4:2 r:2 | r:2 Bb3 D4 Bb3:2 D4:2 | G3:3 G3 Bb3:4 | Eb4 C4 A3 G3 C4:2 F#3:2 | G3:4 r:4',
      },
    },
    B: {
      chords: 'Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | G7',
      dynamics: 0.95,
      play: {
        lead: 'G4:2 Bb4 C5 Eb5:2 D5 Bb4 | A4:3 C5 F4:4 | D5:2 C5 Bb4 A4:2 F4 D4 | G4:6 r:2 | C5:2 A4 C5 Eb5:2 C5 A4 | F#4:3 A4 D5:4 | Bb4:2 D5 Bb4 G4:2 E4:2 | F4:2 G4 B4 D5:2 r:2',
        clarinet: 'r:16 | r:8 | r:4 D4 Eb4 G4 Bb4 | r:16 | r:8 | r:4 D4:2 F4:2',
        vibes: '',
        trombone:
          'Eb4:4 G3:4 | Eb4:4 C4:4 | D4:4 A3:4 | D4:4 G3:4 | Eb4:4 C4:4 | C4:4 F#3:4 | G3:4 Bb3:4 | B3:6 r:2',
        guitar: 'o.x.o.x.',
      },
    },
    C: {
      chords: 'Gm6 | Gm6 | Ab7 | D7 | Gm6 | Gm6 | Ab7 | D7',
      dynamics: 0.8,
      play: {
        bass: 'G2 r r:2 D2 r r:2 | G2 r Bb2 r D3 r D2 r | Ab2 r r:2 Eb2 r r:2 | D2 r F#2 r A2 r D2 r | G2 r r:2 D2 r r:2 | G2 r Bb2 r D3 r G2 r | Ab2 r C3 r Eb3 r Ab2 r | D2:4 r:4',
        lead: 'r:4 r:2 D5 r | Bb4:2 r:6 | r:4 r:2 C5 r | A4:2 r:6 | r:4 r:2 G5 r | D5:2 r:6 | r:4 r:2 Gb5 r | r:8',
        clarinet:
          'r:8 | r:4 G3 Bb3 D4 r | r:8 | r:4 F#3 A3 C4 r | r:8 | r:4 G4 E4 D4 r | r:8 | r:4 r D4 F#4 A4',
        vibes: '',
        guitar: '',
      },
      drums: { hat: '', kick: '' },
    },
    A2: {
      chords: 'Gm6 | Gm6 | Cm7 | D7 | Gm6 | Ebmaj7 | Am7b5 D7 | Gm6',
      dynamics: 1.05,
      play: {
        clarinet:
          'r:2 D4 F#4 G4:2 r:2 | r Bb4 A4 G4 E4:2 D4:2 | r:2 Eb4 G4 Bb4:2 r:2 | r C5 A4 F#4 D4:2 r:2 | r:2 D4 F#4 G4:2 Bb4:2 | D5:3 Bb4 G4:4 | C5 A4 G4 Eb4 F#4:2 A4:2 | G4:4 r:4',
        trombone:
          'r:2 Bb3 D4 Bb3:2 r:2 | r G3 F#3 G3 Bb3:2 G3:2 | r:2 C4 Eb4 G3:2 r:2 | r A3 F#3 D4 C4:2 r:2 | r:2 Bb3 D4 Bb3:2 D4:2 | G3:3 G3 Bb3:4 | Eb4 C4 A3 G3 C4:2 F#3:2 | G3:4 r:4',
        lead: 'r:6 Bb4 D5 | G5:2 r:6 | r:6 G4 C5 | F#5:2 r:6 | r:6 D5 E5 | G5:2 r:2 D5:2 Bb4:2 | r:4 r A4 C5 F#5 | G5:2 D5 Bb4 G4:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A2'],
};
