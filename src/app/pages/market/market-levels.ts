import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import {
  canPayExactly,
  Denomination,
  EURO,
  fewestCoins,
  fewestFromPurse,
  sortCoins,
  total,
  type Unit,
  type Writing,
} from './market-money';
import { pick, randomInt, type Random } from '../../core/random';
import { betterTurn, oneTurn, type Pack, packsTurn, pickPackGood } from './market-offers';
// Re-exported for branches opened before core/random existed; import from core/random instead.
export { seeded, type Random } from '../../core/random';

/**
 * The Fairy Market: the hero shops at Olli's little shop with a purse of coins. A level
 * is one money skill (pay exactly, enough?, what's left) practised over a round of purchases
 * that ends with a big buy worth double.
 *
 * Everything here is pure: the goods, the levels, the round generators, the checks, scoring
 * and stars. The page and the scenes only draw what it says.
 */

/**
 * What the child does on a turn, in order: add up a shopping list ("total"), pay with coins,
 * judge "enough?", type what's left.
 */
export type Step =
  | 'total'
  | 'pay'
  | 'enough'
  | 'left'
  | 'change'
  | 'give'
  | 'plan'
  | 'need'
  // Clever shopping, see `market-offers.ts`.
  | 'one'
  | 'better'
  | 'packs';
/** How the purse looks: every coin on show, or only a tag with its amount. */
export type Look = 'coins' | 'tag';
/** The skill a level is about; it also picks the level's tip card. */
export type MarketSkill =
  | 'coinByCoin'
  | 'notes'
  | 'enough'
  | 'left'
  | 'spree'
  | 'twoTreats'
  | 'list'
  | 'change10'
  | 'change20'
  | 'till'
  | 'party'
  | 'jar'
  | 'cents'
  | 'fullEuro'
  | 'comma'
  | 'bakery'
  | 'one'
  | 'better'
  | 'packs';

/** The animals who come to buy when the hero works the till. */
export const CUSTOMERS = ['fox', 'rabbit', 'hedgehog', 'squirrel'] as const;
export type Customer = (typeof CUSTOMERS)[number];

/**
 * The treats on Olli's shelves, each with the prices it may carry (whole euros). On cent levels
 * the small ones go on offer: see CENT_GOODS.
 */
export const GOODS = [
  { id: 'apple', from: 1, to: 3 },
  { id: 'cookie', from: 1, to: 3 },
  { id: 'flower', from: 1, to: 4 },
  { id: 'cupcake', from: 2, to: 5 },
  { id: 'ribbon', from: 2, to: 5 },
  { id: 'honey', from: 3, to: 7 },
  { id: 'ball', from: 4, to: 8 },
  { id: 'book', from: 5, to: 10 },
  { id: 'teddy', from: 6, to: 12 },
  { id: 'wand', from: 8, to: 15 },
  { id: 'kite', from: 10, to: 20 },
  { id: 'dragon', from: 12, to: 20 },
] as const;
/** What the small treats cost on the levels with cents, in cents: bakery prices. */
export const CENT_GOODS = [
  { id: 'cookie', from: 1, to: 250 },
  { id: 'apple', from: 1, to: 250 },
  { id: 'flower', from: 1, to: 350 },
  { id: 'ribbon', from: 1, to: 480 },
  { id: 'cupcake', from: 101, to: 480 },
  { id: 'honey', from: 250, to: 900 },
  { id: 'ball', from: 400, to: 1000 },
] as const;
export type GoodId = (typeof GOODS)[number]['id'];
export const GOOD_IDS: readonly GoodId[] = GOODS.map((good) => good.id);

/** One treat on a shopping list and its own price, in cents. */
export interface Item {
  readonly good: GoodId;
  readonly price: number;
}

