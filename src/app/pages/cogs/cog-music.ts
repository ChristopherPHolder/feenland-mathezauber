import type { Score } from '../../core/audio/score';

/**
 * The Music Box: the tune is a little wheel that goes round and round, played on a comb of metal
 * teeth. When it has been round once, a bassoon, the biggest cog of all, takes the same wheel and
 * turns it the other way, as neighbours do. Plucked strings and wood tick in between like teeth
 * into gaps; and when everybody dances, a harp and soft strings come in from the ballroom.
 */
export const COG_MUSIC: Score = {
  bpm: 96,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 67,
  parts: {
    comb: { instrument: 'thumbpiano', as: 'line', volume: 0.8, pan: -0.1, space: 0.4 },
    chime: { instrument: 'handchimes', as: 'arp', pattern: '0.......|....2...', at: 67, volume: 0.3, pan: 0.05, space: 0.6, mellow: 2200 }, // prettier-ignore
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.62, pan: 0.25, space: 0.25 },
    teeth: { instrument: 'pizzicato', as: 'chords', pattern: '..x...x.|..x.o.x.', at: 57, volume: 0.42, pan: -0.35, space: 0.2, strum: 0.01 }, // prettier-ignore
    bass: { instrument: 'bass', as: 'bass', pattern: 'R...5...|R.....5.', at: 33, volume: 0.62 },
    harp: { instrument: 'harp', as: 'arp', pattern: '01232123', at: 57, volume: 0.32, pan: 0.38, space: 0.4, mellow: 2400, from: 1 }, // prettier-ignore
    strings: { instrument: 'strings', as: 'pad', at: 57, volume: 0.2, pan: 0.1, space: 0.5, attack: 0.35, from: 2 }, // prettier-ignore
  },
  drums: {
    tick: { drum: 'wood', pattern: 'x.......|x.....o.', volume: 0.1, pan: -0.3 },
    tock: { drum: 'sidestick', pattern: '....x...|....x...', volume: 0.07, pan: 0.35 },
    egg: { drum: 'eggshaker', pattern: '..x...x.', volume: 0.12, from: 1 },
  },
  sections: {
    intro: {
      chords: 'G | D',
      dynamics: 0.8,
      play: { comb: 'G4 B4 D4 B4 G4 B4 D4:2 | F#4 A4 D4 A4 F#4:2 r:2' },
    },
    // Round and round.
    A: {
      chords: 'G | D | Em | Bm | C | G | Am D | G',
      play: {
        comb: 'G4 B4 D5 B4 G4 B4 D5:2 | F#4 A4 D5 A4 F#4:2 A4:2 | E4 G4 B4 G4 E4 G4 B4:2 | D4 F#4 B4 F#4 D4:4 | E4 G4 C5 G4 E4 G4 C5:2 | D4 G4 B4 G4 D4:2 G4:2 | E4 A4 C5 A4 D4 F#4 A4 C5 | B4:2 G4:4 r:2',
        bassoon:
          'r:8 | r:4 D3:2 F#3:2 | r:8 | r:4 B3 F#3 D3:2 | r:8 | r:4 G3:2 B3:2 | r:8 | r:2 D4 B3 G3:4',
      },
    },
    // The big cog turns it the other way.
    B: {
      chords: 'Em | Am | D | G | Em | Am | D | D',
      dynamics: 0.94,
      play: {
        bassoon:
          'B3 G3 E3 G3 B3 G3 E3:2 | C4 A3 E3 A3 C4 A3 E3:2 | D4 A3 F#3 A3 D4 A3 F#3:2 | B3 G3 D3 G3 B3:2 G3:2 | B3 G3 E3 G3 B3 G3 E3:2 | C4 A3 E3 A3 C4:2 E3:2 | D3 F#3 A3 C4 D4:2 A3:2 | F#3:4 r:4',
        comb: 'G4:4 B4:4 | A4:4 C5:4 | A4:4 F#4:4 | G4:6 r:2 | B4:4 G4:4 | C5:4 A4:4 | F#4:4 A4:4 | D5:2 C5:2 A4:2 F#4:2',
      },
    },
    // Everybody dances.
    C: {
      chords: 'C | G | Am | Em | C | G | D | G',
      dynamics: 1.06,
      play: {
        comb: 'E4:3 G4 C5:4 | D5:3 B4 G4:4 | A4:3 C5 E4:4 | B4:3 G4 E4:4 | E4:2 G4:2 C5:4 | B4:2 D5:2 B4:4 | A4:2 F#4:2 C5:2 A4:2 | G4:6 r:2',
        bassoon:
          'C4 G3 E3 G3 C4:2 G3:2 | B3 G3 D3 G3 B3:2 G3:2 | C4 A3 E3 A3 C4:2 A3:2 | B3 G3 E3 G3 B3:2 G3:2 | C4 G3 E3 G3 C4:2 E3:2 | D4 B3 G3 B3 D4:2 B3:2 | D3 F#3 A3 F#3 D3:2 F#3:2 | G3:2 B3:2 G3:2 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
