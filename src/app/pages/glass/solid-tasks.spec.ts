import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { createCommission, type Task, withEncore } from './glass-tasks';
import { glassStage } from './glass-levels';
import { partCount, SOLID_IDS, type SolidId, SOLIDS } from './solid-shapes';
import {
  anotherLike,
  brokenClue,
  type Clue,
  clueHolds,
  COUNTED,
  crateOf,
  isSolidTask,
  masterSolid,
  printFits,
  RIDDLES,
  riddleAnswer,
  type SolidTask,
  type SolidTaskOf,
} from './solid-tasks';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

const plan = (level: number, seed: number) =>
  createCommission(glassStage(`glass-${level}`)!, seeded(seed)) as SolidTask[];
/** Every solids task the levels, the master's commission and the second chances can bring. */
const everyTask = (use: (task: SolidTask) => void) => {
  for (const seed of SEEDS) {
    const tasks = [14, 15, 16, 17, 18].flatMap((level) => plan(level, seed));
    tasks.push(masterSolid(seeded(seed)));
    for (const task of tasks) {
      use(task);
      use(anotherLike(task, null, seeded(seed + 7)));
    }
  }
};

/** Which solids have a face of this shape, told by hand and not by the game. */
const HAS_FACE: Readonly<Record<string, readonly SolidId[]>> = {
  square: ['cube', 'bar', 'pyramid'],
  circle: ['cylinder', 'cone'],
  triangle: ['pyramid'],
};

function checkTask(task: SolidTask) {
  switch (task.kind) {
    case 'sort': {
      expect(new Set(task.things).size).toBe(task.things.length);
      const crates = new Set(task.things.map((thing) => crateOf(task.rule, thing)));
      expect(crates.size).toBe(task.rule === 'three' ? 3 : 2);
      break;
    }
    case 'light':
      expect(COUNTED).toContain(task.solid);
      task.choices?.forEach((choices, index) => {
        const right = partCount(task.solid, task.parts[index]!)!;
        expect(choices).toHaveLength(4);
        expect(choices.filter((n) => n === right)).toHaveLength(1);
        expect(new Set(choices).size).toBe(4);
      });
      break;
    case 'print': {
      const fits = printFits(task);
      expect(new Set(task.solids).size).toBe(task.solids.length);
      if (task.print.shape === 'rectangle') {
        expect(fits).toHaveLength(1);
        expect(SOLIDS[fits[0]!].name).toBe('cuboid');
        // No second cuboid, and no cylinder that could roll a rectangle out.
        expect(task.solids.filter((id) => SOLIDS[id].name === 'cuboid')).toHaveLength(1);
        expect(task.solids).not.toContain('cylinder');
      } else
        expect(fits).toEqual(task.solids.filter((id) => HAS_FACE[task.print.shape]!.includes(id)));
      expect(fits.length).toBeGreaterThanOrEqual(task.all ? 2 : 1);
      expect(fits.length).toBeLessThan(task.solids.length);
      break;
    }
    case 'riddle': {
      const fits = task.solids.filter((id) => task.clues.every((clue) => clueHolds(clue, id)));
      expect(fits).toEqual([riddleAnswer(task)]);
      // Never two cuboids: "I am the cuboid" must mean one of them.
      const names = task.solids.map((id) => SOLIDS[id].name);
      expect(new Set(names).size).toBe(names.length);
      for (const id of task.solids) if (id !== fits[0]) expect(brokenClue(task, id)).toBeDefined();
    }
  }
}

