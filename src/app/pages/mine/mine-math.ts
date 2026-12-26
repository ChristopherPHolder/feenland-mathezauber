import { pick, randomInt, seeded, shuffle, type Random } from '../../core/random';
// Re-exported for branches opened before core/random existed; import from core/random instead.
export { seeded, type Random } from '../../core/random';
import { type MineCard, mineCard as card, type TreasureKind, TREASURES } from './mine-levels';

/**
 * The Gem Mine: place value to 1000. A single gem is a one, ten gems fuse into a bar (a ten),
 * ten bars fuse into a crystal block (a hundred) and ten blocks into a giant crystal (a thousand). Adding pours two carts together and the
 * child fuses every pile of ten; taking away pays out of the cart and the child cracks a bar
 * or a block when a pile runs short. The game never regroups on its own.
 *
 * Everything here is pure: the piles, fusing and cracking, the levels and their order
 * generators (each guarantees the regrouping its level is about, and none where the level has
 * none), answer choices, scoring and stars. The page and the scenes only draw what it says.
 */

/**
 * A place in a number, smallest first: 0 ones (gems), 1 tens (bars), 2 hundreds (blocks),
 * 3 thousands (the giant crystal, only on the thousand level).
 */
export type Place = 0 | 1 | 2 | 3;
export const PLACES: readonly Place[] = [0, 1, 2, 3];

/**
 * A cart's piles, ones first: gems, bars, blocks, giant crystals. A pile may hold ten or more
 * until the child fuses it, and a cracked pile can hold up to nineteen.
 */
export type Piles = readonly [number, number, number, number];

export const EMPTY: Piles = [0, 0, 0, 0];

/** The piles a number is built from, with no pile over nine. */
export function pilesOf(n: number): Piles {
  return [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10, Math.floor(n / 1000) % 10];
}

export function valueOf(piles: Piles): number {
  return piles[0] + 10 * piles[1] + 100 * piles[2] + 1000 * piles[3];
}

export function samePiles(a: Piles, b: Piles) {
  return PLACES.every((place) => a[place] === b[place]);
}

function withPile(piles: Piles, place: Place, count: number): Piles {
  const next = [...piles] as [number, number, number, number];
  next[place] = count;
  return next;
}

/** Ten of a pile can fuse into one of the next place up; giant crystals never fuse. */
export function canFuse(piles: Piles, place: Place) {
  return place < 3 && piles[place] >= 10;
}

/** Ten of one pile snap into one of the next. Returns the piles unchanged when it cannot. */
export function fuse(piles: Piles, place: Place): Piles {
  if (!canFuse(piles, place)) return piles;
  const up = (place + 1) as Place;
  return withPile(withPile(piles, place, piles[place] - 10), up, piles[up] + 1);
}

/** A bar, a block or a giant crystal can crack into ten of the place below; gems never crack. */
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

/**
 * What an order asks: build a number, change it by 10 or 100, add, take away, round, put numbers
 * in a line, tidy a cart with ten and more in its piles, build what is missing in a sum, build
 * the number of a riddle, or find the wrong digit of a finished sum.
 */
export type OrderKind =
  | 'build'
  | 'step'
  | 'add'
  | 'sub'
  | 'round'
  | 'line'
  | 'tidy'
  | 'missing'
  | 'riddle'
  | 'check';

/** The twelve things the fairies order; the royal order is always the crown. */
export interface Order {
  readonly kind: OrderKind;
  /**
   * build: the number; step: the start; add/sub, missing and check: the first number; round: the
   * number; line: the first in line; tidy and riddle: the number it all comes to.
   */
  readonly a: number;
  /**
   * step: +10, −10, +100 or −100; add/sub: the second number; missing and check: what is added,
   * below zero what is taken away; round: 10 or 100; build and tidy: 0; line: 1 for the smallest
   * first, −1 for the biggest first; riddle: how far apart its two fences are, 10 or 100.
   */
  readonly b: number;
  /** line: the numbers as they stand on the shelves, not yet in order. */
  readonly numbers?: readonly number[];
  /** tidy: the piles as they stand in the cart. */
  readonly piles?: Piles;
  /** check: the answer somebody wrote, one digit wrong or none. */
  readonly shown?: number;
}

