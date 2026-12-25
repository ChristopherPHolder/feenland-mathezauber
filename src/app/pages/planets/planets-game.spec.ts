import { describe, expect, it } from 'vite-plus/test';
import {
  cometSeconds,
  flyTo,
  isClean,
  isDone,
  isStranded,
  parsePlanetsPace,
  putInto,
  refuel,
  startFly,
  startPlace,
  starsFor,
  sweep,
} from './planets-game';
import { EARTHS, fitOf, goalOf, listedTrip, PLANETS, shortestTrip } from './planets-sky';
import type { FlyTask, PathTask, SizeTask } from './planets-stages';

const inner: PathTask = {
  kind: 'path',
  planets: ['mercury', 'venus', 'earth', 'mars'],
  loose: ['mars', 'venus'],
  look: true,
};
const sizes: SizeTask = {
  kind: 'size',
  rings: ['mercury', 'venus', 'earth', 'neptune', 'uranus', 'jupiter'],
  loose: ['earth', 'uranus', 'neptune', 'venus', 'jupiter', 'mercury'],
};
const tour: FlyTask = {
  kind: 'fly',
  from: 'mars',
  wishes: [
    { kind: 'name', planet: 'neptune' },
    { kind: 'fact', fact: 'hottest' },
  ],
  fuel: 8,
  names: true,
};

describe('putting planets back', () => {
  it('is too hot near the Sun and too cold far away, and says no more than that', () => {
    let play = startPlace(inner);
    expect(play.places).toEqual(['mercury', null, 'earth', null]);
    play = putInto(play, 'mars', 1);
    expect(play.last).toEqual({ body: 'mars', place: 1, verdict: 'hot' });
    play = putInto(play, 'venus', 3);
    expect(play.last?.verdict).toBe('cold');
    expect(play.box).toEqual(['mars', 'venus']);
    expect(play.misses).toBe(2);
    play = putInto(putInto(play, 'venus', 1), 'mars', 3);
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(false);
  });

  it('does nothing on a path that is taken', () => {
    const play = startPlace(inner);
    expect(putInto(play, 'venus', 0)).toBe(play);
    expect(putInto(play, 'earth', 1)).toBe(play);
  });

  it('lets the comet take the last planet along, and only while there is something to do', () => {
    const one = putInto(startPlace(inner), 'venus', 1);
    const swept = sweep(one);
    expect(swept.box).toEqual(['mars', 'venus']);
    expect(swept.places[1]).toBeNull();
    expect(sweep(swept)).toBe(swept);
    const all = putInto(one, 'mars', 3);
    expect(sweep(all)).toBe(all);
  });

  it('takes a planet for its almost twin, and no other', () => {
    expect(fitOf('venus', 'earth')).toBe('fits');
    expect(fitOf('neptune', 'uranus')).toBe('fits');
    expect(fitOf('mars', 'earth')).toBe('small');
    expect(fitOf('jupiter', 'saturn')).toBe('big');
    let play = startPlace(sizes);
    for (const [body, place] of [
      ['earth', 1],
      ['venus', 2],
      ['uranus', 3],
      ['neptune', 4],
      ['mercury', 0],
      ['jupiter', 5],
    ] as const)
      play = putInto(play, body, place);
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(true);
  });

  it('knows that every planet is smaller than the Sun', () => {
    for (const planet of PLANETS) expect(EARTHS[planet]).toBeLessThan(EARTHS.sun / 9);
  });
});

describe('flying', () => {
  it('costs a drop of fuel for every path', () => {
    const play = flyTo(startFly(tour), 'venus');
    expect(play.fuel).toBe(6);
    expect(play.done).toEqual([false, true]);
    const end = flyTo(play, 'neptune');
    expect(end.fuel).toBe(0);
    expect(isDone(end)).toBe(true);
    expect(isClean(end)).toBe(true);
  });

  it('is stranded after the far planet first; the tanker helps, but the trip was not clever', () => {
    let play = flyTo(startFly(tour), 'neptune');
    expect(play.fuel).toBe(4);
    expect(isStranded(play)).toBe(true);
    expect(flyTo(play, 'venus')).toBe(play);
    play = flyTo(refuel(play), 'venus');
    expect(isDone(play)).toBe(true);
    expect(isClean(play)).toBe(false);
  });

  it('counts a landing nobody asked for, but tells the child where it is', () => {
    const play = flyTo(startFly(tour), 'jupiter');
    expect(play.misses).toBe(1);
    expect(play.last).toEqual({ planet: 'jupiter', hit: false, cost: 1 });
  });

  it('finds the shortest trip through any goals', () => {
    expect(shortestTrip('mars', ['neptune', 'venus'])).toBe(8);
    expect(listedTrip('mars', ['neptune', 'venus'])).toBe(10);
    expect(shortestTrip('mercury', ['earth', 'neptune'])).toBe(7);
    expect(shortestTrip('earth', [])).toBe(0);
  });

  it('understands places as well as names', () => {
    expect(goalOf({ kind: 'nth', n: 3 })).toBe('earth');
    expect(goalOf({ kind: 'next', of: 'earth', way: 'out' })).toBe('mars');
    expect(goalOf({ kind: 'next', of: 'earth', way: 'in' })).toBe('venus');
    expect(goalOf({ kind: 'between', planet: 'jupiter' })).toBe('jupiter');
  });
});

describe('stars and time', () => {
  it('gives three stars for a round without a stumble', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false, true])).toBe(2);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
  });

  it('gives more time for more planets, and none without a timer', () => {
    expect(cometSeconds('off', inner)).toBe(0);
    expect(cometSeconds('normal', sizes)).toBeGreaterThan(cometSeconds('normal', inner));
    expect(cometSeconds('relaxed', inner)).toBeGreaterThan(cometSeconds('fast', inner));
    expect(parsePlanetsPace('fast')).toBe('fast');
    expect(parsePlanetsPace('warp')).toBe('off');
  });
});
