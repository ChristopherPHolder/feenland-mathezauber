/**
 * The village and what a route does in it, without a trace of how it looks. A field is a place
 * on the 5 × 5 board: `x` runs from left to right, `y` from the back of the village to the front,
 * where the child sits.
 */

/** The picture cards a child lays. Turning is only turning: the dragon stays on its field. */
export type Basic = 'ahead' | 'left' | 'right';
/** Fly by compass: the dragon turns by itself and flies one field that way. */
export type Point = 'north' | 'east' | 'south' | 'west';
/** `pack` is one card that does three others, which are printed on it. */
export type Card = Basic | Point | 'pack';
/** The far end of the loop card says how often: `close` is 3 times. */
export type Closing = 'close' | 'x2' | 'x3' | 'x4' | 'x5';
/** A laid route. `open` and a `Closing` are the two ends of the one card "do this 3 times". */
export type Token = Card | 'open' | Closing;
/** Which way the dragon looks: 0 away from the child, 1 to the right, 2 at the child, 3 left. */
export type Heading = 0 | 1 | 2 | 3;

export interface Field {
  readonly x: number;
  readonly y: number;
}
export interface Pose extends Field {
  readonly heading: Heading;
}

/** Who lives in the village. Each has a house nobody can mistake for another. */
export const VILLAGERS = [
  'bear',
  'rabbit',
  'fox',
  'mouse',
  'owl',
  'frog',
  'hedgehog',
  'squirrel',
] as const;
export type Villager = (typeof VILLAGERS)[number];

export interface House {
  readonly who: Villager;
  readonly at: Field;
}
/** A field where the wind carries the dragon one field further, whichever way it looks. */
export interface Wind {
  readonly at: Field;
  readonly to: Heading;
}

/** What the cards of a letter mean, where that is not the same on every level. */
export interface Rules {
  /** Where north is on the board, seen from the child. */
  readonly north?: Heading;
  /** What the ready-made card does. */
  readonly pack?: readonly Basic[];
  /** The loose letters are houses to call at, one after the other. */
  readonly inOrder?: boolean;
}

export interface Village {
  /** A number of its own, so a scene knows when another village stands there. */
  readonly seed: number;
  readonly houses: readonly House[];
  readonly office: Field;
  readonly ponds: readonly Field[];
  /** Cats on their huts: the dragon has to fly around them. */
  readonly cats: readonly Field[];
  readonly winds: readonly Wind[];
  /** Whoever flies onto one end of the rainbow slides over to the other. */
  readonly rainbow?: readonly [Field, Field] | undefined;
}

export const SIZE = 5;
/** How often the loop card does what is inside it. */
export const LOOP_TIMES = 3;

export const POINTS: readonly Point[] = ['north', 'east', 'south', 'west'];
/** How often a loop card with this end does what is inside it. */
const TIMES: Readonly<Record<Closing, number>> = { close: LOOP_TIMES, x2: 2, x3: 3, x4: 4, x5: 5 };
export const isClosing = (one: string): one is Closing => one in TIMES;
export const timesOf = (one: Closing): number => TIMES[one];

export const same = (a: Field, b: Field) => a.x === b.x && a.y === b.y;
export const inside = ({ x, y }: Field) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
export const turned = (heading: Heading, by: number) => ((((heading + by) % 4) + 4) % 4) as Heading;
const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;
/** The field next to this one, that way. */
export const next = ({ x, y }: Field, to: Heading): Field => ({ x: x + DX[to], y: y + DY[to] });

export const houseOf = (village: Village, who: Villager): House =>
  village.houses.find((house) => house.who === who)!;
export const houseAt = (village: Village, at: Field): House | null =>
  village.houses.find((house) => same(house.at, at)) ?? null;

/** The other end of the rainbow, for whoever stands at one of them. */
export function overRainbow({ rainbow }: Village, at: Field): Field | null {
  if (!rainbow) return null;
  return same(rainbow[0], at) ? rainbow[1] : same(rainbow[1], at) ? rainbow[0] : null;
}

/** "C2": the letters run along the front, the numbers from the front to the back. */
export const fieldName = ({ x, y }: Field) => `${String.fromCharCode(65 + x)}${SIZE - y}`;

/** Where a field lies on a plan that is turned `by` quarter turns to the right. */
export function onPlan({ x, y }: Field, by: number): Field {
  let at: Field = { x, y };
  for (let turn = 0; turn < ((by % 4) + 4) % 4; turn++) at = { x: SIZE - 1 - at.y, y: at.x };
  return at;
}

/** How many cards a route takes from the pile: the loop is one card, whatever is inside. */
export const cardsIn = (route: readonly Token[]) => route.filter((one) => !isClosing(one)).length;

/** One card as it is flown, with the place in the route it comes from. */
export interface Move {
  readonly card: Basic | Point;
  readonly token: number;
  /** Which time round the loop, from 1; 0 outside it. */
  readonly round: number;
}

