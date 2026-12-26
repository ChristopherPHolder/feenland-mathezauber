import { shuffle } from '../../core/random';
import {
  canBeDone,
  drift,
  entry,
  isDone,
  meeting,
  mouths,
  otherEnd,
  type Point,
  startOf,
  type Street,
  type Town,
  trapShare,
} from './paint-net';

/** What a town has to be like. */
export interface TownPlan {
  readonly cols: number;
  readonly rows: number;
  /** So many streets. */
  readonly streets: number;
  /** How often somebody who drives anywhere may and must get stuck. */
  readonly traps: readonly [least: number, most: number];
  /** The child chooses the first corner. */
  readonly free?: boolean;
  /** There is a street that leads nowhere else, or there is none; else it does not matter. */
  readonly deadEnd?: boolean;
  /** The way ends where it began. */
  readonly round?: boolean;
  readonly oneWays?: number;
  readonly tank?: number;
  readonly trucks?: 2;
  readonly choice?: 'build' | 'close';
  /** Slanted streets, too. */
  readonly slanted?: boolean;
  readonly lake?: boolean;
  /** The way ends at a flag. */
  readonly goal?: boolean;
  /** One street is painted last of all. */
  readonly last?: boolean;
  /** Two colours, one after the other. */
  readonly colors?: boolean;
  /** One street is closed until the key is there. */
  readonly gate?: boolean;
  /** Two halves with a river between them, and a tunnel. */
  readonly tunnel?: boolean;
  /** One street has to be driven twice, the second time on a plank. */
  readonly plank?: boolean;
}

/** All the streets there could be on this field: none of them crosses another. */
function possible(
  { cols, rows, slanted, lake, tunnel }: TownPlan,
  random: () => number,
): readonly Street[] {
  const at = (x: number, y: number) => y * cols + x;
  const all: Street[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      // No street leads over the river.
      const east = x + 1 < cols && !(tunnel && x + 1 === cols / 2);
      const next = [east ? at(x + 1, y) : -1, y + 1 < rows ? at(x, y + 1) : -1];
      for (const b of next)
        if (b >= 0) {
          // Between islands there may be two bridges side by side.
          if (lake) all.push({ a: at(x, y), b, bend: 0.2 }, { a: at(x, y), b, bend: -0.2 });
          else all.push({ a: at(x, y), b });
        }
      if (slanted && east && y + 1 < rows)
        all.push(random() < 0.5 ? { a: at(x, y), b: at(x + 1, y + 1) } : { a: at(x + 1, y), b: at(x, y + 1) }); // prettier-ignore
    }
  return all;
}
const field = ({ cols, rows }: TownPlan): readonly Point[] =>
  Array.from({ length: cols * rows }, (_, n) => ({ x: n % cols, y: Math.floor(n / cols) }));

/** Two bridges side by side curve; one alone is straight. */
const straighten = (streets: readonly Street[]): readonly Street[] =>
  streets.map((street) => {
    const { a, b } = street;
    const twin = streets.some((one) => one !== street && ((one.a === a && one.b === b) || (one.a === b && one.b === a))); // prettier-ignore
    return twin || !street.bend ? street : { a: street.a, b: street.b };
  });
/** Only the corners where a street ends, with new numbers, moved into the corner of the field. */
function tidy(town: Town): Town {
  const used = town.corners.map((_, n) => town.streets.some(({ a, b }) => a === n || b === n));
  const names = used.map((yes, n) => (yes ? used.slice(0, n).filter(Boolean).length : -1));
  const corners = town.corners.filter((_, n) => used[n]);
  const [xs, ys] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return {
    ...town,
    cols: Math.max(...xs) - left + 1,
    rows: Math.max(...ys) - top + 1,
    corners: corners.map(({ x, y }) => ({ x: x - left, y: y - top })),
    streets: town.streets.map((street) => ({ ...street, a: names[street.a]!, b: names[street.b]! })), // prettier-ignore
    starts: town.starts.map((n) => (n === null ? null : names[n]!)),
    shops: town.shops.map((n) => names[n]!),
    ...(town.goal === undefined ? {} : { goal: names[town.goal]! }),
    ...(town.gate ? { gate: { ...town.gate, key: names[town.gate.key]! } } : {}),
    ...(town.tunnel ? { tunnel: [names[town.tunnel[0]]!, names[town.tunnel[1]]!] as const } : {}),
    ...(town.river === undefined ? {} : { river: town.river - left }),
  };
}

