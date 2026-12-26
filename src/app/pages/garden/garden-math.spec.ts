import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  asks,
  blanks,
  CHANGE,
  colOf,
  createRound,
  findSlip,
  FIREFLIES,
  firefliesLeft,
  GARDEN_PACES,
  gardenLevels,
  gardenPosition,
  gardenStage,
  gardenStages,
  goal,
  isMastered,
  linkBetween,
  litBy,
  MAX_REPEATS,
  nextBlank,
  paceRange,
  parseGardenPace,
  pathTo,
  roundStars,
  rowOf,
  rulerStones,
  SIDE,
  slipRule,
  stepFrom,
  stoneAt,
  taskOf,
  turnPoints,
  turnSeconds,
  turnWork,
  type GardenItem,
  type Link,
  type Way,
  walkOf,
  wayChange,
  WAYS,
  wayTo,
  withRepeat,
} from './garden-math';

const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
const LINKS = Object.keys(CHANGE) as Link[];

/** Whether two stones touch, by a side or a corner. */
const touch = (a: number, b: number) =>
  a !== b && Math.abs(rowOf(a) - rowOf(b)) <= 1 && Math.abs(colOf(a) - colOf(b)) <= 1;

/** Whether every stone of a cut-out can be reached from the first over sides and corners. */
function connected(cells: readonly number[]) {
  const seen = new Set([cells[0]]);
  for (let grew = true; grew;) {
    grew = false;
    for (const stone of cells)
      if (!seen.has(stone) && [...seen].some((other) => touch(stone, other))) {
        seen.add(stone);
        grew = true;
      }
  }
  return seen.size === cells.length;
}

describe('the hundred garden board', () => {
  it('numbers the stones like the hundred square', () => {
    expect([rowOf(1), colOf(1)]).toEqual([0, 0]);
    expect([rowOf(10), colOf(10)]).toEqual([0, 9]);
    expect([rowOf(11), colOf(11)]).toEqual([1, 0]);
    expect([rowOf(100), colOf(100)]).toEqual([9, 9]);
    expect(stoneAt(4, 6)).toBe(47);
  });

  it('steps by the rule: sideways one, up and down ten, slanted both', () => {
    expect(stepFrom(45, 'right')).toBe(46);
    expect(stepFrom(45, 'left')).toBe(44);
    expect(stepFrom(45, 'down')).toBe(55);
    expect(stepFrom(45, 'up')).toBe(35);
    expect(stepFrom(62, 'downRight')).toBe(73);
    expect(stepFrom(62, 'downLeft')).toBe(71);
    for (let stone = 1; stone <= 100; stone++)
      for (const link of LINKS) {
        const to = stepFrom(stone, link);
        if (to !== null) expect(to - stone).toBe(CHANGE[link]);
      }
  });

  it('never wraps a row: 40 has no stone to its right, 41 none to its left', () => {
    expect(stepFrom(40, 'right')).toBeNull();
    expect(stepFrom(41, 'left')).toBeNull();
    expect(stepFrom(40, 'downRight')).toBeNull();
    expect(stepFrom(5, 'up')).toBeNull();
    expect(stepFrom(95, 'down')).toBeNull();
    expect(linkBetween(40, 41)).toBeNull();
    expect(linkBetween(40, 50)).toBe('down');
    expect(linkBetween(62, 73)).toBe('downRight');
  });
});

describe('garden levels', () => {
  it('lists twenty levels with stable ids and a topic each', () => {
    expect(gardenLevels.map((level) => level.id)).toEqual(
      gardenStages.map((stage) => `garden-${stage.stage}`),
    );
    expect(gardenLevels).toHaveLength(20);
    expect(gardenLevels.map((level) => level.group)).toEqual([
      ...Array(3).fill('gardenNeighbours'),
      ...Array(3).fill('gardenCutOuts'),
      ...Array(3).fill('gardenBigPieces'),
      ...Array(3).fill('gardenWays'),
      ...Array(4).fill('gardenWhole'),
      ...Array(4).fill('gardenFamilies'),
    ]);
    expect(gardenLevels.every((level) => level.format === 'garden' && level.group)).toBe(true);
    expect(gardenStage('garden-4')?.trick).toBe('cross');
    expect(gardenStage('garden-99')).toBeUndefined();
    expect(gardenStage('clock-1')).toBeUndefined();
    expect(gardenPosition(gardenStage('garden-3')!)).toBe(3);
  });
});

