import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  blanks,
  CHANGE,
  colOf,
  createRound,
  FIREFLIES,
  firefliesLeft,
  GARDEN_PACES,
  gardenLevels,
  gardenPosition,
  gardenStage,
  gardenStages,
  isMastered,
  linkBetween,
  MAX_REPEATS,
  nextBlank,
  paceRange,
  parseGardenPace,
  roundStars,
  rowOf,
  SIDE,
  slipRule,
  stepFrom,
  stoneAt,
  turnPoints,
  turnSeconds,
  wayTo,
  WAYS,
  withRepeat,
  type GardenItem,
  type Link,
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
  it('lists eight levels with stable ids and a topic each', () => {
    expect(gardenLevels.map((level) => level.id)).toEqual(
      gardenStages.map((stage) => `garden-${stage.stage}`),
    );
    expect(gardenLevels).toHaveLength(8);
    expect(gardenLevels.every((level) => level.format === 'garden' && level.group)).toBe(true);
    expect(gardenStage('garden-4')?.trick).toBe('cross');
    expect(gardenStage('garden-99')).toBeUndefined();
    expect(gardenStage('clock-1')).toBeUndefined();
    expect(gardenPosition(gardenStage('garden-3')!)).toBe(3);
  });
});

describe('garden rounds', () => {
  const rounds = gardenStages.flatMap((stage) =>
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

  it('keeps every cut-out on the board, in counting order, in one piece', () => {
    for (const { items } of rounds)
      for (const item of items) {
        expect(
          item.cells.every((stone) => Number.isInteger(stone) && stone >= 1 && stone <= 100),
        ).toBe(true);
        expect([...item.cells].sort((a, b) => a - b)).toEqual(item.cells);
        expect(new Set(item.cells).size).toBe(item.cells.length);
        expect(connected(item.cells)).toBe(true);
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
    for (const stage of gardenStages)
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
