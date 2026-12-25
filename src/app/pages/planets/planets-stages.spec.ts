import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { TOTAL_STAGES } from './planets-levels';
import { FACT_IDS, FACTS, goalOf, listedTrip, PLANETS, shortestTrip } from './planets-sky';
import { type FlyTask, openRound, planetsStages } from './planets-stages';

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
    expect(planetsStages.map(({ stage }) => stage)).toEqual(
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
      expect(task.fuel).toBeGreaterThanOrEqual(shortestTrip(task.from, goals));
      if (stage >= 13) expect(listedTrip(task.from, goals)).toBeGreaterThan(task.fuel);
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
});