describe('garden rounds', () => {
  // The levels of cut-outs only; ways, finds and the mixed level follow below.
  const rounds = gardenStages
    .filter((stage) => !stage.tasks)
    .flatMap((stage) =>
      SEEDS.map((seed) => ({ stage, seed, items: createRound(stage, seeded(seed)) })),
    );

  it('has the level’s number of turns and ends with the moon piece', () => {
    for (const { stage, items } of rounds) {
      expect(items).toHaveLength(stage.turns);
      expect(items.map((item) => item.finale)).toEqual(
        items.map((_, index) => index === items.length - 1),
      );
      expect(stage.finale).toContain(items.at(-1)!.shape);
    }
  });

  it('keeps every cut-out on the board, in counting order, in one piece but for the gaps', () => {
    for (const { stage, items } of rounds)
      for (const item of items) {
        expect(
          item.cells.every((stone) => Number.isInteger(stone) && stone >= 1 && stone <= 100),
        ).toBe(true);
        expect([...item.cells].sort((a, b) => a - b)).toEqual(item.cells);
        expect(new Set(item.cells).size).toBe(item.cells.length);
        if (stage.trick !== 'gaps') {
          expect(connected(item.cells)).toBe(true);
          continue;
        }
        // On the level with gaps no blank stone lies beside the one number.
        for (const stone of blanks(item))
          for (const way of WAYS) expect(stepFrom(item.given[0], way)).not.toBe(stone);
      }
  });

  it('never wraps a row: stones side by side in number are side by side in the garden', () => {
    for (const { stage, items } of rounds)
      for (const item of items) {
        const cols = item.cells.map(colOf);
        const rows = item.cells.map(rowOf);
        expect(Math.max(...cols) - Math.min(...cols)).toBeLessThan(5);
        expect(Math.max(...rows) - Math.min(...rows)).toBeLessThan(5);
        // Rows and columns stay straight.
        if (item.shape.startsWith('row')) expect(new Set(rows).size).toBe(1);
        if (item.shape.startsWith('col')) expect(new Set(cols).size).toBe(1);
        if (stage.trick === 'slants') expect(new Set(rows).size).toBeGreaterThan(1);
      }
  });

  it('shows exactly one number, a stone of the cut-out, and leaves the rest blank', () => {
    for (const { items } of rounds)
      for (const item of items) {
        expect(item.given).toHaveLength(1);
        expect(item.cells).toContain(item.given[0]);
        expect(blanks(item)).toHaveLength(item.cells.length - 1);
        expect(blanks(item)).not.toContain(item.given[0]);
      }
  });

  it('lays the cut-outs of a round apart: none on, or beside, a stone already lit', () => {
    for (const { items } of rounds) {
      const used = new Set<number>();
      for (const item of items) {
        for (const stone of item.cells) {
          expect(used.has(stone)).toBe(false);
          for (const way of WAYS) expect(used.has(stepFrom(stone, way) ?? 0)).toBe(false);
        }
        for (const stone of item.cells) used.add(stone);
      }
    }
  });

  it('respects the zone: inner levels have no round tens, rim levels touch the rim', () => {
    for (const { stage, items } of rounds)
      for (const item of items) {
        if (stage.zone === 'inner') {
          expect(item.cells.every((stone) => stone % 10 !== 0)).toBe(true);
          expect(Math.min(...item.cells)).toBeGreaterThan(10);
          expect(Math.max(...item.cells)).toBeLessThan(90);
        }
        if (stage.zone === 'rim')
          expect(item.cells.some((stone) => colOf(stone) === 0 || colOf(stone) === SIDE - 1)).toBe(
            true,
          );
      }
  });

  it('gives the cross its heart and the first rows their first stone', () => {
    for (const seed of SEEDS) {
      for (const item of createRound(gardenStage('garden-4')!, seeded(seed))) {
        const heart = item.given[0];
        expect(item.cells).toEqual(
          [heart - 10, heart - 1, heart, heart + 1, heart + 10].sort((a, b) => a - b),
        );
      }
    }
  });

  it('uses every shape of a level before one comes again', () => {
    const stage = gardenStage('garden-5')!;
    for (const seed of SEEDS) {
      const items = createRound(stage, seeded(seed));
      expect(new Set(items.slice(0, stage.shapes.length).map((item) => item.shape)).size).toBe(
        stage.shapes.length,
      );
    }
  });

  it('brings a missed shape back somewhere new, before the moon piece, twice at most', () => {
    const stage = gardenStage('garden-5')!;
    const items = createRound(stage, seeded(4));
    const again = withRepeat(stage, items, 1, 0, seeded(9))!;
    expect(again).toHaveLength(items.length + 1);
    expect(again.at(-1)).toBe(items.at(-1));
    const repeat = again.at(-2)!;
    expect(repeat.shape).toBe(items[1].shape);
    expect(repeat.finale).toBe(false);
    const lit = new Set(items.flatMap((item) => item.cells));
    expect(repeat.cells.some((stone) => lit.has(stone))).toBe(false);
    expect(withRepeat(stage, items, 1, MAX_REPEATS, seeded(9))).toBeNull();
    // The moon piece itself never comes back.
    expect(withRepeat(stage, items, items.length - 1, 0, seeded(9))).toBeNull();
  });
});

