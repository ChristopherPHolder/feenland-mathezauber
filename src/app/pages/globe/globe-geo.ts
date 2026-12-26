import { ATLAS } from './globe-atlas';

/** A place on the Earth, in degrees: north and east count up. */
export interface Place {
  readonly lat: number;
  readonly lon: number;
}
export type Continent = 'af' | 'as' | 'eu' | 'na' | 'sa' | 'oc' | 'an';
export const CONTINENTS: readonly Continent[] = ['af', 'as', 'eu', 'na', 'sa', 'oc', 'an'];
export type Ocean = 'pacific' | 'atlantic' | 'indian' | 'southern' | 'arctic';
export const OCEANS: readonly Ocean[] = ['pacific', 'atlantic', 'indian', 'southern', 'arctic'];
/** Water that is no ocean of its own: nobody asks for it, but one can land in it. */
export type Water = Ocean | 'med' | 'sea';
/** The countries with a shape of their own. */
export type Country = Exclude<keyof typeof ATLAS, Continent | 'ru'>;
type Unit = keyof typeof ATLAS;
export type Ring = readonly (readonly [lon: number, lat: number])[];

const EARTH_KM = 6371;
const DEG = Math.PI / 180;

// ---- The land ------------------------------------------------------------------------------------

function decode(text: string): Ring {
  const ring: (readonly [number, number])[] = [];
  let [x, y, at] = [0, 0, 0];
  const next = () => {
    let [value, shift, sign] = [0, 0, 0];
    do {
      const letter = text[at++]!;
      sign = (letter === '!' ? 92 : letter === '#' ? 96 : letter.charCodeAt(0)) - 63;
      value |= (sign & 31) << shift;
      shift += 5;
    } while (sign >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (at < text.length) {
    x += next();
    y += next();
    ring.push([x / 25, y / 25]);
  }
  return whole(ring);
}
/**
 * On a flat map the far east of Russia is cut in two at 180°. Here its line goes on past that, so
 * some longitudes are larger than 180. (Round the South Pole the line never comes back.)
 */
function whole(ring: Ring): Ring {
  let turns = 0;
  const made = ring.map(([lon, lat], n) => {
    const step = n ? lon - ring[n - 1]![0] : 0;
    if (Math.abs(step) > 180) turns -= Math.sign(step);
    return [lon + turns * 360, lat] as const;
  });
  return turns ? ring : made;
}
interface Land {
  readonly unit: Unit;
  readonly rings: readonly {
    readonly ring: Ring;
    /** West, south, east, north. */
    readonly box: readonly [number, number, number, number];
  }[];
}
let decoded: readonly Land[] | undefined;
const lands = (): readonly Land[] =>
  (decoded ??= (Object.keys(ATLAS) as Unit[]).map((unit) => ({
    unit,
    rings: ATLAS[unit].map((text) => {
      const ring = decode(text);
      const lons = ring.map(([lon]) => lon);
      const lats = ring.map(([, lat]) => lat);
      return {
        ring,
        box: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)] as const,
      };
    }),
  })));

/** The lines round a piece of land and round the holes in it. */
export const ringsOf = (unit: Unit): readonly Ring[] =>
  lands()
    .find((land) => land.unit === unit)!
    .rings.map(({ ring }) => ring);

/** All of a continent, with the countries in it, or one country. */
export const landOf = (one: Continent | Country): readonly Ring[] =>
  lands()
    .filter(({ unit }) => unit === one || (unit !== 'ru' && homeOf(unit) === one))
    .flatMap(({ rings }) => rings.map(({ ring }) => ring));

/** Everything there is to paint: which continent's colour, and the lines. */
export const shapes = (): readonly {
  readonly continent: Continent | 'ru';
  readonly rings: readonly Ring[];
}[] =>
  lands().map(({ unit, rings }) => ({
    continent: unit === 'ru' ? 'ru' : homeOf(unit),
    rings: rings.map(({ ring }) => ring),
  }));

