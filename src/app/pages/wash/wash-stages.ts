import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { type Random, randomInt, shuffle } from '../../core/random';
import { washLevels } from './wash-levels';
import {
  easiestWay,
  type Hue,
  HUES,
  inOrder,
  isRow,
  isSet,
  kindOf,
  LEAST,
  type Line,
  MOST,
  type Ropes,
  type Sock,
} from './wash-lines';

/** One wash: what hangs already, and what is in the basket. */
export interface WashRules {
  /** From one number of a row to the next. */
  readonly step: number;
  readonly from: number;
  readonly to: number;
  readonly hues: number;
  readonly kinds: 'rows' | 'sets' | 'both';
  /** How many lines there will be in the end, and how many hang already. */
  readonly lines: number;
  readonly hung: number;
  readonly basket: readonly [least: number, most: number];
  /** How many socks that hang already have to come down. */
  readonly lift: readonly [least: number, most: number];
  /** Some numbers are shown as dots (up to 9), or as sums (2 to 18). */
  readonly faces?: 'dots' | 'sums';
  /** One magic sock: in the basket, or on a line already. */
  readonly wild?: 'basket' | 'line';
  /** So many of the socks that hang are frozen to their line. */
  readonly ice?: number;
  /** One step for every line; the spare line gets one of them, too. Then nothing is rehung. */
  readonly steps?: readonly number[];
  /** Every line has as many pegs as socks in the end, and there is no spare line. */
  readonly pegs?: boolean;
}
export interface WashStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  /** The washes of a round, easy ones first. */
  readonly washes: readonly WashRules[];
}
export interface Wash extends Ropes {
  readonly lines: readonly Line[];
  readonly basket: readonly Sock[];
  /** So many socks have to come down at least. */
  readonly lift: number;
}