describe('filling a cut-out', () => {
  const item: GardenItem = {
    task: 'fill',
    shape: 'cross',
    cells: [35, 44, 45, 46, 55],
    given: [45],
    finale: false,
  };

  it('leads on from the known number first: right, down, left, up', () => {
    expect(nextBlank(item, [])).toBe(46);
    expect(nextBlank(item, [46])).toBe(55);
    expect(nextBlank(item, [46, 55])).toBe(44);
    expect(nextBlank(item, [46, 55, 44])).toBe(35);
    expect(nextBlank(item, [46, 55, 44, 35])).toBeNull();
  });

  it('walks every cut-out to the end, each stone touching one already known', () => {
    for (const stage of gardenStages.filter(({ trick }) => trick !== 'gaps'))
      for (const seed of SEEDS.slice(0, 20))
        for (const cut of createRound(stage, seeded(seed))) {
          const filled: number[] = [];
          for (let next = nextBlank(cut, filled); next !== null; next = nextBlank(cut, filled)) {
            expect(wayTo(next, [...cut.given, ...filled])).not.toBeNull();
            filled.push(next);
          }
          expect(filled.sort((a, b) => a - b)).toEqual(blanks(cut));
        }
  });

  it('says how to reach a stone from a known one', () => {
    expect(wayTo(46, [45])).toEqual({ from: 45, link: 'right' });
    expect(wayTo(35, [45])).toEqual({ from: 45, link: 'up' });
    expect(wayTo(56, [45])).toEqual({ from: 45, link: 'downRight' });
    expect(wayTo(47, [45])).toBeNull();
    // A side step is preferred over a slanted one.
    expect(wayTo(56, [45, 55])).toEqual({ from: 55, link: 'right' });
  });

  it('tells a slip by its rule', () => {
    expect(slipRule(46, 47, [45])).toBe('right');
    expect(slipRule(55, 46, [45])).toBe('down');
    expect(slipRule(35, 34, [45])).toBe('up');
    expect(slipRule(44, 43, [45])).toBe('left');
    expect(slipRule(56, 55, [45])).toBe('downRight');
    expect(slipRule(47, 48, [45])).toBe('apart');
    // 54 for 45: tens and ones swapped.
    expect(slipRule(54, 45, [53])).toBe('swapped');
    // 55 has the same digits either way: no swap to speak of.
    expect(slipRule(55, 54, [45])).toBe('down');
  });
});

