import { describe, expect, it } from 'vite-plus/test';
import { kmBetween, spotAt } from './globe-geo';
import {
  aimOf,
  ANIMALS,
  areaOf,
  BIG_COUNTRIES,
  CAPITAL_AT,
  EUROPEANS,
  FLAGS,
  type Goal,
  landingFor,
  LANDMARKS,
  residentAt,
  type Riddle,
  RIDDLES,
  type WithCapital,
  type Zone,
} from './globe-places';

const EVERY_GOAL: readonly Goal[] = [
  ...ANIMALS.map((animal) => ({ kind: 'animal', animal }) as const),
  ...(['northPole', 'southPole', 'equator', 'northHalf', 'southHalf'] as Zone[]).map(
    (zone) => ({ kind: 'zone', zone }) as const,
  ),
  ...(Object.keys(RIDDLES) as Riddle[]).map((riddle) => ({ kind: 'riddle', riddle }) as const),
  ...LANDMARKS.map((landmark) => ({ kind: 'landmark', landmark }) as const),
  ...[...BIG_COUNTRIES, ...EUROPEANS].map((country) => ({ kind: 'country', country }) as const),
  ...(Object.keys(CAPITAL_AT) as WithCapital[]).map(
    (country) => ({ kind: 'capital', country }) as const,
  ),
  ...FLAGS.map((country) => ({ kind: 'flag', country }) as const),
];
const land = (goal: Goal, lat: number, lon: number, close = false) =>
  landingFor(goal, { lat, lon }, close, kmBetween);

describe('what the photo shows', () => {
  it('is right in the middle of everything an order can ask for', () => {
    for (const goal of EVERY_GOAL) {
      const aim = aimOf(goal);
      expect(landingFor(goal, aim, true, kmBetween).hit, JSON.stringify(goal)).toBe(true);
    }
  });

  it('forgives a finger beside the coast, but not another continent', () => {
    const africa = { kind: 'continent', continent: 'af' } as const;
    // Off the coast of Senegal: Ria comes down on the beach.
    const beach = land(africa, 15, -19);
    expect(beach.hit).toBe(true);
    expect(spotAt(beach.place).continents).toContain('af');
    expect(land(africa, 48, 9).hit).toBe(false);
    expect(land(africa, -15, -50).hit).toBe(false);
  });

  it('asks for the water when it asks for an ocean', () => {
    const atlantic = { kind: 'ocean', ocean: 'atlantic' } as const;
    expect(land(atlantic, 30, -40).hit).toBe(true);
    expect(land(atlantic, 40, -3).hit).toBe(false);
    expect(land(atlantic, 0, -150).hit).toBe(false);
    // Between two oceans both will do.
    for (const ocean of ['atlantic', 'southern'] as const)
      expect(land({ kind: 'ocean', ocean }, -58, -20).hit, ocean).toBe(true);
  });

  it('finds small countries close up, and does not take the neighbour', () => {
    expect(land({ kind: 'country', country: 'ch' }, 46.8, 8.2, true).hit).toBe(true);
    expect(land({ kind: 'country', country: 'ch' }, 51, 10, true).hit).toBe(false);
    expect(land({ kind: 'capital', country: 'fr' }, 45, 3, true).hit).toBe(true);
    expect(land({ kind: 'flag', country: 'it' }, 48, 15, true).hit).toBe(false);
  });

  it('comes down right at a famous place that is near', () => {
    const { place, hit } = land({ kind: 'landmark', landmark: 'taj' }, 23, 76);
    expect(hit).toBe(true);
    expect(place).toEqual(aimOf({ kind: 'landmark', landmark: 'taj' }));
    expect(land({ kind: 'landmark', landmark: 'taj' }, 40, 100).hit).toBe(false);
  });

  it('has riddles with only one answer', () => {
    for (const riddle of Object.keys(RIDDLES) as Riddle[])
      expect(areaOf({ kind: 'riddle', riddle })).toBe(RIDDLES[riddle]);
  });
});

describe('who lives there', () => {
  it('meets nobody far from home', () => {
    const who = (lat: number, lon: number, n = 0) =>
      residentAt({ lat, lon }, spotAt({ lat, lon }), n);
    expect(who(47, 9)).toBe('ibex');
    expect(who(65, -18.5)).toBe('fox');
    expect(who(-20, 46.6)).toBe('lemur');
    expect(who(25, 10)).toBe('camel');
    expect(who(-44, 170)).toBe('boat');
    expect(who(-25, 133)).toBe('kangaroo');
    expect(who(36.5, 138.3)).toBe('fox');
    expect(who(75, -40)).toBe('polarbear');
    expect(who(75, -40, 1)).toBe('walrus');
    expect(who(-80, 0)).toBe('penguin');
    expect(who(0, -150)).toBe('whale');
    expect(who(35, 18)).toBe('boat');
  });

  it('shows an animal only where an order for it would be happy, too', () => {
    for (let lat = -84; lat < 86; lat += 6)
      for (let lon = -180; lon < 180; lon += 6)
        for (const n of [0, 1, 2]) {
          const animal = residentAt({ lat, lon }, spotAt({ lat, lon }), n);
          if (animal === 'boat' || animal === 'fox' || animal === 'camel') continue;
          expect(
            land({ kind: 'animal', animal } as Goal, lat, lon).hit,
            `${animal} at ${lat} ${lon}`,
          ).toBe(true);
        }
  });
});
