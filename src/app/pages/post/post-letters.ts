import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  type Basic,
  type Card,
  cardsIn,
  type Closing,
  type Field,
  fieldName,
  fly,
  type Heading,
  houseAt,
  houseOf,
  inside,
  next,
  onPlan,
  POINTS,
  type Pose,
  type Rules,
  same,
  SIZE,
  type Token,
  turned,
  type Village,
  type Villager,
  VILLAGERS,
  type Wind,
} from './post-village';
import { POST_CARDS } from './post-levels';
import { PILE, solve, turnsIn } from './post-solver';

/**
 * What the child does with a letter: lay the whole route, choose the turns that are missing,
 * mend the one card that is wrong, follow a laid route in the head to its house, find the house
 * on the plan, or find the house for a spot on the plan.
 */
export type Mode = 'lay' | 'gaps' | 'mend' | 'where' | 'plan' | 'spot';

export interface Letter {
  /** What is asked, in a word: no two letters of a round share it. */
  readonly key: string;
  readonly mode: Mode;
  readonly start: Pose;
  readonly to: Villager;
  /** Letters that lie about and have to be picked up on the way, or the houses of `stops`. */
  readonly pickups: readonly Field[];
  /** The houses to call at before the last one, in this order. */
  readonly stops: readonly Villager[];
  /** The cards in the pile, as they lie there. */
  readonly pile: readonly Token[];
  readonly rules: Rules;
  /** The fewest cards that bring it home; 0 where nothing is laid. */
  readonly best: number;
  /** The route that is there before the child starts; empty when they lay it all. */
  readonly given: readonly Token[];
  /** The places in `given` where a turn is missing, or how often the loop goes round. */
  readonly gaps: readonly number[];
  /** The houses to choose from (`where` and `spot`), in the order they are shown. */
  readonly options: readonly Villager[];
  /** Quarter turns of the plan, to the right. */
  readonly turn: number;
  /** The address is the name of a field, such as "C2", instead of a picture. */
  readonly named: boolean;
  /** Most cards that fit on the desk. */
  readonly most: number;
  /** The loop card is in the pile. */
  readonly loop: boolean;
  /** The desk shows how short the shortest way is. */
  readonly shows: boolean;
  /** Every card shows on the map as it is laid. Without it the child plans in the head. */
  readonly steps: boolean;
  /** Its place in the programme, for a second chance of the same kind. */
  readonly slot: number;
}

/** What one letter of a level asks for. */
export interface Order {
  readonly mode: Mode;
  /** The ways the dragon may look at the start. */
  readonly heads: readonly Heading[];
  readonly cards?: readonly [number, number];
  readonly turns?: readonly [number, number];
  readonly pickups?: number;
  /** The loose letters lie off the shortest way. */
  readonly detour?: boolean;
  readonly named?: boolean;
  readonly gaps?: number;
  readonly turnPlan?: boolean;
  /** Being blown along makes the way shorter. */
  readonly wind?: boolean;
  /** Only a route with the loop card fits on the desk. */
  readonly loop?: 'short' | 'any';
  readonly shows?: boolean;
  readonly steps?: boolean;
  /** So many houses to call at on the way to the last one. */
  readonly stops?: number;
  /** There is no card for this turn. */
  readonly without?: 'left' | 'right';
  /** Compass cards, and where north may be. */
  readonly norths?: readonly Heading[];
  /** Sliding along the rainbow makes the way shorter. */
  readonly rainbow?: boolean;
  /** A ready-made card is in the pile, and there is no room without it. */
  readonly pack?: boolean;
  /** The loop is laid, and the child says how often it goes round. */
  readonly times?: readonly Closing[];
}

export interface PostStage {
  readonly stage: number;
  readonly orders: readonly Order[];
  readonly houses: number;
  readonly cats: number;
  readonly winds: number;
  readonly rainbow: boolean;
  readonly masteryStars: number;
}

/** The most cards on a desk that has no other limit. */
export const DESK = 12;

const AWAY: readonly Heading[] = [0];
const SIDEWAYS: readonly Heading[] = [0, 1, 3];
const TOWARDS: readonly Heading[] = [2];
const ANY: readonly Heading[] = [0, 1, 2, 2, 3];

const times = (count: number, order: Order): Order[] => Array.from({ length: count }, () => order);
const lay = (heads: readonly Heading[], more: Partial<Order>): Order => ({
  mode: 'lay',
  heads,
  ...more,
});