describe('the solids’ tasks', () => {
  it('always have an answer, and accept exactly the solids that fit', () => {
    everyTask(checkTask);
  });

  it('ask about corners, edges and faces of the cube, the cuboids and the pyramid only', () => {
    const counts = (clue: Clue) => ['count', 'alike', 'unlike'].includes(clue.kind);
    for (const name of ['cylinder', 'cone', 'sphere'] as const)
      for (const clues of RIDDLES[name]) expect(clues.some(counts)).toBe(false);
    // "Not all edges are equally long" only after a count that already leaves the round ones out.
    for (const clues of Object.values(RIDDLES).flat()) {
      const alike = clues.findIndex(({ kind }) => kind === 'alike' || kind === 'unlike');
      if (alike >= 0) expect(clues.slice(0, alike).some(({ kind }) => kind === 'count')).toBe(true);
    }
  });

  it('settle every riddle among all solids of the book, not only those on the shelf', () => {
    for (const [name, riddles] of Object.entries(RIDDLES))
      for (const clues of riddles) {
        const fits = SOLID_IDS.filter((id) => clues.every((clue) => clueHolds(clue, id)));
        expect(new Set(fits.map((id) => SOLIDS[id].name))).toEqual(new Set([name]));
      }
  });

  it('start gently: a cube with rings, a circle print, square beside cube', () => {
    for (const seed of SEEDS) {
      expect([...(plan(14, seed)[0] as SolidTaskOf<'sort'>).things].sort()).toEqual([
        'circle',
        'cube',
        'sphere',
        'square',
      ]);
      expect(plan(15, seed)[0]).toMatchObject({ solid: 'cube', parts: ['corner'], marks: true });
      expect(plan(16, seed)[0]).toMatchObject({ print: { shape: 'circle' }, all: false });
    }
  });

  it('light every kind of part with rings first, and end on a whole solid', () => {
    for (const seed of SEEDS) {
      const tasks = plan(15, seed) as SolidTaskOf<'light'>[];
      const marked = tasks.filter((task) => task.marks).flatMap((task) => task.parts);
      expect([...marked].sort()).toEqual(['corner', 'edge', 'face']);
      expect(tasks.at(-1)!.parts).toEqual(['corner', 'edge', 'face']);
      expect(tasks.at(-1)!.marks).toBe(false);
      // The pyramid is new in the counting level; there it comes at least twice.
      expect(tasks.every((task) => task.solid !== 'pyramid')).toBe(true);
      const counted = plan(17, seed) as SolidTaskOf<'light'>[];
      expect(counted.filter((task) => task.solid === 'pyramid').length).toBeGreaterThanOrEqual(2);
      expect(counted.every((task) => task.choices)).toBe(true);
    }
  });

  it('never tell the same riddle’s solid twice in a row', () => {
    for (const seed of SEEDS) {
      const answers = (plan(18, seed) as SolidTaskOf<'riddle'>[]).map(
        (task) => SOLIDS[riddleAnswer(task)].name,
      );
      answers.slice(1).forEach((name, index) => expect(name).not.toBe(answers[index]));
    }
  });

  it('bring a missed task back as another one of the same sort', () => {
    everyTask((task) => {
      const other = anotherLike(task, null, seeded(3));
      expect(other.kind).toBe(task.kind);
      expect(other).not.toEqual(task);
      if (task.kind === 'light') expect((other as typeof task).solid).not.toBe(task.solid);
      if (task.kind === 'print') {
        expect((other as typeof task).print.shape).not.toBe(task.print.shape);
        expect((other as typeof task).all).toBe(task.all);
      }
    });
    const whole = plan(15, 1).at(-1)!;
    // Of a whole solid only the part that went wrong comes back.
    expect(anotherLike(whole, 'edge', seeded(2))).toMatchObject({ parts: ['edge'] });
  });

  it('bring back every missed one before the showpiece, a missed showpiece after itself', () => {
    let list: { tasks: readonly Task[]; again: readonly boolean[] } = {
      tasks: plan(16, 4),
      again: Array.from({ length: 6 }, () => false),
    };
    const [first, showpiece] = [list.tasks[0], list.tasks[5]];
    const miss = (index: number) => {
      const next = withEncore(list.tasks, list.again, index, false, null, seeded(9));
      if (next) list = next;
      return !!next;
    };
    for (const index of [0, 1, 2]) expect(miss(index)).toBe(true);
    expect(list.tasks).toHaveLength(9);
    expect(list.again).toEqual([false, false, false, false, false, true, true, true, false]);
    expect(list.tasks[0]).toBe(first);
    expect(list.tasks[8]).toBe(showpiece);
    // A second go that goes wrong does not come back again.
    expect(miss(5)).toBe(false);
    expect(miss(8)).toBe(true);
    expect(list.again.slice(8)).toEqual([false, true]);
    expect(isSolidTask(list.tasks[9]!)).toBe(true);
    expect(miss(9)).toBe(false);
  });
});
