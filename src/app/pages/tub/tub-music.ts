import type { Score } from '../../core/audio/score';

/**
 * The Bathtub Harbour: a sailors' dance for very small sailors. A recorder skips along like a mouse
 * on stepping stones, a ukulele and a bass keep the deck in motion, and a trombone answers from the
 * bottom of the bath and slides down like something heavy. When everybody is safe in harbour, an
 * accordion joins in.
 */
export const TUB_MUSIC: Score = {
  bpm: 98,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.34,
  tonic: 62,
  parts: {
    recorder: { instrument: 'recorder', as: 'line', volume: 0.6, pan: -0.12, space: 0.3, mellow: 2400 }, // prettier-ignore
    trombone: { instrument: 'trombone', as: 'line', volume: 0.5, pan: 0.28, space: 0.3 },
    uke: { instrument: 'ukulele', as: 'chords', pattern: '..x...x.|..x.o.x.', at: 57, volume: 0.36, pan: -0.38, space: 0.2, strum: 0.014 }, // prettier-ignore
    bass: { instrument: 'bass', as: 'bass', pattern: 'R...5...|R...5.a.', at: 34, volume: 0.66 },
    vibes: { instrument: 'vibes', as: 'arp', pattern: '0...2...|1.......', at: 62, volume: 0.26, pan: 0.4, space: 0.6, mellow: 2200 }, // prettier-ignore
    accordion: { instrument: 'accordion', as: 'pad', at: 57, volume: 0.2, pan: 0.15, space: 0.35, attack: 0.12, from: 2 }, // prettier-ignore
  },
  drums: {
    deck: { drum: 'framedrum', pattern: 'x...x...|x...x.o.', volume: 0.2, space: 0.2 },
    spoons: { drum: 'wood', pattern: '..x...x.|..x..ox.', volume: 0.08, pan: 0.3, from: 1 },
    egg: { drum: 'eggshaker', pattern: 'x.x.x.x.', volume: 0.1, pan: -0.3, from: 1 },
  },
  sections: {
    intro: {
      chords: 'D | A',
      dynamics: 0.8,
      play: { recorder: 'D4:2 F#4:2 A4:4 | C#5:2 A4:2 E4:2 r:2' },
    },
    // From stone to stone.
    A: {
      chords: 'D | D | G | A | D | Bm | Em A | D',
      play: {
        recorder:
          'D4 F#4 A4 F#4 D4:2 A4:2 | F#4 D4 F#4 A4 D5:2 A4:2 | B4 G4 D4 G4 B4:2 G4:2 | C#5 A4 E4 A4 C#5:4 | D5 A4 F#4 A4 D4:2 F#4:2 | B4 F#4 D4 F#4 B4:2 D5:2 | E4 G4 B4 G4 A4 E4 C#5 E4 | D4:2 F#4 A4 D4:2 r:2',
        trombone:
          'r:8 | r:4 A3:2 F#3:2 | r:8 | r:4 E3:2 A3:2 | r:8 | r:4 F#3:2 B3:2 | r:8 | r:2 A3:2 F#3 E3 D3:2',
      },
    },
    // Something heavy goes down.
    B: {
      chords: 'G | D | A | D | G | Em | A | A',
      dynamics: 0.94,
      play: {
        trombone:
          'G3:3 B3 D4:4 | A3:3 F#3 D3:4 | C#4:2 A3:2 E3:4 | F#3:2 A3:2 D4:4 | B3:3 G3 D3:4 | G3:2 B3:2 E4:4 | E4:2 C#4:2 A3:4 | E3:2 A3:2 r:4',
        recorder:
          'r:4 B4 D5 B4:2 | r:4 A4 D5 A4:2 | r:4 E4 A4 C#5:2 | r:4 F#4 A4 D5:2 | r:4 B4 D5 B4:2 | r:4 G4 B4 G4:2 | r:4 A4 C#5 A4:2 | r:4 E4 F#4 G4 A4',
      },
    },
    // Everybody in harbour.
    C: {
      chords: 'Bm | G | D | A | Bm | G | A | D',
      dynamics: 1.05,
      play: {
        recorder:
          'D5:3 B4 F#4:4 | B4:3 D5 G4:4 | A4:3 F#4 D4:4 | E4:3 A4 C#5:4 | D5:3 B4 F#4:2 B4:2 | D5:2 B4:2 G4:4 | C#5:2 A4:2 E4:2 A4:2 | D4:6 r:2',
        trombone:
          'B3 F#3 D3 F#3 B3:2 F#3:2 | B3 G3 D3 G3 B3:2 G3:2 | A3 F#3 D3 F#3 A3:2 F#3:2 | C#4 A3 E3 A3 C#4:2 A3:2 | B3 F#3 D3 F#3 B3:2 F#3:2 | D4 B3 G3 B3 D4:2 B3:2 | A3 E3 C#4 A3 E3:2 A3:2 | D3:2 F#3:2 D3:2 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
