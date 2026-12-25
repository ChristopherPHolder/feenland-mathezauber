import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  daySeconds,
  flyTo,
  guideFor,
  isClean,
  isDone,
  isStranded,
  land,
  type OrderPlay,
  openGuide,
  parseGlobePace,
  refill,
  starsFor,
  startOf,
  type TourPlay,
} from './globe-game';
import { kmBetween } from './globe-geo';
import { aimOf, type Goal, landingFor } from './globe-places';
import { globeStages, openRound, orders, type TourTask, tripKm } from './globe-stages';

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
      if (stage.tour) continue;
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
  const task = openRound(globeStages.at(-1)!, seeded(3)).at(-1) as TourTask;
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
  });
});
