import {
  allBricks,
  canWorkOut,
  deduce,
  fillOrder,
  firstBrick,
  nextBrick,
  generateWall,
  gemsFor,
  generateWorld,
  hintFor,
  isFast,
  isSolvable,
  levels,
  maxGems,
  ratingFor,
  rulesFor,
  seededRandom,
  solve,
  trollSeconds,
  valueOf,
  Wall,
  WallLevel,
  wallsFor,
  levelAfter,
  levelPosition,
  fixUpWall,
  slipFor,
  wallToFixUp,
} from './number-wall';

describe('number wall generator', () => {
  const samples = (level: WallLevel, count = 200) =>
    Array.from({ length: count }, (_, seed) => generateWall(level, seededRandom(seed + 1)));

  it('builds every brick above as the sum of the two bricks below', () => {
    for (const level of levels)
      for (const wall of samples(level))
        for (let row = 1; row < wall.rows.length; row++)
          wall.rows[row]!.forEach((value, col) =>
            expect(value).toBe(wall.rows[row - 1]![col]! + wall.rows[row - 1]![col + 1]!),
          );
  });

  it('keeps bottom bricks and the top brick within the level range', () => {
    for (const level of levels) {
      const rules = rulesFor(level);
      const scale = rules.tens ? 10 : 1;
      for (const wall of samples(level)) {
        expect(wall.rows).toHaveLength(rules.rowCount);
        for (const value of wall.rows[0]!) {
          expect(value).toBeGreaterThanOrEqual(rules.minBottom * scale);
          expect(value).toBeLessThanOrEqual(rules.maxBottom * scale);
          expect(value % scale).toBe(0);
        }
        expect(wall.rows[wall.rows.length - 1]![0]).toBeLessThanOrEqual(rules.maxTop);
        expect(wall.rows[0]!.filter((value) => value === 0).length).toBeLessThanOrEqual(1);
      }
    }
  });

  it('places missing bricks according to the level pattern', () => {
    for (const wall of samples(1)) expect(wall.missing).toEqual([{ row: 1, col: 0 }]);
    for (const wall of samples(2)) {
      expect(wall.missing).toHaveLength(1);
      expect(wall.missing[0]!.row).toBe(0);
    }
    const level3Rows = new Set<number>();
    for (const wall of samples(3)) {
      expect(wall.missing).toHaveLength(1);
      level3Rows.add(wall.missing[0]!.row);
    }
    expect([...level3Rows].sort((a, b) => a - b)).toEqual([0, 1, 2]);
    for (const wall of samples(4)) {
      expect(wall.missing).toHaveLength(2);
      expect(wall.missing.some((brick) => brick.row === 0)).toBe(true);
      expect(wall.missing[0]).not.toEqual(wall.missing[1]);
    }
    // Build-up levels hide everything above the bottom row.
    for (const level of [7, 9] as const)
      for (const wall of samples(level, 50)) {
        expect(wall.missing).toHaveLength(allBricks(wall).length - wall.rows[0]!.length);
        expect(wall.missing.every((brick) => brick.row > 0)).toBe(true);
      }
    for (const level of [10, 11] as const)
      for (const wall of samples(level, 50)) {
        expect(wall.rows).toHaveLength(4);
        expect(wall.missing).toHaveLength(3);
        expect(wall.missing.some((brick) => brick.row === 0)).toBe(true);
      }
  });

  it('orders levels from small walls to four rows and sizes each run', () => {
    expect(levels).toHaveLength(11);
    expect([...levels].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const rowCounts = levels.map((level) => rulesFor(level).rowCount);
    expect(rowCounts).toEqual([...rowCounts].sort((a, b) => a - b));
    expect(levelPosition(levels[0]!)).toBe(1);
    expect(levelAfter(levels.at(-1)!)).toBeUndefined();
    expect(levelAfter(5)).toBe(1);
    for (const level of levels) {
      expect(wallsFor(level)).toBeGreaterThanOrEqual(4);
      expect(wallsFor(level)).toBeLessThanOrEqual(8);
    }
  });

  it('only produces walls with exactly one solution', () => {
    for (const level of levels)
      for (const wall of samples(level)) {
        expect(isSolvable(wall)).toBe(true);
        expect(solve(wall.rows, wall.missing)).toEqual(wall.rows);
      }
  });

  it('is deterministic for the same seed and varies across seeds', () => {
    expect(generateWall(3, seededRandom(42))).toEqual(generateWall(3, seededRandom(42)));
    const walls = samples(1, 30).map((wall) => wall.rows[0]!.join());
    expect(new Set(walls).size).toBeGreaterThan(10);
  });

  it('refuses walls whose missing bricks cannot be determined', () => {
    const rows = [[3, 4, 5], [7, 9], [16]];
    expect(
      solve(rows, [
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ]),
    ).toBeUndefined();
    expect(
      solve(rows, [
        { row: 0, col: 0 },
        { row: 2, col: 0 },
      ]),
    ).toEqual(rows);
  });

  it('makes the top levels need take-aways, and the giant wall a climb down row by row', () => {
    for (const level of [8, 10, 11] as const)
      for (const wall of samples(level))
        expect(deduce(wall)!.subtractions, `level ${level}`).toBeGreaterThanOrEqual(2);
    for (const wall of samples(11)) expect(deduce(wall)!.bottomDepth).toBeGreaterThanOrEqual(2);
    // Easier levels keep their quick one-step walls.
    expect(samples(4).some((wall) => deduce(wall)!.subtractions === 1)).toBe(true);
  });

  it('counts the steps a child needs to work a wall out', () => {
    // 3 4 5 → 7 9 → 16, with the left bottom brick and the brick above it hidden: 7 comes from
    // 16 − 9, then 3 from 7 − 4, two take-aways one row after the other.
    const deep: Wall = {
      level: 4,
      rows: [[3, 4, 5], [7, 9], [16]],
      missing: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
      ],
    };
    expect(deduce(deep)).toEqual({ subtractions: 2, bottomDepth: 2 });
    expect(deduce({ ...deep, missing: [...deep.missing, { row: 2, col: 0 }] })).toBeUndefined();
  });

  it('creates a world of distinct consecutive walls', () => {
    const world = generateWorld(2, seededRandom(7));
    expect(world).toHaveLength(wallsFor(2));
    for (let index = 1; index < world.length; index++)
      expect(world[index]!.rows[0]!.join()).not.toBe(world[index - 1]!.rows[0]!.join());
  });
});

