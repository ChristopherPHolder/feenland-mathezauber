import {
  allBricks,
  answersIn,
  brokenHint,
  buildRows,
  canWorkOut,
  deduce,
  effortOf,
  fewestSwaps,
  fillOrder,
  findsStart,
  firstBrick,
  nextBrick,
  generateWall,
  gemsFor,
  generateWorld,
  hintFor,
  isFast,
  isSolvable,
  kindOf,
  levels,
  maxGems,
  ratingFor,
  rulesFor,
  rulesOf,
  seededRandom,
  solve,
  swapped,
  tapsOf,
  topOf,
  trollSeconds,
  twinOf,
  valueOf,
  Wall,
  WallLevel,
  wallOnShow,
  wallsFor,
  levelAfter,
  levelPosition,
  fixUpWall,
  slipFor,
  wallToFixUp,
} from './number-wall';

describe('number wall generator', () => {
  const samples = (level: WallLevel, count = 200) =>
    Array.from({ length: count }, (_, seed) =>
      generateWall(level, seededRandom(seed + 1), seed % wallsFor(level)),
    );

  it('builds every brick above as the sum of the two below, or the product in a times wall', () => {
    for (const level of levels)
      for (const wall of samples(level)) {
        expect(!!wall.times).toBe(!!rulesOf(wall).times);
        for (let row = 1; row < wall.rows.length; row++)
          wall.rows[row]!.forEach((value, col) => {
            const [a, b] = [wall.rows[row - 1]![col]!, wall.rows[row - 1]![col + 1]!];
            expect(value).toBe(wall.times ? a * b : a + b);
          });
      }
  });

  it('keeps bottom bricks and the top brick within the level range', () => {
    for (const level of levels) {
      for (const wall of samples(level)) {
        const rules = rulesOf(wall);
        const scale = rules.unit ?? 1;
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
    expect(levels).toHaveLength(20);
    expect([...levels].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    // The walls grow until the times walls start small again.
    const adding = levels.filter((level) => !rulesFor(level).times && level !== 20);
    const rowCounts = adding.map((level) => rulesFor(level).rowCount);
    expect(rowCounts).toEqual([...rowCounts].sort((a, b) => a - b));
    expect(levels.slice(-3)).toEqual([17, 18, 20]);
    // The first eleven keep their order, so nobody's next level jumps back.
    expect(levels.filter((level) => level <= 11)).toEqual([5, 1, 2, 6, 7, 3, 4, 8, 9, 10, 11]);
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
        expect(solve(wall.rows, wall.missing, wall)).toEqual(wall.rows);
      }
  });

  it('finds a real wall for every place in every run, never the fallback', () => {
    for (const level of levels)
      for (let step = 0; step < wallsFor(level); step++)
        for (let seed = 1; seed <= 60; seed++) {
          const wall = generateWall(level, seededRandom(seed * 31 + step), step);
          const rules = rulesFor(level, step);
          expect(wall.step).toBe(step);
          expect(kindOf(wall), `level ${level}, wall ${step}`).toBe(rules.kind ?? 'gaps');
          if (rules.kind === 'order') expect(wall.missing).toEqual([]);
          else if (rules.pattern !== 'buildUp')
            expect(wall.missing, `level ${level}, wall ${step}`).toHaveLength(rules.missingCount);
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
    for (const level of [8, 10, 11, 14] as const)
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

describe('the new kinds of walls', () => {
  const samples = (level: WallLevel, count = 240) =>
    Array.from({ length: count }, (_, seed) =>
      generateWall(level, seededRandom(seed + 1), seed % wallsFor(level)),
    );
  const ofKind = (kind: string) =>
    levels.flatMap((level) => samples(level, 120)).filter((wall) => kindOf(wall) === kind);

  it('hides twins that hold the same number, under a top they halve', () => {
    for (const wall of samples(12)) {
      expect(wall.rows).toEqual([[wall.rows[0]![0]!, wall.rows[0]![0]!], [wall.rows[0]![0]! * 2]]);
      expect(wall.missing).toHaveLength(2);
      expect(answersIn(wall)).toBe(1);
    }
    for (const wall of ofKind('twins')) {
      const [left, right] = wall.twins!;
      expect(valueOf(wall, left)).toBe(valueOf(wall, right));
      expect([twinOf(wall, left), twinOf(wall, right)]).toEqual([right, left]);
      expect(solve(wall.rows, wall.missing, wall)).toEqual(wall.rows);
      // Only being twins gives them away: without that the wall has no answer.
      expect(solve(wall.rows, wall.missing)).toBeUndefined();
      expect(hintFor(wall, left, [])).toEqual({
        kind: 'twins',
        target: valueOf(wall, { row: 1, col: left.col }),
      });
      // The third brick of a bigger wall is no triplet.
      expect(wall.rows[0]!.filter((value) => value === valueOf(wall, left))).toHaveLength(2);
    }
  });

  it('always has 100 on top of level 14, on show, and works down from it', () => {
    const fives = samples(14).filter((wall) => wall.rows[0]!.some((value) => value % 10));
    expect(fives.length).toBeGreaterThan(100);
    for (const wall of samples(14)) {
      expect(wall.rows[2]).toEqual([100]);
      expect(wall.missing.every((brick) => brick.row < 2)).toBe(true);
      expect(deduce(wall)!.subtractions).toBe(wall.missing.length);
    }
  });

  /** Every way to change one brick of a wall so that all of it fits. */
  const repairs = (rows: readonly (readonly number[])[]) => {
    const found: { row: number; col: number; value: number }[] = [];
    rows.forEach((line, row) =>
      line.forEach((shown, col) => {
        for (let value = 0; value <= 200; value++) {
          if (value === shown) continue;
          const changed = rows.map((one, r) =>
            one.map((old, c) => (r === row && c === col ? value : old)),
          );
          if (buildRows(changed[0]!).join('|') === changed.map((one) => one.join()).join('|'))
            found.push({ row, col, value });
        }
      }),
    );
    return found;
  };

  it('swaps one brick for a wrong one, and only one single change puts the wall right', () => {
    const walls = ofKind('wrong');
    expect(walls.length).toBeGreaterThan(100);
    const rows = new Set<number>();
    for (const wall of walls) {
      const [brick] = wall.missing;
      rows.add(brick!.row);
      const shown = wallOnShow(wall, false, []);
      expect(shown.missing).toEqual([]);
      expect(valueOf(shown, brick!)).toBe(wall.wrong);
      expect(wall.wrong).toBeGreaterThan(0);
      expect(repairs(shown.rows)).toEqual([{ ...brick, value: valueOf(wall, brick!) }]);
      // Once it is found, it is a gap like any other.
      expect(wallOnShow(wall, true, [])).toBe(wall);
      expect([tapsOf(wall, false), tapsOf(wall, true)]).toEqual(['all', 'gaps']);
    }
    expect([...rows].sort((a, b) => a - b)).toEqual([0, 1, 2]);
  });

  it('names three bricks that do not fit, with the wrong one among them, and not which', () => {
    for (const wall of ofKind('wrong')) {
      const hint = brokenHint(wall);
      if (hint.kind !== 'broken') throw new Error('no broken rule');
      expect(hint.left + hint.right).not.toBe(hint.above);
      const { row, col } = hint.parent;
      const three = [hint.parent, { row: row - 1, col }, { row: row - 1, col: col + 1 }];
      expect(three).toContainEqual(wall.missing[0]);
      expect(Object.keys(hint).sort()).toEqual(['above', 'kind', 'left', 'parent', 'right']);
    }
  });

  it('starts loose bricks off the wanted top, a swap or two away', () => {
    const swaps = new Set<number>();
    for (const wall of ofKind('order')) {
      const wish = wall.rows.at(-1)![0]!;
      expect(topOf(wall.start!)).not.toBe(wish);
      expect([...wall.start!].sort((a, b) => a - b)).toEqual(
        [...wall.rows[0]!].sort((a, b) => a - b),
      );
      expect(new Set(wall.start).size).toBe(wall.start!.length);
      swaps.add(fewestSwaps(wall.start!, wish)!);
      expect(wallOnShow(wall, false, wall.start!).rows).toEqual(buildRows(wall.start!));
      expect(firstBrick(wall)).toBeUndefined();
    }
    expect([...swaps].sort((a, b) => a - b)).toEqual([1, 2]);
  });

  it('counts the middle brick twice: outer bricks can change places, the middle one cannot', () => {
    expect(topOf([2, 5, 3])).toBe(15);
    expect(topOf(swapped([2, 5, 3], 0, 2))).toBe(15);
    expect(topOf(swapped([2, 5, 3], 0, 1))).toBe(12);
    expect(fewestSwaps([2, 5, 3], 12)).toBe(1);
    expect(fewestSwaps([1, 2, 3, 4], topOf([2, 1, 4, 3]))).toBe(0);
    expect(fewestSwaps([1, 2, 3, 4], 99)).toBeUndefined();
  });

  it('keeps every step of a times wall inside the times tables', () => {
    for (const wall of [...samples(17), ...samples(18)]) {
      expect(wall.times).toBe(true);
      for (let row = 1; row < wall.rows.length; row++)
        for (const value of wall.rows[row - 1]!) {
          expect(value).toBeGreaterThan(0);
          expect(value).toBeLessThanOrEqual(10);
        }
      expect(solve(wall.rows, wall.missing, wall)).toEqual(wall.rows);
    }
    expect(samples(17).some((wall) => wall.missing[0]!.row === 0)).toBe(true);
    expect(samples(18).some((wall) => wall.missing.length === 2)).toBe(true);
  });

  it('builds five rows that need steps both up and down', () => {
    for (const wall of samples(19)) {
      expect(wall.rows).toHaveLength(5);
      const { subtractions } = deduce(wall)!;
      expect(subtractions).toBeGreaterThan(0);
      expect(wall.missing.length - subtractions).toBeGreaterThan(0);
      expect(findsStart(wall)).toBe(true);
    }
  });

  it('takes every kind in turn on the last level', () => {
    const kinds = generateWorld(20, seededRandom(3)).map((wall) =>
      wall.times ? 'times' : `${kindOf(wall)} ${wall.rows.length}`,
    );
    expect(kinds).toEqual(['twins 3', 'wrong 3', 'order 4', 'times', 'gaps 5']);
  });

  it('never repeats a wall in a run of the new levels', () => {
    for (const level of levels.filter((level) => level > 11))
      for (let seed = 1; seed <= 20; seed++) {
        const world = generateWorld(level, seededRandom(seed));
        const bottoms = world.map((wall) =>
          (wall.start ? [...wall.rows[0]!].sort((a, b) => a - b) : wall.rows[0]!).join(),
        );
        expect(new Set(bottoms).size, `level ${level}`).toBe(world.length);
      }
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
        const wall = generateWall(level, seededRandom(seed), seed % wallsFor(level));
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
  it('gives the troll more seconds the more a wall asks', () => {
    const quick = (level: WallLevel, step = 0) =>
      trollSeconds('quick', effortOf(generateWall(level, seededRandom(5), step)));
    expect([quick(5), quick(12), quick(17)]).toEqual([20, 20, 20]);
    // Finding a wrong brick and putting it right, and trying three or four loose bricks.
    expect([quick(15), quick(16), quick(16, 4)]).toEqual([40, 40, 50]);
    expect([quick(18), quick(18, 2)]).toEqual([50, 40]);
    expect([quick(19), quick(19, 3)]).toEqual([50, 60]);
    expect(quick(20)).toBe(30);
  });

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
        const missed = generateWall(level, random, sample % wallsFor(level));
        const fixUp = fixUpWall(missed, random);
        expect(fixUp.missing).toEqual(missed.missing);
        expect(fixUp.twins).toEqual(missed.twins);
        expect([fixUp.step, kindOf(fixUp), fixUp.times]).toEqual([
          missed.step,
          kindOf(missed),
          missed.times,
        ]);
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

  it('spots adding in a times wall, taking away instead of sharing, and both twins in one', () => {
    const product: Wall = {
      level: 17,
      times: true,
      rows: [[4, 6], [24]],
      missing: [{ row: 1, col: 0 }],
    };
    const top = { row: 1, col: 0 };
    expect(hintFor(product, top, [])).toEqual({ kind: 'multiply', left: 4, right: 6 });
    expect(slipFor(product, top, [], 10)).toEqual({ kind: 'addedFactors', left: 4, right: 6 });
    const left = { row: 0, col: 0 };
    const share: Wall = { ...product, missing: [left] };
    expect(hintFor(share, left, [])).toEqual({ kind: 'share', known: 6, target: 24 });
    expect(slipFor(share, left, [], 18)).toEqual({ kind: 'tookFactor', known: 6, target: 24 });
    // 2 × 2 is 2 + 2, and 4 : 2 is 4 − 2: the right answer is no slip.
    const two: Wall = { ...product, rows: [[2, 2], [4]] };
    expect(slipFor(two, top, [], 4)).toBeUndefined();
    expect(slipFor({ ...two, missing: [left] }, left, [], 2)).toBeUndefined();
    const twins: Wall = {
      level: 12,
      rows: [[7, 7], [14]],
      missing: [left, { row: 0, col: 1 }],
      twins: [left, { row: 0, col: 1 }],
    };
    expect(slipFor(twins, left, [], 14)).toEqual({ kind: 'bothTwins', target: 14 });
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
