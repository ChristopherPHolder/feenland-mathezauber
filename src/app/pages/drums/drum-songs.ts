import { parseChord, parseMelody, type Chord } from '../../core/audio/notes';

/** Steps per bar: the songs move in eighth notes, four beats a bar. */
export const STEPS = 8;
/** Bars in a song before it comes round again. */
export const SONG_BARS = 8;

/** Keys the levels cycle through, as midi root notes. */
const KEYS = [60, 62, 65, 55, 64, 57] as const;

interface WrittenSong {
  /** One chord a bar. */
  readonly chords: string;
  readonly tune: string;
  /** The low drum: `x` on the first beat, the rest is what gives a song its walk. */
  readonly low: string;
}

/**
 * One song for every level, written in C and moved to the level's key. Each has its own idea in the
 * first bar, answers it, and is home on the root in the last bar. The tune lands on a note of the
 * chord on the first and third beat, so it holds together when only the drums and the flute play.
 */
const SONGS: readonly WrittenSong[] = [
  // 1: a walk in the wood
  {
    chords: 'C F C G C F G C',
    tune: 'E4:2 G4:2 G4 A4 G4:2 | F4:2 A4:2 C5:4 | E4:2 G4:2 G4 E4 C4:2 | D4:4 G4:2 r:2 | E4:2 G4:2 G4 A4 G4:2 | F4:2 A4:2 C5:2 A4:2 | B4:2 A4 G4 D4:2 G4:2 | C4:6 r:2',
    low: 'x...x...',
  },
  // 2: marching over roots
  {
    chords: 'C Am F G C F G C',
    tune: 'C4 E4 G4 C5 G4:2 E4:2 | A4:2 C5 A4 E4:4 | F4 G4 A4 C5 A4:2 F4:2 | G4:6 r:2 | C4 E4 G4 C5 G4:2 E4:2 | F4:2 A4:2 C5:2 A4:2 | G4 A4 B4 D5 B4:2 G4:2 | C5:6 r:2',
    low: 'x..xx...',
  },
  // 3: the snail's lullaby
  {
    chords: 'F C G Am F C G C',
    tune: 'A4:3 G4 F4:4 | E4:3 F4 G4:4 | D4:2 G4:2 B4:2 D5:2 | C5:4 A4:4 | A4:3 G4 F4:2 A4:2 | G4:3 E4 C4:4 | D4 E4 F4 G4 B4:2 D4:2 | C4:6 r:2',
    low: 'x...x...',
  },
  // 4: three hops and a landing
  {
    chords: 'C G Am F C G F C',
    tune: 'G4:3 C5:3 E5:2 | D5:3 B4:3 G4:2 | A4:3 C5:3 E5:2 | C5:4 A4:4 | G4:3 C5:3 E5:2 | D5:2 B4:2 G4:2 B4:2 | A4:2 C5:2 F5:2 E5 D5 | C5:6 r:2',
    low: 'x..x..x.',
  },
  // 5: dusk between the ferns
  {
    chords: 'Am F C G Am F G C',
    tune: 'A4:2 A4 B4 C5:2 B4 A4 | F4:2 A4:2 C5:4 | G4:2 E4 F4 G4:2 C5:2 | B4:4 r:4 | A4:2 A4 B4 C5:2 B4 A4 | F4:2 A4:2 C5:2 A4:2 | G4:2 B4:2 D5:2 B4:2 | C5:6 r:2',
    low: 'x..xx...',
  },
  // 6: somebody calls, somebody answers
  {
    chords: 'C C F C Dm G C C',
    tune: 'C5:2 r C5 E5:2 r:2 | G4:2 r G4 C5:2 r:2 | A4 C5 F5:2 C5 D5 C5:2 | E5:4 C5:4 | D5:2 F5:2 A4:4 | B4:2 D5:2 G4:4 | C5 D5 E5 D5 C5:2 G4:2 | C5:6 r:2',
    low: 'x...x..x',
  },
  // 7: moonlight on the caps
  {
    chords: 'C Em F G C Em F C',
    tune: 'E4:4 G4:4 | B4:4 G4:4 | A4:2 G4 F4 A4:2 C5:2 | B4:4 G4:4 | E4:2 G4:2 C5:4 | B4:2 G4:2 E4:4 | F4:2 A4:2 C5 A4 G4 F4 | E4:3 D4 C4:4',
    low: 'x...x...',
  },
  // 8: everybody run
  {
    chords: 'C F C G C F G C',
    tune: 'C5 B4 C5 G4 E4:2 G4:2 | A4 G4 A4 F4 C4:2 F4:2 | G4 F4 E4 F4 G4:2 C5:2 | B4:2 A4 B4 G4:4 | C5 B4 C5 G4 E4:2 G4:2 | A4 B4 C5 D5 C5:2 A4:2 | G4 A4 B4 C5 D5:2 B4:2 | C5:6 r:2',
    low: 'x..xx.x.',
  },
  // 9: the squirrel looks for a nut
  {
    chords: 'C Am Dm G C Am G C',
    tune: 'G4:2 E4:2 r E4 G4:2 | A4:2 E4:2 r E4 A4:2 | F4 A4 D5:2 A4 G4 F4:2 | G4:4 B4:4 | G4:2 E4:2 r E4 G4:2 | A4:2 C5:2 E5:2 C5:2 | B4:2 D5:2 G4:2 B4:2 | C5:6 r:2',
    low: 'x..xx...',
  },
  // 10: over the hill
  {
    chords: 'F G C Am F C G C',
    tune: 'A4:3 C5 F5:4 | G4:3 B4 D5:4 | E5:2 D5 C5 G4:4 | A4:2 C5:2 E5:4 | F5:2 E5 D5 C5:2 A4:2 | E5:2 C5:2 G4:2 C5:2 | D5:2 B4 C5 D5:2 B4:2 | C5:6 r:2',
    low: 'x..x..x.',
  },
  // 11: tiptoe, then a jump
  {
    chords: 'C F C F Am Dm G C',
    tune: 'E4 G4 r G4 C5:2 G4:2 | F4 A4 r A4 C5:2 A4:2 | E4 G4 r G4 C5:2 E5:2 | C5 D5 C5 A4 F4:4 | C5:2 B4 A4 E4:4 | D4:2 F4:2 A4:4 | G4 A4 B4 C5 D5:2 B4:2 | C5:6 r:2',
    low: 'x...x..x',
  },
  // 12: the whole wood sings
  {
    chords: 'C G Am Em F C G C',
    tune: 'E5:4 C5:4 | D5:4 B4:4 | C5:4 A4:4 | B4:4 G4:4 | A4 B4 C5:2 A4:2 F4:2 | G4 A4 C5:2 E5:2 C5:2 | D5 E5 D5 C5 B4:2 D5:2 | C5:6 r:2',
    low: 'x..xx.x.',
  },
];

export interface DrumNote {
  readonly midi: number;
  readonly steps: number;
}

export interface DrumSong {
  readonly root: number;
  readonly chords: readonly Chord[];
  /** The tune's notes by the step they start on, counted over the whole song. */
  readonly tune: ReadonlyMap<number, DrumNote>;
  readonly low: string;
}

/** The song of a level (1–12). */
export function drumSong(level: number): DrumSong {
  const index = Math.max(0, Math.floor(level) - 1);
  const song = SONGS[index % SONGS.length];
  const root = KEYS[index % KEYS.length];
  const shift = root - 60;
  return {
    root,
    chords: song.chords.split(' ').map((symbol) => {
      const chord = parseChord(symbol);
      return { ...chord, root: (chord.root + shift + 12) % 12 };
    }),
    tune: new Map(
      parseMelody(song.tune).flatMap(({ midi, step, steps }) =>
        midi === null ? [] : [[step, { midi: midi + shift, steps }] as const],
      ),
    ),
    low: song.low,
  };
}
