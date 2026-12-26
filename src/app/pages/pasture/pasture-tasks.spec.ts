import { describe, expect, it } from 'vite-plus/test';
import { pick, seeded, type Random } from '../../core/random';
import { pastureStages, type Recipe } from './pasture-levels';
import {
  allCells,
  cutSides,
  fenceLength,
  fenceOf,
  hasHole,
  isOne,
  isRectangle,
  mirrored,
  partsOf,
  rectCells,
  shapeKey,
  type Cells,
} from './pasture-shapes';
import {
  answerOf,
  answersOf,
  blockedBy,
  createRound,
  fenceIn,
  finished,
  funIn,
  grants,
  grow,
  helpFor,
  isUnfinished,
  judge,
  leastFence,
  makeTask,
  MAX_COMEBACKS,
  mostFence,
  mostTiles,
  parsePasturePace,
  pasturePoints,
  rectangles,
  roundStars,
  sunSeconds,
  taskKey,
  withComeback,
  type CountTask,
  type LayTask,
  type Task,
} from './pasture-tasks';

const ROUNDS = 120;
const rounds = pastureStages.flatMap((stage) =>
  Array.from({ length: ROUNDS }, (_, n) => ({
    stage,
    plan: createRound(stage, seeded(n * 7919 + stage.stage)),
  })),
);
const tasks: readonly Task[] = rounds.flatMap(({ plan }) => plan.tasks);
const lays = tasks.filter((task): task is LayTask => task.kind === 'lay');
const counts = tasks.filter((task): task is CountTask => task.kind === 'count');

/** How far a meadow is from an order: 0 when it fits. */
function distance(task: LayTask, cells: Cells): number {
  const { grid, order } = task;
  const fence = fenceIn(task, cells).length;
  const goal =
    order.fence === 'least'
      ? leastFence(cells.length)
      : order.fence === 'most'
        ? mostFence(cells.length)
        : (order.fence ?? fence);
  return (
    Math.abs(fence - goal) +
    (partsOf(grid, cells).length - 1) * 4 +
    order.wishes.filter((wish) => !grants(grid, cells, wish)).length * 3
  );
}

/**
 * Plays an order the way a child could: lays what is in the cart, then moves one tile at a time,
 * mostly to where it helps. It knows nothing of how the order was made.
 */
function build(task: LayTask, random: Random): { cells: Cells; moves: number } | null {
  const { grid, order, plot } = task;
  if (order.shape === 'plot') return { cells: plot, moves: plot.length };
  if (order.shape === 'mirror')
    // Every tile with a partner just as far from the line in the middle.
    return {
      cells: plot.filter((cell) => {
        const [col, row] = [cell % grid.cols, Math.floor(cell / grid.cols)];
        const partner =
          task.brook === 'up'
            ? row * grid.cols + grid.cols - 1 - col
            : (grid.rows - 1 - row) * grid.cols + col;
        return task.given!.includes(partner);
      }),
      moves: order.tiles!,
    };
  if (order.small) {
    const { small } = order;
    const cells = allCells(grid).filter((cell) => {
      const [col, row] = [cell % grid.cols, Math.floor(cell / grid.cols)].map((n) => n >> 1);
      return col < small.grid.cols && small.cells.includes(row * small.grid.cols + col);
    });
    return { cells, moves: cells.length };
  }
  if (order.full) {
    // Every rectangle with this fence, against the wall where there is one: the best of them.
    const boxes = allCells(grid)
      .map((cell) =>
        rectCells(grid, {
          col: 0,
          row: 0,
          wide: (cell % grid.cols) + 1,
          high: Math.floor(cell / grid.cols) + 1,
        }),
      )
      .filter((cells) => fenceIn(task, cells).length === order.fence)
      .sort((a, b) => b.length - a.length);
    return { cells: boxes[0], moves: boxes[0].length };
  }
  if (order.shape === 'rect' || task.brush === 'row') {
    for (const [wide, high] of rectangles(grid, order.tiles!)) {
      const cells = rectCells(grid, { col: 0, row: 0, wide, high });
      if (judge(task, cells) === null) return { cells, moves: cells.length };
    }
    return null;
  }
  const blocked = blockedBy(task.things);
  const tiles = order.tiles!;
  if (order.ring) {
    // Once round the pond, corners too, or one corner less; then on from there.
    const around = plot.filter((cell) =>
      blocked.some(
        (wet) =>
          Math.abs((cell % grid.cols) - (wet % grid.cols)) <= 1 &&
          Math.abs(Math.floor(cell / grid.cols) - Math.floor(wet / grid.cols)) <= 1,
      ),
    );
    for (let tries = 0; tries < 400; tries++) {
      const dropped = around.length > tiles ? pick(random, around) : -1;
      const seed = around.filter((cell) => cell !== dropped);
      const cells = grow(grid, blocked, tiles, 1.5, random, seed);
      if (cells && judge(task, cells) === null) return { cells, moves: tiles };
    }
    return null;
  }
  let cells: Cells = task.start;
  // It leans on the wall from the start, as the order says.
  if (task.wall && !cells.length) cells = [2];
  while (cells.length > tiles) cells = cells.slice(1);
  if (cells.length < tiles) cells = grow(grid, blocked, tiles, 0, random, cells) ?? cells;
  if (cells.length !== tiles) return null;
  let here = distance(task, cells);
  for (let moves = 0; moves < 30_000; moves++) {
    if (judge(task, cells) === null) return { cells, moves };
    const lifted = pick(random, cells);
    const free = plot.filter((cell) => !cells.includes(cell));
    const next = [...cells.filter((cell) => cell !== lifted), pick(random, free)];
    const there = distance(task, next);
    const heat = 0.6 + 0.6 * Math.sin(moves / 400);
    if (there <= here || random() < Math.exp((here - there) / heat)) {
      cells = next;
      here = there;
    }
  }
  return null;
}