/** The numbers of a `line` order the way it wants them: smallest first, or biggest first. */
export function inLine(order: Order): number[] {
  return [...(order.numbers ?? [])].sort((x, y) => (x - y) * order.b);
}

/** The number the order wants in the cart at the end (the answer). */
export function target(order: Order): number {
  switch (order.kind) {
    case 'build':
    case 'line':
    case 'tidy':
    case 'riddle':
      return order.a;
    case 'missing':
      return Math.abs(order.b);
    case 'step':
    case 'check':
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

/** How many shelves a rounding order offers. */
export const SHELVES = 4;

/**
 * The shelves a rounding order offers: four tens (or hundreds) in a row on the cave wall, the
 * number somewhere between two of them. The child first finds the two shelves it sits between,
 * then the nearer one, so a guess is right only one time in four. Where the pair sits in the
 * row comes from the number itself, so the answer is not always in the same spot, and the row
 * never leaves 0 to 100 (or 0 to 1000).
 */
export function shelvesFor(order: Order): readonly number[] {
  const step = order.b;
  const low = Math.floor(order.a / step) * step;
  const top = order.a < 100 ? 100 : 1000;
  const most = Math.min(SHELVES - 2, low / step);
  const least = Math.max(0, SHELVES - 1 - (top - low) / step);
  const spread = most - least + 1;
  const below = least + ((Math.floor(order.a / step) * 7 + (order.a % step)) % spread);
  return Array.from({ length: SHELVES }, (_, index) => low + (index - below) * step);
}

/** A shelf that is not one of the two the number sits between. */
export function farShelf(order: Order, shelf: number) {
  return Math.abs(shelf - order.a) > order.b;
}

/** The cart an order starts with: empty to build, the start number to step or take from. */
export function startPiles(order: Order): Piles {
  switch (order.kind) {
    case 'build':
    case 'line':
    case 'missing':
    case 'riddle':
      return EMPTY;
    case 'tidy':
      return order.piles ?? pilesOf(order.a);
    case 'check':
      return pilesOf(order.shown ?? target(order));
    default:
      return pilesOf(order.a);
  }
}

const signed = (a: number, b: number) => `${a} ${b > 0 ? '+' : '−'} ${Math.abs(b)}`;

/** The order as the scroll shows it, with the school's minus sign; a line as it ends up. */
export function orderText(order: Order) {
  switch (order.kind) {
    case 'build':
    case 'round':
      return String(order.a);
    case 'step':
      return signed(order.a, order.b);
    case 'check':
      return signed(order.a, order.b);
    case 'add':
      return `${order.a} + ${order.b}`;
    case 'sub':
      return `${order.a} − ${order.b}`;
    case 'line':
      return inLine(order).join(order.b > 0 ? ' < ' : ' > ');
    case 'tidy':
      return (order.piles ?? pilesOf(order.a))
        .map((count, place) => count * 10 ** place)
        .reverse()
        .filter((part) => part > 0)
        .join(' + ');
    case 'missing':
      return `${order.a} ${order.b > 0 ? '+' : '−'} ? = ${order.a + order.b}`;
    case 'riddle': {
      const [low, high] = fences(order);
      return `${low} < ? < ${high}`;
    }
  }
}

/** The order once it is done, for the order book: a gap is filled in. */
export function doneText(order: Order) {
  return order.kind === 'missing' || order.kind === 'riddle'
    ? orderText(order).replace('?', String(target(order)))
    : orderText(order);
}

// Riddles

/** The two round numbers a riddle's number stands between. */
export function fences(order: Order): readonly [number, number] {
  const low = Math.floor(order.a / order.b) * order.b;
  return [low, low + order.b];
}

/** How many pieces a cart holds: 3 blocks, 4 bars and 3 gems are ten. */
export const pieces = (piles: Piles) => piles.reduce((sum, count) => sum + count, 0);

export type RiddleClue = 'noBars' | 'noGems' | 'same';

/** The third clue of a riddle with a whole hundred between its fences. */
export function riddleClue(order: Order): RiddleClue | null {
  if (order.b < 100) return null;
  const [gems, bars] = pilesOf(order.a);
  return bars === 0 ? 'noBars' : gems === 0 ? 'noGems' : 'same';
}

/** What is wrong with a cart sent for a riddle: outside the fences, the pieces, or the clue. */
export function riddleSlip(order: Order, cart: Piles): 'fence' | 'pieces' | 'clue' | null {
  const value = valueOf(cart);
  const [low, high] = fences(order);
  if (value <= low || value >= high) return 'fence';
  if (pieces(cart) !== pieces(pilesOf(order.a))) return 'pieces';
  return value === order.a ? null : 'clue';
}

// Finding the mistake

/** The finished sum of a `check` order as a plain sum; any other order as it is. */
export function sumOf(order: Order): Order {
  if (order.kind !== 'check') return order;
  return { kind: order.b > 0 ? 'add' : 'sub', a: order.a, b: Math.abs(order.b) };
}

/** The column with the wrong digit in the sum somebody wrote, or null when it is all right. */
export function wrongColumn(order: Order): Place | null {
  return order.shown === undefined ? null : wrongPile(pilesOf(order.shown), target(order));
}

// Levels

export interface MineLevel extends MineCard {
  /** How many piles the cart uses: 2 (bars and gems), 3 (blocks too) or 4 (a giant crystal). */
  readonly places: 2 | 3 | 4;
  /**
   * How the answer is given after adding or taking away: four choices, the number pad, or on
   * paper: the written sum is worked out digit by digit while a cloth covers the carts.
   */
  readonly answer: 'choices' | 'pad' | 'paper';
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
    () => add(randomInt(random, 12, 89), randomInt(random, 3, 9)),
    (o) => fusesFor(o.a, o.b).join() === '0' && o.a + o.b <= 99,
  );
/** Two-digit plus two-digit with one fuse in the ones (38 + 25). */
const twoCarts = (random: Random) =>
  draw(
    random,
    () => add(randomInt(random, 12, 79), randomInt(random, 12, 69)),
    (o) => fusesFor(o.a, o.b).join() === '0' && o.a + o.b <= 99,
  );
/** Three-digit plus three-digit with one or two fuses, never past 999. */
const bigCarts = (random: Random, fuses: string) =>
  draw(
    random,
    () => add(randomInt(random, 102, 689), randomInt(random, 102, 489)),
    (o) => fusesFor(o.a, o.b).join() === fuses && o.a + o.b <= 999 && o.a % 10 > 0,
  );
/** Two-digit minus one-digit with one crack (42 − 7). */
const crackBar = (random: Random) =>
  draw(
    random,
    () => sub(randomInt(random, 21, 98), randomInt(random, 3, 9)),
    (o) => cracksFor(o.a, o.b).join() === '1',
  );
/** Two-digit minus two-digit with one crack (62 − 27). */
const payOrder = (random: Random) =>
  draw(
    random,
    () => sub(randomInt(random, 31, 98), randomInt(random, 12, 79)),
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
        ? sub(100 * randomInt(random, 2, 9) + randomInt(random, 0, 8), randomInt(random, 102, 589))
        : sub(randomInt(random, 211, 989), randomInt(random, 102, 689)),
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
/**
 * The thousand: every order fuses ten blocks into a giant crystal or cracks it. Adding makes
 * exactly 1000 (999 + 1, 970 + 30, 456 + 544) and taking away starts from it (1000 − 1,
 * 1000 − 40, 1000 − 358), with one, ten or three-digit second numbers by position.
 */
const thousand = (random: Random, index: number): Order => {
  const size = index === ROYAL ? 2 : Math.floor(index / 2);
  const b =
    size === 0
      ? randomInt(random, 1, 9)
      : size === 1
        ? 10 * randomInt(random, 1, 9)
        : randomInt(random, 101, 899);
  // The royal order adds two three-digit numbers that make a thousand.
  return index % 2 === 0 || index === ROYAL ? add(1000 - b, b) : sub(1000, b);
};
/** Three-digit adding on paper: a column of ten or more in the ones, in the tens or in both. */
const PAPER_FUSES = ['0', '1', '0,1'] as const;
/**
 * Three-digit taking away on paper, by the cracks it needs: a bar, a block, both, or a block
 * and then a bar through a zero. The answer always has three digits too, so there is never a
 * 0 to write in front.
 */
const paperSub = (random: Random, cracks: '1' | '2' | '1,2' | '2,1') =>
  draw(
    random,
    () =>
      cracks === '2,1'
        ? sub(100 * randomInt(random, 3, 9) + randomInt(random, 0, 8), randomInt(random, 102, 789))
        : sub(randomInt(random, 211, 989), randomInt(random, 102, 789)),
    (o) =>
      o.a - o.b >= 100 &&
      cracksFor(o.a, o.b).join() === cracks &&
      (Math.floor(o.a / 10) % 10 === 0) === (cracks === '2,1'),
  );
const PAPER_CRACKS = ['1', '2', '1,2', '2,1'] as const;

/**
 * Four numbers to put in line, each time with another trap: the same three digits in another
 * order (352, 325, 532, 253), the same hundreds (463, 436, 460, 406), or a number that is
 * shorter (47 beside 407, 470 and 740). Every other order wants the biggest first.
 */
const lineOrder = (random: Random, index: number): Order => {
  const [x, y, z] = shuffle(random, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const of = (...digits: number[]) => Number(digits.join(''));
  const sets = [
    shuffle(random, [of(x, y, z), of(x, z, y), of(y, x, z), of(y, z, x), of(z, x, y), of(z, y, x)]),
    [of(z, x, y), of(z, y, x), of(z, x, 0), of(z, 0, x)],
    [of(x, y), of(x, 0, y), of(x, y, 0), of(y, x, 0)],
  ];
  const picked = sets[index === ROYAL ? 1 : index % 3].slice(0, SHELVES);
  const b = index % 2 === 0 && index !== ROYAL ? 1 : -1;
  const rank = [...picked].sort((p, q) => p - q);
  // Never already in line, whichever way round.
  let numbers = shuffle(random, picked);
  while (numbers.every((n, at) => n === rank[at] || n === rank[SHELVES - 1 - at]))
    numbers = shuffle(random, picked);
  return { kind: 'line', a: b > 0 ? rank[0] : rank[SHELVES - 1], b, numbers };
};

/**
 * A cart that comes back in a mess: ten or more in one pile (index 0 to 2) or in both, never
 * twenty. It holds 121 to 598.
 */
const messyCart = (random: Random, index: number): Order => {
  const full = index === ROYAL ? 3 : index < 3 ? 1 + (index % 2) : index === 3 ? 1 : 3;
  const gems = full & 1 ? randomInt(random, 11, 18) : randomInt(random, 1, 8);
  const bars = full & 2 ? randomInt(random, 10, 18) : randomInt(random, 1, 8);
  const piles: Piles = [gems, bars, randomInt(random, 1, 4), 0];
  return { kind: 'tidy', a: valueOf(piles), b: 0, piles };
};

/**
 * What is missing: 38 + ? = 63 and 63 − ? = 38, always over a ten. Two-digit numbers first,
 * then three-digit ones, and up to a round hundred on the royal order.
 */
const missingCart = (random: Random, index: number): Order => {
  const plus = index % 2 === 0;
  const big = index >= 2;
  const small = index === ROYAL ? 0 : undefined;
  const order = draw(
    random,
    () => {
      const a = big ? randomInt(random, 112, 689) : randomInt(random, 12, 69);
      const b = big ? randomInt(random, 15, index < 4 ? 89 : 289) : randomInt(random, 12, 69);
      return add(a, small === undefined ? b : 100 * Math.ceil((a + 20) / 100) - a);
    },
    (o) =>
      o.a + o.b <= (big ? 999 : 99) &&
      (index === ROYAL ? o.a % 10 > 0 && o.b > 20 : fusesFor(o.a, o.b)[0] === 0) &&
      fusesFor(o.a, o.b).length <= (index === ROYAL ? 2 : 1),
  );
  return plus
    ? { kind: 'missing', a: order.a, b: order.b }
    : { kind: 'missing', a: order.a + order.b, b: -order.b };
};

/**
 * A number riddle with one answer: the two tens it stands between and how many pieces make it
 * (between 340 and 350, ten pieces: 343), then the two hundreds with one more clue: no bars, no
 * gems, or as many bars as gems.
 */
const riddle = (random: Random, index: number): Order => {
  if (index < 4)
    return {
      kind: 'riddle',
      a:
        (index < 2 ? 10 * randomInt(random, 2, 9) : 10 * randomInt(random, 11, 98)) +
        randomInt(random, 1, 9),
      b: 10,
    };
  const hundreds = 100 * randomInt(random, 1, 9);
  const n = randomInt(random, 1, 9);
  const rest = index === ROYAL ? 11 * n : random() < 0.5 ? n : 10 * n;
  return { kind: 'riddle', a: hundreds + rest, b: 100 };
};

/**
 * A finished sum with one wrong digit, from the usual slips: the small 1 not counted, the taken
 * ten forgotten, or the ones taken away the wrong way round. About one in six is all right,
 * never the royal one.
 */
const checkSum = (random: Random, index: number): Order => {
  const plus = index % 2 === 0;
  const { a, b } = plus
    ? bigCarts(random, index === ROYAL ? '0,1' : PAPER_FUSES[index % 3])
    : paperSub(random, PAPER_CRACKS[index % 3]);
  const order: Order = { kind: 'check', a, b: plus ? b : -b };
  const right = target(order);
  if (index !== ROYAL && random() < 1 / 6) return { ...order, shown: right };
  const regroups = plus ? fusesFor(a, b) : cracksFor(a, b).map((place) => place - 1);
  // The column a ten went into (or came out of) is one short, or one too many.
  const slips = regroups.map((place) => right + (plus ? -1 : 1) * 10 ** (place + 1));
  // 452 − 128: "8 take away 2" makes 6, where 4 belongs.
  if (!plus && regroups.includes(0)) {
    const flipped = (b % 10) - (a % 10);
    slips.push(right - (right % 10) + flipped);
  }
  const wrong = slips.filter((n) => differs(n, right) === 1);
  return { ...order, shown: wrong.length ? pick(random, wrong) : nextTo(right) };
};

/** One ten off, with only the tens changed. */
const nextTo = (n: number) => (pilesOf(n)[1] ? n - 10 : n + 10);

/** In how many digits two numbers differ. */
const differs = (x: number, y: number) => {
  const other = pilesOf(y);
  return pilesOf(x).filter((digit, place) => digit !== other[place]).length;
};

/** A number to round, never already on a shelf. */
const roundOrder = (random: Random, to: 10 | 100, max: number): Order =>
  draw(
    random,
    () => ({ kind: 'round', a: randomInt(random, to === 10 ? 12 : 110, max), b: to }),
    (o) => o.a % to !== 0,
  );
/** A step of ten or a hundred up or down that stays in its pile (no fuse, no crack). */
const stepOrder = (random: Random, step: number): Order =>
  draw(
    random,
    () => ({ kind: 'step', a: randomInt(random, 111, 899), b: step }),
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
    ...card(1),
    places: 2,
    answer: 'choices',
    make: (random) =>
      draw(
        random,
        () => build(randomInt(random, 11, 99)),
        (o) => noZero(o.a),
      ),
  },
  {
    ...card(2),
    places: 3,
    answer: 'choices',
    make: (random) =>
      draw(
        random,
        () => build(randomInt(random, 111, 999)),
        (o) => noZero(o.a),
      ),
  },
  {
    ...card(3),
    places: 3,
    answer: 'choices',
    make: (random) =>
      draw(
        random,
        () => build(randomInt(random, 101, 990)),
        (o) => hasZero(o.a),
      ),
  },
  {
    ...card(4),
    places: 3,
    answer: 'choices',
    make: (random, index) => stepOrder(random, STEPS[index % STEPS.length]),
  },
  {
    ...card(16),
    places: 3,
    answer: 'choices',
    make: lineOrder,
  },
  {
    ...card(19),
    places: 3,
    answer: 'choices',
    make: riddle,
  },
  {
    ...card(5),
    places: 2,
    answer: 'choices',
    make: fuseOnes,
  },
  {
    ...card(6),
    places: 2,
    answer: 'pad',
    make: twoCarts,
  },
  {
    ...card(7),
    places: 3,
    answer: 'pad',
    // One fuse in the ones, one in the tens, or both; the royal order always fuses twice.
    make: (random, index) =>
      bigCarts(random, index === ROYAL ? '0,1' : ['0', '1', '0,1'][index % 3]),
  },
  {
    ...card(17),
    places: 3,
    answer: 'pad',
    make: messyCart,
  },
  {
    ...card(8),
    places: 2,
    answer: 'choices',
    make: crackBar,
  },
  {
    ...card(9),
    places: 2,
    answer: 'pad',
    make: payOrder,
  },
  {
    ...card(10),
    places: 3,
    answer: 'pad',
    // Through a zero every other order; the royal order always goes through a zero.
    make: (random, index) => crackBlock(random, index % 2 === 0),
  },
  {
    ...card(18),
    places: 3,
    answer: 'pad',
    make: missingCart,
  },
  {
    ...card(13),
    places: 4,
    answer: 'pad',
    make: thousand,
  },
  {
    ...card(14),
    places: 3,
    answer: 'paper',
    make: (random, index) => bigCarts(random, index === ROYAL ? '0,1' : PAPER_FUSES[index % 3]),
  },
  {
    ...card(15),
    places: 3,
    answer: 'paper',
    make: (random, index) => paperSub(random, index === ROYAL ? '2,1' : PAPER_CRACKS[index % 4]),
  },
  {
    ...card(20),
    places: 3,
    answer: 'choices',
    make: checkSum,
  },
  {
    ...card(11),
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
    ...card(12),
    places: 3,
    answer: 'pad',
    digits: true,
    strict: true,
    make: (random, index) => {
      switch (index) {
        case 0:
          return draw(
            random,
            () => build(randomInt(random, 101, 990)),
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

export function mineLevel(id: string | null | undefined): MineLevel | undefined {
  const match = /^mine-([1-9]\d*)$/.exec(id ?? '');
  return match ? mineLevels.find((level) => level.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function minePosition(level: MineLevel): number {
  return mineLevels.indexOf(level) + 1;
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

const sameOrder = (x: Order, y: Order) =>
  x.kind === y.kind && x.a === y.a && x.b === y.b && inLine(x).join() === inLine(y).join();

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
  const back: RoundOrder = { ...missed, ...fresh, comeback: true };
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
      (cracked[place] > 0 || (place < 3 && cracked[(place + 1) as Place] > 0));
    return {
      place,
      top: place < digitCount(order.a) ? top[place] : null,
      bottom: place < digitCount(order.b) ? bottom[place] : null,
      carry: order.kind === 'add' && place > 0 ? fused[(place - 1) as Place] : 0,
      rewritten: changed
        ? top[place] - cracked[place] + (place < 3 ? 10 * cracked[(place + 1) as Place] : 0)
        : null,
    };
  });
}

const digitCount = (n: number) => String(Math.max(0, n)).length;

// Checking moves

/** Where a built cart is wrong: the biggest pile that does not match, or null when it fits. */
export function wrongPile(cart: Piles, want: number): Place | null {
  const goal = pilesOf(want);
  for (const place of [3, 2, 1, 0] as const) if (cart[place] !== goal[place]) return place;
  return null;
}

/** A pile of ten or more below `before`: the child must fuse it before moving on. */
export function unfused(cart: Piles, before: number = PLACES.length): Place | null {
  return PLACES.find((place) => place < before && canFuse(cart, place)) ?? null;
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
    const dropped = valueOf(PLACES.map((place) => (a[place] + b[place]) % 10) as never);
    return { noRegroup: [dropped] };
  }
  if (order.kind === 'sub') {
    const flipped = valueOf(PLACES.map((place) => Math.abs(a[place] - b[place])) as never);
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
  const max = answer >= 1000 || order.a >= 1000 ? 1000 : answer >= 100 || order.a >= 100 ? 999 : 99;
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

/**
 * How long the lantern's oil lasts, as a share of the time a typical eight-year-old needs for
 * the order (`orderEffort`) plus a few seconds. Tuned with the child-model simulation in
 * `mine-pace.spec.ts`: on Normal about four children in five finish each kind of order with a
 * few seconds to spare, Relaxed lets nearly everyone finish and Fast is a real race.
 */
export const MINE_PACES = [
  { id: 'off', label: 'paceOff', share: 0, spare: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.8, spare: 4 },
  { id: 'normal', label: 'paceNormal', share: 1.25, spare: 3 },
  { id: 'fast', label: 'paceFast', share: 0.95, spare: 1 },
] as const;

export type MinePace = (typeof MINE_PACES)[number]['id'];

/**
 * A typical eight-year-old's seconds per move, from watching children play tap games: reading
 * the order, a tap, deciding what a pile needs, noticing a pile of ten (or a short pile) and
 * regrouping it, counting one pile of the cart, typing a digit and picking from choices.
 */
export const CHILD = {
  read: 4,
  tap: 0.9,
  think: 1.6,
  regroup: 3.2,
  count: 2.2,
  digit: 1,
  choose: 2.6,
} as const;

export type ChildSpeed = { readonly [K in keyof typeof CHILD]: number };

/** The moves an order takes when played right, by kind of move. */
export function orderMoves(order: Order, places: number, answer: MineLevel['answer']) {
  const moves = { read: 1, tap: 0, think: 0, regroup: 0, count: 0, digit: 0, choose: 0 };
  const result = target(order);
  const digits = String(result).length;
  if (answer === 'paper') {
    // Every column is worked out and its digit typed; every ten carried or cracked is noticed.
    moves.count += digits;
    moves.digit += digits;
    moves.regroup += (order.kind === 'add' ? fusesFor : cracksFor)(order.a, order.b).length;
    return moves;
  }
  const answerMoves = () => {
    moves.count += places;
    if (answer === 'pad') {
      moves.digit += digits;
      moves.tap += 1;
    } else moves.choose += 1;
  };
  switch (order.kind) {
    case 'build': {
      const piles = pilesOf(order.a);
      moves.think += places;
      moves.tap += piles.reduce((sum, count) => sum + count, 0) + 1;
      break;
    }
    case 'step':
      moves.think += 2;
      moves.tap += 2;
      break;
    case 'add':
      moves.tap += pilesOf(order.b).filter((count) => count > 0).length + 1;
      moves.regroup += fusesFor(order.a, order.b).length;
      answerMoves();
      break;
    case 'sub':
      moves.tap += pilesOf(order.b).filter((count) => count > 0).length;
      moves.regroup += cracksFor(order.a, order.b).length;
      answerMoves();
      break;
    case 'tidy': {
      let piles = startPiles(order);
      for (const place of PLACES)
        while (canFuse(piles, place)) {
          piles = fuse(piles, place);
          moves.regroup += 1;
        }
      moves.tap += 1;
      answerMoves();
      break;
    }
    case 'missing':
      // Working out every pile of the missing number takes as long as building it.
      moves.regroup += 1;
      moves.think += 2 * digits;
      moves.tap += pieces(pilesOf(result)) + 1;
      break;
    case 'riddle':
      moves.think += order.b === 10 ? 4 : 6;
      moves.tap += pieces(pilesOf(result)) + 1;
      break;
    case 'check':
      moves.count += digits;
      moves.regroup += 1;
      moves.think += 1;
      moves.tap += 1;
      break;
    case 'round':
      moves.think += 3;
      moves.tap += 1;
      break;
    case 'line':
      // Each number is found among those still on the shelves; the last one needs no thinking.
      moves.think += 2 * (SHELVES - 1);
      moves.tap += SHELVES;
      break;
  }
  return moves;
}

/** Seconds a child at `speed` needs for an order played right. */
export function orderEffort(
  order: Order,
  places: number,
  answer: MineLevel['answer'],
  speed: ChildSpeed = CHILD,
): number {
  const moves = orderMoves(order, places, answer);
  return (Object.keys(moves) as (keyof typeof moves)[]).reduce(
    (sum, move) => sum + moves[move] * speed[move],
    0,
  );
}

/** The lantern's seconds for an order at a pace: 0 with no lantern. */
export function oilSeconds(pace: MinePace, order: Order, level: MineLevel): number {
  const { share, spare } = MINE_PACES.find((item) => item.id === pace)!;
  if (!share) return 0;
  return Math.round(share * orderEffort(order, level.places, level.answer) + spare);
}

/** The lantern's usual seconds per order on a level, for the level card: a round's average. */
export function typicalOil(pace: MinePace, level: MineLevel): number {
  const orders = createRound(level, seeded(level.stage));
  const total = orders.reduce((sum, order) => sum + oilSeconds(pace, order, level), 0);
  return Math.round(total / orders.length);
}

export function parseMinePace(value: unknown): MinePace {
  return MINE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
