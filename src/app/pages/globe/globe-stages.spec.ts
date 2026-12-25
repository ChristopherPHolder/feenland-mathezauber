import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { LANDMARK_AT } from './globe-places';
import {
  globeStage,
  globeStages,
  nearestFirst,
  openRound,
  orders,
  type TourTask,
  tripKm,
} from './globe-stages';
import { globeLevels, TOTAL_STAGES } from './globe-levels';

describe('the levels', () => {
  it('has a stage for every level of the catalog', () => {
    expect(globeStages).toHaveLength(TOTAL_STAGES);
    expect(globeLevels.map(({ id }) => globeStage(id)?.stage)).toEqual(
      globeStages.map(({ stage }) => stage),
    );
    expect(globeStage('globe-99')).toBeUndefined();
  });

  it('asks for something else with every photo', () => {
    for (const stage of globeStages)
      for (let seed = 0; seed < 20; seed++) {
        const tasks = openRound(stage, seeded(seed));
        expect(tasks).toHaveLength(stage.photos);
        expect(new Set(tasks.map((task) => JSON.stringify(task))).size).toBe(tasks.length);
      }
  });

  it('starts with something that is in sight, and changes from round to round', () => {
    for (let seed = 0; seed < 10; seed++) {
      const [first] = openRound(globeStages[0]!, seeded(seed));
      expect(first).toMatchObject({ kind: 'order', goal: { kind: 'animal' } });
      expect(['lion', 'ibex']).toContain(
        first!.kind === 'order' && first!.goal.kind === 'animal' && first!.goal.animal,
      );
    }
    const some = globeStages.map((stage) =>
      [1, 2, 3, 4].map((seed) => JSON.stringify(openRound(stage, seeded(seed)))),
    );
    for (const rounds of some) expect(new Set(rounds).size).toBeGreaterThan(1);
  });
});

describe('the great tour', () => {
  const tours = Array.from({ length: 40 }, (_, seed) =>
    openRound(globeStage('globe-14')!, seeded(seed)),
  ) as unknown as readonly (readonly TourTask[])[];

  it('has gas for a clever order, not for just any', () => {
    for (const { from, stops, gas } of tours.flat()) {
      const trips = orders(stops).map((trip) => tripKm(from, trip));
      expect(trips.filter((km) => km <= gas).length).toBeGreaterThan(0);
      expect(trips.filter((km) => km > gas).length).toBeGreaterThan(2);
      expect(Object.values(LANDMARK_AT)).toContain(from);
    }
  });

  it('makes the last one a trap for whoever flies to the nearest place first', () => {
    const goesWell = ({ from, stops, gas }: TourTask) =>
      tripKm(from, nearestFirst(from, stops)) <= gas;
    expect(tours.filter(([first]) => goesWell(first!)).length).toBeGreaterThan(36);
    expect(tours.filter((some) => !goesWell(some.at(-1)!)).length).toBeGreaterThan(36);
  });
});
