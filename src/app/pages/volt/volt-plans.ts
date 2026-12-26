import type { Cable, Foot } from './volt-circuit';

/**
 * The doll's house seen from the front, in units of its own: x to the right, y down, 0 is the ceiling
 * of the ground floor. The lamps hang in the rooms, the battery and the switches are in the cellar.
 */
export type Dot = readonly [x: number, y: number];
export type RoomCount = 1 | 2 | 4;
/** In the cellar, on the wall upstairs, or in the only room of a small house. */
export type Spot = 'left' | 'right' | 'upLeft' | 'upRight' | 'room';

export interface House {
  readonly rooms: RoomCount;
  readonly width: number;
  /** The highest ceiling, and the cellar floor. */
  readonly top: number;
  readonly bottom: number;
}
export const ROOM_HIGH = 32;
export const SLAB = 4;
export const CELLAR = ROOM_HIGH + SLAB;
export const CELLAR_HIGH = 29;
export const houseOf = (rooms: RoomCount): House => ({
  rooms,
  width: rooms === 1 ? 64 : 88,
  top: rooms === 4 ? -ROOM_HIGH - SLAB : 0,
  bottom: CELLAR + CELLAR_HIGH,
});
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** The rooms from the ground floor up, from left to right; lamp 1 hangs in the first. */
export function roomBox({ rooms, width }: House, lamp: number): Box {
  const across = rooms === 1 ? 1 : 2;
  const w = width / across;
  const at = lamp - 1;
  const y = -Math.floor(at / across) * (ROOM_HIGH + SLAB);
  return { x: (at % across) * w, y, w, h: ROOM_HIGH };
}

const HALF_LAMP = 9;
const HALF_SWITCH = 8;
/** So far above and below its middle a switch with two ways has its two feet on one side. */
export const WAY_APART = 5.5;
/** The middle of a switch, and whether it stands upright. */
export function switchAt(
  house: House,
  spot: Spot,
): { readonly at: Dot; readonly upright: boolean } {
  const { width } = house;
  const side = width === 64 ? 12.5 : 18;
  switch (spot) {
    case 'left':
      return { at: [side, CELLAR + 17], upright: false };
    case 'right':
      return { at: [width - side, CELLAR + 17], upright: false };
    case 'upLeft':
      return { at: [5, -15], upright: true };
    case 'room':
      return { at: [54, 17], upright: true };
    case 'upRight':
      return { at: [width - 5, -15], upright: true };
  }
}
export const gapAt = (house: House): Dot => switchAt(house, 'right').at;
export const lampAt = (house: House, lamp: number): Dot => {
  const { x, y, w } = roomBox(house, lamp);
  return [x + w / 2, y + 4];
};
export const batteryAt = ({ width }: House): Dot => [width / 2, CELLAR + 15];

/** On which side of a switch with two ways its two feet are. */
export const wayOut = (spot: Spot): 1 | -1 => (spot === 'right' ? -1 : 1);

/** Where a foot is. */
export function footAt(
  house: House,
  spots: readonly Spot[],
  foot: Foot,
  ways: readonly number[] = [],
): Dot {
  const [x, y] = batteryAt(house);
  if (foot === 'b+') return [x, y - 10.5];
  if (foot === 'b-') return [x, y + 10.5];
  if (foot === 'ga' || foot === 'gb') {
    const [gx, gy] = gapAt(house);
    return [gx + (foot === 'ga' ? -HALF_SWITCH : HALF_SWITCH), gy];
  }
  const n = Number(foot[1]);
  // The joints sit where the middle wall meets the ceilings.
  if (foot[0] === 'j') return [house.width / 2, (n === 1 ? 0 : house.top) + 4];
  const by = foot[2] === 'a' ? -1 : 1;
  if (foot[0] === 'l') {
    const [lx, ly] = lampAt(house, n);
    return [lx + by * HALF_LAMP, ly];
  }
  const { at, upright } = switchAt(house, spots[n - 1]!);
  if (ways.includes(n)) {
    // In a room it hangs from its one foot; in the cellar its two ways lead towards the middle.
    if (upright)
      return foot[2] === 'c' ? [at[0], at[1] - HALF_SWITCH] : [at[0] - by * WAY_APART, at[1] + HALF_SWITCH]; // prettier-ignore
    const out = wayOut(spots[n - 1]!);
    if (foot[2] === 'c') return [at[0] - out * HALF_SWITCH, at[1]];
    return [at[0] + out * HALF_SWITCH, at[1] + by * WAY_APART];
  }
  // Upright, foot a is the lower one.
  return upright ? [at[0], at[1] - by * HALF_SWITCH] : [at[0] + by * HALF_SWITCH, at[1]];
}

