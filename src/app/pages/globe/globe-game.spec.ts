import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  CASE_STOPS,
  daySeconds,
  flyTo,
  guideFor,
  type HopPlay,
  hopTo,
  isClean,
  isDone,
  isStranded,
  land,
  type OrderPlay,
  openGuide,
  parseGlobePace,
  refill,
  ringsOf,
  showNeighbours,
  starsFor,
  startOf,
  type TourPlay,
  waits,
} from './globe-game';
import {
  areNeighbours,
  bordersBetween,
  ENDS,
  HOPPERS,
  hopperAt,
  neighboursOf,
} from './globe-borders';
import { goFrom, kmBetween, type Place } from './globe-geo';
import { aimOf, ANIMAL_HOME, COUNTRY_AT, type Goal, HIDEOUTS, landingFor } from './globe-places';
import {
  globeStage,
  globeStages,
  type OrderTask,
  openRound,
  orders,
  type TourTask,
  tripKm,
} from './globe-stages';

const start = (goal: Goal) => startOf({ kind: 'order', goal }) as OrderPlay;
const lion = { kind: 'animal', animal: 'lion' } as const;

describe('taking a photo', () => {
  it('shows what the order wants in the right place', () => {
    const play = land(start(lion), { lat: -4, lon: 30 }, false);
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(true);
    expect(play.landings[0]).toMatchObject({ hit: true, subject: 'lion' });
    expect(play.landings[0]!.km).toBeGreaterThan(5000);
    // It is done: another tap changes nothing.
    expect(land(play, { lat: 0, lon: 0 }, false)).toBe(play);
  });

  it('shows who is really there anywhere else, and lets the child go on', () => {
    const missed = land(start(lion), { lat: 34, lon: 104 }, false);
    expect(missed.landings[0]).toMatchObject({ hit: false, subject: 'panda', way: null });
    expect(missed.landings[0]!.spot.continents[0]).toBe('as');
    expect(isDone(missed)).toBe(false);
    const play = land(missed, { lat: -4, lon: 30 }, false);
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(false);
  });

  it('says which way to go to a place on the map', () => {
    const play = land(start({ kind: 'landmark', landmark: 'taj' }), { lat: 60, lon: 90 }, false);
    expect(play.landings[0]).toMatchObject({ hit: false, way: 's' });
    expect(play.landings[0]!.off).toBeGreaterThan(3000);
    // Next to another famous place it is that one in the photo.
    const paris = land(start({ kind: 'landmark', landmark: 'taj' }), { lat: 48, lon: 3 }, false);
    expect(paris.landings[0]).toMatchObject({ hit: false, subject: 'eiffel' });
  });

  it('shows the flags of Europe close up', () => {
    const play = land(start({ kind: 'country', country: 'it' }), { lat: 47, lon: 2.4 }, true);
    expect(play.landings[0]).toMatchObject({ hit: false, flag: 'fr', way: 'se' });
  });
});

describe('the travel guide', () => {
  it('leaves three places, and one of them is right', () => {
    for (const stage of globeStages) {
      for (const goal of stage.pool)
        for (let seed = 0; seed < 4; seed++) {
          const tips = guideFor(start(goal), seeded(seed));
          expect(tips).toHaveLength(3);
          if (goal.kind === 'zone') continue;
          const right = tips.filter(
            ({ at }) => landingFor(goal, at, stage.zoom === 'europe', kmBetween).hit,
          );
          expect(right.length, JSON.stringify(goal)).toBeGreaterThan(0);
          expect(right.length, JSON.stringify(goal)).toBeLessThan(3);
        }
    }
  });

  it('never writes the answer itself', () => {
    for (const goal of [
      { kind: 'continent', continent: 'af' },
      { kind: 'ocean', ocean: 'indian' },
      { kind: 'country', country: 'it' },
      { kind: 'flag', country: 'it' },
      { kind: 'landmark', landmark: 'taj' },
    ] as const satisfies readonly Goal[])
      expect(guideFor(start(goal)).every(({ name }) => name === null)).toBe(true);
    expect(guideFor(start({ kind: 'capital', country: 'it' })).every(({ name }) => name)).toBe(
      true,
    );
  });

  it('costs the clean photo', () => {
    const play = land(openGuide(start(lion)), aimOf(lion), false);
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(false);
  });
});

