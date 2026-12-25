import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Lines } from './globe-frame';
import { type Continent, type Country, type Ring, ringsOf, shapes } from './globe-geo';
import { COAST, LAMP, LAND, LINE, SEA, SKY, URAL } from './globe-looks';
import { BIG_COUNTRIES, CAPITAL_AT, EUROPEANS } from './globe-places';

type Ctx = CanvasRenderingContext2D;
/** The piece of the world that is painted: all of it, or a finer one. */
export interface Piece {
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
}
export const WORLD: Piece = { west: -180, east: 180, south: -90, north: 90 };
export const EUROPE: Piece = { west: -62, east: 76, south: 18, north: 86 };

/** Soft patches of colour: woods, deserts, mountains and ice. */
interface Patch {
  readonly on: Continent;
  readonly at: readonly [lon: number, lat: number];
  readonly size: readonly [lon: number, lat: number];
  readonly color: string;
}
const patch = (
  on: Continent,
  lon: number,
  lat: number,
  w: number,
  h: number,
  color: string,
): Patch => ({ on, at: [lon, lat], size: [w, h], color });
const ICE = '#ffffff';
const PATCHES: readonly Patch[] = [
  patch('af', 8, 23, 36, 11, '#ffe7a3'),
  patch('af', 20, 0, 17, 9, '#a9c85a'),
  patch('af', 19, -23, 12, 9, '#ffdf94'),
  patch('sa', -60, -6, 20, 14, '#3da06a'),
  patch('sa', -70, -24, 7, 18, '#b7cf7c'),
  patch('sa', -68, -44, 8, 11, '#a8d59a'),
  patch('na', -42, 74, 26, 17, ICE),
  patch('na', -95, 77, 36, 9, '#fdf3dd'),
  patch('na', -100, 58, 44, 10, '#d9b45a'),
  patch('na', -110, 38, 12, 11, '#ffcf80'),
  patch('na', -90, 16, 11, 8, '#c9b84e'),
  patch('eu', 22, 68, 18, 6, '#c9ebb8'),
  patch('eu', 9, 46.5, 7, 2.4, '#aede8c'),
  patch('as', 90, 34, 20, 9, '#ffc9a5'),
  patch('as', 48, 24, 13, 10, '#ffc890'),
  patch('as', 103, 43, 15, 5, '#ffbf90'),
  patch('as', 108, 14, 16, 12, '#dd8c57'),
  patch('as', 115, 0, 22, 8, '#d98652'),
  patch('as', 100, 74, 60, 7, '#ffe6d8'),
  patch('oc', 132, -25, 15, 8, '#ffb48f'),
  patch('oc', 143, -6, 9, 6, '#d87f94'),
];
/** Little mountains and trees, as on a map of long ago. */
const HILLS: readonly (readonly [lon: number, lat: number])[] = [
  [80, 31],
  [84, 29.5],
  [88, 29],
  [92, 30],
  [86, 32],
  [-70, -16],
  [-70, -22],
  [-70, -29],
  [-72, -38],
  [-77, -8],
  [-114, 46],
  [-110, 41],
  [-119, 51],
  [-107, 37],
  [37.4, -3],
  [38, 9],
  [8, 46.2],
  [11, 46.8],
  [6, 32],
  [44, 42.8],
  [147, -37],
];
const TREES: readonly (readonly [lon: number, lat: number])[] = [
  [-64, -3],
  [-58, -5],
  [-62, -9],
  [-55, -9],
  [-68, -6],
  [17, 1],
  [22, -2],
  [25, 2],
  [18, -4],
  [-105, 56],
  [-95, 53],
  [-82, 50],
  [-118, 57],
  [30, 63],
  [40, 61],
  [70, 60],
  [90, 60],
  [110, 60],
  [102, 57],
  [125, 62],
  [114, 1],
  [103, 17],
];
const WAVES: readonly (readonly [lon: number, lat: number])[] = [
  [-35, 38],
  [-45, 28],
  [-25, 15],
  [-15, -14],
  [-28, -30],
  [5, -32],
  [70, -8],
  [82, -22],
  [62, -32],
  [95, -34],
  [-150, 38],
  [-140, 22],
  [-165, 8],
  [-125, 5],
  [-110, -18],
  [-140, -25],
  [-100, -42],
  [170, 35],
  [160, 18],
  [175, -12],
  [-170, -45],
  [-20, 58],
  [20, -57],
  [110, -56],
  [-120, -60],
];
const LAMPS: readonly (readonly [lon: number, lat: number])[] = [
  ...Object.values(CAPITAL_AT).map(({ lat, lon }) => [lon, lat] as const),
  [-74, 40.7],
  [-87, 41.8],
  [-118, 34],
  [-122, 47],
  [-95, 30],
  [-80, 26],
  [-99, 19],
  [-74, 4.6],
  [-77, -12],
  [-46, -23],
  [-58, -34],
  [-43, -22],
  [-70, -33],
  [31, 30],
  [3, 6.5],
  [36, -1],
  [28, -26],
  [18, -34],
  [-7, 33],
  [77, 28.6],
  [73, 19],
  [88, 22.5],
  [116, 40],
  [121, 31],
  [114, 22],
  [140, 35.7],
  [135, 34.7],
  [127, 37.5],
  [107, -6],
  [100, 13.7],
  [121, 14.6],
  [151, -34],
  [145, -38],
  [116, -32],
  [175, -37],
  [37, 55.7],
  [55, 25],
  [51, 35.7],
  [29, 41],
  [83, 55],
];