/** The route card by card, with what is in the loop and on the ready-made card written out. */
export function unroll(route: readonly Token[], pack: readonly Basic[] = []): Move[] {
  const moves: Move[] = [];
  const open = route.indexOf('open');
  const close = route.findIndex(isClosing);
  const add = (from: number, to: number, round: number) => {
    for (let token = from; token < to; token++) {
      const card = route[token]!;
      if (card === 'pack') moves.push(...pack.map((one) => ({ card: one, token, round })));
      else if (card !== 'open' && !isClosing(card)) moves.push({ card, token, round });
    }
  };
  if (open < 0 || close < open) add(0, route.length, 0);
  else {
    add(0, open, 0);
    const times = timesOf(route[close] as Closing);
    for (let round = 1; round <= times; round++) add(open + 1, close, round);
    add(close + 1, route.length, 0);
  }
  return moves;
}

/** `blown` by the wind, `slid` along the rainbow. */
export type StepKind = Basic | 'blown' | 'slid' | 'cat' | 'edge';
export interface Step {
  readonly kind: StepKind;
  readonly token: number;
  readonly round: number;
  /** Where the dragon is afterwards. In front of a cat or the edge it stays where it was. */
  readonly pose: Pose;
  /** The letters lying about that it scooped up here, by their place in the list. */
  readonly picked: readonly number[];
}

/**
 * How a flight ends: `home` at the right door with everything picked up, `forgot` at the right
 * door without a letter that lies on the way, `door` at somebody else's, in the `pond`, in the
 * `meadow`, back at the `office`, chased off by the `cat`, against the cloud at the `edge`, or
 * `still` where it stood.
 */
export type Landing =
  | 'home'
  | 'forgot'
  | 'door'
  | 'pond'
  | 'meadow'
  | 'office'
  | 'cat'
  | 'edge'
  | 'still';

export interface Flight {
  readonly steps: readonly Step[];
  readonly end: Pose;
  readonly landing: Landing;
}

/** Where the cards laid so far lead: the fields on the way, and how the dragon would stand. */
export interface WaySoFar {
  readonly fields: readonly Field[];
  readonly pose: Pose;
}
export function waySoFar(
  village: Village,
  start: Pose,
  route: readonly Token[],
  rules: Rules = {},
): WaySoFar | null {
  if (!route.length) return null;
  const { steps, end } = fly(village, start, route, start, [], rules);
  const moves = steps.filter(({ kind }) => isMove(kind));
  return { fields: [start, ...moves.map(({ pose }) => pose)], pose: end };
}

/** The steps that bring the dragon to another field. */
export const isMove = (kind: string) => kind === 'ahead' || kind === 'blown' || kind === 'slid';

/** Flies exactly what was laid. */
export function fly(
  village: Village,
  start: Pose,
  route: readonly Token[],
  to: Field,
  pickups: readonly Field[] = [],
  rules: Rules = {},
): Flight {
  const steps: Step[] = [];
  const missing = new Set(pickups.map((_, index) => index));
  let pose = start;
  const scoop = (at: Field) => {
    // Where the order counts, a house further down the list has to wait.
    const picked = [...missing].filter(
      (index, nr) => same(pickups[index]!, at) && !(rules.inOrder && nr),
    );
    for (const index of picked) missing.delete(index);
    return picked;
  };
  const isCat = (at: Field) => village.cats.some((cat) => same(cat, at));
  const turn = (kind: 'left' | 'right', token: number, round: number) => {
    pose = { ...pose, heading: turned(pose.heading, kind === 'left' ? -1 : 1) };
    steps.push({ kind, token, round, pose, picked: [] });
  };
  for (const { card, token, round } of unroll(route, rules.pack)) {
    if (card === 'left' || card === 'right') {
      turn(card, token, round);
      continue;
    }
    if (card !== 'ahead') {
      const by = turned(rules.north ?? 0, POINTS.indexOf(card) - pose.heading);
      if (by === 3) turn('left', token, round);
      else for (let quarter = 0; quarter < by; quarter++) turn('right', token, round);
    }
    const at = next(pose, pose.heading);
    const stop = !inside(at) ? 'edge' : isCat(at) ? 'cat' : null;
    if (stop) {
      steps.push({ kind: stop, token, round, pose, picked: [] });
      return { steps, end: pose, landing: stop };
    }
    pose = { ...at, heading: pose.heading };
    steps.push({ kind: 'ahead', token, round, pose, picked: scoop(at) });
    const wind = village.winds.find((one) => same(one.at, at));
    if (wind) {
      const blown = next(at, wind.to);
      const wall = !inside(blown) ? 'edge' : isCat(blown) ? 'cat' : null;
      if (wall) {
        steps.push({ kind: wall, token, round, pose, picked: [] });
        return { steps, end: pose, landing: wall };
      }
      pose = { ...blown, heading: pose.heading };
      steps.push({ kind: 'blown', token, round, pose, picked: scoop(blown) });
    }
    const far = overRainbow(village, at);
    if (far) {
      pose = { ...far, heading: pose.heading };
      steps.push({ kind: 'slid', token, round, pose, picked: scoop(far) });
    }
  }
  const on = (fields: readonly Field[]) => fields.some((field) => same(field, pose));
  const moved = steps.some(({ kind }) => kind === 'ahead');
  const landing: Landing = same(pose, to)
    ? missing.size
      ? 'forgot'
      : 'home'
    : !moved
      ? 'still'
      : houseAt(village, pose)
        ? 'door'
        : on(village.ponds)
          ? 'pond'
          : same(pose, village.office)
            ? 'office'
            : 'meadow';
  return { steps, end: pose, landing };
}