const level = (
  stage: number,
  orders: readonly Order[],
  more: Partial<Omit<PostStage, 'stage' | 'orders'>> = {},
): PostStage => ({
  stage,
  orders,
  houses: 6,
  cats: 0,
  winds: 0,
  rainbow: false,
  masteryStars: 2,
  ...more,
});

/**
 * Every level's letters; the last one of a round is its big one. Where a level brings something
 * new, its first letters show on the map what each card does (`steps`).
 */
const STAGES: readonly PostStage[] = [
  level(1, [
    ...times(2, lay(AWAY, { cards: [2, 3], turns: [0, 0], steps: true })),
    ...times(3, lay(AWAY, { cards: [3, 4], turns: [1, 1], steps: true })),
    lay(AWAY, { cards: [4, 6], turns: [1, 1], steps: true }),
  ]),
  level(2, [
    ...times(2, lay(AWAY, { cards: [3, 4], turns: [1, 1], steps: true })),
    ...times(3, lay(AWAY, { cards: [4, 6], turns: [1, 1] })),
    lay(AWAY, { cards: [5, 7], turns: [1, 1] }),
  ]),
  level(
    3,
    [
      ...times(2, lay(SIDEWAYS, { cards: [4, 7], turns: [2, 2], steps: true })),
      ...times(3, lay(SIDEWAYS, { cards: [4, 7], turns: [2, 2] })),
      lay(SIDEWAYS, { cards: [6, 8], turns: [2, 3] }),
    ],
    { cats: 1 },
  ),
  level(
    4,
    [
      ...times(2, lay(SIDEWAYS, { cards: [3, 6], turns: [1, 2], pickups: 1 })),
      ...times(3, lay(SIDEWAYS, { cards: [4, 8], turns: [1, 3], pickups: 1, detour: true })),
      lay(SIDEWAYS, { cards: [6, 9], turns: [2, 4], pickups: 2 }),
    ],
    { cats: 1, houses: 5 },
  ),
  level(5, [
    ...times(2, lay(TOWARDS, { cards: [3, 5], turns: [1, 1], steps: true })),
    lay(TOWARDS, { cards: [3, 5], turns: [1, 1] }),
    ...times(2, lay(TOWARDS, { cards: [4, 7], turns: [1, 2] })),
    lay(TOWARDS, { cards: [5, 8], turns: [2, 3] }),
  ]),
  level(6, [
    ...times(4, { mode: 'gaps', heads: [2, 2, 1, 3], cards: [3, 5], gaps: 1 }),
    ...times(3, { mode: 'gaps', heads: ANY, cards: [4, 7], gaps: 2 }),
    { mode: 'gaps', heads: TOWARDS, cards: [5, 8], gaps: 2 },
  ]),
  level(
    7,
    [
      ...times(3, { mode: 'mend', heads: SIDEWAYS, cards: [4, 6] }),
      ...times(2, { mode: 'mend', heads: ANY, cards: [4, 7] }),
      { mode: 'mend', heads: TOWARDS, cards: [5, 8], turns: [2, 3] },
    ],
    { cats: 1 },
  ),
  level(
    8,
    [
      ...times(2, { mode: 'where', heads: SIDEWAYS, cards: [3, 5], turns: [1, 1] }),
      ...times(3, { mode: 'where', heads: ANY, cards: [4, 6], turns: [1, 2] }),
      { mode: 'where', heads: TOWARDS, cards: [5, 8], turns: [2, 3] },
    ],
    { houses: 8 },
  ),
  level(9, [...times(4, { mode: 'plan', heads: ANY }), ...times(4, { mode: 'spot', heads: ANY })], {
    houses: 7,
  }),
  level(
    10,
    [
      ...times(4, { mode: 'plan', heads: ANY, turnPlan: true }),
      ...times(4, { mode: 'spot', heads: ANY, turnPlan: true }),
    ],
    { houses: 8 },
  ),
  level(
    11,
    [
      ...times(3, lay(SIDEWAYS, { cards: [3, 5], turns: [1, 1], named: true })),
      ...times(2, lay(ANY, { cards: [4, 7], turns: [1, 2], named: true })),
      lay(TOWARDS, { cards: [5, 8], turns: [1, 3], named: true }),
    ],
    { houses: 7 },
  ),
  level(
    12,
    [
      ...times(5, lay(ANY, { cards: [3, 7], wind: true, shows: true })),
      lay(ANY, { cards: [5, 9], wind: true, shows: true }),
    ],
    { houses: 5, cats: 2, winds: 3 },
  ),
  level(
    13,
    [
      ...times(2, lay(SIDEWAYS, { cards: [3, 5], loop: 'short', steps: true })),
      ...times(3, lay(SIDEWAYS, { cards: [4, 7], loop: 'any' })),
      lay(ANY, { cards: [5, 8], loop: 'any' }),
    ],
    { houses: 5 },
  ),
  level(
    14,
    [
      lay(TOWARDS, { cards: [5, 8], turns: [1, 3], pickups: 1 }),
      { mode: 'mend', heads: ANY, cards: [4, 7] },
      { mode: 'where', heads: ANY, cards: [4, 7], turns: [1, 3] },
      { mode: 'plan', heads: ANY, turnPlan: true },
      lay(ANY, { cards: [4, 8], wind: true }),
      lay(ANY, { cards: [5, 8], loop: 'any' }),
    ],
    { houses: 6, cats: 1, winds: 2, masteryStars: 3 },
  ),
  // Two houses in one flight, and at the end three.
  level(
    15,
    [
      ...times(2, lay(SIDEWAYS, { cards: [3, 6], stops: 1, steps: true })),
      ...times(3, lay(SIDEWAYS, { cards: [4, 8], stops: 1 })),
      lay(SIDEWAYS, { cards: [6, 11], stops: 2 }),
    ],
    { cats: 1 },
  ),
  // North is at the back at first, and later on another side every time.
  level(
    16,
    [
      ...times(2, lay(ANY, { cards: [3, 5], norths: [0], steps: true })),
      lay(ANY, { cards: [3, 6], norths: [0] }),
      ...times(2, lay(ANY, { cards: [3, 6], norths: [1, 3] })),
      lay(ANY, { cards: [5, 8], norths: [1, 2, 3] }),
    ],
    { cats: 2 },
  ),
  // Three turns to one side are one to the other.
  level(17, [
    ...times(2, lay(AWAY, { cards: [5, 7], without: 'right', steps: true })),
    lay(SIDEWAYS, { cards: [5, 8], without: 'right' }),
    ...times(2, lay(SIDEWAYS, { cards: [5, 8], without: 'left' })),
    lay(ANY, { cards: [6, 10], without: 'right' }),
  ]),
  level(
    18,
    [
      ...times(2, lay(SIDEWAYS, { cards: [2, 5], rainbow: true, shows: true, steps: true })),
      ...times(3, lay(ANY, { cards: [3, 7], rainbow: true, shows: true })),
      lay(ANY, { cards: [5, 9], rainbow: true, shows: true }),
    ],
    { cats: 1, rainbow: true },
  ),
  level(
    19,
    [
      ...times(2, lay(SIDEWAYS, { cards: [2, 4], pack: true, steps: true })),
      ...times(3, lay(ANY, { cards: [3, 5], pack: true })),
      lay(ANY, { cards: [4, 6], pack: true, pickups: 1 }),
    ],
    { houses: 7 },
  ),
  level(
    20,
    [
      ...times(3, { mode: 'gaps', heads: SIDEWAYS, times: ['x2', 'x3', 'x4'], cards: [2, 3] }),
      ...times(3, { mode: 'gaps', heads: ANY, times: ['x2', 'x3', 'x4', 'x5'], cards: [3, 5] }),
      { mode: 'gaps', heads: ANY, times: ['x2', 'x3'], cards: [5, 7] },
    ],
    { houses: 8 },
  ),
];