export interface MarketTurn {
  /** The treat on the counter; on a shopping list, the first one. */
  readonly good: GoodId;
  /** In cents: what everything on the counter costs together. */
  readonly price: number;
  /** A shopping list of two or three treats, `good` first; absent for a single treat. */
  readonly items?: readonly Item[];
  /** The note handed over to pay, on change turns: by the hero, or by the customer at the till. */
  readonly paid?: readonly Denomination[];
  /** The coins in the till drawer the hero gives change from, when they work the till. */
  readonly till?: readonly Denomination[];
  /** Who is buying, when the hero works the till. */
  readonly customer?: Customer;
  /** Party plan: the treats the hero may add if they still fit the budget (the wants). */
  readonly offers?: readonly Item[];
  /** Clever shopping: the offers for `good`, which of them is the best, and how many it takes. */
  readonly packs?: readonly Pack[];
  readonly best?: number;
  readonly need?: number;
  /** Wish jar: the purse is the jar the hero saves in, and the treat is their big wish. */
  readonly jar?: boolean;
  /** Wish jar: the pocket money that goes into the jar after this day. */
  readonly pocket?: number;
  /** The coins and notes in the hero's purse before they buy. */
  readonly purse: readonly Denomination[];
  /** What the child does, in order. A turn whose purse is too small stops after "enough". */
  readonly steps: readonly Step[];
  readonly look: Look;
  /** How prices and the purse are written, where they have cents. */
  readonly write?: { readonly price: Writing; readonly purse: Writing };
  /** What the keypad types: euros, unless the answer is in cents. */
  readonly unit?: Unit;
  /** The purse was filled up fresh for this turn (the shopping spree's new pocket money). */
  readonly refill?: boolean;
}

export interface MarketStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly skill: MarketSkill;
  /** The worked example on the level card. */
  readonly example: string;
  /** Turns in a round, the big buy included. */
  readonly turns: number;
  /** Paying with the fewest coins earns a bonus. */
  readonly fewest?: boolean;
  /** Three stars are needed to master the level. */
  readonly strict?: boolean;
  /** A full round, big buy last. */
  readonly round: (random: Random) => MarketTurn[];
}

const euros = (n: number) => n * EURO;

/** A treat that may cost `price`, never the same as the one before it. */
export function pickGood(random: Random, price: number, previous?: GoodId): GoodId {
  const fits = GOODS.filter((good) => price >= euros(good.from) && price <= euros(good.to));
  const fresh = fits.filter((good) => good.id !== previous);
  return pick(random, fresh.length ? fresh : fits).id;
}

/** `amount` split into the given coins at random, so a purse is not always the tidiest one. */
function randomSplit(
  random: Random,
  amount: number,
  values: readonly Denomination[],
): Denomination[] {
  const coins: Denomination[] = [];
  let left = amount;
  while (left > 0) {
    const fits = values.filter((value) => value <= left);
    const coin = pick(random, fits);
    coins.push(coin);
    left -= coin;
  }
  return coins;
}

/** A small treat for a price with cents, never the same as the one before it. */
export function pickCentGood(random: Random, price: number, previous?: GoodId): GoodId {
  const fits = CENT_GOODS.filter((good) => price >= good.from && price <= good.to);
  const fresh = fits.filter((good) => good.id !== previous);
  return pick(random, fresh.length ? fresh : fits).id;
}

/** Level 1: pay with 1 € and 2 € coins, prices up to 10 €. */
function coinByCoinTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const price = euros(big ? randomInt(random, 9, 12) : randomInt(random, 2, 10));
  const pay = randomSplit(random, price, [200, 100]);
  // A coin or two to spare, so the child has to stop at the price.
  const spare = randomSplit(random, euros(randomInt(random, 1, 3)), [200, 100]);
  return {
    good: pickGood(random, price, previous),
    price,
    purse: sortCoins([...pay, ...spare]),
    steps: ['pay'],
    look: 'coins',
  };
}

/** A coin or note changed into the next smaller ones. */
const BREAK_UP: Record<200 | 500 | 1000, Denomination[]> = {
  200: [100, 100],
  500: [200, 200, 100],
  1000: [500, 200, 200, 100],
};

/** Level 2: notes join in. The purse holds the fewest-coins way and a longer one. */
function notesTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const price = euros(big ? randomInt(random, 16, 20) : randomInt(random, 6, 18));
  const tidy = fewestCoins(price, [1000, 500, 200, 100])!;
  // One big coin of the tidy way also comes as smaller ones, so both ways are in the purse.
  const bigCoins = tidy.filter((coin) => coin >= 200);
  const broken = bigCoins.length ? BREAK_UP[pick(random, bigCoins) as 200 | 500 | 1000] : [];
  const spare = randomSplit(random, euros(randomInt(random, 1, 3)), [200, 100]);
  const purse = sortCoins([...tidy, ...broken, ...spare]);
  return { good: pickGood(random, price, previous), price, purse, steps: ['pay'], look: 'coins' };
}

/** A purse of the given amount in tidy coins and notes up to 10 €. */
const tidyPurse = (amount: number) => sortCoins(fewestCoins(amount, [1000, 500, 200, 100])!);

