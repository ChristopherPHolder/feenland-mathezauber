// The rules of Washing Day: which socks may hang on one line together, and how a whole wash can be
// hung. Nothing here knows about pictures.

/** The four colours; each has its own sign, too, so nobody has to tell colours apart. */
export type Hue = 0 | 1 | 2 | 3;
export const HUES: readonly Hue[] = [0, 1, 2, 3];
export interface Sock {
  readonly id: number;
  readonly hue: Hue;
  readonly n: number;
  /** The magic sock: any colour and any number. Its own hue and number say nothing. */
  readonly wild?: boolean;
  /** Frozen to its line: it stays there. */
  readonly ice?: boolean;
  /** Its number is shown as dots, or as a sum. */
  readonly face?: 'dots' | readonly [a: number, b: number];
}
export type Line = readonly Sock[];

/** A line is dry with three socks or more. */
export const LEAST = 3;
/** So many socks fit on one line. */
export const MOST = 6;

/** What holds for the lines of a wash. */
export interface Ropes {
  /** From one number of a row to the next. */
  readonly step: number;
  /** Every line has a step of its own. */
  readonly steps?: readonly number[];
  /** Every line has so many pegs, and none may stay empty. */
  readonly pegs?: readonly number[];
}
export const stepOn = ({ step, steps }: Ropes, line: number): number => steps?.[line] ?? step;
/** So many socks fit on this line. */
export const roomOn = ({ pegs }: Pick<Ropes, 'pegs'>, line: number): number => pegs?.[line] ?? MOST;

const tame = (line: Line): Line => line.filter(({ wild }) => !wild);
/**
 * Socks on a line hang by number, those with the same number by colour. A magic sock hangs in the
 * first gap, or else at the end.
 */
export function inOrder(line: Line, step = 1): Line {
  const socks = [...tame(line)].sort((a, b) => a.n - b.n || a.hue - b.hue || a.id - b.id);
  for (const wild of line) {
    if (!wild.wild) continue;
    const gap = socks.findIndex((sock, at) => at > 0 && sock.n - socks[at - 1]!.n > step);
    socks.splice(gap < 0 ? socks.length : gap, 0, wild);
  }
  return socks;
}

const distinct = (values: readonly number[]) => new Set(values).size === values.length;
/** One colour, and the numbers go up in even steps; a magic sock fills one gap, or goes on. */
export function isRow(line: Line, step: number): boolean {
  if (line.length < LEAST) return false;
  const socks = inOrder(tame(line));
  const [first] = socks;
  if (!first) return false;
  const places = socks.map(({ n }) => (n - first.n) / step);
  return (
    socks.every(({ hue }) => hue === first.hue) &&
    places.every(Number.isInteger) &&
    distinct(places) &&
    places.at(-1)! < line.length
  );
}
/** The same number in different colours; a magic sock is a colour that is missing. */
export function isSet(line: Line): boolean {
  const socks = tame(line);
  return (
    line.length >= LEAST &&
    line.length <= HUES.length &&
    socks.every(({ n }) => n === socks[0]!.n) &&
    distinct(socks.map((s) => s.hue))
  );
}

/**
 * How a line looks: empty, good, open (with more socks it may still become a row or a set), or a
 * clash, which no other sock can mend.
 */
export type LineState = 'empty' | 'open' | 'good' | 'clash';
/** `pegs`: so many socks the line wants, when its pegs are counted. */
export function stateOf(line: Line, step: number, pegs?: number): LineState {
  if (!line.length) return 'empty';
  const all = pegs === undefined || line.length === pegs;
  if (all && (isRow(line, step) || isSet(line))) return 'good';
  const socks = tame(line);
  const [first] = socks;
  if (!first) return 'open';
  const numbers = socks.map(({ n }) => n);
  const row =
    socks.every(({ hue, n }) => hue === first.hue && (n - first.n) % step === 0) &&
    distinct(numbers) &&
    // The whole row has to fit on the line.
    Math.max(...numbers) - Math.min(...numbers) < (pegs ?? MOST) * step;
  const set =
    Math.max(line.length, pegs ?? 0) <= HUES.length &&
    socks.every(({ n }) => n === first.n) &&
    distinct(socks.map(({ hue }) => hue));
  return row || set ? 'open' : 'clash';
}
/** How every line looks. */
export const lookAt = (lines: readonly Line[], ropes: Ropes): readonly LineState[] =>
  lines.map((line, n) => stateOf(line, stepOn(ropes, n), ropes.pegs?.[n]));

// ---- Every way to hang a wash ------------------------------------------------------------------------

