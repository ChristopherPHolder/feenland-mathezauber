import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  cellsOf,
  type Freedom,
  hasTwoSides,
  type Part,
  PARTS,
  poseCells,
  sameCells,
  sizeOf,
} from './robots-parts';
import {
  type Belly,
  bellyOf,
  cutUp,
  fillings,
  fullMask,
  optionsOf,
  type Piece,
} from './robots-solver';

export interface RobotRules {
  /** How many squares the belly has; one of these. */
  readonly squares: readonly number[];
  readonly parts: number;
  readonly freedom: Freedom;
  /** Parts that belong to somebody else. */
  readonly spare: number;
  /** At most so many ways to fill it: fewer are harder. */
  readonly ways: number;
}
export interface RobotsStage {
  readonly stage: number;
  readonly robots: readonly RobotRules[];
}
const robot = (
  freedom: Freedom,
  parts: number,
  squares: readonly number[],
  { spare = 0, ways = 12 }: { spare?: number; ways?: number } = {},
): RobotRules => ({ freedom, parts, squares, spare, ways });

export const robotsStages: readonly RobotsStage[] = [
  // Fit the parts: they lie the right way round.
  [robot('still', 2, [6]), robot('still', 2, [7, 8]), robot('still', 3, [8, 9])],
  [robot('still', 3, [9, 10]), robot('still', 3, [10, 11]), robot('still', 3, [11, 12])],
  [robot('still', 4, [12, 13]), robot('still', 4, [13, 14]), robot('still', 4, [15, 16])],
  // Turn them.
  [robot('turn', 2, [6, 7]), robot('turn', 2, [7, 8]), robot('turn', 3, [9, 10])],
  [robot('turn', 3, [9, 10]), robot('turn', 3, [11, 12]), robot('turn', 3, [12, 13])],
  [robot('turn', 4, [12, 13]), robot('turn', 4, [14, 15]), robot('turn', 4, [15, 16])],
  // Flip them.
  [robot('flip', 2, [7, 8]), robot('flip', 2, [8, 9]), robot('flip', 3, [10, 11])],
  [robot('flip', 3, [10, 11]), robot('flip', 3, [12, 13]), robot('flip', 4, [13, 14])],
  [robot('flip', 4, [13, 14], { ways: 8 }), robot('flip', 4, [15, 16], { ways: 8 })],
  // Big robots.
  [robot('flip', 5, [17, 18], { ways: 40 }), robot('flip', 5, [19, 20], { ways: 40 })],
  [robot('flip', 5, [20, 21], { ways: 30 }), robot('flip', 6, [22, 23, 24], { ways: 60 })],
  // One too many.
  [
    robot('turn', 2, [7, 8], { spare: 1 }),
    robot('turn', 3, [10, 11], { spare: 1 }),
    robot('turn', 3, [12, 13], { spare: 1 }),
  ],
  [
    robot('flip', 3, [11, 12], { spare: 1 }),
    robot('flip', 3, [12, 13], { spare: 2, ways: 20 }),
    robot('flip', 4, [14, 15], { spare: 1, ways: 20 }),
  ],
  [
    robot('flip', 4, [15, 16], { spare: 2, ways: 40 }),
    robot('flip', 5, [18, 19, 20], { spare: 2, ways: 90 }),
  ],
].map((robots, index) => ({ stage: index + 1, robots }));
export const robotsStage = (id: string | null | undefined): RobotsStage | undefined =>
  robotsStages.find(({ stage }) => id === `robots-${stage}`);

/** Bellies that are the same on the left and on the right; some have a bolt in the way. */
const EVEN = [
  '###/###',
  '##/##/##',
  '.#./###/###',
  '#.#/#.#/###',
  '###/###/.#.',
  '####/####',
  '#.#/###/###',
  '.##./####/.##.',
  '###/###/#.#',
  '###/###/###',
  '#...#/#####/.#.#.',
  '..#../.###./#####',
  '.##./####/####',
  '###/#.#/#.#/###',
  '#####/#####',
  '#..#/####/####',
  '.###./#####/.###.',
  '#.#/###/###/###',
  '#####/.###./.###.',
  '####/####/####',
  '.##./####/####/.##.',
  '###/###/###/###',
  '..#../.###./#####/.###.',
  '..#../.###./#####/.###./..#..',
  '#####/#####/.###.',
  '#...#/#####/.###./.###.',
  '.###./#####/#####',
  '.##./####/####/####',
  '####/#..#/####/####',
  '#...#/##.##/#####/.###.',
  '#####/#####/#####',
  '.###./#####/#####/.#.#.',
  '#####/##.##/#####/..#..',
  '####/####/####/####',
  '.###./#####/#####/.###.',
  '#.#.#/#####/#####/.###.',
  '.###./#####/##.##/#####',
  '#...#/#####/#####/#####',
  '#####/##.##/##.##/#####',
  '.###./#####/#####/#####',
  '#####/##.##/#####/#####',
  '..#../.###./#####/#####/#####',
  '#####/#####/#####/#####',
  '.###./#####/##.##/#####/.###.',
  '#.#.#/#####/##.##/#####/.###.',
  '.###./#####/#####/#####/.###.',
  '#...#/##.##/#####/#####/#####',
  '#####/#####/##.##/#####/.###.',
  '#####/#####/#####/#####/.#.#.',
  '#####/#####/#####/#####/.###.',
  '#####/#.#.#/#####/#####/#####',
  '#####/#####/##.##/#####/#####',
];
/** Crooked ones for the levels about turning over: a mirrored way to fill them would not do. */
const CROOKED = [
  '##./###/.##',
  '###/##./##.',
  '###./####',
  '##../###./.###',
  '####/###./#...',
  '###./.###/.###',
  '####/.###/..##',
  '###./####/.###',
  '##../####/####',
  '##.../####./.####',
  '####/####/###.',
  '###../####./#####',
  '.###/####/####/#...',
  '####./####./.####',
  '##../####/####/.###',
  '####./#####/.####',
  '###../#####/#####/#....',
  '#####/#####/..###/..##.',
  '.###./####./#####/####.',
  '####./#####/#####/..###',
  '.####/#####/#.###/#####',
  '####./#####/#####/#####',
  '#####/#####/##.##/####./##...',
  '#####/#####/##.##/#####/..###',
  '####./#####/#.###/#####/.####',
  '####./#####/#####/#####/..###',
  '.####/#####/#####/#####/####.',
  '###./####/####',
  '####/####/.###/.###',
  '##.../#####/#####/..##.',
  '#####/####./.####/..##.',
  '.####/#####/#####/.##..',
  '#####/#####/###../###..',
  '#####/#.###/#####/.####',
];
const read = (drawn: string) => bellyOf(cellsOf(drawn));
export const BELLIES: readonly Belly[] = EVEN.map(read);
export const CROOKED_BELLIES: readonly Belly[] = CROOKED.flatMap((drawn) => [
  read(drawn),
  read(
    drawn
      .split('/')
      .map((row) => [...row].reverse().join(''))
      .join('/'),
  ),
]);