/** The levels in the order they are played, as the catalog has them. */
export const postStages: readonly PostStage[] = POST_CARDS.map((card) =>
  STAGES.find(({ stage }) => stage === card.stage)!,
);
export const postStage = (id: string | null | undefined): PostStage | undefined =>
  postStages.find(({ stage }) => `post-${stage}` === id);

// ---- The village -------------------------------------------------------------------------------

const FIELDS: readonly Field[] = Array.from({ length: SIZE * SIZE }, (_, index) => ({
  x: index % SIZE,
  y: Math.floor(index / SIZE),
}));
const apart = (a: Field, b: Field) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** A village for a round: the post office at the edge, a pond, houses, and what is in the way. */
export function makeVillage(random: Random, { houses, cats, winds, rainbow }: PostStage): Village {
  for (;;) {
    const taken: Field[] = [];
    const free = (fine: (at: Field) => boolean = () => true) =>
      shuffle(random, FIELDS).find((at) => !taken.some((one) => same(one, at)) && fine(at));
    const take = (at: Field | undefined) => {
      if (at) taken.push(at);
      return at;
    };
    const office = take(
      pick(random, [
        { x: 0, y: 4 },
        { x: 1, y: 4 },
        { x: 3, y: 4 },
        { x: 4, y: 4 },
        { x: 0, y: 3 },
        { x: 4, y: 3 },
      ]),
    )!;
    const pond = take(free(({ x, y }) => x < SIZE - 1 && y > 0 && y < SIZE - 1))!;
    const ponds = [pond];
    const beside = { x: pond.x + 1, y: pond.y };
    if (!same(beside, office)) ponds.push(take(beside)!);

    const homes: Field[] = [];
    while (homes.length < houses) {
      // Two next to each other are fine, a whole row of them would hide the village.
      const at = take(free((one) => homes.filter((home) => apart(home, one) === 1).length < 2));
      if (!at) break;
      homes.push(at);
    }
    const cat: Field[] = [];
    while (cat.length < cats) {
      const at = take(free((one) => apart(one, office) > 1 && cat.every((c) => apart(c, one) > 1)));
      if (!at) break;
      cat.push(at);
    }
    const wind: Wind[] = [];
    while (wind.length < winds) {
      const to = randomInt(random, 0, 3) as Heading;
      const at = take(
        free((one) => {
          const blown = next(one, to);
          return (
            inside(blown) &&
            !cat.some((c) => same(c, blown)) &&
            wind.every((w) => apart(w.at, one) > 1 && !same(next(w.at, w.to), one))
          );
        }),
      );
      if (!at) break;
      wind.push({ at, to });
    }
    const arc: Field[] = [];
    if (rainbow) {
      const one = take(free());
      const other = one && take(free((at) => apart(at, one) > 3 && at.x !== one.x));
      if (!one || !other) continue;
      // From left to right.
      arc.push(...(one.x < other.x ? [one, other] : [other, one]));
    }
    if (homes.length < houses || cat.length < cats || wind.length < winds) continue;
    const who = shuffle(random, VILLAGERS);
    return {
      seed: randomInt(random, 1, 1_000_000),
      houses: homes.map((at, index) => ({ who: who[index]!, at })),
      office,
      ponds,
      cats: cat,
      winds: wind,
      ...(rainbow ? { rainbow: [arc[0]!, arc[1]!] as const } : {}),
    };
  }
}