/** A cable that has been there from the beginning, along the walls. */
export interface Laid extends Cable {
  readonly via?: readonly Dot[];
}
/** A circuit that is there already. */
export interface Plan {
  readonly rooms: RoomCount;
  readonly spots: readonly Spot[];
  /** The switches with two ways. */
  readonly ways?: readonly number[];
  readonly gap?: true;
  readonly cables: readonly Laid[];
}
const laid = (a: Foot, b: Foot, ...via: readonly Dot[]): Laid => ({ a, b, via });

const FLOOR = CELLAR + 25.5;
const ROW = CELLAR + 17;
/** Along the outer walls, up to the feet of the lamps. */
const wall = { left: 3.5, right1: 60.5, right: 84.5 } as const;

/** One lamp; what is in the cellar on its left and on its right lies in the way of the current. */
export const ONE: Plan = {
  rooms: 1,
  spots: [],
  cables: [
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b+', 'l1b', [wall.right1, CELLAR + 4.5], [wall.right1, 4]),
  ],
};
export const ONE_SWITCH: Plan = {
  rooms: 1,
  spots: ['left'],
  cables: [
    laid('b-', 's1b', [23.2, FLOOR], [23.2, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('b+', 'l1b', [wall.right1, CELLAR + 4.5], [wall.right1, 4]),
  ],
};
/** Both have to be closed. */
export const ONE_BOTH: Plan = {
  rooms: 1,
  spots: ['left', 'right'],
  cables: [
    laid('b-', 's1b', [23.2, FLOOR], [23.2, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('b+', 's2a', [40.8, CELLAR + 4.5], [40.8, ROW]),
    laid('s2b', 'l1b', [wall.right1, ROW], [wall.right1, 4]),
  ],
};
export const ONE_GAP: Plan = {
  rooms: 1,
  spots: [],
  gap: true,
  cables: [
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b+', 'ga', [40.8, CELLAR + 4.5], [40.8, ROW]),
    laid('gb', 'l1b', [wall.right1, ROW], [wall.right1, 4]),
  ],
};
/** Two lamps in a row. */
export const ROW_2: Plan = {
  rooms: 2,
  spots: [],
  cables: [
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('l1b', 'l2a'),
    laid('b+', 'l2b', [wall.right, CELLAR + 4.5], [wall.right, 4]),
  ],
};
export const ROW_2_SWITCH: Plan = {
  rooms: 2,
  spots: ['left'],
  cables: [
    laid('b-', 's1b', [33, FLOOR], [33, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('l1b', 'l2a'),
    laid('b+', 'l2b', [wall.right, CELLAR + 4.5], [wall.right, 4]),
  ],
};
const MIDDLE: readonly Laid[] = [laid('b+', 'j1'), laid('l1b', 'j1'), laid('j1', 'l2a')];
/** Two lamps side by side: each has a way of its own. */
export const SIDE_2: Plan = {
  rooms: 2,
  spots: [],
  cables: [
    ...MIDDLE,
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b-', 'l2b', [wall.right, FLOOR], [wall.right, 4]),
  ],
};
/** Each lamp has a switch. */
export const SIDE_2_OWN: Plan = {
  rooms: 2,
  spots: ['left', 'right'],
  cables: [
    ...MIDDLE,
    laid('b-', 's1b', [33, FLOOR], [33, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('b-', 's2a', [55, FLOOR], [55, ROW]),
    laid('s2b', 'l2b', [wall.right, ROW], [wall.right, 4]),
  ],
};
/** Only one of the two can be turned off. */
export const SIDE_2_ONE: Plan = {
  rooms: 2,
  spots: ['right'],
  cables: [
    ...MIDDLE,
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b-', 's1a', [55, FLOOR], [55, ROW]),
    laid('s1b', 'l2b', [wall.right, ROW], [wall.right, 4]),
  ],
};
/** The switches are not where one thinks: the left one belongs to the room on the right. */
export const SIDE_2_CROSSED: Plan = {
  rooms: 2,
  spots: ['left', 'right'],
  cables: [
    ...MIDDLE,
    laid('b-', 's1b', [33, FLOOR], [33, ROW]),
    laid('s1a', 'l2b', [10, CELLAR - 1], [wall.right, CELLAR - 1], [wall.right, 4]),
    laid('b-', 's2a', [55, FLOOR], [55, ROW]),
    laid('s2b', 'l1a', [78, CELLAR - 6], [wall.left, CELLAR - 6], [wall.left, 4]),
  ],
};
/** One switch for the whole house, and one for the room on the right only. */
export const SIDE_2_MAIN: Plan = {
  rooms: 2,
  spots: ['left', 'right'],
  cables: [
    laid('b+', 's1b', [33, CELLAR + 4.5], [33, ROW]),
    laid('s1a', 'j1', [10, CELLAR - 2], [44, CELLAR - 2]),
    laid('l1b', 'j1'),
    laid('j1', 'l2a'),
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b-', 's2a', [55, FLOOR], [55, ROW]),
    laid('s2b', 'l2b', [wall.right, ROW], [wall.right, 4]),
  ],
};
const UP = -SLAB - ROOM_HIGH + 4;
const MIDDLE_4: readonly Laid[] = [
  ...MIDDLE,
  laid('j1', 'j2'),
  laid('l3b', 'j2'),
  laid('j2', 'l4a'),
];
/** Four lamps, each with a way of its own. */
export const SIDE_4: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    ...MIDDLE_4,
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('b-', 'l2b', [wall.right, FLOOR], [wall.right, 4]),
    laid('l2b', 'l4b', [wall.right, 4], [wall.right, UP]),
  ],
};
/** A switch for the left side and one for the right. */
export const SIDE_4_HALVES: Plan = {
  rooms: 4,
  spots: ['left', 'right'],
  cables: [
    ...MIDDLE_4,
    laid('b-', 's1b', [33, FLOOR], [33, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('b-', 's2a', [55, FLOOR], [55, ROW]),
    laid('s2b', 'l2b', [wall.right, ROW], [wall.right, 4]),
    laid('l2b', 'l4b', [wall.right, 4], [wall.right, UP]),
  ],
};
/** The two rooms upstairs can be turned off by themselves as well. */
export const SIDE_4_ALL: Plan = {
  rooms: 4,
  spots: ['left', 'right', 'upLeft', 'upRight'],
  cables: [
    ...MIDDLE_4,
    laid('b-', 's1b', [33, FLOOR], [33, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('l1a', 's3a', [5, 4]),
    laid('s3b', 'l3a', [5, UP]),
    laid('b-', 's2a', [55, FLOOR], [55, ROW]),
    laid('s2b', 'l2b', [wall.right, ROW], [wall.right, 4]),
    laid('l2b', 's4a', [83, 4]),
    laid('s4b', 'l4b', [83, UP]),
  ],
};
/** Every floor is a row; the two rows lie side by side. */
export const FLOORS_4: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('l1b', 'l2a'),
    laid('b+', 'l2b', [wall.right, CELLAR + 4.5], [wall.right, 4]),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('l3b', 'l4a'),
    laid('l2b', 'l4b', [wall.right, 4], [wall.right, UP]),
  ],
};
/** One switch for both of them. */
export const SIDE_2_SWITCH: Plan = {
  rooms: 2,
  spots: ['left'],
  cables: [
    laid('b+', 's1b', [33, CELLAR + 4.5], [33, ROW]),
    laid('s1a', 'j1', [10, CELLAR - 2], [44, CELLAR - 2]),
    laid('l1b', 'j1'),
    laid('j1', 'l2a'),
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b-', 'l2b', [wall.right, FLOOR], [wall.right, 4]),
  ],
};
/** The switch is for the lamp on the left only. */
export const SIDE_2_LEFT: Plan = {
  rooms: 2,
  spots: ['left'],
  cables: [
    ...MIDDLE,
    laid('b-', 's1b', [33, FLOOR], [33, ROW]),
    laid('s1a', 'l1a', [wall.left, ROW], [wall.left, 4]),
    laid('b-', 'l2b', [wall.right, FLOOR], [wall.right, 4]),
  ],
};
/** Two ways: the switch sends the current to the left or to the right. */
export const TURN_2: Plan = {
  rooms: 2,
  spots: ['left'],
  ways: [1],
  cables: [
    ...MIDDLE,
    laid('b-', 's1c', [10, FLOOR]),
    laid('s1a', 'l1a', [26, CELLAR + 3], [wall.left, CELLAR + 3], [wall.left, 4]),
    laid('s1b', 'l2b', [31, ROW + WAY_APART], [31, CELLAR - 2], [wall.right, CELLAR - 2], [wall.right, 4]), // prettier-ignore
  ],
};
/** One lamp and two switches with two ways, as on many stairs: each of them always changes the light. */
export const STAIRS: Plan = {
  rooms: 1,
  spots: ['left', 'room'],
  ways: [1, 2],
  cables: [
    laid('b-', 's1c', [4.5, FLOOR]),
    laid('s1a', 's2a', [20.5, CELLAR - 2], [59.5, CELLAR - 2]),
    laid('s1b', 's2b', [23.4, ROW + WAY_APART], [23.4, CELLAR + 1.8], [48.5, CELLAR + 1.8]),
    laid('s2c', 'l1b', [54, 4]),
    laid('b+', 'l1a', [wall.left - 1, CELLAR + 4.5], [wall.left - 1, 4]),
  ],
};
/** The lamp on the left on the ground floor has the battery for itself; the other three are a row. */
export const ALONE_LEFT: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    ...MIDDLE,
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('l3b', 'l4a'),
    laid('l2b', 'l4b', [wall.right, 4], [wall.right, UP]),
  ],
};
/** The same the other way round. */
export const ALONE_RIGHT: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    ...MIDDLE,
    laid('b-', 'l2b', [wall.right, FLOOR], [wall.right, 4]),
    laid('l2b', 'l4b', [wall.right, 4], [wall.right, UP]),
    laid('l3b', 'l4a'),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
  ],
};
/** Downstairs each has its own way, upstairs the two are a row. */
export const ROW_ABOVE: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    ...MIDDLE,
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('b-', 'l2b', [80.4, FLOOR], [80.4, 4]),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('l3b', 'l4a'),
    laid('b+', 'l4b', [wall.right, CELLAR + 4.5], [wall.right, UP]),
  ],
};
/** Downstairs the two are a row, upstairs each has its own way. */
export const ROW_BELOW: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    laid('b-', 'l1a', [wall.left, FLOOR], [wall.left, 4]),
    laid('l1b', 'l2a'),
    laid('b+', 'l2b', [80.4, CELLAR + 4.5], [80.4, 4]),
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('b+', 'j2', [44, UP]),
    laid('l3b', 'j2'),
    laid('j2', 'l4a'),
    laid('b-', 'l4b', [wall.right, FLOOR], [wall.right, UP]),
  ],
};
/** Every side is a row, from downstairs to upstairs; the two rows lie side by side. */
export const SIDES_4: Plan = {
  rooms: 4,
  spots: [],
  cables: [
    ...MIDDLE,
    laid('l1a', 'l3a', [wall.left, 4], [wall.left, UP]),
    laid('l3b', 'j2'),
    laid('j2', 'l4a'),
    laid('l2b', 'l4b', [wall.right, 4], [wall.right, UP]),
    laid('b-', 'j2', [53.4, FLOOR], [53.4, UP + 7], [44, UP + 7]),
  ],
};
export const PLANS = { ONE, ONE_SWITCH, ONE_BOTH, ONE_GAP, ROW_2, ROW_2_SWITCH, SIDE_2, SIDE_2_OWN, SIDE_2_ONE, SIDE_2_CROSSED, SIDE_2_MAIN, SIDE_4, SIDE_4_HALVES, SIDE_4_ALL, FLOORS_4, SIDE_2_SWITCH, SIDE_2_LEFT, TURN_2, STAIRS, ALONE_LEFT, ALONE_RIGHT, ROW_ABOVE, ROW_BELOW, SIDES_4 } as const satisfies Readonly<Record<string, Plan>>; // prettier-ignore
export type PlanId = keyof typeof PLANS;