/** One sleeping robot, and what lies beside it. */
export interface RobotTask {
  readonly belly: Belly;
  readonly pieces: readonly Piece[];
  readonly freedom: Freedom;
  readonly spare: number;
  /** Which robot it is, from 1: the last of a level is the one for the collection. */
  readonly robot: number;
}

const TRIES = 400;
export function openRobot(
  { squares, parts, freedom, spare, ways }: RobotRules,
  number: number,
  random: Random = Math.random,
): RobotTask {
  const big = parts > 4;
  const fitting = [
    ...(freedom === 'flip' ? CROOKED_BELLIES : []),
    ...(freedom !== 'flip' || big ? BELLIES : []),
  ].filter(({ cells }) => squares.includes(cells.length));
  for (let tries = 0; ; tries++) {
    if (tries > 20 * TRIES) throw new Error(`No robot for ${freedom} ${parts} ${String(squares)}`);
    const belly = pick(random, fitting);
    const cut = cutUp(belly, PARTS, parts, random);
    if (!cut) continue;
    // The easiest levels show every part the way it goes in; later they lie anyhow.
    const own: readonly Piece[] = cut.map(({ part, pose }) => ({
      part,
      pose:
        freedom === 'still'
          ? pose
          : {
              turn: pose.turn + randomInt(random, 1, 3),
              mirror: freedom === 'flip' ? random() < 0.5 : pose.mirror,
            },
    }));
    if (freedom !== 'still' && !needsWork(own, cut, freedom)) continue;
    const extra = shuffle(
      random,
      PARTS.filter((part) => !own.some((one) => one.part === part) && fitsAlong(part, own)),
    )
      .slice(0, spare)
      .map((part): Piece => ({
        part,
        pose: { turn: randomInt(random, 0, 3), mirror: freedom === 'flip' && random() < 0.5 },
      }));
    if (extra.length < spare) continue;
    const pieces = shuffle(random, [...own, ...extra]);
    const full = fullMask(belly);
    // What the level is about has to be done at least once; the big ones are hard enough.
    const less = freedom === 'flip' ? 'turn' : 'still';
    if (
      freedom !== 'still' &&
      !big &&
      fillings(optionsOf(belly, own, less), full, { most: 1 }).length
    )
      continue;
    const found = fillings(optionsOf(belly, pieces, freedom), full, { most: ways + 1 }).length;
    if (!found || (found > ways && tries < TRIES)) continue;
    return { belly, pieces, freedom, spare, robot: number };
  }
}
/** A spare part is about as big as the others, or it would be too easy to spot. */
const fitsAlong = (part: Part, own: readonly Piece[]) =>
  sizeOf(part) >= Math.min(...own.map((one) => sizeOf(one.part)));
/** Most parts have to be turned before they go in. */
function needsWork(own: readonly Piece[], cut: readonly Piece[], freedom: Freedom): boolean {
  const wrong = own.filter(
    ({ part, pose }, n) => !sameCells(poseCells(part, pose), poseCells(part, cut[n]!.pose)),
  );
  return (
    wrong.length * 2 >= own.length &&
    (freedom !== 'flip' || own.some(({ part }) => hasTwoSides(part)))
  );
}

/** The robots of a round. The last one is the one the level is about. */
export function openRound(
  { stage, robots }: RobotsStage,
  random: Random = Math.random,
): readonly RobotTask[] {
  const others = shuffle(
    random,
    robotsStages.map((one) => one.stage).filter((one) => one !== stage),
  );
  return robots.map((rules, n) =>
    openRobot(rules, n === robots.length - 1 ? stage : others[n]!, random),
  );
}