/** Level 3: is there enough money? Half the time there isn't; sometimes it is just enough. */
function enoughTurn(random: Random, index: number, big: boolean, previous?: GoodId): MarketTurn {
  const purse = euros(big ? randomInt(random, 14, 20) : randomInt(random, 4, 16));
  const deltas = big ? [-1, 1] : [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  let price = purse + euros(pick(random, deltas));
  price = Math.max(euros(1), Math.min(euros(20), price));
  return {
    good: pickGood(random, price, previous),
    price,
    purse: tidyPurse(purse),
    steps: ['enough'],
    look: index < 3 && !big ? 'coins' : 'tag',
  };
}

/** Level 4: buy one treat and say what is left, purse up to 10 €. */
function leftTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const purse = euros(big ? 10 : randomInt(random, 5, 10));
  const price = euros(randomInt(random, 1, purse / EURO - 1));
  return {
    good: pickGood(random, price, previous),
    price,
    purse: tidyPurse(purse),
    steps: ['left'],
    look: 'coins',
  };
}

/**
 * Level 5: a shopping spree from 20 €. Each treat asks "enough?", and if so "what's left?";
 * the purse carries on until a treat costs too much, then new pocket money fills it up.
 * The big buy starts fresh with a big treat.
 */
function spreeRound(random: Random, turns: number): MarketTurn[] {
  const round: MarketTurn[] = [];
  let purse = euros(20);
  let refill = true;
  let short = 0;
  for (let index = 0; index < turns - 1; index++) {
    const forceShort = !short && index === turns - 2;
    const tryShort = forceShort || (purse <= euros(9) && random() < 0.35);
    const price =
      tryShort && purse < euros(17)
        ? purse + euros(randomInt(random, 1, 3))
        : euros(randomInt(random, 2, Math.min(9, purse / EURO)));
    const enough = price <= purse;
    round.push({
      good: pickGood(random, price, round.at(-1)?.good),
      price,
      purse: tidyPurse(purse),
      steps: enough ? ['enough', 'left'] : ['enough'],
      look: 'tag',
      refill,
    });
    refill = !enough || purse - price < euros(2);
    purse = refill ? euros(20) : purse - price;
    if (!enough) short++;
  }
  const price = euros(randomInt(random, 11, 19));
  round.push({
    good: pickGood(random, price, round.at(-1)?.good),
    price,
    purse: tidyPurse(euros(20)),
    steps: ['enough', 'left'],
    look: 'tag',
    refill: true,
  });
  return round;
}

/** Different treats for each price on a list, none the same as the last turn's first one. */
function listItems(random: Random, prices: readonly number[], previous?: GoodId): Item[] {
  const items: Item[] = [];
  for (const price of prices) {
    const fits = GOODS.filter((good) => price >= euros(good.from) && price <= euros(good.to));
    const unused = fits.filter((good) => !items.some((item) => item.good === good.id));
    const fresh = unused.filter((good) => good.id !== previous);
    const choice = fresh.length ? fresh : unused.length ? unused : fits;
    items.push({ good: pick(random, choice).id, price });
  }
  return items;
}

/** Level 6: two treats. Add the prices, then pay the total with coins and notes. */
function twoTreatsTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  let a = 0;
  let b = 0;
  do {
    a = big ? randomInt(random, 5, 12) : randomInt(random, 1, 9);
    b = big ? randomInt(random, 4, 10) : randomInt(random, 1, 9);
  } while (big ? a + b < 14 || a + b > 20 : a + b < 5 || a + b > 18);
  const items = listItems(random, [euros(a), euros(b)], previous);
  const price = euros(a + b);
  const tidy = fewestCoins(price, [1000, 500, 200, 100])!;
  const spare = randomSplit(random, euros(randomInt(random, 1, 3)), [200, 100]);
  return {
    good: items[0].good,
    price,
    items,
    purse: sortCoins([...tidy, ...spare]),
    steps: ['total', 'pay'],
    look: 'coins',
  };
}

/** Level 7: a list of three treats from a 20 € purse. Add them up, then say what is left. */
function listTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  let prices: number[] = [];
  do {
    prices = [0, 1, 2].map(() => (big ? randomInt(random, 3, 9) : randomInt(random, 1, 7)));
  } while (
    big
      ? prices.reduce((a, b) => a + b) < 15 || prices.reduce((a, b) => a + b) > 19
      : prices.reduce((a, b) => a + b) > 16
  );
  const items = listItems(random, prices.map(euros), previous);
  return {
    good: items[0].good,
    price: euros(prices.reduce((a, b) => a + b)),
    items,
    purse: tidyPurse(euros(20)),
    steps: ['total', 'left'],
    look: 'tag',
  };
}