function unitAt({ lat, lon }: Place): Unit | null {
  // On a flat map the pole is a line, not a point.
  if (lat < -84) return 'an';
  for (const { unit, rings } of lands()) {
    let inside = false;
    for (const { ring, box } of rings) {
      if (lat < box[1] || lat > box[3]) continue;
      const x = lon < box[0] ? lon + 360 : lon > box[2] ? lon - 360 : lon;
      if (x < box[0] || x > box[2]) continue;
      for (let n = 0, m = ring.length - 1; n < ring.length; m = n++) {
        const [ax, ay] = ring[n]!;
        const [bx, by] = ring[m]!;
        if (ay > lat !== by > lat && x < ((bx - ax) * (lat - ay)) / (by - ay) + ax)
          inside = !inside;
      }
    }
    if (inside) return unit;
  }
  return null;
}

const HOME: Partial<Record<Unit, Continent>> = {
  ca: 'na',
  us: 'na',
  mx: 'na',
  br: 'sa',
  ar: 'sa',
  au: 'oc',
  jp: 'as',
  in: 'as',
  cn: 'as',
  mg: 'af',
  eg: 'af',
  za: 'af',
};
export const homeOf = (unit: Exclude<Unit, 'ru'>): Continent =>
  (CONTINENTS as readonly string[]).includes(unit) ? (unit as Continent) : (HOME[unit] ?? 'eu');

/**
 * The continents a place on land counts for, the first one by name. Where people draw the line in
 * different ways, both are right.
 */
function continentsOn(unit: Unit, { lat, lon }: Place): readonly Continent[] {
  // The Ural runs down Russia near 60 degrees east.
  if (unit === 'ru') return lon < 0 || lon > 66 ? ['as'] : lon < 54 ? ['eu'] : ['eu', 'as'];
  const home = homeOf(unit);
  if (home === 'as') {
    // Between the Black Sea and the Caspian Sea, Cyprus, the Bosporus, the west of Kazakhstan.
    if (lon > 31.5 && lon < 34.9 && lat > 34.4 && lat < 35.9) return ['eu', 'as'];
    if (lon > 38 && lon < 51 && lat > 38.2 && lat < 44) return ['as', 'eu'];
    if (lon > 25 && lon < 31 && lat > 39 && lat < 42.5) return ['as', 'eu'];
    if (lon > 45 && lon < 56 && lat > 45) return ['as', 'eu'];
    // The islands on the way to New Guinea.
    if (lon > 125 && lat < 3) return ['as', 'oc'];
  }
  if (home === 'oc' && lon > 140 && lon < 155 && lat > -12) return ['oc', 'as'];
  if (unit === 'eg' && lon > 32.4) return ['af', 'as'];
  if (unit === 'sa' && lon < -76.5 && lat > 7) return ['sa', 'na'];
  if (unit === 'na' && lon > -80 && lat < 9.5 && lat > 7) return ['na', 'sa'];
  return [home];
}

// ---- The water -------------------------------------------------------------------------------------

/** The name of the water at a place that is not on land. */
export function waterAt({ lat, lon }: Place): Water {
  if (lat < -60) return 'southern';
  // Seas with land all round them.
  if (lat > 30 && lat < 46 && lon > -5.6 && lon < 36.5 && !(lat > 43 && lon < 0))
    return lon > 27 && lat > 40.4 ? 'sea' : 'med';
  if (lat > 40 && lat < 48 && lon > 27 && lon < 42) return 'sea';
  if (lat > 36 && lat < 48 && lon > 46 && lon < 62) return 'sea';
  if (lat > 53 && lat < 66 && lon > 10 && lon < 31) return 'sea';
  if (lat > 12.6 && lat < 30 && lon > 32 && lon < 43.3) return 'sea';
  if (lat > 24 && lat < 31 && lon > 47 && lon < 56.3) return 'sea';
  if (lat > 51 && lat < 66 && lon > -95 && lon < -77) return 'sea';
  if (lat > 41 && lat < 50 && lon > -93 && lon < -76) return 'sea';
  if (lat > 66) return lat < 72 && lon > -30 && lon < 20 ? 'atlantic' : 'arctic';
  if (lon >= 20 && lon < 147) {
    if (lat < -9) return 'indian';
    if (lon < 98 || (lat < 6 && lon < 100)) return 'indian';
    // Between the islands of Indonesia: south of the row of them.
    return lat < -7 - (lon - 98) * 0.02 ? 'indian' : 'pacific';
  }
  if (lon >= 147 || lon < -100) return 'pacific';
  // America lies between the two others.
  if (lat < 9) return lon < (lat < -50 ? -68 : -72) ? 'pacific' : 'atlantic';
  if (lat < 18) return lon < -77.5 - (lat - 9) * 1.95 ? 'pacific' : 'atlantic';
  return 'atlantic';
}