// ---- The slips children make -----------------------------------------------------------------------

/** The route with another card in one place. */
export const swapAt = (route: readonly Token[], index: number, card: Token): Token[] =>
  route.map((one, place) => (place === index ? card : one));

const swapped = (one: Token): Token => (one === 'left' ? 'right' : one === 'right' ? 'left' : one);

/** The same route as a child reads it who slips in one of the usual ways. */
export function misreadings(start: Pose, route: readonly Token[]): Token[][] {
  const readings: Token[][] = [];
  // Its own left and right while the dragon flies towards it.
  let heading = start.heading;
  const own = route.map((one) => {
    const read = heading === 2 ? swapped(one) : one;
    if (one === 'left') heading = turned(heading, -1);
    if (one === 'right') heading = turned(heading, 1);
    return read;
  });
  readings.push(own);
  // Left and right swapped all the way.
  readings.push(route.map(swapped));
  // The field it stands on counted as the first one, in the first leg or in the last.
  for (const at of [route.indexOf('ahead'), route.lastIndexOf('ahead')])
    if (at >= 0) readings.push(route.filter((_, index) => index !== at));
  // Turning understood as turning and going.
  readings.push(route.flatMap((one) => (one === 'ahead' ? [one] : [one, 'ahead' as const])));
  return readings.filter((one) => one.join() !== route.join());
}

/** The houses those readings lead to, without the right one. */
export function wrongDoors(village: Village, letter: Pick<Letter, 'start' | 'given' | 'to'>) {
  const { start, given, to } = letter;
  const home = houseOf(village, to).at;
  const doors = new Set<Villager>();
  for (const reading of misreadings(start, given)) {
    const { end, landing } = fly(village, start, reading, home);
    if (landing === 'door') doors.add(houseAt(village, end)!.who);
  }
  return [...doors];
}

