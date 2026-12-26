import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { creature, CREATURE_IDS, creatureOf, passerBy } from './dive-creatures';
import { gathers } from './dive-frame';
import { diveView, marksOf } from './dive-frames';
import {
  boatPlace,
  creaturePlace,
  depthAt,
  depthY,
  layoutFor,
  swimmerPlace,
  WHALE_AWAY,
  whalePlace,
} from './dive-layout';
import { diveStages } from './dive-levels';
import { sunAt, waterAt } from './dive-light';
import { createRound, startWork, type Task } from './dive-tasks';

/** The scene's box on real screens: phones upright and sideways, tablets, half windows, the film. */
const BOXES = [
  [366, 422],
  [366, 546],
  [351, 199],
  [520, 266],
  [330, 208],
  [744, 413],
  [744, 573],
  [1000, 333],
  [796, 637],
  [1156, 463],
  [400, 190],
] as const;
const write = (n: number) => `${n}`;
const TASKS: readonly Task[] = diveStages.flatMap((stage) =>
  Array.from(
    { length: 30 },
    (_, n) => createRound(stage, seeded(n * 13 + stage.stage)).tasks,
  ).flat(),
);
const view = (task: Task, work = startWork(task)) =>
  diveView(task, work, {
    write,
    metres: (n) => `${n} m`,
    creature: 'turtle',
    crew: CREATURE_IDS.slice(4, 8),
  });

describe('the sea on every screen', () => {
  it('keeps the rope, the boat, the sign and the animal in the picture', () => {
    for (const [width, height] of BOXES)
      for (const timed of [false, true]) {
        const at = layoutFor(width, height, timed);
        const where = `${width}x${height} ${timed}`;
        // Room for "10,000" left of the rope.
        expect(at.rope.x, where).toBeGreaterThanOrEqual(78);
        expect(at.rope.top, where).toBeGreaterThan(timed ? 50 : 15);
        expect(at.rope.bottom, where).toBeLessThan(height);
        expect(at.rope.bottom - at.rope.top, where).toBeGreaterThan(height * 0.55);
        expect(at.boat - at.unit * 1.3, where).toBeGreaterThan(at.rope.x);
        expect(at.creature.x - at.unit, where).toBeGreaterThan(at.boat + at.unit * 1.3);
        expect(at.creature.x + at.unit * 0.8, where).toBeLessThan(width);
        expect(at.goal.x, where).toBeLessThan(width - 40);
      }
  });

  it('hangs the boat where its depth is on the rope, and reads the finger back', () => {
    const at = layoutFor(366, 422);
    const rope = { from: 3000, to: 4000, tick: 100, named: 500 };
    expect(depthY(at, rope, 3000)).toBe(at.rope.top);
    expect(depthY(at, rope, 4000)).toBe(at.rope.bottom);
    expect(boatPlace(at, { kind: 'read', rope, boat: 3500 }).y).toBeCloseTo(
      (at.rope.top + at.rope.bottom) / 2,
    );
    for (const depth of [3000, 3100, 3730, 4000])
      expect(depthAt(at, rope, depthY(at, rope, depth))).toBeCloseTo(depth);
    expect(depthAt(at, rope, -50)).toBe(3000);
    expect(depthAt(at, rope, 9999)).toBe(4000);
  });

  it('gives every animal of an order a place of its own', () => {
    for (const [width, height] of BOXES) {
      const at = layoutFor(width, height);
      for (const task of TASKS.filter(({ kind }) => gathers(kind))) {
        for (const placed of [[], task.depths!.map((_, n) => n)]) {
          const { swimmers } = view(task, { ...startWork(task), placed });
          const places = swimmers.map((_, n) => swimmerPlace(at, task.rope, swimmers, n));
          places.forEach((one, n) => {
            expect(one.y).toBeLessThan(height);
            for (const other of places.slice(n + 1))
              expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(6);
          });
        }
      }
    }
  });

  it('brings the animal it found into the light, inside the picture', () => {
    const at = layoutFor(744, 413);
    const rope = { from: 0, to: 1000, tick: 100, named: 500 };
    const find = (boat: number) => creaturePlace(at, { kind: 'read', rope, boat, mood: 'happy' });
    expect(find(500).y).toBeCloseTo(boatPlace(at, { kind: 'read', rope, boat: 500 }).y);
    expect(find(0).y).toBeGreaterThan(at.rope.top);
    expect(find(1000).y).toBeLessThan(at.rope.bottom);
    expect(creaturePlace(at, { kind: 'read', rope, boat: 0, mood: 'wait' })).toEqual(at.creature);
  });
});