// ---- Where somebody lands ----------------------------------------------------------------------------

export interface Spot {
  /** The country, where the game knows one by its shape. */
  readonly country: Country | null;
  /** Empty on the water; the first one gives the name. */
  readonly continents: readonly Continent[];
  readonly water: Water | null;
}
export function spotAt(place: Place): Spot {
  const unit = unitAt(place);
  if (!unit) return { country: null, continents: [], water: waterAt(place) };
  const named = unit !== 'ru' && !(CONTINENTS as readonly string[]).includes(unit);
  return {
    country: named ? (unit as Country) : null,
    continents: continentsOn(unit, place),
    water: null,
  };
}

/** Places round this one: near ones first, so that a finger does not have to hit a coast exactly. */
export function* around(place: Place, km: number): Generator<Place> {
  yield place;
  for (const share of [0.34, 0.67, 1])
    for (let n = 0; n < 12; n++) yield goFrom(place, (n + share) * 30, km * share);
}

// ---- Distances -----------------------------------------------------------------------------------------

export type Vector = readonly [x: number, y: number, z: number];
/** A point on a ball of size 1: `z` looks at 0° 0°, `x` to the east and `y` to the north. */
export function vectorOf({ lat, lon }: Place): Vector {
  const level = Math.cos(lat * DEG);
  return [level * Math.sin(lon * DEG), Math.sin(lat * DEG), level * Math.cos(lon * DEG)];
}
export const placeOf = ([x, y, z]: Vector): Place => ({
  lat: Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z)))) / DEG,
  lon: Math.atan2(x, z) / DEG,
});
const angleBetween = (a: Vector, b: Vector) =>
  Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

export const kmBetween = (a: Place, b: Place): number =>
  angleBetween(vectorOf(a), vectorOf(b)) * EARTH_KM;

/** A place on the shortest way from one to another; `share` runs from 0 to 1. */
export function onTheWay(from: Place, to: Place, share: number): Place {
  const [a, b] = [vectorOf(from), vectorOf(to)];
  const angle = angleBetween(a, b);
  if (angle < 1e-4) return to;
  // Right on the other side every way is the shortest: over the top will do.
  if (Math.PI - angle < 0.02) return onTheWay(from, { lat: to.lat + 2, lon: to.lon }, share);
  const [p, q] = [
    Math.sin((1 - share) * angle) / Math.sin(angle),
    Math.sin(share * angle) / Math.sin(angle),
  ];
  return placeOf([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]);
}

/** The direction to set off in, in degrees from north over east. */
export function courseTo(from: Place, to: Place): number {
  const turn = (to.lon - from.lon) * DEG;
  const [a, b] = [from.lat * DEG, to.lat * DEG];
  const y = Math.sin(turn) * Math.cos(b);
  const x = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(turn);
  return (Math.atan2(y, x) / DEG + 360) % 360;
}
export function goFrom({ lat, lon }: Place, course: number, km: number): Place {
  const [far, a, way] = [km / EARTH_KM, lat * DEG, course * DEG];
  const b = Math.asin(Math.sin(a) * Math.cos(far) + Math.cos(a) * Math.sin(far) * Math.cos(way));
  const turn = Math.atan2(
    Math.sin(way) * Math.sin(far) * Math.cos(a),
    Math.cos(far) - Math.sin(a) * Math.sin(b),
  );
  return { lat: b / DEG, lon: wrap(lon + turn / DEG) };
}
/** Between -180 and 180. */
export const wrap = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

export type Compass = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
const COMPASS: readonly Compass[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
/**
 * Where to look next, as it shows on a globe with north on top: up and down from the degrees of
 * latitude, left and right the shorter way round.
 */
export function compassTo(from: Place, to: Place): Compass {
  const up = to.lat - from.lat;
  const right = wrap(to.lon - from.lon) * Math.cos(((from.lat + to.lat) / 2) * DEG);
  const way = Math.atan2(right, up) / DEG;
  return COMPASS[Math.round((way + 360) / 45) % 8]!;
}