/** The kind of a magic sock. */
export const WILD = -1;
/** A sock without its number of its own: two socks of one kind can stand in for each other. */
export const kindOf = ({ hue, n, wild }: Pick<Sock, 'hue' | 'n' | 'wild'>): number =>
  wild ? WILD : n * 4 + hue;
/** Lines of kinds, each line in order. */
export type Plan = readonly (readonly number[])[];

/**
 * Goes through the ways to hang all these socks on at most so many lines, until `found` returns
 * true. The smallest sock left always begins the next line, so every way comes up once. A wash has
 * one magic sock at most.
 */
export function eachPlan(
  socks: readonly Sock[],
  { step, steps }: Ropes,
  lines: number,
  found: (plan: Plan) => boolean | void,
): void {
  const left = new Map<number, number>();
  for (const sock of socks) left.set(kindOf(sock), (left.get(kindOf(sock)) ?? 0) + 1);
  const kinds = [...left.keys()].filter((kind) => kind !== WILD).sort((a, b) => a - b);
  const strides = [...new Set(steps ?? [step])];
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
  /** Tries this beginning of a row, and every longer one. */
  const grow = (row: readonly number[], stride: number): boolean => {
    if (row.length >= LEAST && tryLine(row)) return true;
    if (row.length >= MOST) return false;
    const more = row[0]! + row.length * stride * 4;
    if (has(more) && grow([...row, more], stride)) return true;
    return has(WILD) && !row.includes(WILD) && grow([...row, WILD], stride);
  };
  const next = (): boolean => {
    const first = kinds.find(has);
    if (first === undefined) return !has(WILD) && found([...plan]) === true;
    if (plan.length >= lines) return false;
    if (strides.some((stride) => grow([first], stride))) return true;
    const hue = first % 4;
    const mates = HUES.filter((other) => other > hue && has(first - hue + other)).map(
      (other) => first - hue + other,
    );
    const sets: (readonly number[])[] =
      mates.length === 3
        ? [mates, [mates[0]!, mates[1]!], [mates[0]!, mates[2]!], mates.slice(1)]
        : mates.length === 2
          ? [mates]
          : [];
    if (has(WILD))
      sets.push(
        ...mates.map((mate) => [mate, WILD]),
        ...sets.flatMap((set) => (set.length === 2 ? [[...set, WILD]] : [])),
      );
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
/** From one number of a line of a plan to the next; 0 for a set. */
const strideOf = ([a, b]: readonly number[]): number => Math.floor(b! / 4) - Math.floor(a! / 4);
/** Whether this line of the garden can become that line of a plan, or be cleared. */
function fits(line: Line, n: number, target: readonly number[] | null, ropes: Ropes): boolean {
  if (line.some((sock) => sock.ice && !target?.includes(kindOf(sock)))) return false;
  if (!target) return !ropes.pegs;
  if (ropes.pegs && ropes.pegs[n] !== target.length) return false;
  const stride = ropes.steps ? strideOf(target) : 0;
  return !stride || ropes.steps![n] === stride;
}
/**
 * The same as `match` with frozen socks, counted pegs or a step for every line: now it matters where
 * something hangs, so every line of the plan gets its own place. Null when there is none for one.
 */
function matchOn(lines: readonly Line[], plan: Plan, ropes: Ropes): Way | null {
  let best = -1;
  let becomes: readonly (number | null)[] = [];
  const now: (number | null)[] = [];
  const used = new Set<number>();
  const go = (stay: number) => {
    const at = now.length;
    if (at === lines.length) {
      if (used.size === plan.length && stay > best) [best, becomes] = [stay, [...now]];
      return;
    }
    if (lines.length - at < plan.length - used.size) return;
    const line = lines[at]!;
    plan.forEach((target, n) => {
      if (used.has(n) || !fits(line, at, target, ropes)) return;
      used.add(n);
      now.push(n);
      go(stay + staying(line, target));
      now.pop();
      used.delete(n);
    });
    if (!fits(line, at, null, ropes)) return;
    now.push(null);
    go(stay);
    now.pop();
  };
  go(0);
  if (best < 0) return null;
  return { plan, becomes, lift: lines.reduce((sum, line) => sum + line.length, 0) - best };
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
  ropes: Ropes,
  most = 400,
): Way | null {
  let best: Way | null = null;
  let seen = 0;
  const bound = !!ropes.steps || !!ropes.pegs || lines.flat().some(({ ice }) => ice);
  eachPlan([...lines.flat(), ...basket], ropes, lines.length, (plan) => {
    const way = bound ? matchOn(lines, plan, ropes) : match(lines, plan);
    if (!way) return false;
    if (!best || way.lift < best.lift) best = way;
    return best.lift === 0 || ++seen >= most;
  });
  return best;
}