/** A walk over streets nobody has used: whoever walks it has shown that it can be done. */
function walk(
  town: Town,
  used: Set<number>,
  from: number,
  length: number,
  random: () => number,
): { readonly to: number; readonly way: readonly number[] } | null {
  const way: number[] = [];
  let at = from;
  while (way.length < length) {
    const next = town.streets.flatMap((_, n) => !used.has(n) && entry(town, n, at) !== null ? [n] : []); // prettier-ignore
    if (!next.length) return null;
    const street = next[Math.floor(random() * next.length)]!;
    used.add(street);
    way.push(street);
    at = otherEnd(town.streets[street]!, entry(town, street, at)!);
  }
  return { to: at, way };
}

function draft(plan: TownPlan, random: () => number): Town | null {
  const { free, round, oneWays = 0, tank = null, trucks = 1, choice, lake = false } = plan;
  const all = possible(plan, random);
  const corners = field(plan);
  const any = () => Math.floor(random() * corners.length);
  // The tunnel has one end on each side of the river.
  const bank = (side: 0 | 1) => {
    const half = plan.cols / 2;
    return Math.floor(random() * plan.rows) * plan.cols + Math.floor(random() * half) + side * half;
  };
  const ground: Town = {
    cols: plan.cols,
    rows: plan.rows,
    corners,
    streets: all,
    starts: [],
    tank,
    shops: [],
    choice: null,
    lake,
    ...(plan.tunnel ? { tunnel: [bank(0), bank(1)] as const, river: plan.cols / 2 - 0.5 } : {}),
  };
  const used = new Set<number>();
  // One street more is walked where one is going to be missing.
  const length = plan.streets + (choice === 'build' ? 1 : 0);
  const [from, second] = [any(), any()];
  if (plan.plank) return bridged(plan, ground, used, from, random);
  const first = walk(ground, used, from, trucks === 2 ? Math.ceil(length / 2) : length, random);
  if (!first || (round && first.to !== from)) return null;
  const other = trucks === 2 ? walk(ground, used, second, Math.floor(length / 2), random) : null;
  if (trucks === 2 && (!other || second === from)) return null;

  const way = [...first.way, ...(other?.way ?? [])];
  let at = from;
  const directed = first.way.map((n) => {
    const { a, b, bend } = all[n]!;
    const start = entry(ground, n, at)!;
    at = a === start ? b : a;
    return start === a ? { a, b, ...(bend ? { bend } : {}) } : { a: start, b: at, ...(bend ? { bend: -bend } : {}) }; // prettier-ignore
  });
  const arrows = new Set(shuffle(random, directed.map((_, n) => n)).slice(0, oneWays)); // prettier-ignore
  const streets: Street[] = way.map(
    (n, k) =>
    k < directed.length ? (arrows.has(k) ? { ...directed[k]!, oneWay: true } : directed[k]!) : all[n]!, // prettier-ignore
  );
  let town: Town = {
    ...ground,
    streets: lake ? straighten(streets) : streets,
    starts: free ? [null] : trucks === 2 ? [from, second] : [from],
    ...(plan.goal ? { goal: first.to } : {}),
    ...(plan.last ? { last: length - 1 } : {}),
    ...(plan.colors ? { colors: way.map((_, n) => (n % 2) as 0 | 1) } : {}),
  };
  if (tank) {
    // The shop is where the way comes by before the tank is empty.
    const stops = town.streets.map((street) => street.b).slice(0, -1);
    const shop = shuffle(
      random,
      [...new Set(stops)].filter((n) => n !== from),
    )[0];
    if (shop === undefined) return null;
    town = { ...town, shops: [shop] };
  }
  if (plan.gate) {
    // The key lies where the way comes by first, and the gate stands on a street after that.
    const early = 1 + Math.floor(random() * (streets.length - 3));
    const key = streets[early]!.a;
    const street = early + 1 + Math.floor(random() * (streets.length - early - 1));
    if (key === from || [streets[street]!.a, streets[street]!.b].includes(key)) return null;
    town = { ...town, gate: { street, key } };
  }
  if (choice) {
    const chosen = choose(town, all, used, choice, random);
    if (!chosen) return null;
    town = chosen;
  }
  return tidy(town);
}
/** A town that needs the plank: somewhere on the way a painted street is driven a second time. */
function bridged(
  plan: TownPlan,
  ground: Town,
  used: Set<number>,
  from: number,
  random: () => number,
): Town | null {
  const before = 2 + Math.floor(random() * (plan.streets - 3));
  const first = walk(ground, used, from, before, random);
  if (!first) return null;
  const back = first.way.filter((n) => entry(ground, n, first.to) !== null);
  const twice = back[Math.floor(random() * back.length)]!;
  const second = walk(ground, used, otherEnd(ground.streets[twice]!, first.to), plan.streets - before, random); // prettier-ignore
  if (!second) return null;
  const streets = [...first.way, ...second.way].map((n) => ground.streets[n]!);
  const town: Town = { ...ground, streets, starts: [from], planks: 1 };
  return canBeDone(startOf({ ...town, planks: 0 })) ? null : tidy(town);
}
/** Three streets to choose from, and only one of them makes it possible. */
function choose(
  town: Town,
  all: readonly Street[],
  used: ReadonlySet<number>,
  kind: 'build' | 'close',
  random: () => number,
): Town | null {
  const { corners } = town;
  const degrees = meeting(town.streets, corners.length);
  // A street to somewhere nobody lives would give itself away.
  const free = all.filter(({ a, b }, n) => !used.has(n) && degrees[a]! > 0 && degrees[b]! > 0);
  const works = (streets: readonly Street[]) => canBeDone(startOf({ ...town, streets }));
  if (kind === 'build') {
    const gone = Math.floor(random() * town.streets.length);
    const rest = town.streets.filter((_, n) => n !== gone);
    if (works(rest)) return null;
    const left = meeting(rest, corners.length);
    const wrong = shuffle(random, free)
      .filter(({ a, b }) => left[a]! > 0 && left[b]! > 0 && !works([...rest, { a, b }]))
      .slice(0, 2);
    if (wrong.length < 2) return null;
    const three = shuffle(random, [town.streets[gone]!, ...wrong]);
    const streets = [...rest, ...three];
    return {
      ...town,
      streets,
      choice: { kind, streets: three.map((_, n) => rest.length + n) },
    };
  }
  const more = shuffle(random, free)[0];
  if (!more) return null;
  const streets = [...town.streets, more];
  if (works(streets)) return null;
  const wrong = shuffle(random, town.streets.map((_, n) => n)).filter((n) => !works(streets.filter((_, k) => k !== n))).slice(0, 2); // prettier-ignore
  if (wrong.length < 2) return null;
  return {
    ...town,
    streets,
    choice: { kind, streets: shuffle(random, [streets.length - 1, ...wrong]) },
  };
}

