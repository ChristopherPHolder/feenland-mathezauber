import { describe, expect, it } from 'vite-plus/test';
import {
  commissionStars,
  countChoices,
  createCommission,
  firingPoints,
  glassLevels,
  glassStage,
  glassStages,
  isMastered,
  kilnSeconds,
  LINE_WINDOWS,
  parseGlassPace,
  spotTask,
  trayPoses,
  viewTask,
} from './glass-levels';
import { FIRST_OUTLINES, FLIP_OUTLINES, outlineSolution, PAIR_WINDOWS } from './glass-designs';
import {
  cubeCount,
  isSymmetric,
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
  it('has twelve levels with stable ids in four topics', () => {
    expect(glassLevels.map((level) => level.id)).toEqual(
      Array.from({ length: 12 }, (_, i) => `glass-${i + 1}`),
    );
    expect(new Set(glassStages.map((stage) => stage.group)).size).toBe(4);
    expect(glassStage('glass-12')?.masteryStars).toBe(3);
    expect(glassStage('glass-13')).toBeUndefined();
    expect(glassStage('bakery-1')).toBeUndefined();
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
});
