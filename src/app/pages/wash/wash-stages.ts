import { type Random, randomInt, shuffle } from '../../core/random';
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
}
export interface WashStage {
  readonly stage: number;
  /** The washes of a round, easy ones first. */
  readonly washes: readonly WashRules[];
}
export interface Wash {
  readonly step: number;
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
export const washStages: readonly WashStage[] = [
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
].map((washes, index) => ({ stage: index + 1, washes }));
export const washStage = (id: string | null | undefined): WashStage | undefined =>
  washStages.find(({ stage }) => id === `wash-${stage}`);

// ---- Making a wash ------------------------------------------------------------------------------------------

/** One line picked at random that these rules allow, as hue and number. */
function anyLine(rules: WashRules, random: Random): readonly Omit<Sock, 'id'>[] {
  const { step, from, to, hues, kinds } = rules;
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
    const line = anyLine(rules, random);
    if (line.some((sock) => (count.get(kindOf(sock)) ?? 0) >= COPIES)) continue;
    for (const sock of line) count.set(kindOf(sock), (count.get(kindOf(sock)) ?? 0) + 1);
    lines.push(inOrder(line.map((sock) => ({ ...sock, id: id++ }))));
  }
  return lines.length === rules.lines ? lines : null;
}
/** Hangs some of these socks another way than they will hang in the end. */
function hangSome(socks: readonly Sock[], rules: WashRules, random: Random): Line[] {
  const left = new Set(socks);
  const lines: Line[] = [];
  const find = (hue: number, n: number) =>
    [...left].find((sock) => sock.hue === hue && sock.n === n);
  for (const first of shuffle(random, socks)) {
    if (lines.length === rules.hung) break;
    if (!left.has(first)) continue;
    let line: Sock[] = [first];
    if (random() < 0.5) {
      // As long a row as there is, or a shorter one.
      const most = randomInt(random, LEAST, MOST);
      for (const way of [1, -1])
        for (let at = 1; line.length < most; at++) {
          const more = find(first.hue, first.n + way * at * rules.step);
          if (!more) break;
          line.push(more);
        }
    } else line = HUES.flatMap((hue) => (hue === first.hue ? [first] : (find(hue, first.n) ?? [])));
    if (!isRow(line, rules.step) && !isSet(line)) continue;
    for (const sock of line) left.delete(sock);
    lines.push(inOrder(line));
  }
  return lines;
}
/** Leaves what hangs right, and puts the rest of every line into the basket. */
function takeSome(solved: readonly Line[], rules: WashRules, random: Random): Line[] {
  return shuffle(random, solved)
    .slice(0, rules.hung)
    .map((line) => {
      const keep = randomInt(random, LEAST, line.length);
      if (isSet(line)) return inOrder(shuffle(random, line).slice(0, keep));
      const start = randomInt(random, 0, line.length - keep);
      return line.slice(start, start + keep);
    });
}

/** A wash after these rules. It is made from one that hangs, so it can always be hung. */
export function openWash(rules: WashRules, random: Random = Math.random): Wash {
  let fallback: Wash | null = null;
  for (let tries = 0; tries < 4000; tries++) {
    const solved = solvedWash(rules, random);
    if (!solved) continue;
    const socks = solved.flat();
    const hung =
      rules.lift[1] === 0 ? takeSome(solved, rules, random) : hangSome(socks, rules, random);
    if (hung.length !== rules.hung) continue;
    const up = new Set(hung.flat());
    const basket = shuffle(
      random,
      socks.filter((sock) => !up.has(sock)),
    );
    if (basket.length < rules.basket[0] || basket.length > rules.basket[1]) continue;
    // One line more than it takes, so there is room to sort.
    const lines = [...hung, ...Array<Line>(rules.lines + 1 - hung.length).fill([])];
    const way = easiestWay(lines, basket, rules.step);
    if (!way) continue;
    const made = { step: rules.step, lines, basket, lift: way.lift };
    if (way.lift >= rules.lift[0] && way.lift <= rules.lift[1]) return made;
    fallback ??= made;
  }
  return fallback!;
}