describe('the orders of every level', () => {
  it('are many', () => {
    expect(tasks.length).toBeGreaterThan(9000);
  });

  // Kind by kind: together they can take longer than one test may.
  it.each([...new Set(lays.map(({ from }) => from))])('can all be built: %s', (from) => {
    const random = seeded(5);
    for (const task of lays.filter((one) => one.from === from)) {
      const built = build(task, random);
      expect(built, `${task.from} ${JSON.stringify(task.order)}`).not.toBeNull();
      const { cells } = built!;
      expect(judge(task, cells)).toBeNull();
      expect(cells.every((cell) => task.plot.includes(cell))).toBe(true);
      if (task.stock !== null) expect(cells.length).toBeLessThanOrEqual(task.stock);
    }
  });

  it('start from something that does not fit yet, on ground that is free', () => {
    for (const task of lays) {
      expect(judge(task, task.start), task.from).not.toBeNull();
      expect(task.plot.some((cell) => blockedBy(task.things).includes(cell))).toBe(false);
      expect(task.start.every((cell) => task.plot.includes(cell))).toBe(true);
      if (task.start.length) expect(isOne(task.grid, task.start)).toBe(true);
      if (task.from === 'sameTiles') expect(task.start).toHaveLength(task.order.tiles!);
      if (task.from === 'sameFence')
        expect(fenceLength(task.grid, task.start)).toBe(task.order.fence);
      if (task.from === 'biggest')
        expect(fenceIn(task, task.start)).toHaveLength(Number(task.order.fence));
    }
  });

  it('never ask for a fence where the pond makes it doubtful, nor show a meadow with a hole', () => {
    for (const task of tasks) {
      const pond = task.things.some(({ what }) => what === 'pond');
      if (task.kind === 'lay') {
        if (pond) expect(task.order.fence).toBeNull();
      } else if (task.kind === 'compare') {
        for (const cells of [task.left, task.right]) {
          expect(isOne(task.grid, cells)).toBe(true);
          expect(hasHole(task.grid, cells)).toBe(false);
        }
      } else if (task.from !== 'plot') {
        expect(task.things).toEqual([]);
        expect(hasHole(task.grid, task.cells)).toBe(false);
        expect(isOne(task.grid, task.cells)).toBe(true);
      }
    }
  });

  it('offer one right number among slips that are really wrong', () => {
    for (const task of tasks) {
      if (task.kind === 'compare' || !task.ask) continue;
      const cells = task.kind === 'lay' ? task.plot : task.cells;
      const fence = fenceLength(task.grid, cells);
      const { halves = [], wall } = task as CountTask;
      const cols = task.grid.cols;
      const truth = {
        // A half counts half; there is always an even number of them.
        tiles: cells.length - halves.length / 2,
        needed: cells.length,
        fence: wall ? fence - cells.filter((cell) => cell < cols).length : fence,
        missing: fence - ((task as CountTask).standing?.length ?? 0),
        rows: cells.length / cols,
      }[task.ask.what];
      expect(answerOf(task)).toBe(truth);
      const values = task.ask.options.map(({ value }) => value);
      expect(values.filter((value) => value === truth)).toHaveLength(1);
      expect(new Set(values).size).toBe(values.length);
      expect(values).toEqual([...values].sort((a, b) => a - b));
      expect(values.length).toBeGreaterThanOrEqual(3);
      expect(Math.min(...values)).toBeGreaterThan(0);
      expect(task.ask.options.filter(({ help }) => help === null)).toHaveLength(1);
    }
  });

  it('put the right number in every place', () => {
    for (const stage of [6, 7, 16, 17, 19]) {
      const places = new Set(
        rounds
          .filter((round) => round.stage.stage === stage)
          .flatMap(({ plan }) =>
            plan.tasks
              .filter((task) => task.kind === 'count')
              .map((task) => answersOf(task).indexOf(answerOf(task)!)),
          ),
      );
      expect(places.size).toBe(4);
    }
  });

  it('keep the rim of a rectangle free of clouds', () => {
    const cloudy = counts.filter(({ cloud, seen }) => cloud.length && !seen);
    expect(cloudy.length).toBeGreaterThan(200);
    for (const { grid, cells, cloud } of cloudy) {
      expect(isRectangle(grid, cells)).toBe(true);
      const rim = cells.filter((cell) => !cloud.includes(cell));
      const { cols } = grid;
      for (const list of [rim, cells])
        expect(new Set(list.map((cell) => cell % cols)).size).toBe(
          new Set(cells.map((cell) => cell % cols)).size,
        );
    }
  });

  it('show one half at the brook, and the clouds lie on nothing but the other', () => {
    const halves = tasks.filter(({ brook }) => brook);
    expect(halves.length).toBeGreaterThan(500);
    for (const task of halves) {
      const { grid, brook } = task;
      const [here, whole] =
        task.kind === 'count' ? [task.seen!, task.cells] : [(task as LayTask).given!, null];
      const other = mirrored(grid, here, brook!);
      expect(isOne(grid, [...here, ...other])).toBe(true);
      expect(hasHole(grid, [...here, ...other])).toBe(false);
      expect(here.some((cell) => other.includes(cell))).toBe(false);
      if (task.kind === 'count') {
        expect([...here, ...other].sort((a, b) => a - b)).toEqual(whole);
        expect(task.cloud).toHaveLength((grid.cols * grid.rows) / 2);
        expect(task.cloud.some((cell) => here.includes(cell))).toBe(false);
      } else {
        const { plot } = task as LayTask;
        expect(plot).toHaveLength((grid.cols * grid.rows) / 2);
        expect(other.every((cell) => plot.includes(cell))).toBe(true);
      }
    }
  });

  it('cut tiles in halves only where nothing lies beside them', () => {
    const cut = counts.filter(({ halves }) => halves);
    expect(cut.length).toBeGreaterThan(500);
    for (const { grid, cells, halves } of cut) {
      expect(halves!.length % 2).toBe(0);
      expect(new Set(halves!.map((half) => half >> 2)).size).toBe(halves!.length);
      const rim = fenceOf(grid, cells);
      for (const half of halves!) {
        expect(cells).toContain(half >> 2);
        for (const side of cutSides(grid, half)) expect(rim).toContain(side);
      }
      // At least two whole tiles: "1 whole tiles" is said nowhere.
      expect(cells.length - halves!.length).toBeGreaterThan(1);
    }
  });

  it('need the wall where there is one', () => {
    for (const task of tasks) {
      if (!task.wall) continue;
      if (task.kind === 'lay' && task.from === 'lean')
        expect(task.order.fence).toBeLessThan(leastFence(task.order.tiles!));
      if (task.kind === 'count')
        expect(task.cells.some((cell) => cell < task.grid.cols)).toBe(true);
    }
  });

  it('hide the rows, and nobody can see from the ground how many there are', () => {
    const hidden = counts.filter(({ from }) => from === 'hidden');
    expect(new Set(hidden.map(({ grid }) => grid.rows)).size).toBe(1);
    for (const { grid, seen, cloud, standing, cells } of hidden) {
      expect(seen).toHaveLength(grid.cols);
      expect(cloud).toHaveLength(grid.cols * (grid.rows - 1));
      // The back of the first row, and one piece at each end of it.
      if (standing.length) expect(standing).toHaveLength(grid.cols + 2);
      expect(cells.length).toBeGreaterThan(grid.cols);
    }
  });

  it('leave part of a fence standing, in one piece', () => {
    for (const { grid, cells, standing, from } of counts) {
      if (from !== 'missing') continue;
      const fence = fenceOf(grid, cells);
      expect(standing.length).toBeGreaterThanOrEqual(3);
      expect(standing.length).toBeLessThan(fence.length);
      expect(standing.every((edge) => fence.includes(edge))).toBe(true);
      expect(new Set(standing).size).toBe(standing.length);
    }
  });

  it('compare meadows of every kind, with the answer on every side', () => {
    const pairs = tasks.filter((task) => task.kind === 'compare');
    for (const task of pairs) {
      const tiles = task.left.length - task.right.length;
      const fence = fenceLength(task.grid, task.left) - fenceLength(task.grid, task.right);
      const size = task.what === 'tiles' ? tiles : fence;
      expect(answerOf(task)).toBe(size === 0 ? 'same' : size > 0 ? 'left' : 'right');
      expect(shapeKey(task.grid, task.left)).not.toBe(shapeKey(task.grid, task.right));
    }
    for (const what of ['tiles', 'fence'])
      expect(
        new Set(pairs.filter((task) => task.what === what).map((task) => answerOf(task))).size,
      ).toBe(3);
  });

  it('never repeat within a round, second chances included', () => {
    for (const { plan, stage } of rounds) {
      const more = withComeback(withComeback(plan, 0, seeded(3)), 1, seeded(4));
      expect(more.tasks).toHaveLength(plan.tasks.length + MAX_COMEBACKS);
      const keys = more.tasks.map(taskKey);
      expect(new Set(keys).size, `${stage.stage}: ${keys.join('\n')}`).toBe(keys.length);
      expect(more.comebackOf.slice(-3)).toEqual([0, 1, null]);
    }
  });
});