const wash = (rules: Partial<WashRules>): WashRules => ({
  step: 1,
  from: 1,
  to: 10,
  hues: 4,
  kinds: 'both',
  lines: 3,
  hung: 2,
  basket: [3, 5],
  lift: [0, 0],
  ...rules,
});
const WASHES: readonly (readonly WashRules[])[] = [
  // Rows.
  [
    wash({ kinds: 'rows', hues: 2, lines: 1, hung: 1, basket: [1, 2] }),
    wash({ kinds: 'rows', hues: 2, lines: 2, hung: 1, basket: [3, 4] }),
    wash({ kinds: 'rows', hues: 2, lines: 2, hung: 2, basket: [3, 4] }),
  ],
  [
    wash({ kinds: 'rows', lines: 2, hung: 1, basket: [4, 5] }),
    wash({ kinds: 'rows', lines: 3, hung: 2, basket: [4, 6] }),
    wash({ kinds: 'rows', lines: 3, hung: 1, basket: [6, 8] }),
  ],
  [
    wash({ kinds: 'rows', from: 8, to: 20, lines: 2, hung: 1, basket: [4, 6] }),
    wash({ kinds: 'rows', from: 8, to: 20, hung: 1, basket: [6, 8] }),
    wash({ kinds: 'rows', from: 8, to: 20, hung: 2, basket: [6, 8] }),
  ],
  // Sets, and both.
  [
    wash({ kinds: 'sets', lines: 2, hung: 1, basket: [3, 4] }),
    wash({ kinds: 'sets', lines: 3, hung: 1, basket: [6, 7] }),
    wash({ kinds: 'sets', lines: 4, hung: 2, basket: [6, 8] }),
  ],
  [
    wash({ hung: 1, basket: [5, 6] }),
    wash({ hung: 1, basket: [6, 8] }),
    wash({ lines: 4, hung: 2, basket: [7, 9] }),
  ],
  // Somebody has to come down.
  [
    wash({ hung: 2, basket: [2, 3], lift: [1, 1] }),
    wash({ hung: 2, basket: [2, 4], lift: [1, 1] }),
    wash({ hung: 3, lines: 4, basket: [3, 5], lift: [1, 2] }),
  ],
  [
    wash({ kinds: 'rows', hung: 1, lines: 2, basket: [1, 2], lift: [1, 2] }),
    wash({ kinds: 'rows', hues: 3, hung: 2, basket: [2, 4], lift: [2, 3] }),
    wash({ hung: 3, lines: 4, basket: [2, 4], lift: [2, 3] }),
  ],
  [
    wash({ to: 20, from: 8, hung: 3, lines: 4, basket: [2, 4], lift: [2, 3] }),
    wash({ to: 20, from: 8, hung: 3, lines: 4, basket: [2, 4], lift: [2, 4] }),
    wash({ to: 20, from: 8, hung: 3, lines: 4, basket: [3, 5], lift: [3, 5] }),
  ],
  // Rows in steps.
  [
    wash({ step: 2, from: 2, to: 20, kinds: 'rows', lines: 2, hung: 1, basket: [4, 5] }),
    wash({ step: 2, from: 2, to: 20, hung: 1, basket: [6, 8] }),
    wash({ step: 2, from: 1, to: 19, hung: 2, basket: [2, 4], lift: [1, 2] }),
  ],
  [
    wash({ step: 10, from: 10, to: 100, hung: 1, basket: [5, 7] }),
    wash({ step: 5, from: 5, to: 50, hung: 1, basket: [6, 8] }),
    wash({ step: 5, from: 5, to: 60, hung: 2, basket: [2, 4], lift: [1, 2] }),
  ],
  [
    wash({ step: 3, from: 3, to: 30, hung: 1, basket: [5, 7] }),
    wash({ step: 4, from: 4, to: 40, hung: 1, basket: [6, 8] }),
    wash({ step: 6, from: 6, to: 60, hung: 2, basket: [2, 4], lift: [1, 2] }),
  ],
  // The big wash.
  [
    wash({ to: 12, lines: 4, hung: 3, basket: [3, 5], lift: [3, 4] }),
    wash({ to: 12, lines: 4, hung: 3, basket: [3, 5], lift: [3, 5] }),
  ],
  [
    wash({ to: 15, lines: 5, hung: 4, basket: [3, 5], lift: [4, 6] }),
    wash({ to: 15, lines: 5, hung: 4, basket: [4, 6], lift: [4, 6] }),
  ],
  [
    wash({ step: 7, from: 7, to: 70, lines: 4, hung: 3, basket: [3, 5], lift: [3, 5] }),
    wash({ to: 15, lines: 5, hung: 4, basket: [4, 6], lift: [5, 8] }),
  ],
  // Dots and numbers.
  [
    wash({ kinds: 'rows', to: 6, hues: 2, lines: 1, hung: 0, basket: [4, 5], faces: 'dots' }),
    wash({ kinds: 'rows', to: 9, hues: 2, lines: 2, hung: 1, basket: [4, 5], faces: 'dots' }),
    wash({ kinds: 'rows', to: 9, hues: 3, lines: 3, hung: 1, basket: [6, 8], faces: 'dots' }),
  ],
  // Sums.
  [
    wash({ kinds: 'sets', from: 4, lines: 2, hung: 1, basket: [3, 4], faces: 'sums' }),
    wash({ kinds: 'sets', from: 5, to: 12, hung: 1, basket: [6, 7], faces: 'sums' }),
    wash({ from: 6, to: 16, hung: 1, basket: [6, 8], faces: 'sums' }),
  ],
  // The magic sock.
  [
    wash({ kinds: 'rows', lines: 2, hung: 1, basket: [3, 5], wild: 'basket' }),
    wash({ hung: 1, basket: [6, 8], wild: 'basket' }),
    wash({ hung: 2, basket: [2, 4], lift: [1, 2], wild: 'line' }),
  ],
  // Frozen socks, past the tens.
  [
    wash({ from: 26, to: 34, hung: 2, basket: [2, 4], lift: [1, 2], ice: 1 }),
    wash({ from: 36, to: 45, hung: 2, basket: [2, 4], lift: [2, 3], ice: 2 }),
    wash({ from: 56, to: 65, hung: 3, lines: 4, basket: [2, 4], lift: [2, 4], ice: 3 }),
  ],
  // Every line has a board of its own.
  [
    wash({ kinds: 'rows', to: 12, hues: 1, lines: 2, hung: 1, basket: [3, 5], steps: [1, 2] }),
    wash({ kinds: 'rows', to: 50, hues: 2, hung: 1, basket: [6, 8], steps: [2, 5, 10] }),
    wash({ to: 40, hues: 3, lines: 4, hung: 2, basket: [7, 9], steps: [1, 3, 4, 10] }),
  ],
  // The pegs are counted.
  [
    wash({ lines: 4, hung: 1, basket: [8, 10], pegs: true }),
    wash({ hung: 2, basket: [3, 5], lift: [2, 3], pegs: true }),
    wash({ to: 12, lines: 4, hung: 3, basket: [3, 5], lift: [3, 5], pegs: true }),
  ],
];
export const washStages = stagesFrom<WashStage>(
  washLevels,
  WASHES.map((washes, index) => ({ stage: index + 1, washes })),
);
export const washStage = (id: string | null | undefined): WashStage | undefined =>
  washStages.find(({ stage }) => id === `wash-${stage}`);