function paper(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}
function texture(c: Ctx): CanvasTexture {
  const made = new CanvasTexture(c.canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}

/** The skin of the globe as a flat map, where a degree is as wide as it is high. */
export function paintEarth(width: number, piece: Piece, lines: Lines): CanvasTexture {
  const { west, east, south, north } = piece;
  /** Pixels for one degree. */
  const k = width / (east - west);
  const height = Math.round((north - south) * k);
  const c = paper(width, height);
  const X = (lon: number) => (lon - west) * k;
  const Y = (lat: number) => (north - lat) * k;
  const lay = (rings: readonly Ring[], into = new Path2D()) => {
    for (const ring of rings)
      // What goes on past 180° shows at the other end of the map as well.
      for (const back of ring.some(([lon]) => lon > 180) ? [0, 360] : [0]) {
        ring.forEach(([lon, lat], n) => into[n ? 'lineTo' : 'moveTo'](X(lon - back), Y(lat)));
        into.closePath();
      }
    return into;
  };

  const water = c.createLinearGradient(0, Y(90), 0, Y(-90));
  for (const [stop, color] of [
    [0, SEA.pole],
    [0.25, '#4fb0e2'],
    [0.5, SEA.warm],
    [0.75, '#4fb0e2'],
    [1, SEA.pole],
  ] as const)
    water.addColorStop(stop, color);
  c.fillStyle = water;
  c.fillRect(0, 0, width, height);
  // Shallow water along the coasts.
  const all = shapes();
  const every = lay(all.flatMap(({ rings }) => rings));
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = SEA.shallow;
  for (const [wide, alpha] of [
    [5, 0.25],
    [3, 0.35],
    [1.5, 0.6],
  ] as const) {
    c.globalAlpha = alpha;
    c.lineWidth = wide * k;
    c.stroke(every);
  }
  c.globalAlpha = 1;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 0.36 * k;
  c.globalAlpha = 0.5;
  for (const [lon, lat] of WAVES) {
    const wide = 2.4 / Math.cos((lat * Math.PI) / 180);
    c.beginPath();
    for (const n of [0, 1]) {
      c.moveTo(X(lon + (n * 2 - 1) * wide), Y(lat - n * 1.6));
      c.quadraticCurveTo(
        X(lon + n * 2 * wide - wide / 2),
        Y(lat + 1.6 - n * 1.6),
        X(lon + n * 2 * wide),
        Y(lat - n * 1.6),
      );
    }
    c.stroke();
  }
  c.globalAlpha = 1;

  // The land, a colour for each continent.
  const coast = paper(width, height);
  coast.strokeStyle = COAST;
  coast.lineWidth = 0.55 * k;
  coast.lineJoin = 'round';
  coast.stroke(every);
  c.globalAlpha = 0.5;
  c.drawImage(coast.canvas, 0, 0);
  c.globalAlpha = 1;
  const continents = Object.keys(LAND) as (Continent | 'ru')[];
  for (const continent of continents) {
    const land = lay(
      all.filter((one) => one.continent === continent).flatMap(({ rings }) => rings),
    );
    /** Fills the land, and closes the hair's breadth between two countries. */
    const fill = (color: string) => {
      c.fillStyle = c.strokeStyle = color;
      c.lineWidth = Math.max(1, 0.12 * k);
      c.stroke(land);
      c.fill(land, 'evenodd');
    };
    c.save();
    fill(continent === 'ru' ? LAND.as : LAND[continent]);
    if (continent === 'ru') {
      // The Urals divide Russia: the west belongs to Europe.
      c.save();
      c.beginPath();
      c.rect(X(-10), 0, X(URAL) - X(-10), Y(47) - Y(90));
      c.clip();
      fill(LAND.eu);
      c.restore();
    }
    c.clip(land, 'evenodd');
    for (const { on, at, size, color } of PATCHES) {
      if (on !== continent && !(continent === 'ru' && (on === 'as' || on === 'eu'))) continue;
      c.save();
      c.translate(X(at[0]), Y(at[1]));
      c.scale(size[0] * k, size[1] * k);
      const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      soft.addColorStop(0, color);
      soft.addColorStop(color === ICE ? 0.85 : 0.55, color);
      soft.addColorStop(1, `${color}00`);
      c.fillStyle = soft;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    c.restore();
  }
  // A line of light on the shore, on the land's own side.
  c.strokeStyle = '#ffffff';
  c.globalAlpha = 0.35;
  c.lineWidth = Math.max(1, 0.16 * k);
  if (lines === 'none')
    c.stroke(lay(all.filter((one) => one.continent === 'an').flatMap(({ rings }) => rings)));
  c.globalAlpha = 1;
  // At the South Pole there is ice right to the edge of the map.
  c.fillStyle = LAND.an;
  c.fillRect(0, Y(-80), width, Y(-90) - Y(-80));

  // Close up they would be as big as a country.
  const small = piece === WORLD ? 1 : 0.42;
  const wideAt = (lat: number) => 1 / Math.cos((lat * Math.PI) / 180);
  for (const [lon, lat] of HILLS) {
    const w = 1.7 * small * wideAt(lat);
    for (const [side, color] of [
      [-1, '#fff7e6'],
      [1, '#a56a4c'],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(X(lon), Y(lat + 1.5 * small));
      c.lineTo(X(lon + side * w), Y(lat - 1.1 * small));
      c.lineTo(X(lon), Y(lat - 1.1 * small));
      c.fill();
    }
  }
  c.fillStyle = '#3f8f58';
  for (const [lon, lat] of TREES) {
    const w = 1.1 * small * wideAt(lat);
    c.beginPath();
    c.moveTo(X(lon), Y(lat + 1.7 * small));
    c.lineTo(X(lon + w), Y(lat - 1.2 * small));
    c.lineTo(X(lon - w), Y(lat - 1.2 * small));
    c.fill();
  }

  if (lines !== 'none') {
    // China and India have no line round them: where it runs is not agreed on.
    const countries: readonly Country[] =
      lines === 'europe'
        ? EUROPEANS
        : BIG_COUNTRIES.filter((country) => country !== 'cn' && country !== 'in');
    const borders = lay(countries.flatMap((country) => ringsOf(country)));
    c.strokeStyle = '#7a4a2e';
    c.globalAlpha = 0.35;
    c.lineWidth = (lines === 'europe' ? 0.34 : 0.9) * k;
    c.stroke(borders);
    c.globalAlpha = 1;
    c.strokeStyle = LINE;
    c.lineWidth = (lines === 'europe' ? 0.17 : 0.5) * k;
    c.stroke(borders);
  }
  return texture(c);
}

/** The lights of the cities, for the night. */
export function paintLamps(): CanvasTexture {
  const c = paper(1024, 512);
  const k = 1024 / 360;
  for (const [lon, lat] of LAMPS) {
    const [x, y] = [(lon + 180) * k, (90 - lat) * k];
    const r = 5;
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, '#fff6d8');
    glow.addColorStop(0.3, LAMP);
    glow.addColorStop(1, `${LAMP}00`);
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return texture(c);
}

export function paintSky(): CanvasTexture {
  const c = paper(16, 256);
  const sky = c.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, SKY.top);
  sky.addColorStop(1, SKY.low);
  c.fillStyle = sky;
  c.fillRect(0, 0, 16, 256);
  return texture(c);
}

/** A soft round light. */
export function paintGlow(): CanvasTexture {
  const c = paper(256, 256);
  const glow = c.createRadialGradient(128, 128, 60, 128, 128, 128);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.5, '#ffffffc0');
  glow.addColorStop(0.62, '#ffffff66');
  glow.addColorStop(1, '#ffffff00');
  c.fillStyle = glow;
  c.fillRect(0, 0, 256, 256);
  return texture(c);
}
