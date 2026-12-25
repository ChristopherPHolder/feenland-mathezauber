import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { ferryStages, type FerryStage } from './ferry-levels';
import {
  answerTo,
  asksOf,
  createRound,
  ferryPoints,
  fits,
  greedyRest,
  helpFor,
  isMastered,
  MAX_COMEBACKS,
  MOST_FERRIES,
  parseFerryPace,
  roomFor,
  roundStars,
  sailed,
  taskKey,
  tideSeconds,
  withComeback,
  type Task,
} from './ferry-tasks';

const rounds = (stage: FerryStage, count = 150) =>
  Array.from({ length: count }, (_, n) => createRound(stage, seeded(n * 97 + stage.stage)));
const every = (check: (task: Task, stage: FerryStage) => void) => {
  for (const stage of ferryStages)
    for (const { tasks } of rounds(stage)) for (const task of tasks) check(task, stage);
};

describe('the crowds of the penguin ferry', () => {
  it('fit the water, the number row and the ice', () => {
    every((task, stage) => {
      const where = `${stage.stage} ${taskKey(task)}`;
      expect(task.n, where).toBeGreaterThan(3);
      expect(task.n, where).toBeLessThanOrEqual(89);
      expect(roomFor(task), where).toBeLessThanOrEqual(MOST_FERRIES);
      for (const ask of asksOf(task)) {
        const answer = answerTo(task, ask);
        if (ask === 'wait') {
          expect(answer, where).toBeGreaterThanOrEqual(0);
          expect(answer, where).toBeLessThanOrEqual(9);
        } else if (ask === 'full' || ask === 'all' || ask === 'each') {
          expect(answer, where).toBeGreaterThanOrEqual(1);
          expect(answer, where).toBeLessThanOrEqual(10);
        }
      }
    });
  });

  it('add up: everybody sits on a ferry or waits', () => {
    every((task) => {
      if (task.kind === 'fleet') return;
      const aboard = sailed(task).reduce((sum, ferry) => sum + ferry.aboard, 0);
      const rest = task.n - aboard;
      if (task.kind === 'home') {
        expect(rest).toBe(0);
        expect(sailed(task)).toHaveLength(answerTo(task, 'all'));
        // Only the last ferry may have empty seats.
        expect(
          sailed(task)
            .slice(0, -1)
            .every(({ seats, aboard: on }) => seats === on),
        ).toBe(true);
        return;
      }
      expect(sailed(task).every(({ seats, aboard: on }) => seats === on)).toBe(true);
      if (task.kind === 'share') expect(rest).toBeLessThan(task.ferries);
      if (task.kind === 'crowd') expect(rest).toBe(task.rest);
      if (task.kind === 'pick') expect(rest).toBe(task.rest);
      if (task.kind === 'trips' || task.kind === 'board') {
        expect(rest).toBe(task.n % task.seats);
        expect(rest).toBeLessThan(task.seats);
      }
    });
  });

  it('leave exactly one ferry right where one is chosen', () => {
    every((task) => {
      if (task.kind !== 'pick') return;
      expect(new Set(task.boats).size).toBe(3);
      expect(task.boats.filter((seats) => task.n % seats === task.rest)).toHaveLength(1);
      expect(task.boats).toContain(answerTo(task, 'ferry'));
    });
  });

  it('let every fleet carry everybody, with more than one kind of ferry', () => {
    every((task, stage) => {
      if (task.kind !== 'fleet') return;
      expect(fits(task.n, task.boats), taskKey(task)).toBe(true);
      expect(task.boats.every((seats) => task.n % seats !== 0)).toBe(true);
      if (stage.stage >= 13) expect(greedyRest(task.n, task.boats)).toBeGreaterThan(0);
    });
  });

  it('come out even now and then, and not only ever', () => {
    const rests = rounds(ferryStages[1]!)
      .flatMap(({ tasks }) => tasks)
      .map((task) => answerTo(task, 'wait'));
    expect(rests.filter((rest) => rest === 0).length).toBeGreaterThan(rests.length * 0.05);
    expect(rests.filter((rest) => rest === 0).length).toBeLessThan(rests.length * 0.3);
  });

  it('do not come twice in a round', () => {
    let doubles = 0;
    for (const stage of ferryStages)
      for (const { tasks } of rounds(stage))
        doubles += tasks.length - new Set(tasks.map(taskKey)).size;
    expect(doubles).toBe(0);
  });
});