describe('garden scoring', () => {
  const plain = { clean: false, fireflies: 0, golden: false, finale: false, repeat: false };

  it('pays for the cut-out, a clean one, fireflies, and doubles in moonlight and at the end', () => {
    expect(turnPoints(plain)).toBe(10);
    expect(turnPoints({ ...plain, clean: true })).toBe(20);
    expect(turnPoints({ ...plain, clean: true, fireflies: 3 })).toBe(35);
    expect(turnPoints({ ...plain, clean: true, golden: true })).toBe(40);
    expect(turnPoints({ ...plain, clean: true, golden: true, finale: true, fireflies: 2 })).toBe(
      90,
    );
    expect(turnPoints({ ...plain, clean: true, repeat: true, fireflies: 3 })).toBe(5);
  });

  it('gives stars for clean cut-outs and asks three on strict levels', () => {
    expect(roundStars(8, 8)).toBe(3);
    expect(roundStars(6, 8)).toBe(3);
    expect(roundStars(5, 8)).toBe(2);
    expect(roundStars(4, 8)).toBe(2);
    expect(roundStars(3, 8)).toBe(1);
    expect(isMastered(gardenStage('garden-1')!, 2)).toBe(true);
    expect(isMastered(gardenStage('garden-8')!, 2)).toBe(false);
    expect(isMastered(gardenStage('garden-8')!, 3)).toBe(true);
  });
});

describe('the fireflies’ pace', () => {
  it('waits longer for bigger cut-outs and not at all without a pace', () => {
    expect(turnSeconds('off', 4)).toBe(0);
    expect(turnSeconds('normal', 2)).toBe(22);
    expect(turnSeconds('normal', 4)).toBe(40);
    expect(turnSeconds('fast', 2)).toBeLessThan(turnSeconds('normal', 2));
    expect(turnSeconds('relaxed', 2)).toBeGreaterThan(turnSeconds('normal', 2));
  });

  it('shows a level’s shortest and longest wait', () => {
    for (const stage of gardenStages)
      for (const pace of GARDEN_PACES) {
        const [low, high] = paceRange(pace.id, stage);
        expect(low).toBeLessThanOrEqual(high);
        if (pace.id === 'off') expect(high).toBe(0);
        else expect(low).toBeGreaterThan(0);
      }
    expect(paceRange('normal', gardenStage('garden-4')!)).toEqual([40, 40]);
  });

  it('lets the fireflies leave one by one', () => {
    expect(firefliesLeft(1)).toBe(FIREFLIES);
    expect(firefliesLeft(0.7)).toBe(3);
    expect(firefliesLeft(0.6)).toBe(2);
    expect(firefliesLeft(0.3)).toBe(1);
    expect(firefliesLeft(0)).toBe(0);
  });

  it('reads a saved pace and falls back to no fireflies', () => {
    expect(parseGardenPace('fast')).toBe('fast');
    expect(parseGardenPace('warp')).toBe('off');
    expect(parseGardenPace(null)).toBe('off');
  });
});

/** Every turn of one kind over many rounds of the levels that have it. */
function turnsOf(task: GardenItem['task']) {
  return gardenStages
    .filter((stage) => stage.tasks?.includes(task))
    .flatMap((stage) =>
      SEEDS.flatMap((seed) =>
        createRound(stage, seeded(seed))
          .filter((item) => item.task === task)
          .map((item) => ({ stage, item })),
      ),
    );
}

