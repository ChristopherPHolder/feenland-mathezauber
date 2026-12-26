import { pick, type Random, randomInt, shuffle } from '../../core/random';
import { robotsLevels } from './robots-cards';
import {
  type Cell,
  cellsOf,
  extentOf,
  flipped,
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
  type Placed,
  type Socket,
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
  /** One belly, two side by side, or one whose two sides are alike. */
  readonly bellies: 'one' | 'two' | 'mirror';
  /** So many parts are rusty, and so many squares show the part that goes there. */
  readonly rusty: number;
  readonly sockets: number;
}
export interface RobotsStage {
  readonly stage: number;
  readonly robots: readonly RobotRules[];
}
const robot = (
  freedom: Freedom,
  parts: number,
  squares: readonly number[],
  {
    spare = 0,
    ways = 12,
    bellies = 'one',
    rusty = 0,
    sockets = 0,
  }: Partial<Omit<RobotRules, 'freedom' | 'parts' | 'squares'>> = {},
): RobotRules => ({ freedom, parts, squares, spare, ways, bellies, rusty, sockets });

/** The robots of every level, by the number in its id. */
const RULES: readonly (readonly RobotRules[])[] = [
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
  // 15: one or two parts are rusty and stay the way they lie.
  [
    robot('turn', 3, [10, 11], { rusty: 1 }),
    robot('turn', 4, [13, 14], { rusty: 1 }),
    robot('turn', 4, [15, 16], { rusty: 2 }),
  ],
  // 16: every part comes twice, once for each side of the mirror.
  [
    robot('flip', 4, [14], { bellies: 'mirror', ways: 40 }),
    robot('flip', 4, [16], { bellies: 'mirror', ways: 40 }),
    robot('flip', 6, [18, 20], { bellies: 'mirror', ways: Infinity }),
  ],
  // 17: two bellies, and the parts have to be shared out.
  [
    robot('turn', 3, [10, 11, 12], { bellies: 'two' }),
    robot('turn', 4, [13, 14], { bellies: 'two', ways: 16 }),
    robot('turn', 5, [16, 17, 18], { bellies: 'two', ways: 24 }),
  ],
  // 18: a picture on a square says who goes there.
  [
    robot('flip', 3, [10, 11], { sockets: 1, ways: 4 }),
    robot('flip', 4, [14, 15], { sockets: 1, ways: 5 }),
    robot('flip', 4, [15, 16], { sockets: 2, ways: 4 }),
  ],
  // 19: two bellies, and somebody is left over.
  [
    robot('flip', 3, [11, 12, 13], { bellies: 'two', spare: 1, ways: 16 }),
    robot('flip', 4, [14, 15, 16], { bellies: 'two', spare: 1, ways: 24 }),
    robot('flip', 4, [16, 17, 18], { bellies: 'two', spare: 2, ways: 40 }),
  ],
  // 20: the giant, with everything the workshop has.
  [
    robot('flip', 5, [19, 20], { spare: 1, rusty: 1, sockets: 1, ways: 20 }),
    robot('flip', 7, [24, 25], { rusty: 1, sockets: 2, ways: 30 }),
  ],
];
/** The levels in the order of their cards; `stage` is the number in the id. */
export const robotsStages: readonly RobotsStage[] = robotsLevels.map(({ id }) => {
  const stage = Number(id.split('-')[1]);
  return { stage, robots: RULES[stage - 1]! };
});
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
  '#####/#####/#####/#####/#####',
];
/** Two bellies in one robot, side by side or one above the other. */
const TWO = [
  '##.##/##.##/#...#',
  '##.##/##.##/##..#',
  '##.##/##.##/##.##',
  '##.##/##.##/##.##/#....',
  '#..##/##.##/##.##/#....',
  '####/####/..../.###',
  '###./###./..../####',
  '##.##/##.##/##.##/#...#',
  '##.##/##.##/##.##/##...',
  '.##.#/.##.#/###.#/###.#',
  '#####/.###./...../.###./.###.',
  '#####/...../#####/.###.',
  '#.###/#.###/#.###/#.###',
  '##.##/##.##/##.##/##.##',
  '#####/#####/...../.###./.###.',
  '##.##/##.##/##.##/##.##/#....',
  '####./####./...../#####/.####',
  '##.##/##.##/##.##/##.##/#...#',
  '##.##/##.##/##.##/##.##/##...',
  '.###./#####/...../#####/#####',
  // Crooked ones, where only turning a part over will do.
  '##..#/##.##/#..#./#..#.',
  '###./#.../..../####/.###',
  '##.##/##.#./.#.#./.#.##',
  '##.../###../...../#####/.##..',
  '.#.##/.#.##/##.##/##..#',
  '.####/.#.../...../###../#####',
  '##.##/##.##/#..##/#...#/#...#',
  '###../####./...../####./.####',
  '.####/####./...../##.../#####',
  '##.##/##.##/##..#/.#.##/.#.#.',
  '####./####./...../.####/#####',
];
/**
 * The left half of a robot whose right half is the same in the mirror. Most have another top than
 * bottom, or a half turn would do instead of turning a part over.
 */