/** Every route that differs from `route` in one card. */
export function mendings(route: readonly Token[]): Token[][] {
  return route.flatMap((one, index) =>
    PILE.filter((card) => card !== one).map((card) => swapAt(route, index, card)),
  );
}

/** Every way to fill the gaps with cards of the pile. */
export function fillings(
  route: readonly Token[],
  gaps: readonly number[],
  pile: readonly Token[] = ['left', 'right'],
): Token[][] {
  return gaps.reduce<Token[][]>(
    (routes, gap) => routes.flatMap((one) => pile.map((card) => swapAt(one, gap, card))),
    [[...route]],
  );
}

// ---- One letter ------------------------------------------------------------------------------------

const within = (value: number, range: readonly [number, number] | undefined) =>
  !range || (value >= range[0] && value <= range[1]);
const isFree = (village: Village, at: Field) =>
  !houseAt(village, at) &&
  !same(at, village.office) &&
  ![
    ...village.ponds,
    ...village.cats,
    ...village.winds.map((wind) => wind.at),
    ...(village.rainbow ?? []),
  ].some((one) => same(one, at));

/** What a ready-made card may do: always three cards, and one of them a turn. */
const PACKS: readonly (readonly Basic[])[] = [
  ['ahead', 'right', 'ahead'],
  ['ahead', 'left', 'ahead'],
  ['ahead', 'ahead', 'right'],
  ['ahead', 'ahead', 'left'],
  ['right', 'ahead', 'ahead'],
  ['left', 'ahead', 'ahead'],
];
/** What goes round in a loop that is laid already: a stretch, stairs, and round corners. */
const ROUNDS: readonly (readonly Basic[])[] = [
  ['ahead'],
  ['ahead'],
  ['ahead', 'ahead'],
  ['ahead', 'left'],
  ['ahead', 'right'],
  ['ahead', 'ahead', 'left'],
  ['ahead', 'ahead', 'right'],
  ['ahead', 'left', 'ahead', 'right'],
  ['ahead', 'right', 'ahead', 'left'],
];
/** The numbers a loop can have, as they lie in the pile. */
const NUMBERS: readonly Closing[] = ['x2', 'x3', 'x4', 'x5'];

const LOOPS: Readonly<Record<'short' | 'any', readonly (readonly Card[])[]>> = {
  short: [
    ['ahead', 'left'],
    ['ahead', 'right'],
  ],
  any: [
    ['ahead', 'left'],
    ['ahead', 'right'],
    ['ahead', 'ahead', 'left'],
    ['ahead', 'ahead', 'right'],
    ['ahead', 'left', 'ahead', 'right'],
    ['ahead', 'right', 'ahead', 'left'],
    ['ahead', 'left', 'ahead', 'right'],
    ['ahead', 'right', 'ahead', 'left'],
  ],
};
const BEFORE: readonly (readonly Card[])[] = [[], [], ['ahead'], ['left'], ['right']];
const AFTER: readonly (readonly Card[])[] = [
  [],
  [],
  ['ahead'],
  ['left', 'ahead'],
  ['right', 'ahead'],
];

/** How often a letter is tried in one village before another village is built. */
const TRIES = 260;
/** For so many tries a letter begins where the last one ended, and goes to somebody new. */
const FUSSY = 110;

interface Asked {
  readonly from: Field | null;
  readonly used: readonly Letter[];
}

/** A letter for this order in this village, or null when the village has none (left). */
export function makeLetter(
  random: Random,
  stage: PostStage,
  village: Village,
  slot: number,
  { from, used }: Asked,
): Letter | null {
  const order = stage.orders[slot]!;
  const keys = new Set(used.map((letter) => letter.key));
  const served = new Set(used.map((letter) => letter.to));
  for (let tries = 0; tries < TRIES; tries++) {
    const fussy = tries < FUSSY;
    const at =
      fussy && from
        ? from
        : pick(random, [village.office, ...FIELDS.filter((one) => isFree(village, one))]);
    const start: Pose = { ...at, heading: pick(random, order.heads) };
    const letter = draft(random, village, order, start, slot, fussy);
    if (!letter || keys.has(letter.key)) continue;
    if (fussy && served.has(letter.to) && served.size < village.houses.length) continue;
    return letter;
  }
  return null;
}