export const lampsOf = ({ rooms }: Pick<Plan, 'rooms'>): readonly number[] =>
  Array.from({ length: rooms }, (_, n) => n + 1);
export const switchesOf = ({ spots }: Pick<Plan, 'spots'>): readonly number[] =>
  spots.map((_, n) => n + 1);
/** All the feet a child can fix a cable to. */
export const feetOf = (plan: Pick<Plan, 'rooms' | 'spots' | 'ways'>): readonly Foot[] => [
  'b+',
  'b-',
  ...lampsOf(plan).flatMap((n) => [`l${n}a`, `l${n}b`]),
  ...switchesOf(plan).flatMap((n) => [`s${n}a`, `s${n}b`, ...(plan.ways?.includes(n) ? [`s${n}c`] : [])]), // prettier-ignore
];

// ---- How cables are drawn ------------------------------------------------------------------------------

/** All corners of a cable that lies along the walls. */
export const wayOf = (
  plan: Pick<Plan, 'rooms' | 'spots' | 'ways'>,
  { a, b, via }: Laid,
): readonly Dot[] => {
  const house = houseOf(plan.rooms);
  return [footAt(house, plan.spots, a, plan.ways), ...(via ?? []), footAt(house, plan.spots, b, plan.ways)]; // prettier-ignore
};
const far = ([x, y]: Dot, [a, b]: Dot) => Math.hypot(x - a, y - b);
const between = ([x, y]: Dot, [a, b]: Dot, t: number): Dot => [x + (a - x) * t, y + (b - y) * t];