const HALVES = [
  '##/##/##/.#',
  '##/##/.#/##',
  '.#/##/##/##',
  '##/##/.#/.#/.#',
  '.#/##/##/.#/.#',
  '##/##/##/##',
  '##/##/##/.#/.#',
  '.#/##/.#/##/##',
  '.#/##/##/##/.#',
  '##/##/.#/##/.#',
  '##/##/##/##/.#',
  '.#/##/##/##/##',
  '##/##/.#/##/##',
  '##/##/##/.#/##',
  '##/##/##/##/##',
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
export const TWO_BELLIES: readonly Belly[] = TWO.map(read);
export const HALF_BELLIES: readonly Belly[] = HALVES.map(read);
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
  { squares, parts, freedom, spare, ways, bellies, rusty, sockets }: RobotRules,
  number: number,
  random: Random = Math.random,
): RobotTask {
  const big = parts > 4;
  const mirror = bellies === 'mirror';
  const all = {
    one: [
      ...(freedom === 'flip' ? CROOKED_BELLIES : []),
      ...(freedom !== 'flip' || big ? BELLIES : []),
    ],
    two: TWO_BELLIES,
    mirror: HALF_BELLIES,
  }[bellies];
  const fitting = all.filter(({ cells }) => squares.includes(cells.length * (mirror ? 2 : 1)));
  for (let tries = 0; ; tries++) {
    if (tries > 20 * TRIES) throw new Error(`No robot for ${freedom} ${parts} ${String(squares)}`);
    const half = pick(random, fitting);
    const some = cutUp(half, PARTS, mirror ? parts / 2 : parts, random);
    if (!some) continue;
    const cut = mirror ? [...some, ...some.map((one) => mirrored(one, half.width))] : some;
    const [bare, stiff] = [mirror ? doubled(half) : half, rusts(cut, rusty, random)];
    // The easiest levels show every part the way it goes in; later they lie anyhow.
    const own: readonly Piece[] = cut.map(({ part, pose }, n) => {
      if (stiff.includes(n)) return { part, pose, rusty: true };
      if (freedom === 'still') return { part, pose };
      const turn = pose.turn + randomInt(random, 1, 3);
      return { part, pose: { turn, mirror: freedom === 'flip' ? random() < 0.5 : pose.mirror } };
    });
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
    const full = fullMask(bare);
    let belly = bare;
    if (sockets) {
      const count = (one: Belly) =>
        fillings(optionsOf(one, pieces, freedom), full, { most: 80 }).length;
      const clean = cut.filter((_, n) => !stiff.includes(n));
      belly = { ...bare, sockets: socketsFor(clean, sockets, random) };
      // The picture has to be worth looking at: without it there would be more ways to begin.
      if (count(belly) * 2 > count(bare)) continue;
    }
    // What the level is about has to be done at least once; the big ones are hard enough.
    const less = freedom === 'flip' ? 'turn' : 'still';
    if (
      freedom !== 'still' &&
      (!big || bellies === 'two') &&
      fillings(optionsOf(belly, own, less), full, { most: 1 }).length
    )
      continue;
    // Where any number will do, one is enough: counting them all would take too long.
    const most = ways === Infinity ? 1 : ways + 1;
    const found = fillings(optionsOf(belly, pieces, freedom), full, { most }).length;
    if (!found || (found > ways && tries < TRIES)) continue;
    return { belly, pieces, freedom, spare, robot: number };
  }
}
/** Which of the parts are rusty: only those that could lie another way. */
const rusts = (cut: readonly Piece[], count: number, random: Random): readonly number[] =>
  count
    ? shuffle(
        random,
        [...cut.keys()].filter((n) => cut[n]!.part !== 'battery'),
      ).slice(0, count)
    : [];
/** Squares that show who lies there in the end. */
const socketsFor = (cut: readonly Placed[], count: number, random: Random): readonly Socket[] =>
  shuffle(random, cut)
    .slice(0, count)
    .map(({ part, pose, at }) => {
      const [x, y] = pick(random, poseCells(part, pose));
      return { part, cell: [x + at[0], y + at[1]] };
    });
/** The other side of a belly, `wide` squares away from the middle. */
const across = ([x, y]: Cell, wide: number): Cell => [wide * 2 - 1 - x, y];
export const doubled = ({ cells, width }: Belly): Belly => ({
  ...bellyOf(
    [...cells, ...cells.map((cell) => across(cell, width))].sort(
      ([ax, ay], [bx, by]) => ay - by || ax - bx,
    ),
  ),
  mirror: true,
});
/** A part as it lies on the other side of the mirror. */
function mirrored({ part, pose, at }: Placed, wide: number): Placed {
  const { width } = extentOf(poseCells(part, pose));
  return { part, pose: flipped(pose), at: [wide * 2 - at[0] - width, at[1]] };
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