/** Its place in the game, which is not its number. */
export const placeOf = (stage: number): number =>
  washStages.findIndex((one) => one.stage === stage) + 1;

// ---- Making a wash ------------------------------------------------------------------------------------------

/** One line picked at random that these rules allow, as hue and number. */
function anyLine(rules: WashRules, step: number, random: Random): readonly Omit<Sock, 'id'>[] {
  const { to, hues, kinds } = rules;
  // With a board on every line, the numbers are those of its times table.
  const from = rules.steps ? Math.ceil(rules.from / step) * step : rules.from;
  const places = Math.floor((to - from) / step) + 1;
  if (kinds === 'sets' || (kinds === 'both' && random() < 0.42)) {
    const n = from + randomInt(random, 0, places - 1) * step;
    const some = shuffle(random, HUES.slice(0, hues));
    return some.slice(0, randomInt(random, 0, 1) ? 3 : 4).map((hue) => ({ hue, n }));
  }
  const long = randomInt(random, LEAST, Math.min(MOST, places));
  const start = randomInt(random, 0, places - long);
  const hue = randomInt(random, 0, hues - 1) as Hue;
  return Array.from({ length: long }, (_, at) => ({ hue, n: from + (start + at) * step }));
}
/** Two socks of one kind at most: a wash is full of pairs, not of the same sock. */
const COPIES = 2;
function solvedWash(rules: WashRules, random: Random): readonly Line[] | null {
  const count = new Map<number, number>();
  const lines: Line[] = [];
  let id = 0;
  for (let tries = 0; lines.length < rules.lines && tries < 40; tries++) {
    const line = anyLine(rules, rules.steps?.[lines.length] ?? rules.step, random);
    if (line.some((sock) => (count.get(kindOf(sock)) ?? 0) >= COPIES)) continue;
    for (const sock of line) count.set(kindOf(sock), (count.get(kindOf(sock)) ?? 0) + 1);
    lines.push(inOrder(line.map((sock) => ({ ...sock, id: id++ }))));
  }
  return lines.length === rules.lines ? lines : null;
}
/** Turns one sock into the magic one. */
function enchant(solved: readonly Line[], { step }: WashRules, random: Random): readonly Line[] {
  const which = randomInt(random, 0, solved.length - 1);
  return solved.map((line, n) => {
    if (n !== which) return line;
    const { id } = line[randomInt(random, 0, line.length - 1)]!;
    return inOrder(
      line.map((sock) => (sock.id === id ? { id, hue: 0, n: 0, wild: true } : sock)),
      step,
    );
  });
}
/** Shows about half of the numbers in another way, and at least two of those in the basket. */
function disguise(
  basket: readonly Sock[],
  lines: readonly Line[],
  { faces }: WashRules,
  random: Random,
) {
  const worn = (sock: Sock): Sock => {
    if (faces === 'dots') return { ...sock, face: 'dots' };
    const a = randomInt(random, Math.max(1, sock.n - 9), Math.min(9, sock.n - 1));
    return { ...sock, face: [a, sock.n - a] };
  };
  const some = (sock: Sock): Sock => (random() < 0.5 ? worn(sock) : sock);
  return {
    basket: shuffle(
      random,
      basket.map((sock, n) => (n < 2 ? worn(sock) : n === 2 ? sock : some(sock))),
    ),
    lines: lines.map((line) => line.map(some)),
  };
}
/** Freezes so many of the socks that can stay, each on a line of its own if there are enough. */
function freeze(lines: readonly Line[], count: number, random: Random): readonly Line[] {
  const hung = shuffle(
    random,
    lines.flatMap((line, n) => (line.length ? [n] : [])),
  ).slice(0, count);
  return lines.map((line, n) => {
    if (!hung.includes(n)) return line;
    const { id } = line[randomInt(random, 0, line.length - 1)]!;
    return line.map((sock) => (sock.id === id ? { ...sock, ice: true } : sock));
  });
}
/** Hangs some of these socks another way than they will hang in the end. */
function hangSome(socks: readonly Sock[], rules: WashRules, random: Random): Line[] {
  const left = new Set(socks);
  const lines: Line[] = [];
  const find = (hue: number, n: number) =>
    [...left].find((sock) => !sock.wild && sock.hue === hue && sock.n === n);
  const magic = (line: readonly Sock[]) =>
    random() < 0.6 ? [...left].find((sock) => sock.wild && !line.includes(sock)) : undefined;
  for (const first of shuffle(random, socks)) {
    if (lines.length === rules.hung) break;
    if (!left.has(first) || first.wild) continue;
    let line: Sock[] = [first];
    if (random() < 0.5) {
      // As long a row as there is, or a shorter one.
      const most = randomInt(random, LEAST, MOST);
      for (const way of [1, -1])
        for (let at = 1; line.length < most; at++) {
          const more = find(first.hue, first.n + way * at * rules.step) ?? magic(line);
          if (!more) break;
          line.push(more);
        }
    } else {
      line = HUES.flatMap((hue) => (hue === first.hue ? [first] : (find(hue, first.n) ?? [])));
      const more = line.length < HUES.length ? magic(line) : undefined;
      if (more) line.push(more);
    }
    if (!isRow(line, rules.step) && !isSet(line)) continue;
    for (const sock of line) left.delete(sock);
    lines.push(inOrder(line, rules.step));
  }
  return lines;
}
/** Leaves what hangs right, and puts the rest of every line into the basket. */
function takeSome(solved: readonly Line[], rules: WashRules, random: Random): Line[] {
  return solved.slice(0, rules.hung).map((line) => {
    const keep = randomInt(random, LEAST, line.length);
    if (isSet(line)) return inOrder(shuffle(random, line).slice(0, keep), rules.step);
    const start = randomInt(random, 0, line.length - keep);
    return line.slice(start, start + keep);
  });
}

