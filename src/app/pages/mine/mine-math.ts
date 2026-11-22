import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * The Gem Mine: place value to 1000. A single gem is a one, ten gems fuse into a bar (a ten)
 * and ten bars fuse into a crystal block (a hundred). Adding pours two carts together and the
 * child fuses every pile of ten; taking away pays out of the cart and the child cracks a bar
 * or a block when a pile runs short. The game never regroups on its own.
 *
 * Everything here is pure: the piles, fusing and cracking, the levels and their order
 * generators (each guarantees the regrouping its level is about, and none where the level has
 * none), answer choices, scoring and stars. The page and the scenes only draw what it says.
 */

export type Random = () => number;

/** A place in a number, smallest first: 0 ones (gems), 1 tens (bars), 2 hundreds (blocks). */
export type Place = 0 | 1 | 2;
export const PLACES: readonly Place[] = [0, 1, 2];

/**
 * A cart's piles, ones first: gems, bars, blocks. A pile may hold ten or more until the child
 * fuses it, and a cracked pile can hold up to nineteen.
 */
export type Piles = readonly [number, number, number];

export const EMPTY: Piles = [0, 0, 0];

/** The piles a number is built from, with no pile over nine. */
export function pilesOf(n: number): Piles {
  return [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10];
}

export function valueOf(piles: Piles): number {
  return piles[0] + 10 * piles[1] + 100 * piles[2];
}

export function samePiles(a: Piles, b: Piles) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function withPile(piles: Piles, place: Place, count: number): Piles {
  const next = [...piles] as [number, number, number];
  next[place] = count;
  return next;
}

/** Ten gems (or bars) can fuse into one of the next place up; blocks never fuse. */
export function canFuse(piles: Piles, place: Place) {
  return place < 2 && piles[place] >= 10;
}

/** Ten of one pile snap into one of the next. Returns the piles unchanged when it cannot. */
export function fuse(piles: Piles, place: Place): Piles {
  if (!canFuse(piles, place)) return piles;
  const up = (place + 1) as Place;
  return withPile(withPile(piles, place, piles[place] - 10), up, piles[up] + 1);
}

/** A bar or a block can crack into ten of the place below; gems never crack. */
export function canCrack(piles: Piles, place: Place) {
  return place > 0 && piles[place] >= 1;
}

export function crack(piles: Piles, place: Place): Piles {
  if (!canCrack(piles, place)) return piles;
  const down = (place - 1) as Place;
  return withPile(withPile(piles, place, piles[place] - 1), down, piles[down] + 10);
}

/** Every pile is a single digit: the cart reads as a plain number. */
export function settled(piles: Piles) {
  return piles.every((count) => count <= 9);
}

/**
 * The fuses a child makes adding a + b column by column, ones first: the place of every pile
 * that reaches ten. 38 + 25 fuses once in the ones; 456 + 278 fuses in the ones and the tens.
 */
export function fusesFor(a: number, b: number): Place[] {
  const fuses: Place[] = [];
  let carry = 0;
  for (const place of PLACES) {
    const sum = pilesOf(a)[place] + pilesOf(b)[place] + carry;
    carry = sum >= 10 ? 1 : 0;
    if (carry) fuses.push(place);
  }
  return fuses;
}

/**
 * The cracks a child makes paying b out of a, ones first, cracking the nearest pile above
 * that has something: the place of every bar or block cracked. 42 − 7 cracks one bar (1);
 * 403 − 128 cracks a block (2) and then a bar (1).
 */
export function cracksFor(a: number, b: number): Place[] {
  const cracks: Place[] = [];
  let piles = pilesOf(a);
  const owe = pilesOf(b);
  for (const place of PLACES) {
    while (piles[place] < owe[place]) {
      const from = PLACES.find((up) => up > place && piles[up] > 0);
      if (from === undefined) return cracks;
      for (let at = from; at > place; at--) {
        piles = crack(piles, at as Place);
        cracks.push(at as Place);
      }
    }
    piles = withPile(piles, place, piles[place] - owe[place]);
  }
  return cracks;
}

// Orders

/** What an order asks: build a number, change it by 10 or 100, add, take away, or round. */
export type OrderKind = 'build' | 'step' | 'add' | 'sub' | 'round';