/** Level 8: the hero pays with a 10 € note. How much change comes back? */
function change10Turn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const price = euros(big ? randomInt(random, 1, 3) : randomInt(random, 2, 9));
  return {
    good: pickGood(random, price, previous),
    price,
    paid: [1000],
    purse: [1000],
    steps: ['change'],
    look: 'tag',
  };
}

/** Level 9: change from 20 €, mostly from prices that make the count cross 10. */
function change20Turn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const teens = [11, 12, 13, 14, 15, 16, 17, 18, 19];
  const price = euros(
    big ? randomInt(random, 3, 7) : random() < 0.6 ? pick(random, teens) : randomInt(random, 3, 9),
  );
  return {
    good: pickGood(random, price, previous),
    price,
    paid: [2000],
    purse: [2000],
    steps: ['change'],
    look: 'tag',
  };
}

/** The till drawer: enough of every coin and note to give any change under 20 €. */
const TILL: readonly Denomination[] = [1000, 500, 200, 200, 100, 100, 100];

/** Level 10: the hero works the till. A customer pays with a note; the hero counts out the change. */
function tillTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const price = euros(big ? randomInt(random, 2, 8) : randomInt(random, 1, 18));
  const note: Denomination = big ? 2000 : price < 500 ? 500 : price < 1000 ? 1000 : 2000;
  return {
    good: pickGood(random, price, previous),
    price,
    paid: [note],
    till: TILL,
    customer: pick(random, CUSTOMERS),
    purse: [],
    steps: ['give'],
    look: 'coins',
  };
}

/**
 * Level 11: a party on a 10 € budget. The cupcake for the party is on the list (a need);
 * The hero may add up to two wants that still fit, then says what is left. Any plan within the
 * budget is right.
 */
function partyTurn(random: Random, big: boolean, previous?: GoodId): MarketTurn {
  const budget = euros(big ? 15 : 10);
  const need: Item = { good: 'cupcake', price: euros(randomInt(random, 2, 4)) };
  const wantGoods = GOODS.filter(
    (good) => good.id !== 'cupcake' && good.id !== previous && good.from <= 6,
  );
  const offers: Item[] = [];
  while (offers.length < 3) {
    const good = pick(random, wantGoods);
    if (offers.some((item) => item.good === good.id)) continue;
    offers.push({
      good: good.id,
      price: euros(randomInt(random, good.from, Math.min(good.to, 6))),
    });
  }
  return {
    good: need.good,
    price: need.price,
    items: [need],
    offers,
    purse: tidyPurse(budget),
    steps: ['plan', 'left'],
    look: 'tag',
  };
}

/**
 * Level 12: the wish jar. The hero saves their pocket money for a big wish. Every day asks how much
 * more she needs; on the last day the jar is full enough and she buys it.
 */
function jarRound(random: Random, turns: number): MarketTurn[] {
  const pocket = euros(pick(random, [2, 3]));
  const wish = pocket === euros(2) ? pick(random, ['wand', 'kite'] as const) : 'kite';
  const goal = pocket * turns - euros(randomInt(random, 0, 1));
  const coins = (amount: number) =>
    sortCoins(Array.from({ length: amount / pocket }, () => fewestCoins(pocket)!).flat());
  return Array.from({ length: turns }, (_, day) => {
    const saved = pocket * (day + 1);
    const last = day === turns - 1;
    return {
      good: wish,
      price: goal,
      purse: coins(saved),
      steps: last ? ['enough'] : ['need'],
      look: 'coins',
      jar: true,
      pocket,
    } satisfies MarketTurn;
  });
}

const APART = { price: 'apart', purse: 'apart' } as const;
const COMMA = { price: 'comma', purse: 'comma' } as const;

/**
 * Level 13: the small coins. Prices below one euro, first in tens, then with fives, then with
 * any cents.
 */
function centsTurn(random: Random, index: number, big: boolean, previous?: GoodId): MarketTurn {
  const price = big
    ? 10 * randomInt(random, 7, 9) + randomInt(random, 6, 9)
    : index < 2
      ? 10 * randomInt(random, 3, 9)
      : index < 4
        ? 10 * randomInt(random, 2, 9) + 5
        : 10 * randomInt(random, 2, 8) + pick(random, [1, 2, 3, 4, 6, 7, 8]);
  const pay = fewestCoins(price, CENTS)!;
  // Other coins too, so the child picks: one of each kind that is not needed, and a pair.
  const spare = CENTS.filter((coin) => !pay.includes(coin) && (index >= 2 || coin >= 10));
  const again = pick(random, index < 2 ? [20, 10] : [20, 10, 5]) as Denomination;
  return {
    good: pickCentGood(random, price, previous),
    price,
    purse: sortCoins([...pay, ...spare, again]),
    steps: ['pay'],
    look: 'coins',
    write: APART,
  };
}
const CENTS: readonly Denomination[] = [50, 20, 10, 5, 2, 1];

