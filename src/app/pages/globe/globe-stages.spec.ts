import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { kmBetween, spotAt } from './globe-geo';
import {
  ANIMAL_HOME,
  fieldName,
  fieldOf,
  FIELD_SUBJECTS,
  HIDEOUTS,
  homeOfSubject,
  LANDMARK_AT,
  landingFor,
  STRAYS,
} from './globe-places';
import {
  globeStage,
  globeStages,
  nearestFirst,
  openRound,
  delivers,
  orders,
  type OrderTask,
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
        expect(tasks, stage.film).toHaveLength(stage.photos);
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

describe('the tour with a parcel', () => {
  const tours = Array.from({ length: 60 }, (_, seed) =>
    openRound(globeStage('globe-20')!, seeded(seed)),
  ) as unknown as readonly (readonly TourTask[])[];

  it('can be done on one tank, but not in the shortest way: the parcel comes first', () => {
    for (const { from, stops, gas, parcel } of tours.flat()) {
      const trips = orders(stops);
      const km = (trip: (typeof trips)[number]) => tripKm(from, trip);
      const good = trips.filter((trip) => delivers(trip, parcel));
      expect(stops).toContain(parcel!.from);
      expect(stops).toContain(parcel!.to);
      expect(good.filter((trip) => km(trip) <= gas).length).toBeGreaterThan(0);
      expect(good.filter((trip) => km(trip) > gas).length).toBeGreaterThanOrEqual(
        good.length / 2 - 0.5,
      );
      const shortest = [...trips].sort((a, b) => km(a) - km(b))[0]!;
      expect(delivers(shortest, parcel)).toBe(false);
    }
  });
  it('has four stops in the end', () => {
    for (const some of tours) expect(some.map(({ stops }) => stops.length)).toEqual([3, 3, 4]);
  });
});

describe('somebody is lost', () => {
  it('stands where it does not live, and everybody else is at home', () => {
    for (const { animal, at } of STRAYS) {
      const goal = { kind: 'animal', animal } as const;
      expect(landingFor(goal, at, false, kmBetween).hit, animal).toBe(false);
      expect(spotAt(at).water, animal).toBeNull();
    }
    for (let seed = 0; seed < 60; seed++) {
      const tasks = openRound(globeStage('globe-15')!, seeded(seed)) as readonly OrderTask[];
      for (const { goal, stray } of tasks) {
        const { at, others } = stray!;
        expect(others.length).toBe(5);
        expect(others).not.toContain(goal.kind === 'animal' && goal.animal);
        // Nobody stands in front of anybody else.
        for (const one of others) expect(kmBetween(ANIMAL_HOME[one].at, at)).toBeGreaterThan(3000);
      }
    }
  });
});

describe('the fields of an atlas', () => {
  it('have a letter from west to east and a number from north to south', () => {
    expect(fieldName(fieldOf({ lat: 89, lon: -179 }))).toBe('A 1');
    expect(fieldName(fieldOf({ lat: -90, lon: 179 }))).toBe('L 6');
    expect(fieldName(fieldOf(LANDMARK_AT.taj))).toBe('I 3');
  });
  it('are clear for everybody who is asked for, and never the same twice in a round', () => {
    for (const subject of FIELD_SUBJECTS) {
      const { lat, lon } = homeOfSubject(subject);
      // Not on a line, where one would have to guess.
      expect(Math.abs((((lat % 30) + 30) % 30) - 15), subject).toBeLessThan(13);
      expect(Math.abs((((lon % 30) + 30) % 30) - 15), subject).toBeLessThan(13);
    }
    for (let seed = 0; seed < 40; seed++) {
      const tasks = openRound(globeStage('globe-17')!, seeded(seed)) as readonly OrderTask[];
      const fields = tasks.map(
        ({ goal }) => goal.kind === 'field' && fieldName(fieldOf(homeOfSubject(goal.subject))),
      );
      expect(new Set(fields).size).toBe(fields.length);
    }
  });
});

describe('the lost suitcase', () => {
  it('always lies on land, and the first ring is all in sight', () => {
    for (const at of HIDEOUTS) expect(spotAt(at).water, JSON.stringify(at)).toBeNull();
    for (let seed = 0; seed < 60; seed++)
      for (const { goal } of openRound(globeStage('globe-18')!, seeded(seed)) as OrderTask[]) {
        if (goal.kind !== 'case') throw new Error('No suitcase');
        expect(kmBetween(goal.at, goal.from)).toBeGreaterThan(2000);
        expect(kmBetween(goal.at, goal.from)).toBeLessThan(6000);
      }
  });
});