describe('Momo’s ways', () => {
  const ways = turnsOf('way');
  const BACK: Record<Way, Way> = { right: 'left', left: 'right', up: 'down', down: 'up' };

  it('come on levels 9, 10, 13 and 17', () => {
    expect(new Set(ways.map(({ stage }) => stage.stage))).toEqual(new Set([9, 10, 13, 17]));
    expect(ways.length).toBeGreaterThan(600);
  });

  it('stay on the board and step by the arrows', () => {
    for (const { item } of ways) {
      const route = item.route!;
      const steps = walkOf(item);
      expect(route).toHaveLength(steps.length + 1);
      steps.forEach((way, index) => expect(stepFrom(route[index], way)).toBe(route[index + 1]));
      expect(route.every((stone) => stone >= 1 && stone <= 100)).toBe(true);
    }
  });

  it('never step onto a stone twice and never straight back', () => {
    for (const { item } of ways) {
      expect(new Set(item.route).size).toBe(item.route!.length);
      item.steps!.forEach((way, index) => {
        if (index) expect(way).not.toBe(BACK[item.steps![index - 1]]);
      });
    }
  });

  it('land where the arrows add up to', () => {
    expect(wayChange(['right', 'right', 'down'])).toBe(12);
    expect(wayChange(['up', 'up', 'left'])).toBe(-21);
    for (const { item } of ways) {
      const landing = item.route!.at(-1)!;
      expect(wayChange(walkOf(item))).toBe(landing - item.route![0]);
      expect(asks(item)).toEqual([landing]);
      expect(goal(item)).toBe(landing);
      expect(litBy(item)).toEqual(item.route);
    }
  });

  it('keep to the level’s arrows and length, the longest for the moon piece', () => {
    for (const { stage, item } of ways) {
      const rule = stage.way!;
      expect(item.steps!.length).toBeGreaterThanOrEqual(rule.steps[0]);
      expect(item.steps!.length).toBeLessThanOrEqual(rule.steps[1]);
      if (item.finale) expect(item.steps).toHaveLength(rule.steps[1]);
      for (const way of item.steps!) expect(rule.ways).toContain(way);
    }
    const first = ways.filter(({ stage }) => stage.stage === 9);
    expect(
      first.every(({ item }) => item.steps!.every((way) => way === 'right' || way === 'down')),
    ).toBe(true);
    expect(first.every(({ item }) => item.steps!.length <= 3)).toBe(true);
  });

  it('show the start only: the way’s stones with the ground on, nothing else without', () => {
    for (const { stage, item } of ways) {
      expect(item.given).toEqual([item.route![0]]);
      expect(item.ground).toBe(stage.way!.ground);
      expect(item.cells).toEqual(
        item.ground ? [...item.route!].sort((a, b) => a - b) : [item.route![0]],
      );
      expect(item.given).not.toContain(item.route!.at(-1));
    }
  });
});

describe('a way walked back', () => {
  const backs = createRoundsOf('garden-17');

  it('shows the arrows as Momo went and asks for the stone she started on', () => {
    for (const item of backs) {
      const start = goal(item)!;
      const landing = item.given[0];
      expect(item).toMatchObject({ back: true, ground: false });
      expect(start + wayChange(item.steps!)).toBe(landing);
      let stone = start;
      for (const way of item.steps!) stone = stepFrom(stone, way)!;
      expect(stone).toBe(landing);
      expect(item.route!.at(-1)).toBe(start);
    }
  });

  it('turns every arrow round and starts with the last one', () => {
    expect(walkOf({ ...backs[0]!, steps: ['right', 'down', 'down'] })).toEqual([
      'up',
      'up',
      'left',
    ]);
    expect(walkOf({ ...backs[0]!, back: false, steps: ['right', 'down'] })).toEqual([
      'right',
      'down',
    ]);
  });
});

describe('sums on the garden', () => {
  const sums = createRoundsOf('garden-18').map((item) => item.clue!);

  it('come out on the stone asked for, without crossing the end of a row', () => {
    expect(new Set(sums.map(({ kind }) => kind))).toEqual(new Set(['plus', 'minus', 'partner']));
    for (const { kind, target, count, anchor } of sums) {
      if (kind === 'partner') {
        expect(anchor! + target).toBe(100);
        expect(target % 10).toBeGreaterThan(0);
        continue;
      }
      const sign = kind === 'plus' ? 1 : -1;
      expect(target).toBe(anchor! + sign * count!);
      expect(count! % 10).toBeGreaterThan(0);
      expect(count!).toBeGreaterThan(10);
      expect(colOf(target) - colOf(anchor!)).toBe(sign * (count! % 10));
      expect(rowOf(target) - rowOf(anchor!)).toBe(sign * Math.floor(count! / 10));
    }
  });
});

describe('stones with gaps', () => {
  it('are told by the way from the nearest number, and by their own slip', () => {
    expect(pathTo(56, [34])).toEqual({ from: 34, steps: ['right', 'right', 'down', 'down'] });
    expect(pathTo(34, [36, 90])).toEqual({ from: 36, steps: ['left', 'left'] });
    expect(pathTo(34, [])).toBeNull();
    expect(slipRule(36, 35, [34], 'gapSquare')).toBe('gap');
    expect(slipRule(36, 63, [34], 'gapSquare')).toBe('swapped');
    expect(slipRule(36, 35, [34])).toBe('apart');
  });
});

/** Every turn of one level over many rounds. */
function createRoundsOf(id: string) {
  return SEEDS.flatMap((seed) => [...createRound(gardenStage(id)!, seeded(seed))]);
}