describe('the great tour', () => {
  const task = openRound(globeStage('globe-14')!, seeded(3)).at(-1) as TourTask;
  const ways = [...orders(task.stops)].sort((a, b) => tripKm(task.from, a) - tripKm(task.from, b));
  const fly = (stops: readonly string[]) =>
    stops.reduce((play, stop) => flyTo(play, stop as never), startOf(task) as TourPlay);

  it('gets round in a clever order', () => {
    const play = fly(ways[0]!);
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(true);
    expect(play.gas).toBeGreaterThanOrEqual(0);
  });

  it('is stranded in a bad one, and starts again with a full tank', () => {
    const play = fly(ways.at(-1)!);
    expect(isDone(play)).toBe(false);
    expect(isStranded(play)).toBe(true);
    const again = refill(play);
    expect(again).toMatchObject({ at: task.from, gas: task.gas, done: [], refills: 1 });
    expect(isClean(again)).toBe(false);
  });
});

describe('a tour with a parcel', () => {
  const tasks = Array.from({ length: 12 }, (_, seed) =>
    openRound(globeStage('globe-20')!, seeded(seed)),
  ).flat() as TourTask[];

  it('takes the parcel nowhere before it has been fetched', () => {
    for (const task of tasks) {
      const { from, to } = task.parcel!;
      const play = startOf(task);
      expect(waits(play, to)).toBe(true);
      expect(flyTo(play, to)).toBe(play);
      const next = flyTo({ ...play, gas: 40_000 }, from);
      expect(waits(next, to)).toBe(false);
      expect(flyTo(next, to).done).toEqual([from, to]);
    }
  });

  it('is never stuck without being told so', () => {
    for (const task of tasks)
      for (const trip of orders(task.stops)) {
        let play = startOf(task);
        for (const stop of trip) play = flyTo(play, stop);
        // Whatever could not be flown at once: something is still possible, or it starts again.
        while (!isDone(play) && !isStranded(play)) {
          const next = task.stops.map((stop) => flyTo(play, stop)).find((one) => one !== play);
          expect(next).toBeDefined();
          play = next!;
        }
        expect(isDone(play) || refill(play).done.length === 0).toBe(true);
      }
  });
});

describe('somebody who is lost', () => {
  const penguin = { kind: 'animal', animal: 'penguin' } as const;
  const task: OrderTask = {
    kind: 'order',
    goal: penguin,
    stray: { at: { lat: 22, lon: 6 }, others: ['lion', 'llama', 'panda'] },
  };
  const begin = () => startOf(task) as OrderPlay;

  it('climbs into the basket first, and is taken home then', () => {
    const aboard = land(begin(), task.stray!.at, false, 'penguin');
    expect(aboard).toMatchObject({ aboard: true, landings: [], at: task.stray!.at });
    expect(isDone(aboard)).toBe(false);
    const home = land(aboard, { lat: -76, lon: 40 }, false);
    expect(isDone(home)).toBe(true);
    expect(isClean(home)).toBe(true);
  });

  it('is not anybody who is at home', () => {
    const lionHome = ANIMAL_HOME.lion.at;
    const wrong = land(begin(), lionHome, false, 'lion');
    expect(wrong).toMatchObject({ aboard: false });
    expect(wrong.landings[0]).toMatchObject({ hit: false, subject: 'lion' });
    const right = land(land(wrong, task.stray!.at, false, 'penguin'), aimOf(penguin), false);
    expect(isDone(right)).toBe(true);
    expect(isClean(right)).toBe(false);
  });

  it('is one of three marks of the guide, which costs the clean photo', () => {
    for (let seed = 0; seed < 10; seed++) {
      const tips = guideFor(begin(), seeded(seed));
      expect(tips).toHaveLength(3);
      expect(tips.every(({ name }) => name === null)).toBe(true);
      expect(tips.map(({ at }) => at)).toContainEqual(task.stray!.at);
    }
    const helped = land(openGuide(begin()), task.stray!.at, false, 'penguin');
    expect(helped.guide).toBeNull();
    expect(isClean(land(helped, aimOf(penguin), false))).toBe(false);
  });
});