function draft(
  random: Random,
  village: Village,
  order: Order,
  start: Pose,
  slot: number,
  fussy: boolean,
): Letter | null {
  const base = {
    mode: order.mode,
    start,
    pickups: [] as readonly Field[],
    stops: [] as readonly Villager[],
    pile: ['left', 'ahead', 'right'] as readonly Token[],
    rules: {} as Rules,
    best: 0,
    given: [] as readonly Token[],
    gaps: [] as readonly number[],
    options: [] as readonly Villager[],
    turn: 0,
    named: !!order.named,
    most: DESK,
    loop: false,
    shows: !!order.shows,
    steps: !!order.steps,
    slot,
  };
  const sign = (letter: Omit<Letter, 'key'>): Letter => {
    const { mode, to, turn, pickups, given, rules, pile } = letter;
    const key =
      mode === 'plan' || mode === 'spot'
        ? `${mode}|${to}|${turn}`
        : [mode, start.x, start.y, start.heading, to, pickups.map(fieldName), given, rules.north, rules.pack, pile.length].join('|'); // prettier-ignore
    return { ...letter, key };
  };
  if (order.loop) return looped(random, village, order, start, base, sign);
  if (order.times) return counted(random, village, order, start, base, sign);

  const { who: to, at: home } = pick(random, village.houses);
  if (same(home, start)) return null;
  if (order.mode === 'plan' || order.mode === 'spot') {
    const turn = order.turnPlan ? randomInt(random, 1, 3) : 0;
    // A child who does not turn the plan along finds a house too: somebody else's.
    if (turn) {
      const trap = houseAt(
        village,
        order.mode === 'plan' ? onPlan(home, -turn) : onPlan(home, turn),
      );
      if (!trap || trap.who === to) return null;
      const options = choices(random, village, to, [trap.who]);
      return sign({ ...base, to, turn, options: order.mode === 'spot' ? options : [] });
    }
    // Houses beside the right one make it worth looking twice.
    const near = village.houses
      .filter(({ who, at }) => who !== to && apart(at, home) < 3)
      .map(({ who }) => who);
    if (fussy && !near.length) return null;
    const options = order.mode === 'spot' ? choices(random, village, to, near) : [];
    return sign({ ...base, to, options });
  }

  const pickups: Field[] = [];
  for (let lies = 0; lies < (order.pickups ?? 0); lies++) {
    const spots = FIELDS.filter(
      (at) => isFree(village, at) && !same(at, start) && !pickups.some((one) => same(one, at)),
    );
    pickups.push(pick(random, spots));
  }
  const stops = !order.stops
    ? []
    : shuffle(random, village.houses)
        .filter(({ who, at }) => who !== to && !same(at, start))
        .slice(0, order.stops);
  pickups.push(...stops.map(({ at }) => at));
  const rules: Rules = {
    ...(order.norths ? { north: pick(random, order.norths) } : {}),
    ...(order.pack ? { pack: pick(random, PACKS) } : {}),
    ...(order.stops ? { inOrder: true } : {}),
  };
  const pile = pileOf(order);
  const best = solve(village, start, home, pickups, { cards: pile as readonly Card[], rules });
  if (!best || !within(best.cards, order.cards) || !within(turnsIn(best.route), order.turns))
    return null;
  if (order.detour && solve(village, start, home)!.cards === best.cards) return null;
  if (order.wind) {
    const calm = solve({ ...village, winds: [] }, start, home, pickups);
    if (calm && calm.cards <= best.cards) return null;
  }
  if (order.rainbow) {
    const walked = solve({ ...village, rainbow: undefined }, start, home, pickups);
    if (walked && walked.cards <= best.cards) return null;
  }
  // The missing card would have been handy.
  if (order.without && solve(village, start, home)!.cards >= best.cards) return null;
  if (order.stops) {
    // Neither do the other houses lie on the way, nor does any order do.
    if (solve(village, start, home)!.cards === best.cards) return null;
    if (order.stops > 1 && solve(village, start, home, pickups)!.cards === best.cards) return null;
  }
  // Without the ready-made card there is no room.
  if (order.pack && solve(village, start, home, pickups, { most: best.cards + 1 })) return null;
  // The house one field before or behind is there for whoever counts the field at the start.
  if (order.turns?.[1] === 0 && fussy) {
    const [near, far] = [best.cards - 1, best.cards + 1].map((count) => {
      let at: Field = start;
      for (let go = 0; go < count; go++) at = next(at, start.heading);
      return inside(at) && houseAt(village, at);
    });
    if (!near && !far) return null;
  }
  if (order.named && fussy) {
    // Whoever takes the number for the letter lands at a door as well.
    const swap = { x: SIZE - 1 - home.y, y: SIZE - 1 - home.x };
    if (same(swap, home) || !houseAt(village, swap)) return null;
  }
  const letter = {
    ...base,
    to,
    pickups,
    stops: stops.map(({ who }) => who),
    pile,
    rules,
    best: best.cards,
    most: order.pack ? best.cards + 1 : DESK,
  };
  switch (order.mode) {
    case 'lay':
      return sign(letter);
    case 'gaps': {
      const gaps = best.route.flatMap((one, index) => (one === 'ahead' ? [] : [index]));
      if (gaps.length !== order.gaps) return null;
      const arrive = fillings(best.route, gaps).filter(
        (route) => fly(village, start, route, home).landing === 'home',
      );
      return arrive.length === 1
        ? sign({ ...letter, pile: ['left', 'right'], given: best.route, gaps })
        : null;
    }
    case 'mend': {
      const given = spoilt(random, village, letter, best.route, home);
      return given && sign({ ...letter, given });
    }
    case 'where': {
      const doors = wrongDoors(village, { start, given: best.route, to });
      if (doors.length < (fussy ? 2 : 1)) return null;
      const options = choices(random, village, to, doors);
      return sign({ ...letter, given: best.route, options });
    }
  }
}

