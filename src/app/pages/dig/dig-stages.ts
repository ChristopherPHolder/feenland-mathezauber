import { type Random, shuffle } from '../../core/random';
import { digLevels } from './dig-cards';
import {
  type Clue,
  clueAt,
  type Clues,
  type Line,
  linesOf,
  readingOf,
  solveByLines,
  squaresOf,
} from './dig-lines';
import { cluesOf, type Picture, type PictureId, pictureOf, toneCluesOf } from './dig-pictures';

export interface DigStage {
  readonly stage: number;
  /** The mosaic of this level: it comes last, and hangs in the museum afterwards. */
  readonly star: PictureId;
  /** What may come before it, and how many of them do. */
  readonly others: readonly PictureId[];
  readonly before: number;
  /** So many numbers the wind has worn away. */
  readonly lost: number;
  /** What is special about the walls of this level. */
  readonly kind: WallKind;
  /** So many numbers are round ones, at most. */
  readonly round: number;
  /** So many stones lie free from the start. */
  readonly found: number;
  /** What the film is about. */
  readonly film: DigFilm;
}
/** Numbers in two colours, or the same picture on the left and on the right. */
export type WallKind = 'plain' | 'tones' | 'mirror';
export type DigFilm = 'one' | 'sure' | 'two' | 'tones' | 'lost' | 'found' | 'round' | 'mirror';
export interface DigTask {
  readonly picture: Picture;
  readonly clues: Clues;
  /** The squares whose stone lies free from the start. */
  readonly found: readonly number[];
}
interface Rules {
  readonly before?: number;
  readonly lost?: number;
  readonly kind?: WallKind;
  readonly round?: number;
  readonly found?: number;
}

const level = (
  film: DigFilm,
  star: PictureId,
  others: readonly PictureId[],
  { before = 2, lost = 0, kind = 'plain', round = 0, found = 0 }: Rules = {},
) => ({ film, star, others, before, lost, kind, round, found });

/** What happens in every level, by the number of its id; `dig-cards.ts` says where it stands. */
const RULES = [
  // One number in every line.
  level('one', 'mushroom', ['boot', 'hat', 'hut', 'goblet', 'boat']),
  level('one', 'house', ['tree', 'apple', 'rocket', 'shirt', 'bell']),
  level('one', 'sail', ['ice', 'carrot', 'cup', 'gem', 'chick']),
  // Which squares are certain, wherever the stones begin?
  level('sure', 'drop', ['balloon', 'pear', 'strawberry']),
  level('sure', 'banana', ['acorn', 'bottle'], { before: 1 }),
  // Two and three numbers in a line.
  level('two', 'cat', ['heart', 'frog', 'butterfly', 'crown']),
  level('two', 'umbrella', ['car', 'cactus']),
  level('two', 'crab', ['anchor', 'tulip', 'sun'], { before: 1 }),
  // Big walls.
  level('two', 'elephant', ['ship', 'owl'], { before: 1 }),
  level('two', 'palm', ['whale', 'duck'], { before: 1 }),
  level('two', 'castle', ['moth', 'penguin', 'tomcat'], { before: 1 }),
  // The wind has worn away some of the numbers.
  level('lost', 'fish', ['dog', 'turtle'], { before: 1, lost: 2 }),
  level('lost', 'spaceship', ['parasol'], { before: 1, lost: 3 }),
  level('lost', 'meerkat', ['camel', 'dino', 'snail', 'pyramid'], { before: 1, lost: 4 }),
  // Numbers in two colours: two colours need no gap between them.
  level('tones', 'melon', ['flag', 'candle', 'gift'], { kind: 'tones' }),
  level('tones', 'orca', ['lighthouse', 'snowman', 'panda'], { before: 1, kind: 'tones' }),
  // A round number counts all the stones of its line, wherever they lie.
  level('round', 'octopus', ['ghost', 'bat'], { before: 1, round: 5 }),
  // Hardly any numbers are left, but a few stones lie free.
  level('found', 'amphora', ['scarab', 'snake'], { before: 1, lost: 5, found: 4 }),
  // Both halves are the same, and only one of them still has its numbers.
  level('mirror', 'mask', ['spider', 'dragonfly'], { before: 1, lost: 2, kind: 'mirror' }),
  // Everything the old masters knew.
  level('round', 'falcon', ['scorpion', 'flamingo'], { before: 1, lost: 3, round: 4, found: 3 }),
];
/** The levels in the order of the strip. */
export const digStages: readonly DigStage[] = digLevels.map(({ id }) => {
  const stage = Number(id.split('-')[1]);
  return { stage, ...RULES[stage - 1]! };
});
export const digStage = (id: string | null | undefined): DigStage | undefined =>
  digStages.find(({ stage }) => id === `dig-${stage}`);

