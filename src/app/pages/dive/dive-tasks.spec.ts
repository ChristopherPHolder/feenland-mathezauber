import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { diveStage, diveStages, type DiveStage } from './dive-levels';
import {
  bubbleSeconds,
  CLOSE,
  createRound,
  divePoints,
  fewestStrokes,
  guestsOf,
  hasMany,
  helpFor,
  isMastered,
  isRight,
  MAX_COMEBACKS,
  nearestHold,
  nearestTo,
  parseDivePace,
  plainStrokes,
  roundStars,
  splitParts,
  startWork,
  stepsOf,
  taskKey,
  typedAnswer,
  withComeback,
  type Task,
} from './dive-tasks';

const every = (check: (task: Task, stage: DiveStage, where: string) => void) => {
  for (const stage of diveStages)
    for (let n = 0; n < 150; n++)
      for (const task of createRound(stage, seeded(n * 97 + stage.stage)).tasks)
        check(task, stage, `level ${stage.stage}: ${JSON.stringify(task)}`);
};

describe('the dives of a round', () => {
  it('stay in the sea and on their rope, on whole marks', () => {
    every((task, _, where) => {
      const { rope, at, sea } = task;
      expect(at, where).toBeGreaterThan(0);
      expect(at, where).toBeLessThanOrEqual(sea);
      expect(rope.from, where).toBeGreaterThanOrEqual(0);
      expect(rope.to, where).toBeLessThanOrEqual(sea);
      expect(at, where).toBeGreaterThanOrEqual(rope.from);
      expect(at, where).toBeLessThanOrEqual(rope.to);
      if (rope.tick) expect((rope.to - rope.from) % rope.tick, where).toBe(0);
    });
  });

  it('never ask for a mark that says its own number', () => {
    every(({ kind, at, rope }, _, where) => {
      if (kind !== 'read' && kind !== 'steer') return;
      expect((at - rope.from) % rope.tick, where).toBe(0);
      expect((at - rope.from) % rope.named, where).not.toBe(0);
    });
  });

  it('have four or five steps where the size of a step is asked, and say only the ends', () => {
    const seen = new Set<number>();
    every((task, { stage }, where) => {
      if (task.kind !== 'read' && task.kind !== 'steer') return;
      const steps = stepsOf(task.rope);
      if (stage !== 17) return expect(steps, where).toBeGreaterThanOrEqual(10);
      seen.add(steps);
      expect(task.rope.named, where).toBe(task.rope.to - task.rope.from);
    });
    expect([...seen].sort((a, b) => a - b)).toEqual([4, 5]);
  });

  it('hold one piece of more than nine where that is the point, and none before', () => {
    every((task, { stage }, where) => {
      if (task.kind !== 'map') return;
      const big = task.parts!.filter(({ n }) => n > 9);
      expect(big, where).toHaveLength(stage === 18 || stage === 16 ? 1 : 0);
      expect(hasMany(task), where).toBe(big.length > 0);
      expect(String(task.at).length, where).toBeLessThanOrEqual(4);
      // Taken apart it is still the same number, and never says "1 tens".
      const split = splitParts(task.parts!);
      expect(
        split.reduce((sum, { unit, n }) => sum + unit * n, 0),
        where,
      ).toBe(task.at);
      for (const { n } of split) expect(n, where).toBeGreaterThan(1);
    });
  });

  it('lead from the boat to a station on the same rope, past a big number', () => {
    const ways = new Set<number>();
    every((task, _, where) => {
      if (task.kind !== 'way') return;
      const { start, at, rope } = task;
      const way = typedAnswer(task);
      ways.add(Math.sign(at - start!));
      expect(way, where).toBe(Math.abs(at - start!));
      const middle = (rope.from + rope.to) / 2;
      expect((start! - middle) * (at - middle), where).toBeLessThan(0);
      if (rope.to > 1000) expect(middle % 1000, where).toBe(0);
      for (const depth of [start!, at]) {
        expect(depth, where).toBeGreaterThan(rope.from);
        expect(depth, where).toBeLessThan(rope.to);
      }
      expect(way, where).toBeGreaterThanOrEqual((rope.to - rope.from) * 0.3);
      expect(isRight(task, startWork(task), way), where).toBe(true);
      expect(isRight(task, startWork(task), at), where).toBe(way === at);
    });
    expect([...ways].sort((a, b) => a - b)).toEqual([-1, 1]);
  });

  it('bring two or three guests of four, on both sides, and nobody in the middle', () => {
    every((task, _, where) => {
      if (task.kind !== 'visit') return;
      const { at, unit, depths, rope } = task;
      const guests = guestsOf(task);
      expect([2, 3], where).toContain(guests.length);
      depths!.forEach((depth, n) => {
        const off = Math.abs(depth - at);
        expect(off, where).not.toBe(unit! / 2);
        expect(off, where).not.toBe(0);
        expect(depth, where).toBeGreaterThan(rope.from);
        expect(depth, where).toBeLessThan(rope.to);
        expect(guests.includes(n), where).toBe(off < unit! / 2);
        expect(isRight(task, startWork(task), n), where).toBe(off < unit! / 2);
      });
      // The first digit alone never decides.
      expect(
        guests.some((n) => depths![n]! < at),
        where,
      ).toBe(true);
      expect(
        depths!.some((depth, n) => !guests.includes(n) && depth > at),
        where,
      ).toBe(true);
    });
  });

  it('put the pieces of a chart out of order, and leave the empty place out', () => {
    every((task, _, where) => {
      if (task.kind !== 'map') return;
      const units = task.parts!.map(({ unit }) => unit);
      // "46 tens" can stand alone.
      if (units.length > 1)
        expect(
          [...units].sort((a, b) => b - a),
          where,
        ).not.toEqual(units);
      expect(
        task.parts!.reduce((sum, { unit, n }) => sum + unit * n, 0),
        where,
      ).toBe(task.at);
      // Slots of the texts never hold a one.
      for (const { n } of task.parts!) expect(n, where).toBeGreaterThan(1);
    });
  });

  it('always leave air for the shortest way and one slip with its way back', () => {
    every((task, stage, where) => {
      if (task.kind !== 'pumps') return;
      const units = task.units!;
      const fewest = fewestStrokes(task.at - task.start!, units);
      const plain = plainStrokes(task.start!, task.at, units);
      expect(task.air!, where).toBeGreaterThanOrEqual(fewest + 2);
      expect(fewest, where).toBeLessThanOrEqual(9);
      // Going too far and back again is a must in "too far and back", and never before it.
      if (stage.stage === 8) expect(plain, where).toBeGreaterThan(task.air!);
      if (stage.stage < 8) expect(plain, where).toBeLessThanOrEqual(task.air!);
    });
  });

  it('offer the two stations around the boat and two others, and never the boat itself', () => {
    every((task, _, where) => {
      if (task.kind !== 'near') return;
      const { at, unit, stations } = task;
      const low = Math.floor(at / unit!) * unit!;
      expect(stations, where).toContain(low);
      expect(stations, where).toContain(low + unit!);
      expect(stations, where).not.toContain(at);
      expect(new Set(stations).size, where).toBe(4);
      expect(at % unit!, where).not.toBe(unit! / 2);
      expect(at % unit!, where).not.toBe(0);
      expect(
        stations!.filter((one) => isRight(task, startWork(task), one)),
        where,
      ).toEqual([nearestTo(at, unit!)]);
    });
  });

  it('show the animals in another order than they live', () => {
    every((task, _, where) => {
      if (task.kind !== 'order') return;
      const sorted = [...task.depths!].sort((a, b) => a - b);
      expect(task.depths, where).not.toEqual(sorted);
      expect(new Set(task.depths).size, where).toBe(sorted.length);
      for (const depth of sorted) {
        expect(depth, where).toBeGreaterThanOrEqual(task.rope.from);
        expect(depth, where).toBeLessThanOrEqual(task.rope.to);
      }
    });
  });

  it('do not repeat a number within a round where there are enough of them', () => {
    let again = 0;
    let all = 0;
    for (const stage of diveStages)
      for (let n = 0; n < 60; n++) {
        const { tasks } = createRound(stage, seeded(n * 31 + stage.stage));
        all += tasks.length;
        again += tasks.length - new Set(tasks.map(taskKey)).size;
      }
    expect(again / all).toBeLessThan(0.01);
  });
});