/** Whether the rule of this town ever stops anybody who would have been done without it. */
function matters(town: Town, random: () => number): boolean {
  const { gate, last, colors, tunnel, river, streets, ...plain } = town;
  if (tunnel) {
    // Both banks have something to paint, and somebody has to go through.
    const west = streets.filter(({ a }) => town.corners[a]!.x < river!).length;
    return Math.min(west, streets.length - west) >= 3;
  }
  if (!gate && last === undefined && !colors) return true;
  for (let n = 0; n < 60; n++) {
    const { trail, ...now } = drift({ ...plain, streets }, random);
    if (!isDone({ ...now, trail })) continue;
    if (last !== undefined && trail.at(-1)!.street !== last) return true;
    if (colors && trail.some(({ street }, k) => colors[street] !== k % 2)) return true;
    if (gate && trail.findIndex(({ street }) => street === gate.street) <= trail.findIndex(({ to }) => to === gate.key)) return true; // prettier-ignore
  }
  return false;
}
/** Every rule of the plan that a walk does not keep by itself. */
export function fits(town: Town, plan: TownPlan, random: () => number): boolean {
  const degrees = meeting(town.streets, town.corners.length);
  // Both ends of a tunnel are one corner.
  const joined = degrees.map((n, corner) => {
    const here = mouths(town, corner);
    return here[0] === corner ? here.reduce((sum, one) => sum + degrees[one]!, 0) : here.length > 1 ? 0 : n; // prettier-ignore
  });
  const odd = joined.filter((n) => n % 2).length;
  const start = town.starts[0];
  if (Math.min(town.cols, town.rows) < 2 || town.cols + town.rows < 5) return false;
  if (plan.trucks === 2 ? odd !== 4 : !plan.choice && !plan.round && !plan.plank && odd !== 2) return false; // prettier-ignore
  if (degrees.filter((n) => n > 2).length < (plan.streets < 8 ? 1 : 2)) return false;
  if (degrees.some((n) => n > 5)) return false;
  const deadEnd = degrees.some((n, corner) => n === 1 && corner !== start);
  if (plan.deadEnd !== undefined && plan.deadEnd !== deadEnd) return false;
  if (plan.lake && !town.streets.some(({ bend }) => bend)) return false;
  // Without a fresh tank there must be no way.
  if (plan.tank && canBeDone(startOf({ ...town, shops: [] }))) return false;
  if (!matters(town, random)) return false;
  const [least, most] = plan.traps;
  const share = trapShare(town, random);
  return share >= least && share <= most;
}