/** The pile of a letter that is laid from nothing. */
function pileOf({ norths, without, pack }: Order): readonly Token[] {
  if (norths) return POINTS;
  const turns = (['left', 'ahead', 'right'] as const).filter((card) => card !== without);
  return pack ? [...turns, 'pack'] : turns;
}

/** A loop that is laid already; only one number brings the letter home. */
function counted(
  random: Random,
  village: Village,
  order: Order,
  start: Pose,
  base: Omit<Letter, 'key' | 'to'>,
  sign: (letter: Omit<Letter, 'key'>) => Letter,
): Letter | null {
  const number = pick(random, order.times!);
  const given: Token[] = [
    ...pick(random, BEFORE),
    'open',
    ...pick(random, ROUNDS),
    number,
    ...pick(random, AFTER),
  ];
  const best = cardsIn(given);
  if (!within(best, order.cards)) return null;
  const { end, landing } = fly(village, start, given, start);
  if (landing !== 'door') return null;
  const gap = given.indexOf(number);
  // Every other number ends somewhere else.
  const arrive = NUMBERS.filter(
    (one) => fly(village, start, swapAt(given, gap, one), end).landing === 'home',
  );
  if (arrive.length !== 1) return null;
  const to = houseAt(village, end)!.who;
  return sign({ ...base, to, pile: NUMBERS, given, gaps: [gap], best });
}

/** The right house among three others: the ones a slip leads to first. */
function choices(random: Random, village: Village, to: Villager, doors: readonly Villager[]) {
  const others = village.houses
    .map(({ who }) => who)
    .filter((who) => who !== to && !doors.includes(who));
  const wrong = [...shuffle(random, doors), ...shuffle(random, others)].slice(0, 3);
  return shuffle(random, [to, ...wrong]);
}

/** The route with one card spoilt, so that exactly one other card in one place mends it. */
function spoilt(
  random: Random,
  village: Village,
  { start }: Pick<Letter, 'start'>,
  route: readonly Token[],
  home: Field,
): Token[] | null {
  // Left for right is the slip children make most.
  const wrong = [
    ...shuffle(
      random,
      route.flatMap((one, index) => (one === 'ahead' ? [] : [swapAt(route, index, swapped(one))])),
    ),
    ...shuffle(random, mendings(route)),
  ];
  const lands = (one: readonly Token[]) => fly(village, start, one, home).landing;
  for (const one of random() < 0.7 ? wrong : wrong.reverse()) {
    const { steps, landing } = fly(village, start, one, home);
    if (landing === 'home' || landing === 'still' || steps.length < 3) continue;
    if (mendings(one).filter((mended) => lands(mended) === 'home').length === 1) return one;
  }
  return null;
}