/** Level 14: the hero pays with a euro. How many cents come back? "45 c + □ c = 1 €". */
function fullEuroTurn(random: Random, index: number, big: boolean, previous?: GoodId): MarketTurn {
  const price = big
    ? 10 * randomInt(random, 2, 8) + pick(random, [1, 2, 3, 4, 6, 7, 8, 9])
    : index < 2
      ? 10 * randomInt(random, 1, 9)
      : 10 * randomInt(random, 1, 9) + 5;
  return {
    good: pickCentGood(random, price, previous),
    price,
    paid: [100],
    purse: [100],
    steps: ['change'],
    look: 'tag',
    write: APART,
    unit: 'cent',
  };
}

/**
 * Level 15: reading the comma. The tag says 1,40 €, the purse holds 1 € 4 c: enough? Most
 * turns swap the tens of cents with the single cents, the slip the school book warns about
 * (page 118); the others are the same amount written both ways, or a little more or less.
 */
function commaTurn(random: Random, index: number, big: boolean, previous?: GoodId): MarketTurn {
  const whole = euros(big ? randomInt(random, 3, 4) : randomInt(random, 1, 2));
  const digit = randomInt(random, 2, 9);
  const few = whole + digit;
  const many = whole + 10 * digit;
  // Two swaps, then a mix; which side holds more is up to chance.
  const kind = big || index < 2 ? 'swap' : pick(random, ['swap', 'swap', 'same', 'near'] as const);
  let price: number;
  let purse: number;
  if (kind === 'same') price = purse = random() < 0.5 ? few : many;
  else if (kind === 'swap') [price, purse] = random() < 0.5 ? [few, many] : [many, few];
  else {
    price = many;
    purse = many + pick(random, [-10, 10]);
  }
  return {
    good: pickCentGood(random, price, previous),
    price,
    purse: sortCoins(fewestCoins(purse)!),
    steps: ['enough'],
    // First the coins themselves, then only the tag: "1 € 4 c".
    look: index < 4 && !big ? 'coins' : 'tag',
    write: { price: 'comma', purse: 'apart' },
  };
}

/** Level 16: at the baker's shelf. Pay prices such as 2,70 € with euros and cents. */
function bakeryTurn(random: Random, index: number, big: boolean, previous?: GoodId): MarketTurn {
  const price = big
    ? euros(randomInt(random, 5, 7)) + pick(random, [35, 45, 65, 85, 95])
    : euros(randomInt(random, 1, index < 2 ? 2 : 4)) +
      (index < 3 ? 10 * randomInt(random, 1, 9) : 5 + 10 * randomInt(random, 0, 9));
  const tidy = fewestCoins(price)!;
  // One coin of the tidy way also comes as smaller ones, so both ways are in the purse.
  const broken =
    CENT_BREAK_UP[
      pick(
        random,
        tidy.filter((coin) => coin in CENT_BREAK_UP),
      )
    ]!;
  return {
    good: pickCentGood(random, price, previous),
    price,
    purse: sortCoins([...tidy, ...broken, pick(random, [100, 20, 10] as const)]),
    steps: ['pay'],
    look: 'coins',
    write: COMMA,
  };
}
const CENT_BREAK_UP: Partial<Record<Denomination, readonly Denomination[]>> = {
  500: [200, 200, 100],
  200: [100, 50, 50],
  100: [50, 50],
  50: [20, 20, 10],
  20: [10, 10],
  10: [5, 5],
};

function eachTurn(
  turns: number,
  make: (index: number, big: boolean, previous?: GoodId) => MarketTurn,
) {
  const round: MarketTurn[] = [];
  for (let index = 0; index < turns; index++)
    round.push(make(index, index === turns - 1, round.at(-1)?.good));
  return round;
}