describe('finding a stone', () => {
  const finds = turnsOf('find');

  it('comes on levels 11, 12, 13 and 18 with every kind of clue', () => {
    expect(new Set(finds.map(({ stage }) => stage.stage))).toEqual(new Set([11, 12, 13, 18]));
    expect(new Set(finds.map(({ item }) => item.clue!.kind))).toEqual(
      new Set([
        'number',
        'tensOnes',
        'rowsAbove',
        'rowsBelow',
        'after',
        'before',
        'rowEnd',
        'rowStart',
        'plus',
        'minus',
        'partner',
      ]),
    );
  });

  it('tells the truth, whatever the clue', () => {
    for (const { stage, item } of finds) {
      const { kind, target, count, anchor } = item.clue!;
      expect(stage.find!.clues).toContain(kind);
      expect(target).toBeGreaterThanOrEqual(1);
      expect(target).toBeLessThanOrEqual(100);
      if (kind === 'tensOnes') {
        // "4 tens and 7 ones": both parts are there to be read.
        expect(Math.floor(target / 10)).toBeGreaterThan(0);
        expect(target % 10).toBeGreaterThan(0);
      }
      if (kind === 'rowsAbove') expect(target).toBe(anchor! - 10 * count!);
      if (kind === 'rowsBelow') expect(target).toBe(anchor! + 10 * count!);
      if (kind === 'rowsAbove' || kind === 'rowsBelow') {
        expect(count).toBeGreaterThanOrEqual(1);
        expect(count).toBeLessThanOrEqual(4);
      }
      if (kind === 'after') expect(target).toBe(anchor! + 1);
      if (kind === 'before') expect(target).toBe(anchor! - 1);
      if (kind === 'rowEnd') expect(target).toBe(count! * 10);
      if (kind === 'rowStart') expect(target).toBe((count! - 1) * 10 + 1);
      if (kind === 'rowEnd' || kind === 'rowStart') {
        expect(count).toBeGreaterThanOrEqual(2);
        expect(count).toBeLessThanOrEqual(9);
      }
    }
  });

  it('shows the number a clue leans on, and no other', () => {
    for (const { item } of finds) {
      const { kind, anchor } = item.clue!;
      const leans = !['number', 'tensOnes', 'rowEnd', 'rowStart'].includes(kind);
      expect(anchor !== undefined).toBe(leans);
      expect(item.given).toEqual(leans ? [anchor] : []);
      expect(item.cells).toEqual([]);
      expect(asks(item)).toEqual([]);
      expect(goal(item)).toBe(item.clue!.target);
      expect(litBy(item)).toEqual([item.clue!.target, ...item.given]);
    }
  });

  it('never asks for a stone that is on show: a ruler, or one lit earlier in the round', () => {
    for (const stage of gardenStages.filter((stage) => stage.find))
      for (const seed of SEEDS) {
        const rulers = rulerStones(stage.find!);
        const lit = new Set<number>();
        for (const item of createRound(stage, seeded(seed))) {
          if (item.task === 'find') {
            expect(rulers).not.toContain(item.clue!.target);
            expect(lit.has(item.clue!.target)).toBe(false);
          }
          for (const stone of litBy(item)) lit.add(stone);
        }
      }
  });

  it('keeps the top row and left column as rulers at first, then only the corners', () => {
    expect(rulerStones(gardenStage('garden-11')!.find!)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 21, 31, 41, 51, 61, 71, 81, 91,
    ]);
    expect(rulerStones(gardenStage('garden-12')!.find!)).toEqual([1, 10, 91, 100]);
  });

  it('asks every kind of riddle before one comes again', () => {
    const stage = gardenStage('garden-12')!;
    for (const seed of SEEDS) {
      const kinds = createRound(stage, seeded(seed)).map((item) => item.clue!.kind);
      expect(new Set(kinds.slice(0, stage.find!.clues.length)).size).toBe(stage.find!.clues.length);
    }
  });

  it('says what was right about a wrong stone: the column, the row or neither', () => {
    expect(findSlip(47, 37)).toBe('findRow');
    expect(findSlip(47, 87)).toBe('findRow');
    expect(findSlip(47, 45)).toBe('findStone');
    expect(findSlip(47, 50)).toBe('findStone');
    expect(findSlip(47, 58)).toBe('findBoth');
  });
});

