import { describe, expect, it } from 'vite-plus/test';
import { glassPosition, glassLevels, glassStage, glassStages, isMastered } from './glass-levels';
import {
  commissionStars,
  countChoices,
  createCommission,
  firingPoints,
  kilnSeconds,
  LINE_WINDOWS,
  parseGlassPace,
  spotTask,
  towerDone,
  trayPoses,
  viewMismatches,
  viewTask,
  withEncore,
  MAX_ENCORES,
  Task,
} from './glass-tasks';
import {
  FACE_TOWERS,
  FILL_TOWERS,
  FIRST_OUTLINES,
  FLIP_OUTLINES,
  outlineSolution,
  PAIR_WINDOWS,
  TURN_OUTLINES,
} from './glass-designs';
import {
  cubeCount,
  isSymmetric,
  mirrorMistakes,
  missingCubes,
  paintCells,
  parseTower,
  pictureKey,
  shapeOf,
  symmetryLines,
  towerView,
} from './glass-shapes';

/** A repeatable random sequence. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('glass levels', () => {
  it('has twenty levels with stable ids in five topics, the master last', () => {
    expect(glassLevels.map((level) => level.id)).toEqual([
      ...[1, 2, 3, 4, 19, 5, 6, 7, 8, 9, 10, 13, 11, 20].map((n) => `glass-${n}`),
      'glass-14',
      'glass-15',
      'glass-16',
      'glass-17',
      'glass-18',
      'glass-12',
    ]);
    expect(new Set(glassStages.map((stage) => stage.group)).size).toBe(5);
    expect(glassStage('glass-12')?.masteryStars).toBe(3);
    expect(glassPosition(glassStage('glass-13')!)).toBe(12);
    expect(glassPosition(glassStage('glass-14')!)).toBe(15);
    expect(glassStage('glass-21')).toBeUndefined();
    expect(glassStage('bakery-1')).toBeUndefined();
  });

  it('breaks as many panes as it says, all on the side a child can glaze', () => {
    for (let seed = 1; seed < 40; seed++)
      for (const task of createCommission(glassStage('glass-19')!, seeded(seed))) {
        if (task.kind !== 'mirror' || !task.mend) throw new Error('nothing to mend');
        const { window, mend } = task;
        expect(mirrorMistakes(window, mend.cells)).toBe(mend.wrong);
        const changed = mend.cells.flatMap((cell, i) => (cell === window.cells[i] ? [] : [i]));
        expect(changed.every((i) => paintCells(window).includes(i))).toBe(true);
        expect(changed).toHaveLength(mend.wrong);
      }
  });

  it('asks for two to twelve missing cubes, never the ones that are there', () => {
    const missing = FILL_TOWERS.map(missingCubes);
    expect(missing).toEqual([...missing].sort((a, b) => a - b));
    expect(missing[0]).toBeGreaterThanOrEqual(2);
    expect(missing.at(-1)).toBeLessThanOrEqual(12);
    for (let seed = 1; seed < 30; seed++)
      for (const task of createCommission(glassStage('glass-20')!, seeded(seed))) {
        if (task.kind !== 'count') throw new Error('not a box');
        expect(task.fill).toBe(true);
        expect(task.choices).toContain(missingCubes(task.tower));
        expect(new Set(task.choices).size).toBe(4);
      }
  });

  it('plans a full commission for every level, whatever the dice say', () => {
    for (const stage of glassStages)
      for (let seed = 1; seed < 30; seed++) {
        const tasks = createCommission(stage, seeded(seed));
        expect(tasks).toHaveLength(stage.length);
        expect(tasks.every(Boolean)).toBe(true);
      }
  });

  it('teaches one thing per topic', () => {
    const kinds = (n: number) =>
      createCommission(glassStage(`glass-${n}`)!, seeded(3)).map((t) => t.kind);
    expect(new Set(kinds(1))).toEqual(new Set(['mirror']));
    expect(new Set(kinds(3))).toEqual(new Set(['spot', 'line', 'mirror']));
    expect(new Set(kinds(6))).toEqual(new Set(['pieces']));
    expect(new Set(kinds(9))).toEqual(new Set(['count']));
    expect(new Set(kinds(10))).toEqual(new Set(['build']));
    expect(new Set(kinds(11))).toEqual(new Set(['view']));
    const builds = (n: number) =>
      createCommission(glassStage(`glass-${n}`)!, seeded(3)).map((t) =>
        t.kind === 'build' ? t.from : null,
      );
    expect(new Set(builds(10))).toEqual(new Set(['plan']));
    expect(new Set(builds(13))).toEqual(new Set(['views']));
    expect(new Set(kinds(14))).toEqual(new Set(['sort']));
    expect(new Set(kinds(15))).toEqual(new Set(['light']));
    expect(new Set(kinds(16))).toEqual(new Set(['print']));
    expect(new Set(kinds(17))).toEqual(new Set(['light']));
    expect(new Set(kinds(18))).toEqual(new Set(['riddle']));
    expect(kinds(12).some((kind) => ['light', 'print', 'riddle'].includes(kind))).toBe(true);
    expect(new Set(kinds(12)).size).toBeGreaterThanOrEqual(5);
    const lines = createCommission(glassStage('glass-4')!, seeded(5)).map((t) =>
      t.kind === 'mirror' ? t.window.line : null,
    );
    expect(new Set(lines)).toEqual(new Set(['vertical', 'horizontal', 'diagonal']));
  });

  it('shows exactly one symmetric window when spotting', () => {
    for (let seed = 1; seed < 40; seed++) {
      const task = spotTask(PAIR_WINDOWS[seed % PAIR_WINDOWS.length], seeded(seed));
      if (task.kind !== 'spot') throw new Error('spot');
      const symmetric = task.windows.map((w) => isSymmetric(w, task.line));
      expect(symmetric.filter(Boolean)).toHaveLength(1);
      expect(symmetric[task.answer]).toBe(true);
    }
  });

  it('only asks for a line when the window has exactly one', () => {
    for (const window of LINE_WINDOWS) expect(symmetryLines(window)).toEqual([window.line]);
    expect(LINE_WINDOWS.length).toBeGreaterThan(10);
  });

  it('lays tray pieces as they fit, turned, or flipped over', () => {
    const random = seeded(7);
    const house = FIRST_OUTLINES[0];
    expect(trayPoses(house, 'none', random)).toEqual(outlineSolution(house).map((p) => p.pose));
    const bird = FLIP_OUTLINES.find((o) => o.name === 'bird')!;
    const solution = outlineSolution(bird);
    const poses = trayPoses(bird, 'flip', random);
    solution.forEach((placement, i) => {
      if (placement.kind !== 'para') return;
      // Turning alone never makes a flipped parallelogram fit the way it was.
      const fit = JSON.stringify(shapeOf('para', placement.pose));
      const turns = [0, 1, 2, 3].map((n) =>
        JSON.stringify(shapeOf('para', { turn: (poses[i].turn + n) % 4, flip: poses[i].flip })),
      );
      expect(turns).not.toContain(fit);
    });
  });

  it('offers the cube count among near misses, sometimes the cubes you can see', () => {
    const tower = parseTower(['22', '22']);
    const choices = countChoices(tower, seeded(2));
    expect(choices).toHaveLength(4);
    expect(choices).toContain(cubeCount(tower));
    expect(choices).toContain(7);
    expect(new Set(choices).size).toBe(4);
    expect(choices.every((n) => n > 0)).toBe(true);
  });

  it('offers one right view and look-alikes that are all different', () => {
    for (let seed = 1; seed < 40; seed++) {
      const tower = parseTower(['102', '231']);
      for (const side of ['top', 'front', 'side'] as const) {
        const task = viewTask(tower, side, seeded(seed));
        if (task.kind !== 'view') throw new Error('view');
        const keys = task.choices.map(pictureKey);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys[task.answer]).toBe(pictureKey(towerView(tower, side)));
        expect(task.choices.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('takes any tower that looks like both views, and says which view is still wrong', () => {
    const goal = parseTower(['21', '10']);
    const task = { kind: 'build', tower: goal, from: 'views' } as const;
    expect(towerDone(task, goal.heights)).toBe(true);
    expect(towerDone(task, [2, 1, 0, 1])).toBe(true);
    expect(viewMismatches(goal, [2, 1, 0, 0])).toEqual(['side']);
    expect(viewMismatches(goal, [2, 0, 1, 0])).toEqual(['front']);
    expect(viewMismatches(goal, [0, 0, 0, 0])).toEqual(['front', 'side']);
    // A plan wants exactly its numbers.
    expect(towerDone({ ...task, from: 'plan' }, [2, 1, 0, 1])).toBe(false);
  });

  it('asks for towers on plates where more than one tower looks like both views', () => {
    for (const tower of FACE_TOWERS) {
      expect(Math.max(...tower.heights)).toBeLessThanOrEqual(4);
      if (tower.w === 1 || tower.d === 1) continue;
      // The tallest tower the two views allow: each square as high as both its column and row.
      const front = towerView(tower, 'front');
      const side = towerView(tower, 'side');
      const tall = (picture: typeof front, i: number) =>
        picture.cells.filter((cell, index) => cell && index % picture.w === i).length;
      const tallest = tower.heights.map((_, index) =>
        Math.min(
          tall(front, index % tower.w),
          tall(side, tower.d - 1 - Math.floor(index / tower.w)),
        ),
      );
      expect(viewMismatches(tower, tallest)).toEqual([]);
      // Another right tower: the tallest one, or it with one cube fewer somewhere.
      const others = [
        tallest,
        ...tallest.map((h, i) => tallest.map((g, j) => (i === j ? Math.max(0, h - 1) : g))),
      ].filter(
        (heights) =>
          heights.join() !== tower.heights.join() && !viewMismatches(tower, heights).length,
      );
      expect(others.length).toBeGreaterThan(0);
    }
    for (let seed = 1; seed < 20; seed++) {
      const sizes = createCommission(glassStage('glass-13')!, seeded(seed)).map((t) =>
        t.kind === 'build' ? t.tower.w * t.tower.d : 0,
      );
      expect(sizes[5]).toBeGreaterThan(sizes[0]);
    }
  });

  it('pays more for first tries, heat, rainbow glass and the showpiece', () => {
    const plain = { firstTry: false, hot: false, rainbow: false, showpiece: false };
    expect(firingPoints(plain)).toBe(10);
    expect(firingPoints({ ...plain, firstTry: true })).toBe(20);
    expect(firingPoints({ ...plain, firstTry: true, rainbow: true, showpiece: true })).toBe(80);
    expect(firingPoints({ ...plain, hot: true })).toBe(25);
  });

  it('gives stars for first tries and masters level twelve only with three', () => {
    expect(commissionStars(6, 6)).toBe(3);
    expect(commissionStars(5, 6)).toBe(3);
    expect(commissionStars(3, 6)).toBe(2);
    expect(commissionStars(2, 6)).toBe(1);
    expect(commissionStars(2, 4)).toBe(2);
    expect(isMastered(glassStage('glass-12')!, 2)).toBe(false);
    expect(isMastered(glassStage('glass-1')!, 2)).toBe(true);
  });

  it('heats the kiln longer for bigger windows and not at all without a timer', () => {
    const [small, , , , , big] = createCommission(glassStage('glass-1')!, seeded(4));
    expect(kilnSeconds('off', small)).toBe(0);
    expect(kilnSeconds('normal', big)).toBeGreaterThan(kilnSeconds('normal', small));
    expect(kilnSeconds('fast', small)).toBeLessThan(kilnSeconds('relaxed', small));
    expect(parseGlassPace('nope')).toBe('off');
  });

  it('has eight or more outlines on the turn and flip levels, so a replay brings new windows', () => {
    expect(new Set(TURN_OUTLINES.map((o) => o.name)).size).toBeGreaterThanOrEqual(8);
    expect(new Set(FLIP_OUTLINES.map((o) => o.name)).size).toBeGreaterThanOrEqual(8);
    for (const id of ['glass-6', 'glass-7']) {
      const stage = glassStage(id)!;
      for (let seed = 1; seed < 20; seed++) {
        const tasks = createCommission(stage, seeded(seed));
        const names = tasks.map((t) => (t.kind === 'pieces' ? t.outline.name : ''));
        expect(new Set(names).size).toBe(tasks.length);
        // The showpiece is the five-piece window.
        const last = tasks[tasks.length - 1];
        expect(last.kind === 'pieces' && last.outline.kinds.length).toBe(5);
      }
    }
  });

  it('brings a missed tower to build back once, before the showpiece, and no choices', () => {
    const tower = FACE_TOWERS[3];
    const build: Task = { kind: 'build', tower, from: 'views' };
    const count: Task = { kind: 'count', tower, choices: [1, 2, 3, 4] };
    const tasks = [build, count, build];
    const none = tasks.map(() => false);
    expect(withEncore(tasks, none, 0, true)).toBeNull();
    expect(withEncore(tasks, none, 1, false)).toBeNull();
    expect(withEncore(tasks, none, 2, false)).toBeNull();
    const once = withEncore(tasks, none, 0, false)!;
    expect(once.tasks).toEqual([build, count, build, build]);
    expect(once.again).toEqual([false, false, true, false]);
    expect(withEncore(once.tasks, once.again, 2, false)).toBeNull();
    let many: { tasks: Task[]; again: boolean[] } = {
      tasks: [build, build, build, build, build],
      again: [false, false, false, false, false],
    };
    for (let i = 0; i < 4; i++) many = withEncore(many.tasks, many.again, i, false) ?? many;
    expect(many.again.filter(Boolean)).toHaveLength(MAX_ENCORES);
  });
});
