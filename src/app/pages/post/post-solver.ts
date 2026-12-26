import {
  type Basic,
  type Card,
  type Field,
  type Heading,
  inside,
  LOOP_TIMES,
  POINTS,
  type Pose,
  type Rules,
  SIZE,
  type Token,
  type Village,
} from './post-village';

const CELLS = SIZE * SIZE;
/** The three cards that are in the pile unless a letter says something else. */
export const PILE: readonly Basic[] = ['ahead', 'left', 'right'];

/** What the loop card may hold when the solver tries it: no turn there and straight back. */
const BODIES: readonly (readonly Card[])[] = (() => {
  const bodies: Card[][] = [];
  const grow = (body: Card[]) => {
    if (body.includes('ahead')) bodies.push(body);
    if (body.length === 4) return;
    for (const card of PILE) {
      const last = body.at(-1);
      if ((last === 'left' && card === 'right') || (last === 'right' && card === 'left')) continue;
      grow([...body, card]);
    }
  };
  grow([]);
  return bodies;
})();

export interface Solution {
  readonly route: readonly Token[];
  /** Cards from the pile: the length the level promises. */
  readonly cards: number;
}

interface Options {
  /** May the loop card be used, once? */
  readonly loop?: boolean;
  /** Longest route worth looking at, in cards. */
  readonly most?: number;
  /** What is in the pile. */
  readonly cards?: readonly Card[];
  readonly rules?: Rules;
}

/**
 * The shortest route from `start` to a field that picks up everything on the way, or null when
 * there is none. It tries every state once, cheapest first: field, heading, what is picked up and
 * whether the loop card is still in the pile.
 */
export function solve(
  village: Village,
  start: Pose,
  to: Field,
  pickups: readonly Field[] = [],
  { loop = false, most = 16, cards = PILE, rules = {} }: Options = {},
): Solution | null {
  const index = ({ x, y }: Field) => y * SIZE + x;
  const cat = new Uint8Array(CELLS);
  for (const at of village.cats) cat[index(at)] = 1;
  const wind = new Int8Array(CELLS).fill(-1);
  for (const { at, to: way } of village.winds) wind[index(at)] = way;
  const arc = new Int8Array(CELLS).fill(-1);
  if (village.rainbow) {
    const [one, other] = village.rainbow.map(index);
    arc[one!] = other!;
    arc[other!] = one!;
  }
  const lying = new Uint8Array(CELLS);
  pickups.forEach((at, bit) => (lying[index(at)]! |= 1 << bit));
  const all = (1 << pickups.length) - 1;
  const goal = index(to);

  const step = (cell: number, way: number) => {
    const x = (cell % SIZE) + (way === 1 ? 1 : way === 3 ? -1 : 0);
    const y = Math.floor(cell / SIZE) + (way === 2 ? 1 : way === 0 ? -1 : 0);
    return inside({ x, y }) && !cat[y * SIZE + x] ? y * SIZE + x : -1;
  };
  /** What is picked up after a visit to this field. */
  const scoop = (bag: number, at: number) => {
    if (!rules.inOrder) return bag | lying[at]!;
    // The bag fills from its lowest bit: only the next one in the row counts.
    const wanted = bag + 1;
    return bag < all && lying[at]! & wanted ? bag | wanted : bag;
  };
  // A state packed into one number: the cell, the heading, what is picked up, the loop used.
  const pack = (cell: number, heading: number, bag: number, used: number) =>
    ((used * (all + 1) + bag) * 4 + heading) * CELLS + cell;
  /** One card from a state, or -1 where the flight would end early. */
  const play = (state: number, card: Card): number => {
    if (card === 'pack')
      return (rules.pack ?? []).reduce((now, one) => (now < 0 ? now : basic(now, one)), state);
    const way = POINTS.indexOf(card as (typeof POINTS)[number]);
    if (way < 0) return basic(state, card as Basic);
    const rest = Math.floor(state / CELLS);
    const heading = (((rules.north ?? 0) + way) % 4) as Heading;
    return basic((rest - (rest % 4) + heading) * CELLS + (state % CELLS), 'ahead');
  };
  const basic = (state: number, card: Basic): number => {
    const cell = state % CELLS;
    const rest = Math.floor(state / CELLS);
    const heading = rest % 4;
    const high = Math.floor(rest / 4);
    if (card !== 'ahead')
      return pack(cell, (heading + (card === 'left' ? 3 : 1)) % 4, 0, 0) + high * 4 * CELLS;
    let at = step(cell, heading);
    if (at < 0) return -1;
    let bag = scoop(high % (all + 1), at);
    if (wind[at]! >= 0) {
      at = step(at, wind[at]!);
      if (at < 0) return -1;
      bag = scoop(bag, at);
    }
    if (arc[at]! >= 0) {
      at = arc[at]!;
      bag = scoop(bag, at);
    }
    return pack(at, heading, bag, high > all ? 1 : 0);
  };

  const states = CELLS * 4 * (all + 1) * 2;
  const cost = new Int16Array(states).fill(32000);
  const from = new Int32Array(states).fill(-1);
  const how = Array.from<readonly Card[] | undefined>({ length: states });
  const byLoop = new Uint8Array(states);
  const waiting: number[][] = Array.from({ length: most + 6 }, () => []);
  const first = pack(index(start), start.heading, 0, 0);
  cost[first] = 0;
  waiting[0]!.push(first);
  const reach = (state: number, now: number, price: number, body: readonly Card[], use: 0 | 1) => {
    if (price > most || cost[state]! <= price) return;
    cost[state] = price;
    from[state] = now;
    how[state] = body;
    byLoop[state] = use;
    waiting[price]!.push(state);
  };
  for (let price = 0; price <= most; price++) {
    for (const now of waiting[price]!) {
      if (cost[now] !== price) continue;
      const high = Math.floor(now / (4 * CELLS));
      if (now % CELLS === goal && high % (all + 1) === all)
        return { route: trace(now, from, how, byLoop), cards: price };
      for (const card of cards) {
        const then = play(now, card);
        if (then >= 0) reach(then, now, price + 1, [card], 0);
      }
      if (!loop || high > all) continue;
      for (const body of BODIES) {
        let then = now;
        for (let round = 0; round < LOOP_TIMES && then >= 0; round++)
          for (const card of body) if (then >= 0) then = play(then, card);
        if (then >= 0) reach(then + (all + 1) * 4 * CELLS, now, price + body.length + 1, body, 1);
      }
    }
  }
  return null;
}

function trace(
  end: number,
  from: Int32Array,
  how: readonly (readonly Card[] | undefined)[],
  byLoop: Uint8Array,
): Token[] {
  const parts: Token[][] = [];
  for (let state = end; how[state]; state = from[state]!) {
    const body = how[state]!;
    parts.push(byLoop[state] ? ['open', ...body, 'close'] : [...body]);
  }
  return parts.reverse().flat();
}

/** Turns a route has to make, wherever they stand. */
export const turnsIn = (route: readonly Token[]) =>
  route.filter((one) => one === 'left' || one === 'right').length;