describe('ways and finds, level by level', () => {
  // Families light the same stones again and again: they have a spec of their own.
  const late = gardenStages.filter((stage) => stage.tasks && !stage.family);
  const rounds = late.flatMap((stage) =>
    SEEDS.map((seed) => ({ stage, items: createRound(stage, seeded(seed)) })),
  );

  it('deal their kinds of turn in order and end on the last kind', () => {
    expect(late.map((stage) => stage.stage)).toEqual([9, 10, 17, 11, 12, 18, 13]);
    for (const { stage, items } of rounds) {
      expect(items).toHaveLength(stage.turns);
      expect(items.map((item) => item.task)).toEqual(items.map((_, turn) => taskOf(stage, turn)));
      expect(items.map((item) => item.finale)).toEqual(
        items.map((_, index) => index === items.length - 1),
      );
      expect(items.at(-1)!.task).toBe(stage.tasks!.at(-1));
    }
    const master = gardenStage('garden-13')!;
    expect(Array.from({ length: master.turns }, (_, turn) => taskOf(master, turn))).toEqual([
      'find',
      'way',
      'fill',
      'find',
      'way',
      'fill',
      'find',
      'way',
      'fill',
    ]);
  });

  it('keep every turn off the stones lit before it', () => {
    for (const { items } of rounds) {
      const lit = new Set<number>();
      for (const item of items) {
        const fresh =
          item.task === 'way'
            ? item.route!
            : item.task === 'find'
              ? [item.clue!.target]
              : item.cells;
        for (const stone of fresh) expect(lit.has(stone)).toBe(false);
        for (const stone of litBy(item)) lit.add(stone);
      }
    }
  });

  it('give the master level cut-outs with one number, like the big pieces', () => {
    for (const { stage, items } of rounds)
      for (const item of items.filter((item) => item.task === 'fill')) {
        expect(stage.stage).toBe(13);
        expect(item.given).toHaveLength(1);
        expect(item.cells).toContain(item.given[0]);
        expect(item.cells.length).toBeGreaterThanOrEqual(4);
        expect(connected(item.cells)).toBe(true);
        expect(asks(item)).toEqual(blanks(item));
        expect(goal(item)).toBeNull();
      }
  });

  it('bring a missed turn back as the same kind, before the moon piece', () => {
    for (const stage of late) {
      const items = createRound(stage, seeded(5));
      for (let index = 0; index < items.length - 1; index++) {
        const again = withRepeat(stage, items, index, 0, seeded(index + 1))!;
        const repeat = again.at(-2)!;
        expect(again).toHaveLength(items.length + 1);
        expect(again.at(-1)).toBe(items.at(-1));
        expect(repeat.task).toBe(items[index].task);
        expect(repeat.finale).toBe(false);
        if (repeat.task === 'find') expect(repeat.clue!.kind).toBe(items[index].clue!.kind);
        if (repeat.task === 'way') expect(repeat.ground).toBe(items[index].ground);
      }
      expect(withRepeat(stage, items, 0, MAX_REPEATS, seeded(1))).toBeNull();
    }
  });

  it('time a turn by its work: a find is one stone, a way half its arrows', () => {
    const [find] = createRound(gardenStage('garden-11')!, seeded(2));
    expect(turnWork(find)).toBe(1);
    for (const { item } of turnsOf('way'))
      expect(turnWork(item)).toBe(Math.max(1, Math.ceil(item.steps!.length / 2)));
    for (const { item } of turnsOf('fill')) expect(turnWork(item)).toBe(blanks(item).length);
    const [low, high] = paceRange('normal', gardenStage('garden-11')!);
    expect(low).toBe(high);
    expect(low).toBe(turnSeconds('normal', 1));
    const [short, long] = paceRange('normal', gardenStage('garden-13')!);
    expect(short).toBe(turnSeconds('normal', 1));
    expect(long).toBeGreaterThan(short);
  });

  it('need three stars for mastery only on the master level', () => {
    expect(late.filter((stage) => stage.strict).map((stage) => stage.stage)).toEqual([13]);
  });
});