/** The twelve things the fairies order; the royal order is always the crown. */
export const TREASURES = [
  'crown',
  'lantern',
  'wand',
  'ring',
  'goblet',
  'necklace',
  'tiara',
  'mirror',
  'harp',
  'key',
  'compass',
  'shield',
] as const;
export type TreasureKind = (typeof TREASURES)[number];

export interface Order {
  readonly kind: OrderKind;
  /** build: the number; step: the start; add/sub: the first number; round: the number. */
  readonly a: number;
  /** step: +10, −10, +100 or −100; add/sub: the second number; round: 10 or 100; build: 0. */
  readonly b: number;
}

/** The number the order wants in the cart at the end (the answer). */
export function target(order: Order): number {
  switch (order.kind) {
    case 'build':
      return order.a;
    case 'step':
    case 'add':
      return order.a + order.b;
    case 'sub':
      return order.a - order.b;
    case 'round':
      return roundTo(order.a, order.b);
  }
}

/** Rounds to the nearest 10 or 100; a 5 in the deciding place rolls up, as in school. */
export function roundTo(n: number, to: number) {
  return Math.floor(n / to + 0.5) * to;
}

/** The two shelves a rounding order offers: the ten or hundred below and the one above. */
export function shelvesFor(order: Order): readonly [number, number] {
  const low = Math.floor(order.a / order.b) * order.b;
  return [low, low + order.b];
}

/** The cart an order starts with: empty to build, the start number to step or take from. */
export function startPiles(order: Order): Piles {
  return order.kind === 'build' ? EMPTY : pilesOf(order.a);
}

/** The order as the scroll shows it, with the school's minus sign. */
export function orderText(order: Order) {
  switch (order.kind) {
    case 'build':
    case 'round':
      return String(order.a);
    case 'step':
      return `${order.a} ${order.b > 0 ? '+' : '−'} ${Math.abs(order.b)}`;
    case 'add':
      return `${order.a} + ${order.b}`;
    case 'sub':
      return `${order.a} − ${order.b}`;
  }
}

// Levels

export type MineSkill =
  | 'bars'
  | 'blocks'
  | 'zeros'
  | 'steps'
  | 'fuseOnes'
  | 'twoCarts'
  | 'bigCarts'
  | 'crackBar'
  | 'payOrder'
  | 'crackBlock'
  | 'shelves'
  | 'master';

export interface MineLevel {
  readonly stage: number;
  readonly group: MessageKey;
  readonly skill: MineSkill;
  /** The worked example on the level card. */
  readonly example: string;
  /** How many piles the cart uses: 2 (bars and gems) or 3 (blocks too). */
  readonly places: 2 | 3;
  /** How the answer is given after adding or taking away. */
  readonly answer: 'choices' | 'pad';
  /** The gems fade to digits: the cart shows each pile as a number. */
  readonly digits?: boolean;
  /** Three stars are needed to master the level. */
  readonly strict?: boolean;
  /** One order, by position in the round (0–5 normal, 6 the royal order). */
  readonly make: (random: Random, index: number) => Order;
}

/** Orders in a round before the royal order. */
export const ORDERS = 6;
/** The royal order that ends every round and pays double. */
export const ROYAL = ORDERS;
/** Missed orders come back once, at most this many per round. */
export const COMEBACKS = 2;

const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));

/** Draws until `ok` holds; the ranges below always contain plenty of fits. */
function draw(random: Random, make: () => Order, ok: (order: Order) => boolean): Order {
  for (let tries = 0; tries < 500; tries++) {
    const order = make();
    if (ok(order)) return order;
  }
  throw new Error('No order fits');
}

const noZero = (n: number) => pilesOf(n).every((digit, place) => digit > 0 || n < 10 ** place);
const hasZero = (n: number) => n >= 100 && (n % 10 === 0 || Math.floor(n / 10) % 10 === 0);

const build = (a: number): Order => ({ kind: 'build', a, b: 0 });
const add = (a: number, b: number): Order => ({ kind: 'add', a, b });
const sub = (a: number, b: number): Order => ({ kind: 'sub', a, b });

/** Two-digit plus one-digit with one fuse in the ones (38 + 5). */
const fuseOnes = (random: Random) =>
  draw(
    random,
    () => add(int(random, 12, 89), int(random, 3, 9)),
    (o) => fusesFor(o.a, o.b).join() === '0' && o.a + o.b <= 99,
  );
