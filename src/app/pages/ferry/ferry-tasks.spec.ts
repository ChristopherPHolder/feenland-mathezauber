import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { ferryStage, ferryStages, type FerryStage } from './ferry-levels';
import {
  answerTo,
  asksOf,
  createRound,
  ferryPoints,
  fits,
  fitsDocks,
  greedyRest,
  helpFor,
  isMastered,
  latecomers,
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
      const rest = task.n + latecomers(task) - aboard;
      if (task.kind === 'home' || task.kind === 'moon' || (task.kind === 'crowd' && task.empty)) {
        expect(rest).toBe(0);
        if (task.kind === 'home') expect(sailed(task)).toHaveLength(answerTo(task, 'all'));
        // Only the last ferry may have empty seats.
        expect(
          sailed(task)
            .slice(0, -1)
            .every(({ seats, aboard: on }) => seats === on),
        ).toBe(true);
        return;
      }
      const crates = task.kind === 'trips' ? (task.cargo ?? 0) : 0;
      expect(sailed(task).every(({ seats, aboard: on }) => seats - crates === on)).toBe(true);
      if (task.kind === 'fill') expect(rest).toBe(0);
      if (task.kind === 'share')
        expect(rest, taskKey(task)).toBeLessThan(task.night ? 1 : task.ferries);
      if (task.kind === 'crowd') expect(rest).toBe(task.rest);
      if (task.kind === 'pick') expect(rest).toBe(task.rest);
      if (task.kind === 'trips' || task.kind === 'board') {
        expect(rest).toBe(task.n % (task.seats - crates));
        expect(rest).toBeLessThan(task.seats - crates);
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
      if (task.docks) {
        expect(fitsDocks(task.n, task.boats, task.docks), taskKey(task)).toBe(true);
        expect(task.boats.every((seats) => seats * task.docks! !== task.n)).toBe(true);
        return;
      }
      expect(task.boats.every((seats) => task.n % seats !== 0)).toBe(true);
      if (stage.stage >= 13) expect(greedyRest(task.n, task.boats)).toBeGreaterThan(0);
    });
  });

  it('need the seats without a crate, and never all of them', () => {
    every((task) => {
      if (task.kind !== 'trips' || !task.cargo) return;
      expect(task.seats - task.cargo).toBeGreaterThanOrEqual(3);
      // Who forgets the crates gets another number of ferries, or another rest.
      expect([Math.floor(task.n / task.seats), task.n % task.seats]).not.toEqual([
        answerTo(task, 'full'),
        answerTo(task, 'wait'),
      ]);
    });
  });

  it('have one ferry that is just big enough for the moons, and it needs them all', () => {
    const places = new Set<number>();
    every((task) => {
      if (task.kind !== 'moon') return;
      const right = answerTo(task, 'ferry');
      expect(new Set(task.boats).size).toBe(3);
      expect(right * task.trips).toBeGreaterThanOrEqual(task.n);
      for (const seats of task.boats)
        if (seats < right) expect(seats * task.trips).toBeLessThan(task.n);
      expect(sailed(task)).toHaveLength(task.trips);
      places.add(task.boats.indexOf(right));
    });
    expect(places.size).toBe(3);
  });

  it('spread out fairly at night, and some ferries carry one more', () => {
    every((task) => {
      if (task.kind !== 'share' || !task.night) return;
      const loads = sailed(task).map(({ aboard }) => aboard);
      expect(Math.max(...loads) - Math.min(...loads)).toBe(1);
      expect(loads.filter((load) => load === Math.max(...loads))).toHaveLength(
        answerTo(task, 'more'),
      );
      expect(Math.min(...loads)).toBe(answerTo(task, 'each'));
      expect(loads.length).toBe(task.ferries);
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
  it('knows which crowds fill exactly so many ferries', () => {
    expect(fitsDocks(16, [3, 5], 4)).toBe(true);
    expect(fitsDocks(16, [3, 5], 5)).toBe(false);
    expect(fitsDocks(17, [3, 5], 4)).toBe(false);
  });
  it('knows when always taking the biggest ferry goes wrong', () => {
    expect(greedyRest(13, [2, 5])).toBe(1);
    expect(greedyRest(12, [2, 5])).toBe(0);
  });
});

describe('help after a slip', () => {
  it('knows the traps of the twists', () => {
    const cargo: Task = { kind: 'trips', n: 23, seats: 7, cargo: 2 };
    expect([answerTo(cargo, 'full'), answerTo(cargo, 'wait')]).toEqual([4, 3]);
    expect(helpFor(cargo, 'full', 3)).toBe('helpCargo');
    expect(helpFor(cargo, 'full', 2)).toBe('helpMore');
    expect(helpFor(cargo, 'full', 5)).toBe('helpNotFull');
    const fill: Task = { kind: 'fill', n: 17, seats: 5 };
    expect(answerTo(fill, 'need')).toBe(3);
    expect(helpFor(fill, 'need', 2)).toBe('helpNeedRest');
    expect(helpFor(fill, 'need', 1)).toBe('helpNeedFew');
    expect(helpFor(fill, 'need', 4)).toBe('helpNeedMany');
    const moon: Task = { kind: 'moon', n: 17, boats: [5, 6, 8], trips: 3 };
    expect(answerTo(moon, 'ferry')).toBe(6);
    expect(helpFor(moon, 'ferry', 5)).toBe('helpSmall');
    expect(helpFor(moon, 'ferry', 8)).toBe('helpBig');
    const fair: Task = { kind: 'share', n: 14, ferries: 4, night: true };
    expect(asksOf(fair)).toEqual(['each', 'more']);
    expect(helpFor(fair, 'more', 1)).toBe('helpFair');
    const gaps: Task = { kind: 'crowd', n: 22, seats: 6, trips: 4, rest: 0, empty: 2 };
    expect(helpFor(gaps, 'count', 24)).toBe('helpCountNight');
  });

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
    expect(isMastered(ferryStage('ferry-14')!, 2)).toBe(false);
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