/** Makes numbers round, as long as the wall can still be read: rather those of a line in groups. */
export function roundOff(clues: Clues, most: number, random: Random): Clues {
  let rounded: Clues = {
    ...clues,
    round: { rows: clues.rows.map(() => false), columns: clues.columns.map(() => false) },
  };
  let count = 0;
  const groups = (line: Line) => clueAt(clues, line)?.length ?? 0;
  for (const line of shuffle(random, linesOf(clues)).sort(
    (a, b) => Math.min(2, groups(b)) - Math.min(2, groups(a)),
  )) {
    if (count >= most) break;
    const { way, n } = line;
    const clue = clueAt(clues, line);
    const sum = clue?.reduce((a, b) => a + b) ?? 0;
    // One stone, or a full line: round or not is the same.
    if (sum < 2 || sum === squaresOf(clues, line).length) continue;
    const side = way === 'row' ? 'rows' : 'columns';
    const next: Clues = {
      ...rounded,
      [side]: rounded[side].map((one, k) => (k === n ? [sum] : one)),
      round: { ...rounded.round!, [side]: rounded.round![side].map((one, k) => one || k === n) },
    };
    if (!solveByLines(next).solved) continue;
    rounded = next;
    count++;
  }
  return rounded;
}

/** Takes numbers away, as long as the wall can still be read line by line. */
export function wearAway(clues: Clues, most: number, random: Random): Clues {
  let worn = clues;
  let gone = 0;
  for (const { way, n } of shuffle(random, linesOf(clues))) {
    if (gone >= most) break;
    if (!(way === 'row' ? clues.rows : clues.columns)[n]) continue;
    const less = <T>(list: readonly T[]) => list.map((one, k) => (k === n ? null : one));
    const next =
      way === 'row' ? { ...worn, rows: less(worn.rows) } : { ...worn, columns: less(worn.columns) };
    if (!solveByLines(next).solved) continue;
    worn = next;
    gone++;
  }
  return worn;
}

/** The right half of a wall that is the same on both sides has lost its numbers. */
function halfWorn(clues: Clues): Clues {
  const half = Math.ceil(clues.columns.length / 2);
  return {
    ...clues,
    mirror: true,
    columns: clues.columns.map((one, n) => (n < half ? one : null)),
  };
}

/** The wind takes these numbers, whether the wall can still be read or not. */
const without = (clues: Clues, lines: readonly Line[]): Clues => {
  const gone = (way: Line['way']) => (clue: Clue, n: number) =>
    lines.some((line) => line.way === way && line.n === n) ? null : clue;
  return {
    ...clues,
    rows: clues.rows.map(gone('row')),
    columns: clues.columns.map(gone('column')),
  };
};
/**
 * So many lines for the wind. Where two of them cross a stone must lie: nobody could ever find out
 * that such a square is bare.
 */
function windy(clues: Clues, { squares }: Picture, most: number, random: Random): readonly Line[] {
  const chosen: Line[] = [];
  for (const line of shuffle(random, linesOf(clues))) {
    if (chosen.length === most) break;
    // A round number stays, or nobody would see that it is one.
    if (readingOf(clues, line).round) continue;
    const own = squaresOf(clues, line);
    const bare = chosen.some(
      (other) =>
        other.way !== line.way &&
        squaresOf(clues, other).some((n) => own.includes(n) && squares[n] === null),
    );
    if (!bare) chosen.push(line);
  }
  return chosen;
}
/**
 * More numbers are gone than a wall can spare. Where a child would be stuck a stone lies free, so
 * every one of those is needed. Null when it would take more than `most`.
 */
function layFree(clues: Clues, { squares }: Picture, most: number, random: Random) {
  const free: number[] = [];
  for (;;) {
    const { known, solved } = solveByLines(clues, free);
    if (solved) return free.length ? free : null;
    if (free.length === most) return null;
    const hidden = squares.flatMap((glaze, n) => (glaze && known[n] === 'sand' ? [n] : []));
    // Of a few stones the one that says most.
    const best = shuffle(random, hidden)
      .slice(0, 5)
      .map((n) => {
        const after = solveByLines(clues, [...free, n]).known;
        return { n, left: after.filter((one) => one === 'sand').length };
      })
      .sort((a, b) => a.left - b.left)[0];
    if (!best) return null;
    free.push(best.n);
  }
}

/** So many tries before the wind takes one number less. */
const TURNS = 6;
/** The numbers of a wall as its level wants them, and the stones that lie free. */
export function wallOf(stage: DigStage, picture: Picture, random: Random): DigTask {
  const { kind, lost, round, found } = stage;
  if (kind === 'tones') return { picture, clues: toneCluesOf(picture), found: [] };
  const plain = kind === 'mirror' ? halfWorn(cluesOf(picture)) : cluesOf(picture);
  const clues = round ? roundOff(plain, round, random) : plain;
  if (!found) return { picture, clues: wearAway(clues, lost, random), found: [] };
  for (let turn = 0; turn < lost * TURNS; turn++) {
    // Some walls cannot spare that many numbers: after a few tries the wind takes one less.
    const most = lost - Math.floor(turn / TURNS);
    const worn = without(clues, windy(clues, picture, most, random));
    const free = layFree(worn, picture, found, random);
    if (free) return { picture, clues: worn, found: free };
  }
  return { picture, clues: wearAway(clues, lost, random), found: [] };
}

/** The walls of a round. The other pictures may look the other way, so a wall is seldom the same. */
export function openRound(stage: DigStage, random: Random): readonly DigTask[] {
  const { star, others, before } = stage;
  const pictures = [
    ...shuffle(random, others)
      .slice(0, before)
      .map((id) => pictureOf(id, random() < 0.5)),
    pictureOf(star),
  ];
  return pictures.map((picture) => wallOf(stage, picture, random));
}