/** Two-digit plus two-digit with one fuse in the ones (38 + 25). */
const twoCarts = (random: Random) =>
  draw(
    random,
    () => add(int(random, 12, 79), int(random, 12, 69)),
    (o) => fusesFor(o.a, o.b).join() === '0' && o.a + o.b <= 99,
  );
/** Three-digit plus three-digit with one or two fuses, never past 999. */
const bigCarts = (random: Random, fuses: string) =>
  draw(
    random,
    () => add(int(random, 102, 689), int(random, 102, 489)),
    (o) => fusesFor(o.a, o.b).join() === fuses && o.a + o.b <= 999 && o.a % 10 > 0,
  );
/** Two-digit minus one-digit with one crack (42 − 7). */
const crackBar = (random: Random) =>
  draw(
    random,
    () => sub(int(random, 21, 98), int(random, 3, 9)),
    (o) => cracksFor(o.a, o.b).join() === '1',
  );
/** Two-digit minus two-digit with one crack (62 − 27). */
const payOrder = (random: Random) =>
  draw(
    random,
    () => sub(int(random, 31, 98), int(random, 12, 79)),
    (o) => cracksFor(o.a, o.b).join() === '1' && o.a - o.b >= 5,
  );
/**
 * Three-digit taking away that cracks a block: through a zero (403 − 128 cracks a block, then
 * a bar) or with the bars running short (532 − 271).
 */
const crackBlock = (random: Random, throughZero: boolean) =>
  draw(
    random,
    () =>
      throughZero
        ? sub(100 * int(random, 2, 9) + int(random, 0, 8), int(random, 102, 589))
        : sub(int(random, 211, 989), int(random, 102, 689)),
    (o) => {
      const cracks = cracksFor(o.a, o.b);
      const zero = Math.floor(o.a / 10) % 10 === 0;
      return (
        o.a - o.b >= 10 &&
        cracks.includes(2) &&
        zero === throughZero &&
        (!throughZero || cracks.join() === '2,1')
      );
    },
  );
/** A number to round, never already on a shelf. */
const roundOrder = (random: Random, to: 10 | 100, max: number): Order =>
  draw(
    random,
    () => ({ kind: 'round', a: int(random, to === 10 ? 12 : 110, max), b: to }),
    (o) => o.a % to !== 0,
  );
/** A step of ten or a hundred up or down that stays in its pile (no fuse, no crack). */
const stepOrder = (random: Random, step: number): Order =>
  draw(
    random,
    () => ({ kind: 'step', a: int(random, 111, 899), b: step }),
    (o) => {
      const from = pilesOf(o.a);
      const place = Math.abs(o.b) === 10 ? 1 : 2;
      return o.b > 0 ? from[place] <= 8 : from[place] >= (place === 2 ? 2 : 1);
    },
  );

/** The four steps of level 4, each twice over a round and once more as the royal order. */
const STEPS = [10, 100, -10, -100, 10, -100, 100] as const;