/** The way a cable sticks out of its foot, for one that hangs loose between two feet. */
function leaves(foot: Foot, spots: readonly Spot[], ways: readonly number[] = []): Dot {
  if (foot === 'b+') return [0, -1];
  if (foot === 'b-') return [0, 1];
  const by = foot.endsWith('a') ? -1 : 1;
  const spot = foot[0] === 's' ? spots[Number(foot[1]) - 1]! : 'left';
  if (foot[0] === 's' && ways.includes(Number(foot[1]))) {
    if (spot === 'room') return [0, foot[2] === 'c' ? -1 : 1];
    return [wayOut(spot) * (foot[2] === 'c' ? -1 : 1), 0];
  }
  return foot[0] === 's' && spots[Number(foot[1]) - 1]!.startsWith('up') ? [0, -by] : [by, 0];
}
const STEPS = 24;
const bow = (from: Dot, c1: Dot, c2: Dot, to: Dot): readonly Dot[] =>
  Array.from({ length: STEPS + 1 }, (_, n) => {
    const t = n / STEPS;
    const [p, q, r] = [between(from, c1, t), between(c1, c2, t), between(c2, to, t)];
    return between(between(p, q, t), between(q, r, t), t);
  });
/** So far beside its middle a cable goes round the battery, to be seen all the way. */
const BESIDE = 10.5;
/** A child's own cable: it hangs in a soft bow, as a list of dots close together. */
export function bowOf(
  plan: Pick<Plan, 'rooms' | 'spots' | 'ways'>,
  a: Foot,
  b: Foot,
): readonly Dot[] {
  // The way round the battery begins at its lower end.
  if (b === 'b-') return [...bowOf(plan, b, a)].reverse();
  const house = houseOf(plan.rooms);
  const [from, to] = [footAt(house, plan.spots, a, plan.ways), footAt(house, plan.spots, b, plan.ways)]; // prettier-ignore
  const [out, back] = [leaves(a, plan.spots, plan.ways), leaves(b, plan.spots, plan.ways)];
  const pull = Math.min(13, 4 + far(from, to) * 0.3);
  const c2: Dot = [to[0] + back[0] * pull, to[1] + back[1] * pull];
  let way: readonly Dot[];
  const [bx, by] = batteryAt(house);
  if (a === 'b-' && to[1] < by - 5) {
    const side = to[0] < bx || (to[0] === bx && back[0] < 0) ? -1 : 1;
    const beside: Dot = [bx + side * BESIDE, by];
    const low = from[1] + 3.6;
    way = [
      ...bow(from, [from[0], low], [beside[0], low], beside),
      ...bow(beside, [beside[0], by - Math.min(12, far(beside, to) * 0.4)], c2, to).slice(1),
    ];
  } else way = bow(from, [from[0] + out[0] * pull, from[1] + out[1] * pull], c2, to);
  return way.map(([x, y]) => [
    Math.max(1.5, Math.min(house.width - 1.5, x)),
    Math.min(house.bottom - 1.5, y),
  ]);
}
/**
 * The place on one of these ways that is farthest from all the others, from the battery and from the
 * lamps, and how much room there is round it.
 */