describe('judging a meadow', () => {
  const make = (recipe: Recipe) => makeTask(recipe, seeded(11)) as LayTask;
  const cells = (task: LayTask, ...lines: string[]) =>
    lines.flatMap((line, row) =>
      [...line].flatMap((sign, col) => (sign === '#' ? [row * task.grid.cols + col] : [])),
    );

  it('takes every shape that fits', () => {
    const free = make({ kind: 'free', tiles: [5, 5] });
    for (const shape of [['#####'], ['##', '###'], ['#', '#', '###'], [' # ', '###', ' # ']])
      expect(judge(free, cells(free, ...shape))).toBeNull();
    const rect = make({ kind: 'rect', tiles: [12] });
    for (const shape of [
      ['######', '######'],
      ['####', '####', '####'],
      ['###', '###', '###', '###'],
    ])
      expect(judge(rect, cells(rect, ...shape))).toBeNull();
  });

  it('says what is still wrong, the simplest thing first', () => {
    const free = make({ kind: 'free', tiles: [5, 5] });
    expect(judge(free, [])).toBe('helpEmpty');
    expect(judge(free, cells(free, '####'))).toBe('helpTiles');
    expect(judge(free, cells(free, '###', '   ##'))).toBe('helpCorner');
    expect(judge(free, cells(free, '###', '', '##'))).toBe('helpApart');
    const rect = make({ kind: 'rect', tiles: [6], other: true });
    expect(judge(rect, cells(rect, '####', '##'))).toBe('helpRect');
    const [wide, high] = rect.order.not!;
    expect(judge(rect, rectCells(rect.grid, { col: 0, row: 0, wide, high }))).toBe('helpOther');
    const same = make({ kind: 'sameTiles', tiles: 6, from: 14, to: 10 });
    expect(judge(same, cells(same, '#####'))).toBe('helpCart');
    expect(judge(same, cells(same, '######'))).toBe('helpFenceLong');
    expect(judge(same, cells(same, '###', '###'))).toBeNull();
    const longer = make({ kind: 'sameTiles', tiles: 6, from: 10, to: 14 });
    expect(judge(longer, cells(longer, '###', '###'))).toBe('helpFenceShort');
    const best = make({ kind: 'best', tiles: 9, fence: 'least' });
    expect(judge(best, cells(best, '######', '###'))).toBe('helpLeast');
    expect(judge(best, cells(best, '###', '###', '###'))).toBeNull();
  });

  it('takes a meadow round the pond only when the pond has grass on every side', () => {
    const ring = make({ kind: 'ring', pond: 1, tiles: [8, 8] });
    const pond = ring.things[0].cell;
    const { cols } = ring.grid;
    const round = [-cols - 1, -cols, -cols + 1, -1, 1, cols - 1, cols, cols + 1].map(
      (step) => pond + step,
    );
    expect(judge(ring, round)).toBeNull();
    expect(judge(ring, grow(ring.grid, [pond, pond + 1], 8, 1, seeded(2))!)).toBe('helpRing');
  });

  it('counts unfinished work as no slip', () => {
    expect((['helpEmpty', 'helpGap', 'helpCart', 'helpOpen'] as const).every(isUnfinished)).toBe(
      true,
    );
    expect(isUnfinished('helpTiles')).toBe(false);
  });

  it('takes the mirror picture and nothing else', () => {
    const task = make({ kind: 'mirror', half: [4, 4], line: 'up' });
    const right = mirrored(task.grid, task.given!, 'up');
    expect(judge(task, right)).toBeNull();
    expect(judge(task, right.slice(1))).toBe('helpPartner');
    expect(isUnfinished('helpPartner')).toBe(true);
    // Pushed across the water instead of mirrored.
    const pushed = task.given!.map((cell) => (cell % 6 < 3 ? cell + 3 : cell - 3));
    expect(judge(task, pushed)).toBe('helpMirror');
  });

  it('takes the grown meadow however it is turned', () => {
    const task = make({ kind: 'giant', small: 3 });
    const small = { grid: { cols: 2, rows: 2 }, cells: [0, 2, 3] };
    const el = { ...task, order: { ...task.order, small } };
    expect(judge(el, cells(el, '##', '##', '####', '####'))).toBeNull();
    expect(judge(el, cells(el, '  ####', '  ####', '    ##', '    ##'))).toBeNull();
    expect(judge(el, cells(el, '#', '##'))).toBe('helpTwice');
    expect(judge(el, cells(el, '#', '#', '#', '####'))).toBe('helpSameShape');
  });

  it('wants all the grass a fence can hold, and any shape that has it', () => {
    const task = make({ kind: 'biggest', fence: 14 });
    expect(judge(task, cells(task, '####', '####', '####'))).toBeNull();
    expect(judge(task, cells(task, '###', '###', '###', '###'))).toBeNull();
    expect(judge(task, cells(task, '#####', '#####'))).toBe('helpRoom');
    expect(judge(task, cells(task, '####', '####', '###'))).toBe('helpRoom');
    expect(judge(task, cells(task, '###', '###'))).toBe('helpFenceShort');
    const wall = make({ kind: 'biggest', fence: 10, wall: true });
    // Two answers, and the same meadow away from the wall is not one.
    expect(judge(wall, cells(wall, '######', '######'))).toBeNull();
    expect(judge(wall, cells(wall, '####', '####', '####'))).toBeNull();
    expect(judge(wall, cells(wall, '', '######', '######'))).toBe('helpLean');
  });

  it('knows the biggest meadow for a fence, at a wall too', () => {
    // Every meadow of any size on a small ground.
    const grid = { cols: 4, rows: 4 };
    for (const wall of [false, true]) {
      const most = new Map<number, number>();
      for (let bits = 1; bits < 1 << 16; bits++) {
        const shape = allCells(grid).filter((cell) => bits & (1 << cell));
        if (!isOne(grid, shape)) continue;
        const fence = fenceIn({ grid, wall }, shape).length;
        most.set(fence, Math.max(most.get(fence) ?? 0, shape.length));
      }
      for (const fence of wall ? [6, 7, 8, 9, 10] : [8, 10, 12, 14])
        expect(mostTiles(grid, fence, wall), `${fence} ${wall}`).toBe(most.get(fence));
    }
  });

  it('knows the shortest and the longest fence', () => {
    // Every meadow of up to 6 tiles there is.
    const grid = { cols: 6, rows: 6 };
    let shapes = new Map([[shapeKey(grid, [14]), [14] as Cells]]);
    for (let tiles = 2; tiles <= 6; tiles++) {
      const bigger = new Map<string, Cells>();
      for (const shape of shapes.values())
        for (const cell of allCells(grid)) {
          if (shape.includes(cell)) continue;
          const next = [...shape, cell];
          if (isOne(grid, next)) bigger.set(shapeKey(grid, next), next);
        }
      shapes = bigger;
      const fences = [...shapes.values()].map((shape) => fenceLength(grid, shape));
      expect(Math.min(...fences)).toBe(leastFence(tiles));
      expect(Math.max(...fences)).toBe(mostFence(tiles));
    }
  });
});

