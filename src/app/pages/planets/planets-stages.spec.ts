import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { planetsLevels, TOTAL_STAGES } from './planets-cards';
import {
  flyTo,
  isDone,
  isStranded,
  refuel,
  startFly,
  startSwap,
  swapTwo,
  wrongOnes,
} from './planets-game';
import {
  cluesFor,
  EARTHS,
  FACT_IDS,
  FACTS,
  fewestFlights,
  fitOf,
  goalOf,
  listedTrip,
  meantBy,
  pathOf,
  PLANETS,
  shortestTrip,
} from './planets-sky';
import {
  type FlyTask,
  movesOf,
  openRound,
  type PathTask,
  planetsStages,
  type SizeTask,
  type SwapTask,
} from './planets-stages';

const rounds = planetsStages.flatMap((stage) =>
  Array.from({ length: 40 }, (_, seed) => ({
    stage: stage.stage,
    tasks: openRound(stage, seeded(seed + 1)),
  })),
);
const tasks = rounds.flatMap(({ stage, tasks: some }) => some.map((task) => ({ stage, task })));
const flights = tasks.filter(
  (one): one is { stage: number; task: FlyTask } => one.task.kind === 'fly',
);

describe('planets-stages', () => {
  it('has a level for every card in the catalog', () => {
    expect(TOTAL_STAGES).toBe(20);
    expect(planetsStages.map(({ stage }) => `planets-${stage}`)).toEqual(
      planetsLevels.map(({ id }) => id),
    );
    expect(planetsStages.map(({ stage }) => stage).sort((a, b) => a - b)).toEqual(
      Array.from({ length: TOTAL_STAGES }, (_, n) => n + 1),
    );
  });

  it('never lays the planets into the box in the order that is asked for', () => {
    for (const { task } of tasks) {
      if (task.kind === 'path')
        expect(task.loose).not.toEqual(PLANETS.filter((planet) => task.loose.includes(planet)));
      if (task.kind === 'size') expect(task.loose).not.toEqual(task.rings);
    }
  });

  it('shows new planets in their places before the comet takes them', () => {
    const seen = new Set<string>();
    for (const { tasks: rules } of planetsStages)
      for (const rule of rules) {
        if (rule.kind !== 'path') continue;
        const planets = PLANETS.slice(0, rule.paths);
        // Whoever has never been seen before is looked at first.
        if (planets.some((planet) => !seen.has(planet))) expect(rule.look).toBe(true);
        planets.forEach((planet) => seen.add(planet));
      }
    expect(seen.size).toBe(8);
  });

  it('sends the rocket to different planets, never to the one it is on', () => {
    expect(flights.length).toBeGreaterThan(400);
    for (const { task } of flights) {
      const goals = task.wishes.map(goalOf);
      expect(new Set(goals).size).toBe(goals.length);
      expect(goals).not.toContain(task.from);
    }
  });

  it('gives enough fuel for the shortest trip, but on a tour not for the list as it stands', () => {
    for (const { stage, task } of flights) {
      const goals = task.wishes.map(goalOf);
      if (task.pumps) continue;
      expect(task.fuel).toBeGreaterThanOrEqual(shortestTrip(task.from, goals));
      if (stage === 13 || stage === 14)
        expect(listedTrip(task.from, goals)).toBeGreaterThan(task.fuel);
    }
  });

  it('asks for every fact it knows', () => {
    const asked = new Set(
      flights.flatMap(({ task }) =>
        task.wishes.flatMap((wish) => (wish.kind === 'fact' ? [wish.fact] : [])),
      ),
    );
    expect([...asked].sort()).toEqual([...FACT_IDS].sort());
    expect(new Set(Object.values(FACTS)).size).toBe(8);
  });

  describe('with clouds', () => {
    const veiled = tasks.flatMap(({ task }) =>
      task.kind === 'path' && task.veil ? [task as PathTask & { veil: object }] : [],
    );
    it('a sign says who is inside, and never where it belongs', () => {
      expect(veiled.length).toBeGreaterThan(100);
      for (const { loose, veil } of veiled) {
        expect(Object.keys(veil).sort()).toEqual([...loose].sort());
        for (const [planet, fact] of Object.entries(veil)) {
          expect(FACTS[fact]).toBe(planet);
          expect(['closest', 'farthest']).not.toContain(fact);
        }
      }
    });
  });

  describe('with planets that have traded places', () => {
    const mixes = tasks.flatMap(({ task }) => (task.kind === 'swap' ? [task as SwapTask] : []));
    it('is right again after as many swaps as it says, whichever wrong one is taken first', () => {
      for (const [seed, task] of mixes.entries()) {
        const random = seeded(seed + 1);
        let play = startSwap(task);
        expect(wrongOnes(play.places)).toBeGreaterThan(1);
        while (!isDone(play)) {
          const wrong = play.places.flatMap((one, n) => (one === PLANETS[n] ? [] : [n]));
          const from = wrong[Math.floor(random() * wrong.length)]!;
          play = swapTwo(play, from, pathOf(play.places[from]!));
        }
        expect(play.misses).toBe(0);
        expect(play.swaps).toHaveLength(movesOf(task));
      }
    });
    it('needs more swaps with every task', () => {
      for (const { stage, tasks: some } of rounds)
        if (stage === 16) expect(some.map(movesOf)).toEqual([1, 2, 3]);
    });
  });

  describe('with more planets than rings', () => {
    const crowds = tasks.flatMap(({ task }) =>
      task.kind === 'size' && task.loose.some((one) => !task.rings.includes(one))
        ? [task as SizeTask]
        : [],
    );
    it('leaves over only those that fit into no ring', () => {
      expect(crowds.length).toBeGreaterThan(100);
      for (const { rings, loose } of crowds) {
        const left = loose.filter((one) => !rings.includes(one));
        expect(left).toHaveLength(2);
        for (const one of left)
          for (const ring of rings) expect(fitOf(one, ring), `${one} ${ring}`).not.toBe('fits');
      }
    });
  });

  describe('with two clues', () => {
    it('leads to one planet only, and to more than one with half of them', () => {
      const clues = PLANETS.flatMap(cluesFor);
      for (const one of clues) {
        const meant = meantBy(one);
        expect(meant.both).toEqual([one.planet]);
        expect(meant.size.length).toBeGreaterThan(1);
        expect(meant.way.length).toBeGreaterThan(1);
        // Nobody has to compare two that look alike.
        expect(Math.abs(EARTHS[one.planet] / EARTHS[one.than] - 1)).toBeGreaterThan(0.1);
      }
      expect(new Set(clues.map(({ planet }) => planet)).size).toBeGreaterThanOrEqual(5);
    });
  });

  describe('with pumps', () => {
    const tours = flights.flatMap(({ task }) => (task.pumps ? [task] : []));
    const goalsOf = (task: FlyTask) => task.wishes.map(goalOf);
    it('needs every pump, and works out with them', () => {
      expect(tours.length).toBeGreaterThan(100);
      for (const task of tours) {
        const { from, fuel, pumps } = task;
        const flightsWith = (some: typeof pumps) =>
          fewestFlights({ at: from, fuel }, goalsOf(task), some!, fuel);
        expect(flightsWith(pumps)).toBe(movesOf(task));
        for (const pump of pumps!) {
          expect(goalsOf(task)).not.toContain(pump);
          expect(flightsWith(pumps!.filter((one) => one !== pump))).toBeNull();
        }
      }
    });
    it('always gets to the end, however somebody flies: a stuck rocket is filled up', () => {
      for (const [seed, task] of tours.entries()) {
        const random = seeded(seed + 1);
        let play = startFly(task);
        let hops = 0;
        for (; !isDone(play) && hops < 4000; hops++) {
          if (isStranded(play)) play = refuel(play);
          else play = flyTo(play, PLANETS[Math.floor(random() * 8)]!);
        }
        expect(isDone(play)).toBe(true);
      }
    });
  });
});