export function clearOf(
  plan: Pick<Plan, 'rooms' | 'spots' | 'ways'>,
  ways: readonly (readonly Dot[])[],
  n: number,
): { readonly at: Dot; readonly room: number } {
  const house = houseOf(plan.rooms);
  const [bx, by] = batteryAt(house);
  const bulbs = lampsOf(plan).map((lamp) => lampAt(house, lamp));
  let best = { at: ways[n]![0]!, room: -1 };
  for (const at of ways[n]!) {
    const room = Math.min(
      ...ways.map((way, other) => (other === n ? Infinity : besides(way, at))),
      Math.max(Math.abs(at[0] - bx) - 5, Math.abs(at[1] - by) - 8),
      ...bulbs.map(([x, y]) => far(at, [x, y + 7]) - 3),
    );
    if (room > best.room) best = { at, room };
  }
  return best;
}
/** A line through these dots, with its corners rounded off. */
export function pathOf(way: readonly Dot[], round = 3): string {
  const at = ([x, y]: Dot) => `${+x.toFixed(2)} ${+y.toFixed(2)}`;
  let path = `M${at(way[0]!)}`;
  for (let n = 1; n < way.length - 1; n++) {
    const [before, here, after] = [way[n - 1]!, way[n]!, way[n + 1]!];
    const [into, out] = [far(before, here), far(here, after)];
    const by = Math.min(round, into / 2, out / 2);
    path += `L${at(between(here, before, by / (into || 1)))}Q${at(here)} ${at(between(here, after, by / (out || 1)))}`;
  }
  return `${path}L${at(way.at(-1)!)}`;
}
/** The longest straight piece: there is room for a mark, or for a cut. */
function longest(way: readonly Dot[]): number {
  let best = 0;
  for (let n = 1; n < way.length - 1; n++)
    if (far(way[n]!, way[n + 1]!) > far(way[best]!, way[best + 1]!)) best = n;
  return best;
}
export function middleOf(way: readonly Dot[]): Dot {
  const n = longest(way);
  return between(way[n]!, way[n + 1]!, 0.5);
}
/** The two pieces of a cable that is cut through in the middle of its longest straight piece. */
export function cutIn(way: readonly Dot[]): readonly (readonly Dot[])[] {
  const n = longest(way);
  const [a, b] = [way[n]!, way[n + 1]!];
  const half = Math.min(0.3, 2.6 / far(a, b));
  return [
    [...way.slice(0, n + 1), between(a, b, 0.5 - half)],
    [between(a, b, 0.5 + half), ...way.slice(n + 1)],
  ];
}
/** A cable whose end has slipped off its foot: it hangs beside it. */
export function slipped(way: readonly Dot[]): readonly Dot[] {
  const [before, foot] = [way.at(-2)!, way.at(-1)!];
  const long = far(before, foot);
  const at = between(foot, before, Math.min(0.7, 6.5 / long));
  const flat = Math.abs(before[1] - foot[1]) < 0.01;
  const end = between(foot, before, Math.min(0.45, 3.4 / long));
  return [...way.slice(0, -1), at, flat ? [end[0], end[1] + 4.4] : [end[0] + 4.4, end[1]]];
}
/** How far a dot is from a line. */
export function besides(way: readonly Dot[], dot: Dot): number {
  let least = Infinity;
  for (let n = 1; n < way.length; n++) {
    const [a, b] = [way[n - 1]!, way[n]!];
    const long = far(a, b) ** 2;
    const t = long ? ((dot[0] - a[0]) * (b[0] - a[0]) + (dot[1] - a[1]) * (b[1] - a[1])) / long : 0;
    least = Math.min(least, far(dot, between(a, b, Math.max(0, Math.min(1, t)))));
  }
  return least;
}
