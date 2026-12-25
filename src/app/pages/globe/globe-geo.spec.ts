import { describe, expect, it } from 'vite-plus/test';
import {
  around,
  compassTo,
  type Continent,
  courseTo,
  goFrom,
  kmBetween,
  onTheWay,
  type Place,
  placeOf,
  ringsOf,
  shapes,
  spotAt,
  vectorOf,
  type Water,
  waterAt,
} from './globe-geo';

const at = (lat: number, lon: number): Place => ({ lat, lon });
const land = (lat: number, lon: number) => spotAt(at(lat, lon)).continents;
const country = (lat: number, lon: number) => spotAt(at(lat, lon)).country;

describe('the atlas', () => {
  it('knows the land of every continent', () => {
    const places: [Continent, number, number][] = [
      ['af', 1.3, 32.5],
      ['af', 30, 31.2],
      ['af', -19, 47],
      ['as', 35, 105],
      ['as', 22, 78],
      ['as', 36.3, 138.5],
      ['as', 62, 110],
      ['as', 24, 45],
      ['eu', 48.8, 2.5],
      ['eu', 55.7, 37.6],
      ['eu', 65, -18.5],
      ['na', 40, -100],
      ['na', 72, -40],
      ['na', 15, -87],
      ['na', 22, -79],
      ['sa', -15, -50],
      ['sa', 4, -53],
      ['sa', -45, -70],
      ['oc', -25, 134],
      ['oc', -44, 170],
      ['oc', 19.6, -155.5],
      ['an', -80, 0],
      ['an', -89, 120],
    ];
    for (const [continent, lat, lon] of places)
      expect(land(lat, lon)[0], `${lat} ${lon}`).toBe(continent);
  });

  it('counts a place on two continents for both of them', () => {
    // The Ural, the Caucasus, Cyprus, New Guinea and the Sinai.
    for (const [lat, lon] of [
      [58, 60],
      [42, 44],
      [35, 33.2],
      [-5, 139],
    ] as const)
      expect(land(lat, lon), `${lat} ${lon}`).toHaveLength(2);
    expect(land(29.5, 33.8)).toEqual(['af', 'as']);
  });

  it('knows the countries by their capitals', () => {
    const capitals: [string, number, number][] = [
      ['de', 52.5, 13.4],
      ['fr', 48.86, 2.35],
      ['es', 40.4, -3.7],
      ['it', 41.9, 12.5],
      ['gb', 51.5, -0.12],
      ['pl', 52.2, 21],
      ['ch', 46.95, 7.45],
      ['at', 48.2, 16.35],
      ['is', 64.2, -21.5],
      ['eg', 29.9, 31.2],
      ['jp', 35.8, 139.5],
      ['cn', 39.9, 116.4],
      ['in', 28.6, 77.2],
      ['za', -25.7, 28.2],
      ['br', -15.8, -47.9],
      ['mx', 19.4, -99.1],
    ];
    for (const [id, lat, lon] of capitals) expect(country(lat, lon), id).toBe(id);
    // A piece of France in South America is no place in Europe.
    expect(country(4, -53)).toBeNull();
    // Lesotho lies inside South Africa.
    expect(country(-29.6, 28.2)).toBeNull();
  });

  it('knows the names of the water', () => {
    const seas: [Water, number, number][] = [
      ['pacific', 0, -150],
      ['pacific', 30, 160],
      ['pacific', -30, -90],
      ['pacific', 10, -100],
      ['pacific', 5, -80],
      ['atlantic', 30, -40],
      ['atlantic', -30, -15],
      ['atlantic', 25, -90],
      ['atlantic', 14, -70],
      ['atlantic', 55, -30],
      ['indian', -20, 80],
      ['indian', 10, 65],
      ['indian', -35, 110],
      ['southern', -64, 100],
      ['arctic', 85, 0],
      ['arctic', 75, -160],
      ['med', 35, 18],
      ['sea', 43, 34],
      ['sea', 58, 20],
    ];
    for (const [water, lat, lon] of seas) {
      expect(spotAt(at(lat, lon)).water, `${lat} ${lon}`).toBe(water);
      expect(waterAt(at(lat, lon))).toBe(water);
    }
  });

  it('has shapes to paint for all of it, and lines round every country', () => {
    expect(new Set(shapes().map(({ continent }) => continent)).size).toBe(8);
    expect(ringsOf('it').length).toBeGreaterThan(1);
    expect(
      Math.min(...shapes().flatMap(({ rings }) => rings.map((ring) => ring.length))),
    ).toBeGreaterThan(3);
  });
});

describe('ways round the globe', () => {
  it('goes to a vector and back', () => {
    for (const place of [at(48, 11), at(-33, 151), at(0, -179)]) {
      const back = placeOf(vectorOf(place));
      expect(back.lat).toBeCloseTo(place.lat);
      expect(back.lon).toBeCloseTo(place.lon);
    }
  });

  it('measures and walks the shortest way, over the date line too', () => {
    const [berlin, sydney] = [at(52.5, 13.4), at(-33.9, 151.2)];
    expect(kmBetween(berlin, sydney)).toBeGreaterThan(16_000);
    expect(kmBetween(berlin, sydney)).toBeLessThan(16_200);
    const half = onTheWay(berlin, sydney, 0.5);
    expect(kmBetween(berlin, half)).toBeCloseTo(kmBetween(half, sydney), 3);
    expect(Math.abs(onTheWay(at(0, 170), at(0, -170), 0.5).lon)).toBeCloseTo(180);
    const away = goFrom(berlin, 77, 900);
    expect(kmBetween(berlin, away)).toBeCloseTo(900, 3);
    expect(courseTo(berlin, away)).toBeCloseTo(77, 3);
  });

  it('gets to the other side of the Earth without a stumble', () => {
    const middle = onTheWay(at(0, 0), at(0, 180), 0.5);
    expect(Number.isFinite(middle.lat)).toBe(true);
    expect(kmBetween(at(0, 0), middle)).toBeGreaterThan(9000);
  });

  it('says where to look next', () => {
    expect(compassTo(at(0, 0), at(40, 0))).toBe('n');
    expect(compassTo(at(48, 2), at(41.9, 12.5))).toBe('se');
    expect(compassTo(at(0, 170), at(0, -170))).toBe('e');
    expect(compassTo(at(-15, -48), at(40, -100))).toBe('nw');
  });

  it('looks round a place', () => {
    const near = [...around(at(10, 10), 300)];
    expect(near[0]).toEqual(at(10, 10));
    expect(Math.max(...near.map((place) => kmBetween(at(10, 10), place)))).toBeLessThan(301);
  });

  it('knows the far east of Asia on both sides of 180°', () => {
    for (const [lat, lon] of [
      [67, 175],
      [66.5, -175],
      [67, 179.9],
      [67, -179.9],
    ] as const)
      expect(spotAt({ lat, lon }).continents, `${lat} ${lon}`).toEqual(['as']);
    // Nothing jumps from one edge of the map to the other, but for the ice round the South Pole.
    for (const { continent, rings } of shapes())
      for (const ring of rings)
        for (const [n, [lon]] of ring.entries())
          if (n && continent !== 'an') expect(Math.abs(lon - ring[n - 1]![0])).toBeLessThan(40);
  });
});