/** Puts what hangs on lines with enough pegs for it. Null when there are none. */
function onPegs(hung: readonly Line[], pegs: readonly number[]): readonly Line[] | null {
  const lines: Line[] = pegs.map(() => []);
  for (const line of [...hung].sort((a, b) => b.length - a.length)) {
    const at = pegs.findIndex((room, n) => room >= line.length && !lines[n]!.length);
    if (at < 0) return null;
    lines[at] = line;
  }
  return lines;
}

/** A wash after these rules. It is made from one that hangs, so it can always be hung. */
export function openWash(rules: WashRules, random: Random = Math.random): Wash {
  let fallback: Wash | null = null;
  for (let tries = 0; tries < 4000; tries++) {
    const made = solvedWash(rules, random);
    if (!made) continue;
    // With boards of their own the order of the lines comes from the steps.
    const steps = rules.steps && shuffle(random, rules.steps);
    const mixed = steps
      ? steps.map((step) => made[rules.steps!.indexOf(step)]!)
      : shuffle(random, made);
    const solved = rules.wild ? enchant(mixed, rules, random) : mixed;
    // Pegs are only worth counting where the lines have different numbers of them.
    if (rules.pegs && new Set(solved.map((line) => line.length)).size < 2) continue;
    const socks = solved.flat();
    const hung =
      rules.lift[1] === 0 ? takeSome(solved, rules, random) : hangSome(socks, rules, random);
    if (hung.length !== rules.hung) continue;
    const up = new Set(hung.flat());
    if (rules.wild && hung.flat().some(({ wild }) => wild) !== (rules.wild === 'line')) continue;
    const basket = shuffle(
      random,
      socks.filter((sock) => !up.has(sock)),
    );
    if (basket.length < rules.basket[0] || basket.length > rules.basket[1]) continue;
    const ropes: Ropes = {
      step: rules.step,
      ...(steps && { steps: [...steps, steps[randomInt(random, 0, steps.length - 1)]!] }),
      ...(rules.pegs && {
        pegs: shuffle(
          random,
          solved.map((line) => line.length),
        ),
      }),
    };
    // One line more than it takes, so there is room to sort. Counted pegs are all needed.
    const lines = ropes.pegs
      ? onPegs(hung, ropes.pegs)
      : [...hung, ...Array<Line>(rules.lines + 1 - hung.length).fill([])];
    const way = lines && easiestWay(lines, basket, ropes);
    if (!lines || !way) continue;
    let wash: Wash = { ...ropes, lines, basket, lift: way.lift };
    if (rules.faces) wash = { ...wash, ...disguise(basket, lines, rules, random) };
    if (rules.ice) {
      const frozen = freeze(lines, rules.ice, random);
      const still = easiestWay(frozen, basket, ropes);
      // Without the frost it would be easier: a sock that is frozen has to be in the way.
      if (!still || still.lift <= way.lift) continue;
      wash = { ...wash, lines: frozen, lift: still.lift };
    }
    if (wash.lift >= rules.lift[0] && wash.lift <= rules.lift[1]) return wash;
    fallback ??= wash;
  }
  return fallback!;
}