describe('the fleet', () => {
  it('knows which crowds can sail', () => {
    expect(fits(13, [2, 5])).toBe(true);
    expect(fits(3, [2, 5])).toBe(false);
    expect(fits(7, [4, 6])).toBe(false);
    // Too many trips for the water.
    expect(fits(22, [2])).toBe(false);
  });
  it('knows when always taking the biggest ferry goes wrong', () => {
    expect(greedyRest(13, [2, 5])).toBe(1);
    expect(greedyRest(12, [2, 5])).toBe(0);
  });
});

describe('help after a slip', () => {
  const trips: Task = { kind: 'trips', n: 17, seats: 5 };
  it('compares with the crowd', () => {
    expect(helpFor(trips, 'full', 4)).toBe('helpNotFull');
    expect(helpFor(trips, 'full', 2)).toBe('helpMore');
    expect(helpFor(trips, 'wait', 7)).toBe('helpFills');
    expect(helpFor(trips, 'wait', 3)).toBe('helpWait');
    const home: Task = { kind: 'home', n: 17, seats: 5 };
    expect(answerTo(home, 'all')).toBe(4);
    expect(helpFor(home, 'all', 3)).toBe('helpStranded');
    expect(helpFor(home, 'all', 5)).toBe('helpNobody');
    const share: Task = { kind: 'share', n: 14, ferries: 3 };
    expect(helpFor(share, 'each', 5)).toBe('helpShort');
    expect(helpFor(share, 'each', 3)).toBe('helpOneMore');
    expect(helpFor(share, 'wait', 3)).toBe('helpOneMore');
    expect(helpFor(share, 'wait', 1)).toBe('helpWaitShare');
    const board: Task = { kind: 'board', n: 17, seats: 5 };
    expect(helpFor(board, 'call', 4)).toBe('helpEmptySeats');
    expect(helpFor(board, 'call', 2)).toBe('helpMore');
  });
});

describe('a round', () => {
  it('brings a kind back once, before the last crowd, with other numbers', () => {
    for (const stage of ferryStages) {
      const random = seeded(stage.stage * 31);
      const plan = createRound(stage, random);
      const once = withComeback(plan, 0, random);
      expect(once.tasks).toHaveLength(plan.tasks.length + 1);
      const back = once.tasks[once.tasks.length - 2]!;
      expect(back.kind).toBe(plan.tasks[0]!.kind);
      expect(taskKey(back)).not.toBe(taskKey(plan.tasks[0]!));
      expect(once.tasks.at(-1)).toBe(plan.tasks.at(-1));
      expect(withComeback(once, 0, random)).toBe(once);
      expect(withComeback(once, once.tasks.length - 2, random)).toBe(once);
      expect(withComeback(plan, plan.tasks.length - 1, random)).toBe(plan);
      const twice = withComeback(once, 1, random);
      expect(twice.comebackOf.filter((of) => of !== null)).toHaveLength(MAX_COMEBACKS);
      expect(withComeback(twice, 2, random)).toBe(twice);
    }
  });
  it('pays and rates kindly', () => {
    expect(ferryPoints({ firstTry: true, inTime: true, finale: false })).toBe(35);
    expect(ferryPoints({ firstTry: false, inTime: false, finale: true })).toBe(20);
    expect([6, 5, 4, 3, 2, 0].map((first) => roundStars(first, 6))).toEqual([3, 3, 2, 2, 1, 1]);
    expect(isMastered(ferryStages[13]!, 2)).toBe(false);
    expect(isMastered(ferryStages[0]!, 2)).toBe(true);
  });
  it('gives more time the calmer the pace, and none is the default', () => {
    const task: Task = { kind: 'trips', n: 17, seats: 5 };
    expect(parseFerryPace('nonsense')).toBe('off');
    expect(tideSeconds('off', task)).toBe(0);
    expect(tideSeconds('relaxed', task)).toBeGreaterThan(tideSeconds('normal', task));
    expect(tideSeconds('normal', task)).toBeGreaterThan(tideSeconds('fast', task));
  });
});