const rope = { from: 3000, to: 4000, tick: 100, named: 500 };
const read: Task = { kind: 'read', at: 3400, sea: 10000, rope };

describe('right and wrong', () => {
  it('knows the fewest strokes', () => {
    expect(fewestStrokes(231, [100, 10, 1])).toBe(6);
    expect(fewestStrokes(-231, [100, 10, 1])).toBe(6);
    expect(fewestStrokes(190, [100, 10])).toBe(3);
    expect(fewestStrokes(2980, [1000, 100, 10, 1])).toBe(5);
    expect(plainStrokes(0, 190, [100, 10])).toBe(10);
  });
  it('takes a rough guess that is close, and no other', () => {
    const guess: Task = {
      kind: 'guess',
      at: 700,
      sea: 1000,
      rope: { from: 0, to: 1000, tick: 0, named: 1000 },
    };
    const span = CLOSE * 1000;
    expect(isRight(guess, startWork(guess), 700 + span)).toBe(true);
    expect(isRight(guess, startWork(guess), 700 - span - 20)).toBe(false);
    // The boat can stop on every guess that is asked for, or close enough to it.
    expect(isRight(guess, startWork(guess), nearestHold(guess, 700))).toBe(true);
  });
  it('wants the animals from the surface down', () => {
    const order: Task = { kind: 'order', at: 980, sea: 1000, rope, depths: [980, 120, 450] };
    const work = startWork(order);
    expect(isRight(order, work, 1)).toBe(true);
    expect(isRight(order, work, 2)).toBe(false);
    expect(isRight(order, { ...work, placed: [1] }, 2)).toBe(true);
  });
  it('helps with the slip that was made', () => {
    const work = startWork(read);
    expect(helpFor({ ...read, rope: { ...rope, tick: 200 } }, work, 3200)).toBe('helpSteps');
    const many: Task = { ...read, kind: 'map', at: 440, parts: [{ unit: 10, n: 44 }] };
    expect(helpFor(many, work, 344)).toBe('helpMany');
    const way: Task = { ...read, kind: 'way', start: 2700 };
    expect(helpFor(way, work, 3400)).toBe('helpStation');
    expect(helpFor(way, work, 1300)).toBe('helpWay');
    expect(helpFor(read, work, 3040)).toBe('helpMarks');
    expect(helpFor(read, work, 3600)).toBe('helpDirection');
    expect(helpFor({ ...read, rope: { ...rope, tick: 50 } }, work, 3450)).toBe('helpHalfMarks');
    const map: Task = { ...read, kind: 'map', at: 3045 };
    expect(helpFor(map, work, 345)).toBe('helpEmpty');
    expect(helpFor(map, work, 5043)).toBe('helpPlaces');
    const near: Task = { ...read, kind: 'near', unit: 1000, stations: [2000, 3000, 3400, 4000] };
    expect(helpFor(near, work, 4000)).toBe('helpMiddle');
    expect(helpFor(near, work, 2000)).toBe('helpUnit');
    const order: Task = { ...read, kind: 'order', depths: [2300, 980, 4100] };
    expect(helpFor(order, work, 0)).toBe('helpFewer');
    expect(helpFor(order, { ...work, placed: [1] }, 2)).toBe('helpOrder');
    const pumps: Task = { ...read, kind: 'pumps', at: 190, start: 0, units: [100, 10], air: 5 };
    expect(helpFor(pumps, work, 50)).toBe('helpClever');
    expect(helpFor({ ...pumps, air: 12 }, work, 50)).toBe('helpAir');
  });
});

