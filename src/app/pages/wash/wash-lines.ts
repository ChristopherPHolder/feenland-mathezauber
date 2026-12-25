// The rules of Washing Day: which socks may hang on one line together, and how a whole wash can be
// hung. Nothing here knows about pictures.

/** The four colours; each has its own sign, too, so nobody has to tell colours apart. */
export type Hue = 0 | 1 | 2 | 3;
export const HUES: readonly Hue[] = [0, 1, 2, 3];
export interface Sock {
  readonly id: number;
  readonly hue: Hue;
  readonly n: number;
}
export type Line = readonly Sock[];

/** A line is dry with three socks or more. */
export const LEAST = 3;
/** So many socks fit on one line. */
export const MOST = 6;

/** Socks on a line hang by number, those with the same number by colour. */
export const inOrder = (line: Line): Line =>
  [...line].sort((a, b) => a.n - b.n || a.hue - b.hue || a.id - b.id);

const distinct = (values: readonly number[]) => new Set(values).size === values.length;
/** One colour, and the numbers go up in even steps. */
export function isRow(line: Line, step: number): boolean {
  const socks = inOrder(line);
  return (
    socks.length >= LEAST &&
    socks.every(({ hue, n }, at) => hue === socks[0]!.hue && n === socks[0]!.n + at * step)
  );
}
/** The same number in different colours. */
export const isSet = (line: Line): boolean =>
  line.length >= LEAST &&
  line.every(({ n }) => n === line[0]!.n) &&
  distinct(line.map((s) => s.hue));

/**
 * How a line looks: empty, good, open (with more socks it may still become a row or a set), or a
 * clash, which no other sock can mend.
 */
export type LineState = 'empty' | 'open' | 'good' | 'clash';
export function stateOf(line: Line, step: number): LineState {
  if (!line.length) return 'empty';
  if (isRow(line, step) || isSet(line)) return 'good';
  const [first] = line;
  const numbers = line.map(({ n }) => n);
  const row =
    line.every(({ hue, n }) => hue === first!.hue && (n - first!.n) % step === 0) &&
    distinct(numbers) &&
    // The whole row has to fit on the line.
    Math.max(...numbers) - Math.min(...numbers) < MOST * step;
  const set = line.every(({ n }) => n === first!.n) && distinct(line.map(({ hue }) => hue));
  return row || set ? 'open' : 'clash';
}

// ---- Every way to hang a wash ------------------------------------------------------------------------

/** A sock without its number of its own: two socks of one kind can stand in for each other. */
export const kindOf = ({ hue, n }: Pick<Sock, 'hue' | 'n'>): number => n * 4 + hue;
/** Lines of kinds, each line in order. */
export type Plan = readonly (readonly number[])[];

/**
 * Goes through the ways to hang all these socks on at most so many lines, until `found` returns
 * true. The smallest sock left always begins the next line, so every way comes up once.
 */
export function eachPlan(
  socks: readonly Sock[],
  step: number,
  lines: number,
  found: (plan: Plan) => boolean | void,
): void {
  const left = new Map<number, number>();
  for (const sock of socks) left.set(kindOf(sock), (left.get(kindOf(sock)) ?? 0) + 1);
  const kinds = [...left.keys()].sort((a, b) => a - b);
  const has = (kind: number) => (left.get(kind) ?? 0) > 0;
  const plan: (readonly number[])[] = [];
  const take = (line: readonly number[], by: 1 | -1) => {
    for (const kind of line) left.set(kind, left.get(kind)! - by);
  };
  const tryLine = (line: readonly number[]): boolean => {
    take(line, 1);
    plan.push(line);
    const stop = next();
    plan.pop();
    take(line, -1);
    return stop;
  };
  const next = (): boolean => {
    const first = kinds.find(has);
    if (first === undefined) return found([...plan]) === true;
    if (plan.length >= lines) return false;
    const row = [first];
    while (row.length < MOST && has(first + row.length * step * 4)) {
      row.push(first + row.length * step * 4);
      if (row.length >= LEAST && tryLine([...row])) return true;
    }
    const hue = first % 4;
    const mates = HUES.filter((other) => other > hue && has(first - hue + other)).map(
      (other) => first - hue + other,
    );
    const sets =
      mates.length === 3
        ? [mates, [mates[0]!, mates[1]!], [mates[0]!, mates[2]!], mates.slice(1)]
        : mates.length === 2
          ? [mates]
          : [];
    return sets.some((set) => tryLine([first, ...set]));
  };
  next();
}

export interface Way {
  /** What hangs on every line in the end. */
  readonly plan: Plan;
  /** Which line of the plan every line becomes, or null for one that is cleared. */
  readonly becomes: readonly (number | null)[];
  /** So many socks have to come down from where they hang. */
  readonly lift: number;
}
/** How many socks of a line can stay when it becomes this line of a plan. */
function staying(line: Line, target: readonly number[]): number {
  const kinds = new Set(line.map(kindOf));
  return target.filter((kind) => kinds.has(kind)).length;
}
/** Matches the lines that hang with those of a plan, so that as many socks as possible stay. */
function match(lines: readonly Line[], plan: Plan): Way {
  let best = -1;
  let becomes: readonly (number | null)[] = [];
  const now: (number | null)[] = [];
  const used = new Set<number>();
  const go = (at: number, stay: number) => {
    if (at === lines.length) {
      if (stay > best) [best, becomes] = [stay, [...now]];
      return;
    }
    plan.forEach((target, n) => {
      const some = used.has(n) ? 0 : staying(lines[at]!, target);
      if (!some) return;
      used.add(n);
      now.push(n);
      go(at + 1, stay + some);
      now.pop();
      used.delete(n);
    });
    now.push(null);
    go(at + 1, stay);
    now.pop();
  };
  go(0, 0);
  const hung = lines.reduce((sum, line) => sum + line.length, 0);
  return { plan, becomes, lift: hung - best };
}

/** The way to hang everything for which the fewest socks have to come down; null if there is none. */
export function easiestWay(
  lines: readonly Line[],
  basket: readonly Sock[],
  step: number,
  most = 400,
): Way | null {
  let best: Way | null = null;
  let seen = 0;
  eachPlan([...lines.flat(), ...basket], step, lines.length, (plan) => {
    const way = match(lines, plan);
    if (!best || way.lift < best.lift) best = way;
    return best.lift === 0 || ++seen >= most;
  });
  return best;
}