export const mineLevels: readonly MineLevel[] = [
  {
    stage: 1,
    group: 'mineBars',
    skill: 'bars',
    example: '47 = 40 + 7',
    places: 2,
    answer: 'choices',
    make: (random) =>
      draw(
        random,
        () => build(int(random, 11, 99)),
        (o) => noZero(o.a),
      ),
  },
  {
    stage: 2,
    group: 'mineBars',
    skill: 'blocks',
    example: '347 = 300 + 40 + 7',
    places: 3,
    answer: 'choices',
    make: (random) =>
      draw(
        random,
        () => build(int(random, 111, 999)),
        (o) => noZero(o.a),
      ),
  },
  {
    stage: 3,
    group: 'mineBars',
    skill: 'zeros',
    example: '406 = 400 + 6',
    places: 3,
    answer: 'choices',
    make: (random) =>
      draw(
        random,
        () => build(int(random, 101, 990)),
        (o) => hasZero(o.a),
      ),
  },
  {
    stage: 4,
    group: 'mineBars',
    skill: 'steps',
    example: '357 + 10 = 367',
    places: 3,
    answer: 'choices',
    make: (random, index) => stepOrder(random, STEPS[index % STEPS.length]),
  },
  {
    stage: 5,
    group: 'mineFusing',
    skill: 'fuseOnes',
    example: '38 + 5',
    places: 2,
    answer: 'choices',
    make: fuseOnes,
  },
  {
    stage: 6,
    group: 'mineFusing',
    skill: 'twoCarts',
    example: '38 + 25',
    places: 2,
    answer: 'pad',
    make: twoCarts,
  },
  {
    stage: 7,
    group: 'mineFusing',
    skill: 'bigCarts',
    example: '456 + 278',
    places: 3,
    answer: 'pad',
    // One fuse in the ones, one in the tens, or both; the royal order always fuses twice.
    make: (random, index) =>
      bigCarts(random, index === ROYAL ? '0,1' : ['0', '1', '0,1'][index % 3]),
  },
  {
    stage: 8,
    group: 'mineCracking',
    skill: 'crackBar',
    example: '42 − 7',
    places: 2,
    answer: 'choices',
    make: crackBar,
  },
  {
    stage: 9,
    group: 'mineCracking',
    skill: 'payOrder',
    example: '62 − 27',
    places: 2,
    answer: 'pad',
    make: payOrder,
  },
  {
    stage: 10,
    group: 'mineCracking',
    skill: 'crackBlock',
    example: '403 − 128',
    places: 3,
    answer: 'pad',
    // Through a zero every other order; the royal order always goes through a zero.
    make: (random, index) => crackBlock(random, index % 2 === 0),
  },
  {
    stage: 11,
    group: 'mineRound',
    skill: 'shelves',
    example: '347 → 350',
    places: 3,
    answer: 'choices',
    // Four to the nearest ten (two-digit, then three-digit), then hundreds.
    make: (random, index) =>
      index < 2
        ? roundOrder(random, 10, 99)
        : index < 4
          ? roundOrder(random, 10, 989)
          : roundOrder(random, 100, 949),
  },
  {
    stage: 12,
    group: 'mineMaster',
    skill: 'master',
    example: '507 − 249',
    places: 3,
    answer: 'pad',
    digits: true,
    strict: true,
    make: (random, index) => {
      switch (index) {
        case 0:
          return draw(
            random,
            () => build(int(random, 101, 990)),
            (o) => hasZero(o.a),
          );
        case 1:
          return bigCarts(random, '0');
        case 2:
          return crackBlock(random, false);
        case 3:
          return random() < 0.5 ? roundOrder(random, 100, 949) : roundOrder(random, 10, 989);
        case 4:
          return bigCarts(random, '0,1');
        default:
          return crackBlock(random, true);
      }
    },
  },
];

export const TOTAL_LEVELS = mineLevels.length;

export const mineCatalog: readonly Level[] = mineLevels.map((level) => ({
  id: `mine-${level.stage}`,
  example: level.example,
  title: `mine${level.stage}` as MessageKey,
  description: `mine${level.stage}Help` as MessageKey,
  skills: ['place-value', level.skill],
  format: 'gem-mine',
  group: level.group,
}));

