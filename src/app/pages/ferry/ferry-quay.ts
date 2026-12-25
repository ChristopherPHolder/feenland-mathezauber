import type { Harbour } from './ferry-frame';
import { ferrySize, type Layout, placeAt, type Point } from './ferry-layout';

/** Something on the quay: where it would like to stand, as shares of the quay, best place first. */
interface QuayThing {
  readonly name: 'snowman' | 'cargo' | 'sledge' | 'hole';
  /** Its size and how much room it needs, in hundredths of the picture. */
  readonly size: number;
  readonly room: number;
  /** How far up it reaches in the picture. */
  readonly high: number;
  readonly wide: readonly (readonly [number, number])[];
  readonly tall: readonly (readonly [number, number])[];
}
export const QUAY_THINGS: readonly QuayThing[] = [
  {
    name: 'snowman',
    size: 9.5,
    room: 9,
    high: 16,
    wide: [
      [0.1, 0.78],
      [0.09, 0.95],
    ],
    tall: [
      [0.1, 0.78],
      [0.1, 0.97],
    ],
  },
  {
    name: 'cargo',
    size: 8.4,
    room: 9,
    high: 11,
    wide: [
      [0.86, 0.9],
      [0.6, 0.93],
    ],
    tall: [
      [0.88, 0.62],
      [0.88, 0.92],
      [0.87, 1],
    ],
  },
  {
    name: 'sledge',
    size: 7.4,
    room: 9,
    high: 8,
    wide: [
      [0.36, 0.9],
      [0.3, 0.97],
    ],
    tall: [
      [0.6, 0.93],
      [0.6, 1],
    ],
  },
  {
    name: 'hole',
    size: 7.6,
    room: 9,
    high: 10,
    wide: [
      [0.62, 0.84],
      [0.62, 0.97],
    ],
    tall: [
      [0.36, 0.86],
      [0.34, 1],
    ],
  },
];

/** Whether something that stands here, `r` to each side and `high`, would touch the crowd or the sign. */
function near(at: Layout, x: number, y: number, r: number, high: number, ashore: number): boolean {
  if (y > at.height + 2 || x < r * 0.6) return true;
  if (Math.abs(x - at.sign.x) < r + 30 && y - high < Math.max(at.sign.y, 60) + 28) return true;
  const { p } = at;
  for (let n = 0; n < ashore; n++) {
    const bird = placeAt(at, n);
    const beside = Math.abs(bird.x - x) > r + p * 0.42;
    if (!beside && y - high < bird.y && bird.y - p * 1.1 < y) return true;
  }
  return false;
}

/** Where each of the things stands, or nothing where the crowd takes the room. */
export function spotsOnQuay(at: Layout, ashore: number): readonly (Point | undefined)[] {
  const { quay, wide } = at;
  const unit = Math.min(at.width, at.height) / 100;
  return QUAY_THINGS.map(({ room, high, wide: broad, tall }) =>
    (wide ? broad : tall)
      .map(([x, y]) => ({ x: quay.x + quay.width * x, y: quay.y + quay.height * y }))
      .find(({ x, y }) => !near(at, x, y, room * unit, high * unit, ashore)),
  );
}

/** Whether a lantern on the jetty hides neither a penguin nor a seat of a ferry behind it. */
export function lanternFits(
  at: Layout,
  x: number,
  y: number,
  { ashore, berths }: Pick<Harbour, 'ashore' | 'berths'>,
): boolean {
  const unit = Math.min(at.width, at.height) / 100;
  if (near(at, x, y, 5 * unit, 9 * unit, ashore)) return false;
  // In a wide picture the ferries lie beside the jetty, not behind it.
  if (at.wide) return true;
  return at.berths.every(
    (berth, n) => Math.abs(berth.x - x) > (ferrySize(berths[n]!).width * berth.q) / 2 + 2 * unit,
  );
}