describe('the whale with the bubble', () => {
  it.each([
    [366, 422],
    [1024, 330],
    [844, 260],
  ])('comes steadily from the right edge to the boat (%i × %i)', (width, height) => {
    const at = layoutFor(width, height, true);
    const boat = { x: at.boat, y: at.rope.top };
    const steps = [0, 0.1, 0.5, 0.9, 1].map((come) => whalePlace(at, boat, come));
    steps.slice(1).forEach((now, n) => {
      const last = steps[n]!;
      expect(now.x).toBeLessThan(last.x);
      expect(now.long).toBeGreaterThan(last.long);
      expect(now.bubble).toBeGreaterThan(last.bubble);
    });
    expect(steps[0]!.x).toBeLessThan(width);
    // At the end the bubble touches the boat, and never covers it.
    const { x, bubble } = steps.at(-1)!;
    expect(x - 2 * bubble).toBeGreaterThan(boat.x + at.unit);
    expect(whalePlace(at, boat, 1, 1).x).toBeLessThan(x);
    expect(whalePlace(at, boat, 1, 1).x).toBeGreaterThan(boat.x + at.unit);
  });

  it('is out of the picture without a bubble', () => {
    const at = layoutFor(366, 422);
    const boat = { x: at.boat, y: at.rope.top };
    expect(whalePlace(at, boat, WHALE_AWAY).long).toBe(0);
    expect(whalePlace(at, boat, WHALE_AWAY + 0.01).x).toBeGreaterThan(at.width);
  });
});

describe('what the scene shows', () => {
  it('writes only the ends and the middle on the rope', () => {
    const marks = marksOf({ from: 300, to: 400, tick: 10, named: 50 }, write);
    expect(marks).toHaveLength(11);
    expect(marks.filter(({ text }) => text).map(({ text }) => text)).toEqual(['300', '350', '400']);
    const small = marksOf({ from: 0, to: 1000, tick: 50, named: 500 }, write);
    expect(small.filter(({ size }) => size === 0)).toHaveLength(10);
  });
  it('writes the middles between the stations after a slip, and sends everybody home', () => {
    const task = TASKS.find(({ kind }) => kind === 'visit')!;
    const texts = (work = startWork(task)) =>
      view(task, work).marks.flatMap(({ text }) => (text ? [text] : []));
    expect(texts()).toHaveLength(3);
    expect(texts({ ...startWork(task), middle: true })).toHaveLength(5);
    const { stations, swimmers } = view(task, {
      ...startWork(task),
      solved: true,
      placed: [0, 1, 2, 3],
    });
    expect(stations.filter(({ lit }) => lit).map(({ at }) => at)).toEqual([task.at]);
    expect(swimmers.every(({ home }) => home)).toBe(true);
    expect(swimmers.some(({ other }) => other)).toBe(true);
  });
  it('never shows the answer before it is given', () => {
    for (const task of TASKS) {
      const { marks, tag, stations, truth } = view(task);
      expect(truth).toBe(null);
      expect(stations.some(({ lit }) => lit)).toBe(false);
      const { way, swimmers } = view(task);
      if (task.kind === 'way') expect(way?.text).toBe('? m');
      else expect(way).toBe(null);
      expect(swimmers.some(({ home }) => home)).toBe(false);
      if (task.kind === 'read' || task.kind === 'map') expect(tag).toBe('? m');
      if (task.kind === 'read') expect(marks.map(({ text }) => text)).not.toContain(`${task.at}`);
      // The chart alone says the number: the boat waits at the top.
      if (task.kind === 'map') expect(view(task).boat).toBe(null);
    }
  });
  it('gets darker the deeper it is', () => {
    const light = (share: number) =>
      [1, 3, 5].reduce((sum, n) => sum + parseInt(waterAt(share).slice(n, n + 2), 16), 0);
    for (let share = 0.1; share <= 1; share += 0.1)
      expect(light(share)).toBeLessThan(light(share - 0.1));
    expect(sunAt(0)).toBe(1);
    expect(sunAt(1)).toBe(0);
  });
});

describe('the animals', () => {
  it('has one of its own for every level', () => {
    const all = diveStages.map(({ stage }) => creatureOf(stage));
    expect(new Set(all).size).toBe(diveStages.length);
    expect(new Set(CREATURE_IDS.map((id) => JSON.stringify(creature(id)))).size).toBe(20);
  });
  it('keeps the animal of the level for the last dive', () => {
    for (const { stage } of diveStages)
      for (let turn = 0; turn < 10; turn++)
        expect(passerBy(stage, turn)).not.toBe(creatureOf(stage));
  });
});