describe('the beeping suitcase', () => {
  /** Two places that are as far from one stop and from another as the rings say. */
  const crossings = (play: OrderPlay): readonly Place[] => {
    const [a, b] = ringsOf(play) as [{ at: Place; km: number }, { at: Place; km: number }];
    const off = (n: number) => kmBetween(goFrom(a.at, n, a.km), b.at) - b.km;
    const found: Place[] = [];
    for (let n = 0; n < 360; n++)
      if (off(n) <= 0 !== off(n + 1) <= 0) found.push(goFrom(a.at, n + 0.5, a.km));
    return found;
  };

  it('is found by whoever flies along the ring and then to the crossings', () => {
    let most = 0;
    for (let seed = 0; seed < 60; seed++)
      for (const task of openRound(globeStage('globe-18')!, seeded(seed))) {
        let play = startOf(task) as OrderPlay;
        const [first] = ringsOf(play);
        play = land(play, goFrom(first!.at, seed * 47, first!.km), false);
        for (const place of isDone(play) ? [] : crossings(play)) {
          if (isDone(play)) break;
          play = land(play, place, false);
        }
        expect(isDone(play), `seed ${seed}`).toBe(true);
        expect(isClean(play)).toBe(true);
        most = Math.max(most, play.landings.length);
      }
    expect(most).toBeLessThan(CASE_STOPS);
  });

  it('has a ring for every stop, and none for the place itself', () => {
    const goal = { kind: 'case', at: HIDEOUTS[0]!, from: HIDEOUTS[2]! } as const;
    const play = land(start(goal), { lat: 48, lon: 68 }, false);
    expect(ringsOf(play)).toHaveLength(2);
    expect(ringsOf(land(play, HIDEOUTS[0]!, false))).toHaveLength(2);
    expect(ringsOf(start(lion))).toEqual([]);
  });
});

describe('from country to country', () => {
  it('knows that neighbours are neighbours both ways, and gets everywhere', () => {
    for (const one of HOPPERS) {
      for (const other of neighboursOf(one)) expect(areNeighbours(other, one)).toBe(true);
      for (const other of HOPPERS) expect(bordersBetween(one, other)).toBeLessThan(10);
      expect(hopperAt(one, COUNTRY_AT[one]), one).toBe(one);
    }
    expect(bordersBetween('pt', 'de')).toBe(3);
    expect(bordersBetween('es', 'it')).toBe(2);
  });

  it('counts the borders of the shortest way, and has trips of every length', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const tasks = openRound(globeStage('globe-19')!, seeded(seed));
      expect(tasks).toHaveLength(4);
      for (const [n, task] of tasks.entries()) {
        if (task.kind !== 'hop') throw new Error('No trip');
        expect(bordersBetween(task.from, task.to)).toBe(task.stamps);
        expect(task.stamps).toBe(n + 2);
        expect(ENDS).toContain(task.to);
        seen.add(task.to);
      }
    }
    expect(seen.size).toBeGreaterThan(6);
  });

  const begin = () => startOf({ kind: 'hop', from: 'es', to: 'de', stamps: 2 }) as HopPlay;
  it('goes over one border at a time', () => {
    expect(hopTo(begin(), 'de')).toEqual(begin());
    const play = hopTo(hopTo(begin(), 'fr'), 'de');
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(true);
    expect(play.km).toBeGreaterThan(500);
  });

  it('starts again with a new pass when the old one is full', () => {
    const play = hopTo(hopTo(begin(), 'fr'), 'it');
    expect(isStranded(play)).toBe(true);
    expect(hopTo(play, 'at')).toBe(play);
    const again = refill(play);
    expect(again).toMatchObject({ path: ['es'], refills: 1, at: COUNTRY_AT.es });
    expect(isClean(again)).toBe(false);
  });

  it('may ask who the neighbours are', () => {
    const play = hopTo(hopTo(showNeighbours(begin()), 'fr'), 'de');
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(false);
  });
});

describe('stars and time', () => {
  it('gives three stars for one slip in five', () => {
    expect(starsFor([true, true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false, false, false])).toBe(2);
    expect(starsFor([true, false, false, false, false])).toBe(1);
    expect(starsFor([true, true, false])).toBe(2);
  });

  it('has no hurry unless somebody wants it', () => {
    expect(parseGlobePace('nonsense')).toBe('off');
    const task = { kind: 'order', goal: lion } as const;
    expect(daySeconds('off', task)).toBe(0);
    expect(daySeconds('fast', task)).toBeLessThan(daySeconds('relaxed', task));
    // A trip takes longer than one photo.
    const trip = { kind: 'hop', from: 'es', to: 'de', stamps: 2 } as const;
    expect(daySeconds('fast', trip)).toBeGreaterThan(daySeconds('fast', task));
  });
});