describe('a round', () => {
  it('brings a missed kind back once, just before the last dive', () => {
    const plan = createRound(diveStage('dive-16')!, seeded(3));
    const last = plan.tasks.length - 1;
    const once = withComeback(plan, 1, seeded(4));
    expect(once.tasks).toHaveLength(plan.tasks.length + 1);
    expect(once.comebackOf[last]).toBe(1);
    expect(once.tasks[last]!.kind).toBe(plan.tasks[1]!.kind);
    expect(once.tasks.at(-1)).toBe(plan.tasks[last]);
    expect(withComeback(once, 1)).toBe(once);
    expect(withComeback(plan, last)).toBe(plan);
    let more = once;
    for (const n of [0, 2, 3]) more = withComeback(more, n, seeded(n));
    expect(more.comebackOf.filter((of) => of !== null)).toHaveLength(MAX_COMEBACKS);
  });
  it('counts points and stars', () => {
    expect(divePoints({ firstTry: true, inTime: true, finale: false })).toBe(35);
    expect(divePoints({ firstTry: true, inTime: false, finale: true })).toBe(40);
    expect(divePoints({ firstTry: false, inTime: false, finale: false })).toBe(10);
    expect([6, 5, 4, 3, 2].map((n) => roundStars(n, 6))).toEqual([3, 3, 2, 2, 1]);
    expect(isMastered(diveStage('dive-16')!, 2)).toBe(false);
    expect(isMastered(diveStages[0]!, 2)).toBe(true);
  });
  it('gives every kind its time, and none without a bubble', () => {
    expect(bubbleSeconds('off', read)).toBe(0);
    expect(bubbleSeconds('fast', read)).toBeLessThan(bubbleSeconds('normal', read));
    expect(bubbleSeconds('normal', { ...read, kind: 'pumps' })).toBeGreaterThan(
      bubbleSeconds('normal', read),
    );
    expect(parseDivePace('normal')).toBe('normal');
    expect(parseDivePace(7)).toBe('off');
  });
});