export function mineLevel(id: string | null | undefined): MineLevel | undefined {
  const match = /^mine-([1-9]\d*)$/.exec(id ?? '');
  return match ? mineLevels.find((level) => level.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function minePosition(level: MineLevel): number {
  return mineLevels.indexOf(level) + 1;
}

/** A seeded random source for tests and replays (mulberry32). */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = int(random, 0, index);
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export interface RoundOrder extends Order {
  readonly treasure: TreasureKind;
  readonly royal: boolean;
  /** A missed order that came back for another go. */
  readonly comeback: boolean;
}

/**
 * A round: six orders and the royal order, no number asked twice, each for a different
 * treasure. The royal order is always the crown and pays double.
 */
export function createRound(level: MineLevel, random: Random = Math.random): RoundOrder[] {
  const treasures = shuffle(
    random,
    TREASURES.filter((kind) => kind !== 'crown'),
  );
  const orders: RoundOrder[] = [];
  for (let index = 0; index <= ROYAL; index++) {
    let order = level.make(random, index);
    for (let tries = 0; tries < 50 && orders.some((used) => sameOrder(used, order)); tries++)
      order = level.make(random, index);
    const royal = index === ROYAL;
    orders.push({ ...order, treasure: royal ? 'crown' : treasures[index], royal, comeback: false });
  }
  return orders;
}

const sameOrder = (x: Order, y: Order) => x.kind === y.kind && x.a === y.a && x.b === y.b;

/**
 * Puts a missed order back into the round once, just before the royal order. It comes back as
 * `fresh` when given: new numbers for the same treasure, so the child redoes the regroup instead
 * of remembering the answer.
 */
export function comeBack(
  orders: readonly RoundOrder[],
  missed: RoundOrder,
  fresh: Order = missed,
): RoundOrder[] {
  const royal = orders.findIndex((order) => order.royal);
  const at = royal < 0 ? orders.length : royal;
  const back: RoundOrder = { ...missed, kind: fresh.kind, a: fresh.a, b: fresh.b, comeback: true };
  return [...orders.slice(0, at), back, ...orders.slice(at)];
}

/**
 * New numbers for a missed order: the level's own generator at the same position, so it asks
 * for the same regroup (one fuse in the ones, a crack through a zero), and never a number the
 * round has already asked.
 */
export function comebackOrder(
  level: MineLevel,
  orders: readonly Order[],
  index: number,
  random: Random = Math.random,
): Order {
  let order = level.make(random, index);
  for (let tries = 0; tries < 50 && orders.some((used) => sameOrder(used, order)); tries++)
    order = level.make(random, index);
  return order;
}

// The written column

/** One column of the written sum, ones first, as the child's own taps have marked it. */
export interface WrittenColumn {
  readonly place: Place;
  /** The first number's digit here, or null where it has no digit. */
  readonly top: number | null;
  /** The second number's digit here, or null where it has no digit. */
  readonly bottom: number | null;
  /** Adding: the small 1 a fuse in the column to the right carried here. */
  readonly carry: number;
  /** Taking away: the digit written over the crossed-out top digit after a crack, or null. */
  readonly rewritten: number | null;
}

/**
 * The order as a written column sum that follows the child's fuses and cracks: `fused` counts
 * the fuses made in each pile (each writes a carried 1 over the next column) and `cracked` the
 * bars or blocks cracked (each crosses out that digit and writes one less, and writes ten more
 * over the column to its right). It never holds the answer; the page writes that only once the
 * cart is sent.
 */
export function writtenColumns(order: Order, fused: Piles, cracked: Piles): WrittenColumn[] {
  const width = Math.max(digitCount(order.a), digitCount(order.b), digitCount(target(order)));
  const top = pilesOf(order.a);
  const bottom = pilesOf(order.b);
  return PLACES.slice(0, width).map((place) => {
    const changed =
      order.kind === 'sub' &&
      (cracked[place] > 0 || (place < 2 && cracked[(place + 1) as Place] > 0));
    return {
      place,
      top: place < digitCount(order.a) ? top[place] : null,
      bottom: place < digitCount(order.b) ? bottom[place] : null,
      carry: order.kind === 'add' && place > 0 ? fused[(place - 1) as Place] : 0,
      rewritten: changed
        ? top[place] - cracked[place] + (place < 2 ? 10 * cracked[(place + 1) as Place] : 0)
        : null,
    };
  });
}

const digitCount = (n: number) => String(Math.max(0, n)).length;

// Checking moves

/** Where a built cart is wrong: the biggest pile that does not match, or null when it fits. */
export function wrongPile(cart: Piles, want: number): Place | null {
  const goal = pilesOf(want);
  for (const place of [2, 1, 0] as const) if (cart[place] !== goal[place]) return place;
  return null;
}

/** A pile of ten or more below `before`: the child must fuse it before moving on. */
export function unfused(cart: Piles, before: number = 3): Place | null {
  return PLACES.find((place) => place < before && place < 2 && cart[place] >= 10) ?? null;
}

/** The next pile the second cart still has to pour, ones first; null once it is empty. */
export function nextPour(other: Piles): Place | null {
  return PLACES.find((place) => other[place] > 0) ?? null;
}

/** The next pile still to pay, ones first; null once the order is paid. */
export function nextPay(owe: Piles): Place | null {
  return PLACES.find((place) => owe[place] > 0) ?? null;
}

export type CrackCheck = 'ok' | 'empty' | 'enough' | 'nearer' | 'below';

/**
 * Can the child crack `place` now, while paying the `paying` pile? Only when that pile is short,
 * the pile cracked is above it, and it is the nearest pile above with something in it.
 */
export function checkCrack(cart: Piles, owe: Piles, paying: Place, place: Place): CrackCheck {
  if (place <= paying) return 'below';
  if (cart[place] < 1) return 'empty';
  if (cart[paying] >= owe[paying]) return 'enough';
  const nearest = PLACES.find((up) => up > paying && cart[up] > 0);
  return nearest === place ? 'ok' : 'nearer';
}

/** Which of the usual slips a wrong answer looks like. */
export type AnswerSlip = 'noFuse' | 'noCrack' | 'other';

/** Adding without fusing (38 + 5 → 313 or 33) and taking the small from the big digit (42 − 7 → 45). */
export function slipsFor(order: Order): { noRegroup: number[] } {
  const a = pilesOf(order.a);
  const b = pilesOf(order.b);
  if (order.kind === 'add') {
    const dropped = valueOf([(a[0] + b[0]) % 10, (a[1] + b[1]) % 10, (a[2] + b[2]) % 10]);
    return { noRegroup: [dropped] };
  }
  if (order.kind === 'sub') {
    const flipped = valueOf([Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])]);
    return { noRegroup: [flipped] };
  }
  return { noRegroup: [] };
}