describe('number wall hints', () => {
  const wall: Wall = {
    level: 4,
    rows: [[3, 4, 5], [7, 9], [16]],
    missing: [
      { row: 0, col: 0 },
      { row: 2, col: 0 },
    ],
  };

  it('explains a missing top as an addition', () => {
    expect(hintFor(wall, { row: 2, col: 0 }, [])).toEqual({
      kind: 'add',
      left: 7,
      right: 9,
    });
  });

  it('explains a missing bottom brick as completing to the brick above', () => {
    expect(hintFor(wall, { row: 0, col: 0 }, [])).toEqual({
      kind: 'complete',
      known: 4,
      target: 7,
    });
  });

  it('asks for the other brick first when nothing around is visible yet', () => {
    const chained: Wall = {
      ...wall,
      missing: [
        { row: 1, col: 0 },
        { row: 2, col: 0 },
      ],
    };
    expect(hintFor(chained, { row: 2, col: 0 }, [])).toEqual({ kind: 'fillOther' });
    expect(hintFor(chained, { row: 2, col: 0 }, [{ row: 1, col: 0 }])).toEqual({
      kind: 'add',
      left: 7,
      right: 9,
    });
  });

  it('never lights up a brick that cannot be worked out yet', () => {
    const chained: Wall = {
      level: 4,
      rows: [[3, 4, 5], [7, 9], [16]],
      missing: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
      ],
    };
    expect(canWorkOut(chained, { row: 0, col: 0 }, [])).toBe(false);
    expect(canWorkOut(chained, { row: 1, col: 0 }, [])).toBe(true);
    expect(nextBrick(chained, [])).toEqual({ row: 1, col: 0 });
    expect(nextBrick(chained, [{ row: 1, col: 0 }])).toEqual({ row: 0, col: 0 });
    // Finding where to start is part of the puzzle on the levels that hide bricks above and below.
    expect(firstBrick(chained)).toBeUndefined();
    expect(firstBrick({ ...chained, level: 3, missing: [{ row: 0, col: 1 }] })).toEqual({
      row: 0,
      col: 1,
    });
    for (const level of levels)
      for (let seed = 1; seed <= 40; seed++) {
        const wall = generateWall(level, seededRandom(seed));
        let filled: { row: number; col: number }[] = [];
        for (let brick = nextBrick(wall, filled); brick; brick = nextBrick(wall, filled)) {
          expect(canWorkOut(wall, brick, filled)).toBe(true);
          filled = [...filled, brick];
        }
        expect(filled).toHaveLength(wall.missing.length);
      }
  });

  it('fills bottom bricks before the bricks that depend on them', () => {
    expect(fillOrder(wall)).toEqual([
      { row: 0, col: 0 },
      { row: 2, col: 0 },
    ]);
    expect(allBricks(wall)).toHaveLength(6);
    expect(valueOf(wall, { row: 1, col: 1 })).toBe(9);
  });
});