describe('hints', () => {
  it('follow the slip that was made', () => {
    const task = makeTask(
      { kind: 'measure', ask: 'fence', shape: 'rect', tiles: [12, 12] },
      seeded(1),
    );
    for (const answer of answersOf(task))
      if (answer !== answerOf(task)) expect(helpFor(task, answer)).toMatch(/^help/);
  });
});

describe('what the dragon does in its meadow', () => {
  it('is what it wished for, else what the meadow is good for', () => {
    for (const task of lays) {
      if (!task.order.wishes.length) continue;
      const built = build(task, seeded(9))!;
      const fun = funIn(task.grid, built.cells, task.things, task.order.wishes);
      const last = task.order.wishes.at(-1);
      expect(fun.play).toBe({ run: 'dash', nest: 'nap', nook: 'hide' }[last!]);
      expect(fun.cells.length).toBeGreaterThan(0);
    }
    for (const task of tasks) {
      if (task.kind === 'lay') continue;
      const cells = finished(task, []);
      const { cells: where } = funIn(task.grid, cells, task.things);
      expect(where.length).toBeGreaterThan(0);
      expect(where.every((cell) => cells.includes(cell))).toBe(true);
    }
  });
});

describe('points, stars and the sun', () => {
  it('pays for a first try, the big order and the spark', () => {
    expect(pasturePoints({ firstTry: false, inTime: false, finale: false })).toBe(10);
    expect(pasturePoints({ firstTry: true, inTime: true, finale: false })).toBe(35);
    expect(pasturePoints({ firstTry: true, inTime: true, finale: true })).toBe(55);
    expect([6, 5, 3, 2].map((first) => roundStars(first, 6))).toEqual([3, 3, 2, 1]);
  });

  it('gives bigger orders more time, and none without the sun', () => {
    for (const task of tasks.slice(0, 400)) {
      expect(sunSeconds('off', task)).toBe(0);
      expect(sunSeconds('fast', task)).toBeGreaterThanOrEqual(15);
      expect(sunSeconds('relaxed', task)).toBeGreaterThan(sunSeconds('normal', task));
      expect(sunSeconds('relaxed', task)).toBeLessThan(200);
    }
    expect(parsePasturePace('fast')).toBe('fast');
    expect(parsePasturePace('x')).toBe('off');
  });
});