/** A letter only the loop card can bring: a pattern flown three times, with letters along it. */
function looped(
  random: Random,
  village: Village,
  order: Order,
  start: Pose,
  base: Omit<Letter, 'key' | 'to'>,
  sign: (letter: Omit<Letter, 'key'>) => Letter,
): Letter | null {
  const body = pick(random, LOOPS[order.loop!]);
  const short = order.loop === 'short';
  const route: Token[] = [
    ...(short ? [] : pick(random, BEFORE)),
    'open',
    ...body,
    'close',
    ...pick(random, AFTER),
  ];
  const { steps, end, landing } = fly(village, start, route, start);
  if (landing !== 'door' || same(end, start)) return null;
  // The same moment of every round leaves a letter behind.
  const open = route.indexOf('open');
  const at = open + 1 + body.lastIndexOf('ahead');
  const pickups = steps
    .filter((step) => step.kind === 'ahead' && step.token === at)
    .map(({ pose }) => ({ x: pose.x, y: pose.y }))
    .filter((spot) => !same(spot, end));
  const alone = pickups.every(
    (spot, index) =>
      isFree(village, spot) &&
      !same(spot, start) &&
      !pickups.slice(index + 1).some((b) => same(b, spot)),
  );
  if (pickups.length < 2 || !alone) return null;
  const best = solve(village, start, end, pickups, { loop: true, most: cardsIn(route) });
  if (!best || !best.route.includes('open') || !within(best.cards, order.cards)) return null;
  const most = best.cards + 1;
  // Without the loop card there is no room for the way.
  if (solve(village, start, end, pickups, { most })) return null;
  const to = houseAt(village, end)!.who;
  const pile: readonly Token[] = [...base.pile, 'open'];
  return sign({ ...base, to, pickups, pile, best: best.cards, most, loop: true });
}

// ---- A sack of letters --------------------------------------------------------------------------------

export interface Sack {
  readonly village: Village;
  readonly letters: readonly Letter[];
  /** For each letter: null, or the place of the letter this one is the second chance for. */
  readonly comebackOf: readonly (number | null)[];
}

/** The village of a round and its letters, one after the other from door to door. */
export function createSack(stage: PostStage, random: Random = Math.random): Sack {
  // Plans and spots come mixed; every other level goes from its easy letters to its big one.
  const mixed = stage.orders.every(({ mode }) => mode === 'plan' || mode === 'spot');
  for (;;) {
    const village = makeVillage(random, stage);
    const slots = stage.orders.map((_, index) => index);
    const letters: Letter[] = [];
    for (const slot of mixed ? shuffle(random, slots) : slots) {
      const last = letters.at(-1);
      const from = last ? houseOf(village, last.to).at : village.office;
      const letter = makeLetter(random, stage, village, slot, { from, used: letters });
      if (!letter) break;
      letters.push(letter);
    }
    if (letters.length === stage.orders.length)
      return { village, letters, comebackOf: letters.map(() => null) };
  }
}

/** A round takes at most this many letters back for a second chance. */
export const MAX_COMEBACKS = 2;

/**
 * The sack after letter `index` took more than one try: another letter of the same kind goes in
 * just before the last one. The last one, a second chance itself and a letter past the limit get
 * none. A small village may have no new letter left: then one like an earlier letter comes, or the
 * missed one itself, so a slip can always be made good.
 */
export function withComeback(
  stage: PostStage,
  sack: Sack,
  index: number,
  random: Random = Math.random,
): Sack {
  const { village, letters, comebackOf } = sack;
  const last = letters.length - 1;
  const comebacks = comebackOf.filter((of) => of !== null).length;
  if (
    index < 0 ||
    index >= last ||
    comebackOf[index] !== null ||
    comebackOf.includes(index) ||
    comebacks >= MAX_COMEBACKS
  )
    return sack;
  const from = houseOf(village, letters[last - 1]!.to).at;
  const missed = letters[index]!;
  const another = (used: readonly Letter[]) =>
    makeLetter(random, stage, village, missed.slot, { from, used });
  const letter = another(letters) ?? {
    ...(another([missed, letters[last]!]) ?? missed),
    key: `${missed.key}|again`,
  };
  return {
    village,
    letters: [...letters.slice(0, last), letter, letters[last]!],
    comebackOf: [...comebackOf.slice(0, last), index, comebackOf[last]!],
  };
}