describe('number wall pacing and rewards', () => {
  it('sends no troll in cozy mode and gives more time for more missing bricks', () => {
    expect(trollSeconds('relaxed', 2)).toBeUndefined();
    expect(trollSeconds('slow', 1)).toBe(60);
    expect(trollSeconds('slow', 2)).toBe(90);
    expect(trollSeconds('steady', 1)).toBe(40);
    expect(trollSeconds('steady', 2)).toBe(60);
    expect(trollSeconds('quick', 1)).toBe(20);
    expect(trollSeconds('quick', 2)).toBe(30);
  });

  it('awards gems for building, first-try bricks and beating the troll', () => {
    expect(gemsFor({ misses: 2 })).toBe(1);
    expect(gemsFor({ misses: 0 })).toBe(2);
    expect(gemsFor({ misses: 0, trollProgress: 0.2 })).toBe(3);
    expect(gemsFor({ misses: 1, trollProgress: 0.9 })).toBe(1);
    expect(isFast({ misses: 0, trollProgress: 0.49 })).toBe(true);
    expect(isFast({ misses: 0 })).toBe(false);
  });

  it('rates a world from its share of possible gems', () => {
    expect(maxGems(true)).toBe(15);
    expect(maxGems(false)).toBe(10);
    expect(ratingFor(15, true)).toBe(3);
    expect(ratingFor(12, true)).toBe(3);
    expect(ratingFor(11, true)).toBe(2);
    expect(ratingFor(7, true)).toBe(1);
    expect(ratingFor(8, false)).toBe(3);
    expect(ratingFor(5, false)).toBe(2);
    expect(ratingFor(4, false)).toBe(1);
  });
});

describe('fix-up walls', () => {
  it('keeps the missed wall’s gaps and gives it new numbers that still need the same steps', () => {
    const random = seededRandom(408);
    for (const level of levels) {
      for (let sample = 0; sample < 40; sample++) {
        const missed = generateWall(level, random);
        const fixUp = fixUpWall(missed, random);
        expect(fixUp.missing).toEqual(missed.missing);
        expect(fixUp.rows[0]!.join()).not.toBe(missed.rows[0]!.join());
        expect(isSolvable(fixUp)).toBe(true);
        expect(deduce(fixUp)).toEqual(deduce(missed));
        expect(fixUp.rows.at(-1)![0]!).toBeLessThanOrEqual(rulesFor(level).maxTop);
      }
    }
  });

  it('brings back the wall missed most often, the earlier one on a tie, and none after a clean run', () => {
    const walls = generateWorld(4, seededRandom(7));
    expect(wallToFixUp(walls, [])).toBeUndefined();
    expect(wallToFixUp(walls, [0, 0, 0])).toBeUndefined();
    expect(wallToFixUp(walls, [0, 2, 0, 3])).toBe(walls[3]);
    expect(wallToFixUp(walls, [1, 0, 1])).toBe(walls[0]);
  });
});

describe('slips', () => {
  const takeAway: Wall = { level: 2, rows: [[12, 10], [22]], missing: [{ row: 0, col: 1 }] };
  const add: Wall = { level: 1, rows: [[9, 4], [13]], missing: [{ row: 1, col: 0 }] };

  it('spots adding where the wall takes away, and taking away where it adds', () => {
    expect(slipFor(takeAway, { row: 0, col: 1 }, [], 34)).toEqual({
      kind: 'addedInstead',
      known: 12,
      target: 22,
    });
    expect(slipFor(add, { row: 1, col: 0 }, [], 5)).toEqual({
      kind: 'tookAway',
      left: 9,
      right: 4,
    });
  });

  it('reads nothing into other wrong numbers or a brick that cannot be worked out yet', () => {
    expect(slipFor(takeAway, { row: 0, col: 1 }, [], 11)).toBeUndefined();
    expect(slipFor(add, { row: 1, col: 0 }, [], 12)).toBeUndefined();
    // 0 + 7: taking away gives the answer itself, so it is no slip.
    const zero: Wall = { level: 1, rows: [[0, 7], [7]], missing: [{ row: 1, col: 0 }] };
    expect(slipFor(zero, { row: 1, col: 0 }, [], 7)).toBeUndefined();
    const stuck: Wall = {
      level: 4,
      rows: [[3, 4, 5], [7, 9], [16]],
      missing: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
      ],
    };
    expect(slipFor(stuck, { row: 0, col: 0 }, [], 23)).toBeUndefined();
  });
});