export function classifyAnswer(order: Order, value: number): AnswerSlip {
  if (!slipsFor(order).noRegroup.includes(value)) return 'other';
  return order.kind === 'add' ? 'noFuse' : 'noCrack';
}

/**
 * Four answer buttons: the answer and three numbers from real slips (no fuse or no crack, a ten
 * off, one off), in counting order so the position never gives it away.
 */
export function answerChoices(order: Order, random: Random = Math.random): number[] {
  const answer = target(order);
  const max = answer >= 100 || order.a >= 100 ? 999 : 99;
  const slips = [
    ...slipsFor(order).noRegroup,
    answer + 10,
    answer - 10,
    answer + 1,
    answer - 1,
    answer + 100,
    answer - 100,
  ];
  const options = [...new Set(slips)].filter((n) => n >= 1 && n <= max && n !== answer);
  const [first, ...rest] = options;
  const picked = [first, ...shuffle(random, rest).slice(0, 2)];
  return [answer, ...picked].sort((x, y) => x - y);
}

// Score, stars and the lantern

/** Three first-try orders in a row start the mother lode: the walls sparkle, points double. */
export const LODE_STREAK = 3;

export interface OrderScore {
  readonly firstTry: boolean;
  /** The lantern was still burning when the cart was sent. */
  readonly lantern: boolean;
  readonly lode: boolean;
  readonly royal: boolean;
}

export const POINTS = { order: 10, firstTry: 10, lantern: 15 } as const;

/** Points for a sent order, doubled by the mother lode and by the royal order. */
export function orderPoints(score: OrderScore): number {
  const base = POINTS.order + (score.firstTry ? POINTS.firstTry : 0);
  const doubled = base * (score.lode ? 2 : 1) * (score.royal ? 2 : 1);
  return doubled + (score.lantern ? POINTS.lantern : 0);
}

/** Round stars from first-try orders out of the seven: six earn three, four earn two. */
export function roundStars(firstTries: number, orders = ORDERS + 1): 1 | 2 | 3 {
  const share = firstTries / orders;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export function isMastered(level: MineLevel, stars: number) {
  return stars >= (level.strict ? 3 : 2);
}

/** How long the lantern's oil lasts per order. */
export const MINE_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 45 },
  { id: 'normal', label: 'paceNormal', seconds: 28 },
  { id: 'fast', label: 'paceFast', seconds: 16 },
] as const;

export type MinePace = (typeof MINE_PACES)[number]['id'];

/** Adding and taking away take more taps than building, so their lantern burns longer. */
export function oilSeconds(pace: MinePace, kind: OrderKind): number {
  const base = MINE_PACES.find((item) => item.id === pace)!.seconds;
  return kind === 'add' || kind === 'sub' ? Math.round(base * 1.6) : base;
}

export function parseMinePace(value: unknown): MinePace {
  return MINE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
