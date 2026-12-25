import { type Random, shuffle } from '../../core/random';
import { type Clues, linesOf, solveByLines } from './dig-lines';
import { cluesOf, type Picture, type PictureId, pictureOf } from './dig-pictures';

export interface DigStage {
  readonly stage: number;
  /** The mosaic of this level: it comes last, and hangs in the museum afterwards. */
  readonly star: PictureId;
  /** What may come before it, and how many of them do. */
  readonly others: readonly PictureId[];
  readonly before: number;
  /** So many numbers the wind has worn away. */
  readonly lost: number;
  /** What the film is about. */
  readonly film: DigFilm;
}
export type DigFilm = 'one' | 'sure' | 'two' | 'lost';
export interface DigTask {
  readonly picture: Picture;
  readonly clues: Clues;
}

const level = (
  film: DigFilm,
  star: PictureId,
  others: readonly PictureId[],
  { before = 2, lost = 0 }: { before?: number; lost?: number } = {},
) => ({ film, star, others, before, lost });

export const digStages: readonly DigStage[] = [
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
].map((one, index) => ({ stage: index + 1, ...one }));
export const digStage = (id: string | null | undefined): DigStage | undefined =>
  digStages.find(({ stage }) => id === `dig-${stage}`);

/** Takes numbers away, as long as the wall can still be read line by line. */
export function wearAway(clues: Clues, most: number, random: Random): Clues {
  let worn = clues;
  let gone = 0;
  for (const { way, n } of shuffle(random, linesOf(clues))) {
    if (gone >= most) break;
    const less = <T>(list: readonly T[]) => list.map((one, k) => (k === n ? null : one));
    const next =
      way === 'row' ? { ...worn, rows: less(worn.rows) } : { ...worn, columns: less(worn.columns) };
    if (!solveByLines(next).solved) continue;
    worn = next;
    gone++;
  }
  return worn;
}

/** The walls of a round. The other pictures may look the other way, so a wall is seldom the same. */
export function openRound(
  { star, others, before, lost }: DigStage,
  random: Random,
): readonly DigTask[] {
  const pictures = [
    ...shuffle(random, others)
      .slice(0, before)
      .map((id) => pictureOf(id, random() < 0.5)),
    pictureOf(star),
  ];
  return pictures.map((picture) => ({
    picture,
    clues: wearAway(cluesOf(picture), lost, random),
  }));
}