export const marketStages: readonly MarketStage[] = [
  {
    stage: 1,
    group: 'marketCoins',
    skill: 'coinByCoin',
    example: '2 € + 2 € + 1 €',
    turns: 7,
    round: (random) => eachTurn(7, (_, big, previous) => coinByCoinTurn(random, big, previous)),
  },
  {
    stage: 2,
    group: 'marketCoins',
    skill: 'notes',
    example: '10 € + 5 € + 2 €',
    turns: 7,
    fewest: true,
    round: (random) => eachTurn(7, (_, big, previous) => notesTurn(random, big, previous)),
  },
  {
    stage: 3,
    group: 'marketEnough',
    skill: 'enough',
    example: '9 € · 7 € ✓',
    turns: 8,
    round: (random) =>
      eachTurn(8, (index, big, previous) => enoughTurn(random, index, big, previous)),
  },
  {
    stage: 4,
    group: 'marketLeft',
    skill: 'left',
    example: '10 € − 6 €',
    turns: 7,
    round: (random) => eachTurn(7, (_, big, previous) => leftTurn(random, big, previous)),
  },
  {
    stage: 5,
    group: 'marketLeft',
    skill: 'spree',
    example: '20 € − 7 € − 5 €',
    turns: 7,
    strict: true,
    round: (random) => spreeRound(random, 7),
  },
  {
    stage: 6,
    group: 'marketAdding',
    skill: 'twoTreats',
    example: '4 € + 7 €',
    turns: 7,
    round: (random) => eachTurn(7, (_, big, previous) => twoTreatsTurn(random, big, previous)),
  },
  {
    stage: 7,
    group: 'marketAdding',
    skill: 'list',
    example: '3 € + 5 € + 2 €',
    turns: 6,
    round: (random) => eachTurn(6, (_, big, previous) => listTurn(random, big, previous)),
  },
  {
    stage: 8,
    group: 'marketChange',
    skill: 'change10',
    example: '10 € − 7 €',
    turns: 7,
    round: (random) => eachTurn(7, (_, big, previous) => change10Turn(random, big, previous)),
  },
  {
    stage: 9,
    group: 'marketChange',
    skill: 'change20',
    example: '20 € − 13 €',
    turns: 7,
    round: (random) => eachTurn(7, (_, big, previous) => change20Turn(random, big, previous)),
  },
  {
    stage: 10,
    group: 'marketChange',
    skill: 'till',
    example: '7 € → 10 €',
    turns: 7,
    fewest: true,
    strict: true,
    round: (random) => eachTurn(7, (_, big, previous) => tillTurn(random, big, previous)),
  },
  {
    stage: 11,
    group: 'marketPlan',
    skill: 'party',
    example: '10 € − 3 € − 4 €',
    turns: 6,
    round: (random) => eachTurn(6, (_, big, previous) => partyTurn(random, big, previous)),
  },
  {
    stage: 12,
    group: 'marketPlan',
    skill: 'jar',
    example: '15 € − 9 €',
    turns: 6,
    round: (random) => jarRound(random, 6),
  },
  {
    stage: 13,
    group: 'marketCents',
    skill: 'cents',
    example: '50 c + 20 c + 5 c',
    turns: 7,
    fewest: true,
    round: (random) =>
      eachTurn(7, (index, big, previous) => centsTurn(random, index, big, previous)),
  },
  {
    stage: 14,
    group: 'marketCents',
    skill: 'fullEuro',
    example: '1 € − 40 c',
    turns: 7,
    round: (random) =>
      eachTurn(7, (index, big, previous) => fullEuroTurn(random, index, big, previous)),
  },
  {
    stage: 15,
    group: 'marketCents',
    skill: 'comma',
    example: '1 € 40 c',
    turns: 8,
    round: (random) =>
      eachTurn(8, (index, big, previous) => commaTurn(random, index, big, previous)),
  },
  {
    stage: 16,
    group: 'marketCents',
    skill: 'bakery',
    example: '2 € 70 c',
    turns: 7,
    fewest: true,
    strict: true,
    round: (random) =>
      eachTurn(7, (index, big, previous) => bakeryTurn(random, index, big, previous)),
  },
  {
    stage: 17,
    group: 'marketOffers',
    skill: 'one',
    example: '3 → 6 €',
    turns: 7,
    round: (random) => eachTurn(7, (index, big, previous) => oneTurn(random, index, big, previous)),
  },
  {
    stage: 18,
    group: 'marketOffers',
    skill: 'better',
    example: '4 → 8 € · 5 → 15 €',
    turns: 7,
    round: (random) =>
      eachTurn(7, (index, big, previous) => betterTurn(random, index, big, previous)),
  },
  {
    stage: 19,
    group: 'marketOffers',
    skill: 'packs',
    example: '3 + 1 + 1',
    turns: 6,
    strict: true,
    round: (random) =>
      eachTurn(6, (index, big, previous) => packsTurn(random, index, big, previous)),
  },
];