/** A town of this kind. It can always be done, and never by driving anywhere. */
export function buildTown(plan: TownPlan, random: () => number): Town {
  let best: Town | null = null;
  for (let n = 0; n < 6000; n++) {
    const town = draft(plan, random);
    if (!town) continue;
    if (fits(town, plan, random)) return town;
    best ??= town;
  }
  if (!best) throw new Error('No such town');
  return best;
}

// ---- Pictures of streets ---------------------------------------------------------------------------------

const figure = (cols: number, rows: number, corners: readonly Corner[], streets: string): Town => ({
  cols,
  rows,
  corners: corners.map(([x, y]) => ({ x, y })),
  streets: streets.split(' ').map((name) => ({
    a: name.charCodeAt(0) - 65,
    b: name.charCodeAt(1) - 65,
  })),
  starts: [null],
  tank: null,
  shops: [],
  choice: null,
  lake: false,
  upright: true,
});
type Corner = readonly [x: number, y: number];

/** The house every child in Germany draws in one go, and others like it. The first one comes first. */
export const FIGURES: readonly Town[] = [
  // The house: a square with a cross in it, and a roof
  figure(3, 3, [[0, 2], [2, 2], [2, 0.8], [0, 0.8], [1, 0], [1, 1.4]], 'AB BC CD DA DE EC AF FC BF FD'), // prettier-ignore
  // A fish
  figure(4, 3, [[0, 1], [1.2, 0], [1.2, 2], [2.2, 1], [3, 0.2], [3, 1.8]], 'AB BD DC CA DE EF FD BC'), // prettier-ignore
  // A crown
  figure(4, 3, [[0, 2], [3, 2], [3, 0.2], [2.25, 1.1], [1.5, 0], [0.75, 1.1], [0, 0.2]], 'AB BC CD DE EF FG GA FD'), // prettier-ignore
  // A kite with a bow
  figure(3, 3, [[1, 0], [0.1, 0.75], [1.9, 0.75], [1, 1.45], [0.35, 2], [1.65, 2]], 'AB AC BD CD BC DE EF FD'), // prettier-ignore
  // A boat
  figure(4, 3, [[0, 1.3], [1.6, 1.3], [3, 1.3], [2.3, 2], [0.7, 2], [1.6, 0]], 'AB BC CD DE EA BF FA'), // prettier-ignore
  // A butterfly
  figure(4, 3, [[1.5, 0.4], [0, 0], [0.2, 1.9], [1.5, 1.5], [3, 0], [2.8, 1.9]], 'AB BC CD DA AE EF FD'), // prettier-ignore
];