export const TOTAL_STAGES = marketStages.length;

export const marketLevels: readonly Level[] = marketStages.map((stage) => ({
  id: `market-${stage.stage}`,
  example: stage.example,
  title: `market${stage.stage}` as MessageKey,
  description: `market${stage.stage}Help` as MessageKey,
  skills: ['money', stage.skill],
  format: 'market',
  group: stage.group,
}));

export function marketStage(id: string | null | undefined): MarketStage | undefined {
  const match = /^market-([1-9]\d*)$/.exec(id ?? '');
  return match ? marketStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function marketPosition(stage: MarketStage): number {
  return marketStages.indexOf(stage) + 1;
}

/** How much is in the purse. */
export const purseTotal = (turn: MarketTurn) => total(turn.purse);
/** Whether the purse covers the price. Just enough is enough. */
export const affordable = (turn: MarketTurn) => turn.price <= purseTotal(turn);
/** What is left after buying. */
export const leftAfter = (turn: MarketTurn) => purseTotal(turn) - turn.price;

export type PayResult = 'ok' | 'short' | 'over';
/** Coins on the tray against the price: short, over, or exactly right. */
export function checkPay(tray: readonly Denomination[], price: number): PayResult {
  const paid = total(tray);
  return paid === price ? 'ok' : paid < price ? 'short' : 'over';
}

/** The tray pays with as few coins as the purse allows. */
export function isFewest(turn: MarketTurn, tray: readonly Denomination[]): boolean {
  const fewest = fewestFromPurse(turn.purse, turn.price);
  return fewest !== null && tray.length === fewest;
}

export type TotalResult = 'ok' | 'oneOnly' | 'missing' | 'off';
/**
 * A typed total for a shopping list. Typing one treat's price, or forgetting one treat on a
 * longer list, get their own help.
 */
export function checkTotal(turn: MarketTurn, typed: number): TotalResult {
  const cents = typed * EURO;
  if (cents === turn.price) return 'ok';
  const items = turn.items ?? [];
  if (items.some((item) => item.price === cents)) return 'oneOnly';
  if (items.length > 2 && items.some((item) => turn.price - item.price === cents)) return 'missing';
  return 'off';
}

/** The change due on a turn paid with a note. */
export const changeDue = (turn: MarketTurn) => total(turn.paid ?? []) - turn.price;

export type ChangeResult = 'ok' | 'added' | 'price' | 'paid' | 'off';
/** A typed change. Adding instead, typing the price or typing the note get their own help. */
export function checkChange(turn: MarketTurn, typed: number): ChangeResult {
  const cents = typed * (turn.unit === 'cent' ? 1 : EURO);
  const paid = total(turn.paid ?? []);
  if (cents === paid - turn.price) return 'ok';
  if (cents === paid + turn.price) return 'added';
  if (cents === turn.price) return 'price';
  if (cents === paid) return 'paid';
  return 'off';
}

/** The change counted out at the till: the fewest coins the drawer allows earn the bonus. */
export function isFewestChange(turn: MarketTurn, tray: readonly Denomination[]): boolean {
  const fewest = fewestFromPurse(turn.till ?? [], changeDue(turn));
  return fewest !== null && tray.length === fewest;
}

export type PlanResult = 'ok' | 'overBudget' | 'tooMany';
/** A party plan: the need plus the chosen wants must fit the budget, two wants at most. */
export function checkPlan(turn: MarketTurn, chosen: readonly number[]): PlanResult {
  if (chosen.length > 2) return 'tooMany';
  const cost = turn.price + chosen.reduce((sum, index) => sum + turn.offers![index].price, 0);
  return cost <= purseTotal(turn) ? 'ok' : 'overBudget';
}

/** The turn once the plan is made: the chosen wants join the list and the price. */
export function withPlan(turn: MarketTurn, chosen: readonly number[]): MarketTurn {
  const wants = chosen.map((index) => turn.offers![index]);
  return {
    ...turn,
    items: [...(turn.items ?? []), ...wants],
    price: turn.price + wants.reduce((sum, item) => sum + item.price, 0),
  };
}

export type NeedResult = 'ok' | 'jarOnly' | 'goalOnly' | 'off';
/** How much more the wish needs: the jar alone and the whole price get their own help. */
export function checkNeed(turn: MarketTurn, typed: number): NeedResult {
  const cents = typed * EURO;
  if (cents === turn.price - purseTotal(turn)) return 'ok';
  if (cents === purseTotal(turn)) return 'jarOnly';
  if (cents === turn.price) return 'goalOnly';
  return 'off';
}

export type LeftResult = 'ok' | 'added' | 'price' | 'purse' | 'off';
/**
 * A typed "what's left" answer. The common slips get their own help: adding the price on,
 * typing the price, or typing the whole purse.
 */
export function checkLeft(turn: MarketTurn, typed: number): LeftResult {
  const purse = purseTotal(turn);
  if (typed * EURO === purse - turn.price) return 'ok';
  if (typed * EURO === purse + turn.price) return 'added';
  if (typed * EURO === turn.price) return 'price';
  if (typed * EURO === purse) return 'purse';
  return 'off';
}

/** Every turn can be done: an exact pay is possible, a "what's left" is never negative. */
export function isPlayable(turn: MarketTurn): boolean {
  if (turn.packs) return turn.price > 0;
  if (turn.steps.includes('plan')) return checkPlan(turn, []) === 'ok';
  if (turn.steps.includes('need')) return turn.price > purseTotal(turn);
  if (turn.steps.includes('change') && changeDue(turn) <= 0) return false;
  if (turn.steps.includes('give'))
    return changeDue(turn) > 0 && canPayExactly(turn.till ?? [], changeDue(turn));
  if (turn.steps.includes('pay') && !canPayExactly(turn.purse, turn.price)) return false;
  if (turn.steps.includes('left') && !affordable(turn)) return false;
  if (!turn.steps.includes('enough') && !affordable(turn)) return false;
  return true;
}

/**
 * A missed turn comes back two turns later (never as the big buy), with a different treat,
 * so the same numbers get a second go. The shopping spree carries its purse from turn to
 * turn, so it keeps its order.
 */
export function replayMissed(
  stage: MarketStage,
  round: readonly MarketTurn[],
  index: number,
  random: Random,
): MarketTurn[] {
  const target = index + 2;
  if (stage.skill === 'spree' || stage.skill === 'jar' || target >= round.length - 1)
    return [...round];
  const missed = round[index];
  const copy = [...round];
  // A shopping list comes back as it was; a single treat comes back as another treat.
  copy[target] = missed.items
    ? missed
    : missed.packs
      ? { ...missed, good: pickPackGood(random, round[target - 1]?.good) }
      : {
          ...missed,
          good: (missed.write ? pickCentGood : pickGood)(
            random,
            missed.price,
            round[target - 1]?.good,
          ),
        };
  return copy;
}

/** First-try answers in a row that light Lucky Shopper: double points until a slip. */
export const GOLDEN_STREAK = 3;

export const POINTS = { buy: 10, firstTry: 10, fewest: 5, sunset: 5 } as const;

export interface TurnScore {
  readonly firstTry: boolean;
  readonly fewest: boolean;
  readonly golden: boolean;
  readonly big: boolean;
  /** Bought before the sun went down (only with a timer). */
  readonly sunset: boolean;
}

export function turnPoints(score: TurnScore): number {
  const base =
    POINTS.buy + (score.firstTry ? POINTS.firstTry : 0) + (score.fewest ? POINTS.fewest : 0);
  const doubled = base * (score.golden ? 2 : 1) * (score.big ? 2 : 1);
  return doubled + (score.sunset ? POINTS.sunset : 0);
}

/** Round stars from first-try turns: three quarters earn three, half earn two. */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  const share = firstTries / turns;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export function isMastered(stage: MarketStage, stars: number) {
  return stars >= (stage.strict ? 3 : 2);
}

/** How fast the sun goes down: seconds per turn; the whole round's daylight is the sum. */
export const MARKET_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 35 },
  { id: 'normal', label: 'paceNormal', seconds: 22 },
  { id: 'fast', label: 'paceFast', seconds: 14 },
] as const;
export type MarketPace = (typeof MARKET_PACES)[number]['id'];

/** Daylight for a whole round, in seconds; the spree's two questions a turn and filling a list get more. */
export function daylightSeconds(pace: MarketPace, stage: MarketStage): number {
  const base = MARKET_PACES.find((item) => item.id === pace)!.seconds;
  return Math.round(
    base * stage.turns * (stage.skill === 'spree' || stage.skill === 'packs' ? 1.5 : 1),
  );
}

export function parseMarketPace(value: unknown): MarketPace {
  return MARKET_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
