import { pick, shuffle } from '../../core/random';
import {
  answerOf,
  type Ask,
  type Belt,
  type Board,
  type Cog,
  dances,
  type Dancer,
  distance,
  fits,
  type Peg,
  type Put,
  roundsOf,
  run,
  type Size,
  SIZES,
  spotsOf,
  type Way,
} from './cog-gears';

type Random = () => number;
/** What a machine is like. The rest is luck. */
export type Plan =
  | {
      readonly kind: 'set';
      /** How wide the gaps are, in steps of size. Two gaps: two dancers. */
      readonly gaps: readonly number[];
      /** So many cogs stand before the gap. */
      readonly lead?: number;
      readonly belt?: 'straight' | 'crossed';
      /** The dancer wants to go round one way. */
      readonly way?: boolean;
      /** The dancer's own cog is missing as well, and it wants to be faster or slower. */
      readonly pace?: boolean;
      readonly live?: boolean;
    }
  | {
      readonly kind: 'pick';
      readonly ask: Ask;
      readonly cogs: number;
      readonly dancers: number;
      readonly belts?: number;
      readonly crossed?: number;
    }
  | {
      readonly kind: 'take';
      readonly ring: 3 | 5;
      readonly more?: number;
      readonly dancers?: 1 | 2;
    }
  | {
      readonly kind: 'count';
      readonly from: Size;
      readonly to: Size;
      readonly rounds: number;
      readonly between: number;
    };

export const MOST_WIDE = 16.5;
export const MOST_HIGH = 9.5;
/** How many different dancers there are. */
export const DANCERS = 6;
/** Cogs that do not turn each other keep at least this far apart, so everybody sees it. */
const APART = 0.45;
const DEG = Math.PI / 180;
const step = (from: Peg, angle: number, far: number): Peg => ({
  x: from.x + Math.cos(angle * DEG) * far,
  y: from.y + Math.sin(angle * DEG) * far,
});
const beside = (from: Cog, angle: number, size: Size, apart = 0): Cog => ({ ...step(from, angle, from.size + size + apart), size }); // prettier-ignore
/** Clear of everything but the one it hangs on. */
const clear = (cog: Cog, others: readonly Cog[], but: number): boolean =>
  others.every((other, n) => n === but || distance(cog, other) > cog.size + other.size + APART);
/** How near a belt comes to a cog. */
function toBelt({ x, y }: Peg, a: Peg, b: Peg): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
}
const beltsClear = (cogs: readonly Cog[], belts: readonly Belt[]): boolean =>
  belts.every(({ a, b }) => cogs.every((cog, n) => n === a || n === b || toBelt(cog, cogs[a]!, cogs[b]!) > cog.size + 0.7)); // prettier-ignore

const EMPTY = { ask: null, pegs: [], tray: [], belts: [], rounds: 0, choices: [], live: false } as const; // prettier-ignore
type Sketch = Pick<Board, 'kind' | 'cogs' | 'dancers'> & Partial<Board>;
/** Moves everything into the corner and measures the table; null when it would be too big. */
function table(sketch: Sketch): Board | null {
  const { cogs, pegs = [] } = sketch;
  // The biggest cog that finds room on a peg lies on the table as well.
  const most = (peg: Peg): Size =>
    ([3, 2] as const).find(
      (size) => sketch.tray?.includes(size) && cogs.every((cog) => distance(cog, peg) > cog.size + size - 0.03),
    ) ?? 1; // prettier-ignore
  const reach: readonly Cog[] = [...cogs, ...pegs.map((peg) => ({ ...peg, size: most(peg) }))];
  const ends = [...reach, ...(sketch.dancers.some(({ at }) => at >= cogs.length) ? [{ ...pegs.at(-1)!, size: 3 as const }] : [])]; // prettier-ignore
  const left = Math.min(...ends.map(({ x, size }) => x - size));
  const top = Math.min(...ends.map(({ y, size }) => y - size));
  const width = Math.max(...ends.map(({ x, size }) => x + size)) - left;
  const height = Math.max(...ends.map(({ y, size }) => y + size)) - top;
  if (width > MOST_WIDE || height > MOST_HIGH) return null;
  const moved = <T extends Peg>(one: T): T => ({ ...one, x: one.x - left, y: one.y - top });
  return { ...EMPTY, ...sketch, width, height, cogs: cogs.map(moved), pegs: pegs.map(moved) };
}
const others = (random: Random, count: number): readonly number[] =>
  shuffle(
    random,
    Array.from({ length: DANCERS }, (_, n) => n),
  ).slice(0, count);
const eitherWay = (random: Random): Way => (random() < 0.5 ? 1 : -1);

// ---- Trying out everything a child could --------------------------------------------------------------

/** Every way to fill the pegs from the tray. */
export function* fillings(
  board: Board,
  put: Put = board.pegs.map(() => null),
  peg = 0,
): Generator<Put> {
  // prettier-ignore
  if (peg === board.pegs.length) return yield put;
  yield* fillings(board, put, peg + 1);
  for (const size of SIZES) {
    const used = put.filter((one) => one === size).length;
    if (used >= board.tray.filter((one) => one === size).length || !fits(board, put, peg, size)) continue; // prettier-ignore
    yield* fillings(
      board,
      put.map((one, n) => (n === peg ? size : one)),
      peg + 1,
    );
  }
}
export const works = (board: Board, put: Put, out: number | null = null): boolean =>
  dances(board, run(spotsOf(board, put, out), board.belts));
/** The cogs that may be taken out: not the hamster's, and nobody's under whom one stands. */
export const loose = ({ cogs, dancers }: Board): readonly number[] =>
  cogs.flatMap((_, n) => (n && !dancers.some(({ at }) => at === n) ? [n] : []));

// ---- The four kinds -------------------------------------------------------------------------------------

/** Rows of cogs that fill a gap exactly. */
const ROWS: Readonly<Record<number, readonly (readonly Size[])[]>> = {
  2: [[1]],
  4: [[2], [1, 1]],
  6: [[3], [1, 2], [2, 1], [1, 1, 1]],
  8: [[1, 3], [3, 1], [2, 2], [1, 1, 2], [1, 2, 1], [2, 1, 1]],
}; // prettier-ignore
const centres = (row: readonly Size[]): readonly number[] => {
  let end = 0;
  return row.map((size) => (end += size * 2) - size);
};
const count = (row: readonly Size[], size: Size) => row.filter((one) => one === size).length;
/** Enough cogs for either of the two. */
const either = (a: readonly Size[], b: readonly Size[]): readonly Size[] =>
  SIZES.flatMap((size) => Array.from({ length: Math.max(count(a, size), count(b, size)) }, () => size)); // prettier-ignore

function trySet(plan: Extract<Plan, { kind: 'set' }>, random: Random): Board | null {
  const { gaps, lead = 0, belt, way = false, pace = false, live = false } = plan;
  const cogs: Cog[] = [{ x: 0, y: 0, size: 2 }];
  const belts: Belt[] = [];
  let last = 0;
  for (let n = 0; n < lead; n++) {
    const next = beside(cogs[last]!, pick(random, [-60, -30, 0, 30, 60]), pick(random, [1, 1, 2]));
    if (!clear(next, cogs, last)) return null;
    last = cogs.push(next) - 1;
  }
  if (belt) {
    const next = beside(cogs[last]!, pick(random, [-30, 0, 30]), pick(random, [1, 2]), 1.8);
    if (!clear(next, cogs, last)) return null;
    belts.push({ a: last, b: cogs.push(next) - 1, crossed: belt === 'crossed' });
    last = cogs.length - 1;
  }
  const angles = gaps.length > 1 ? pick(random, [[-30, 30], [180, 0], [150, 30], [150, -30], [210, 30], [210, -30]]) : [pick(random, [-30, 0, 0, 30])]; // prettier-ignore
  const who = others(random, gaps.length);
  const pegs: Peg[] = [];
  const dancers: Dancer[] = [];
  let tray: readonly Size[] = [];
  const start = cogs[last]!;
  const rows = shuffle(random, gaps.length > 1 ? [0, 1] : [0]);
  for (const [n, gap] of gaps.entries()) {
    const angle = angles[n]!;
    // Two gaps share the cogs: one is for a big one, the other for two small ones.
    const all = ROWS[gap]!;
    const row = gaps.length > 1 ? all[rows[n]!]! : pick(random, all);
    const other = pick(random, all.filter((one) => one.length % 2 !== row.length % 2).concat(all.length > 1 ? [] : all)); // prettier-ignore
    const at = new Set([...centres(row), ...centres(other)]);
    const seat = pace ? 1 : 0;
    // With the dancer's own cog missing, a slow one leaves less room for the rest.
    if (pace) for (const more of ROWS[gap - 2] ?? []) for (const far of centres(more)) at.add(far);
    for (const far of [...at].sort((a, b) => a - b))
      pegs.push(step(start, angle, start.size + far));
    tray = gaps.length > 1 ? [...tray, ...row] : either(row, other);
    if (seat) {
      pegs.push(step(start, angle, start.size + gap + 1));
      tray = [...tray, 1, 3];
      dancers.push({ at: cogs.length + pegs.length - 1, who: who[n]!, way: way ? eitherWay(random) : null, pace: pick(random, ['hare', 'snail']) }); // prettier-ignore
    } else {
      const size = pick(random, [1, 2, 2] as const);
      const end: Cog = { ...step(start, angle, start.size + gap + size), size };
      if (!clear(end, cogs, -1)) return null;
      dancers.push({ at: cogs.push(end) - 1, who: who[n]!, way: way ? eitherWay(random) : null, pace: null }); // prettier-ignore
    }
  }
  // Gaps of different width would tell which cogs go where: one more cog, so there is a choice.
  if (gaps.length > 1 && gaps[0] !== gaps[1]) tray = [...tray, tray.includes(3) ? 2 : 3];
  const tooNear = pegs.some((peg, n) => pegs.some((other, k) => k < n && distance(peg, other) < 0.95)); // prettier-ignore
  if (tooNear || !beltsClear([...cogs, ...pegs.map((peg) => ({ ...peg, size: 1 as const }))], belts)) return null; // prettier-ignore
  const board = table({
    kind: 'set',
    cogs,
    belts,
    pegs,
    tray: [...tray].sort((a, b) => a - b),
    dancers,
    live,
  });
  if (!board) return null;
  // It can be done, and something else runs as well but does not please: there is a real choice.
  let [right, wrong] = [0, 0];
  for (const put of fillings(board)) {
    if (works(board, put)) right++;
    else {
      const now = run(spotsOf(board, put), board.belts);
      if (!now.stuck && dancers.every(({ at }) => now.turns[at])) wrong++;
    }
  }
  return right && (wrong || !(way || pace)) ? board : null;
}

function tryPick(plan: Extract<Plan, { kind: 'pick' }>, random: Random): Board | null {
  const { ask, dancers: many, belts: straight = 0, crossed = 0 } = plan;
  const cogs: Cog[] = [{ x: 0, y: 0, size: 2 }];
  const from: number[] = [0];
  const links = shuffle(
    random,
    Array.from({ length: plan.cogs - 1 }, (_, n) =>
      n < straight ? 'straight' : n < straight + crossed ? 'crossed' : 'teeth',
    ),
  );
  const belts: Belt[] = [];
  for (const link of links) {
    const on = random() < 0.7 ? cogs.length - 1 : Math.floor(random() * cogs.length);
    const size = pick(random, SIZES);
    const next = beside(cogs[on]!, pick(random, [-90, -60, -30, 0, 0, 30, 60, 90]), size, link === 'teeth' ? 0 : 1.8); // prettier-ignore
    if (!clear(next, cogs, on)) return null;
    if (link !== 'teeth') belts.push({ a: on, b: cogs.length, crossed: link === 'crossed' });
    cogs.push(next);
    from.push(on);
  }
  if (!beltsClear(cogs, belts)) return null;
  const { turns, steps } = run(cogs, belts);
  const seats = shuffle(random, cogs.map((_, n) => n).slice(1)).slice(0, many).sort((a, b) => a - b); // prettier-ignore
  if (seats.length < many) return null;
  const who = others(random, many);
  const sizes = seats.map((n) => cogs[n]!.size);
  // Only one is right, and nobody can tell by where it stands.
  const right = Math.floor(random() * many);
  if (ask === 'way') {
    if (new Set(seats.map((n) => Math.sign(turns[n]!))).size < 2) return null;
    if (steps[seats[right]!]! < Math.min(2, plan.cogs - 2)) return null;
  } else {
    const same = (size: Size) => sizes.filter((one) => one === size).length;
    const best = ask === 'fast' ? Math.min(...sizes) : ask === 'slow' ? Math.max(...sizes) : 2;
    if (same(best as Size) !== 1 || new Set(sizes).size < 2) return null;
  }
  const dancers = seats.map((at, n): Dancer => {
    const true1 = Math.sign(turns[at]!) as Way;
    return { at, who: who[n]!, way: ask === 'way' ? (n === right ? true1 : (-true1 as Way)) : null, pace: null }; // prettier-ignore
  });
  const board = table({ kind: 'pick', ask, cogs, belts, dancers });
  return board && answerOf(board) >= 0 ? board : null;
}

/** Cogs in a ring, each turning the next: an odd number of them blocks itself. */
function ringOf(sides: 3 | 5, random: Random): readonly Cog[] {
  if (sides === 5) {
    const far = 1 / Math.sin(36 * DEG);
    return Array.from({ length: 5 }, (_, n) => ({ ...step({ x: 0, y: 0 }, 180 + n * 72, far), size: 1 as const })); // prettier-ignore
  }
  const [a, b, c] = pick(random, [[1, 2, 2], [2, 1, 1], [2, 2, 1], [1, 1, 2], [2, 2, 2], [1, 2, 3], [2, 1, 2]] as const); // prettier-ignore
  const [ab, ac, bc] = [a + b, a + c, b + c];
  const turn = Math.acos((ab * ab + ac * ac - bc * bc) / (2 * ab * ac)) / DEG;
  const lean = -turn / 2;
  const first: Cog = { x: 0, y: 0, size: a };
  return [first, { ...step(first, lean, ab), size: b }, { ...step(first, lean + turn, ac), size: c }]; // prettier-ignore
}
function tryTake(plan: Extract<Plan, { kind: 'take' }>, random: Random): Board | null {
  const { ring: sides, more = 0, dancers: many = 1 } = plan;
  const ring = ringOf(sides, random);
  const drive = beside(ring[0]!, pick(random, [180, 150, 210]), 2);
  if (!clear(drive, ring, 0)) return null;
  const cogs: Cog[] = [drive, ...ring];
  const middle = { x: ring.reduce((sum, { x }) => sum + x, 0) / sides, y: ring.reduce((sum, { y }) => sum + y, 0) / sides }; // prettier-ignore
  const add = (on: number, size: Size): number | null => {
    const root = cogs[on]!;
    const outward = Math.atan2(root.y - middle.y, root.x - middle.x) / DEG;
    const next = beside(root, outward + pick(random, [-30, 0, 30]), size);
    return clear(next, cogs, on) ? cogs.push(next) - 1 : null;
  };
  const seats: number[] = [];
  const exits = shuffle(
    random,
    Array.from({ length: sides - 1 }, (_, n) => n + 2),
  ).slice(0, many);
  for (const exit of exits) {
    let on = exit;
    for (let n = 0; n < (seats.length ? 0 : more); n++) {
      const next = add(on, pick(random, [1, 2]));
      if (next === null) return null;
      on = next;
    }
    const seat = add(on, pick(random, [1, 2]));
    if (seat === null) return null;
    seats.push(seat);
  }
  const who = others(random, seats.length);
  const board = (ways: readonly (Way | null)[]) =>
    table({ kind: 'take', cogs, dancers: seats.map((at, n) => ({ at, who: who[n]!, way: ways[n]!, pace: null })) }); // prettier-ignore
  const plain = board(seats.map(() => null));
  if (!plain || !run(plain.cogs).stuck) return null;
  const good = loose(plain).filter((n) => works(plain, [], n));
  if (!good.length || good.length === loose(plain).length) return null;
  if (sides === 3) return plain;
  // Out of a ring of five more than one can go; the dancers' arrows say which.
  const { turns } = run(spotsOf(plain, [], pick(random, good)));
  const asked = board(seats.map((at) => Math.sign(turns[at]!) as Way));
  const fine = asked ? loose(asked).filter((n) => works(asked, [], n)) : [];
  return fine.length && fine.length < good.length ? asked : null;
}

function tryCount(plan: Extract<Plan, { kind: 'count' }>, random: Random): Board | null {
  const cogs: Cog[] = [{ x: 0, y: 0, size: plan.from }];
  for (let n = 0; n <= plan.between; n++) {
    const last = cogs.length - 1;
    const size = n === plan.between ? plan.to : pick(random, SIZES);
    const next = beside(cogs[last]!, pick(random, [-60, -30, 0, 30, 60]), size);
    if (!clear(next, cogs, last)) return null;
    cogs.push(next);
  }
  const { rounds } = plan;
  const board = table({
    kind: 'count',
    cogs,
    dancers: [{ at: cogs.length - 1, who: others(random, 1)[0]!, way: null, pace: null }],
    rounds,
  });
  if (!board) return null;
  const right = roundsOf(board);
  // What comes out if one thinks the wrong way: as often, the other way about, or one off.
  const near = [rounds, (rounds * plan.to) / plan.from, right + 1, right - 1, right + 2, right + 3];
  const wrong = [...new Set(near)].filter((n) => n > 0 && Number.isInteger(n) && n !== right).slice(0, 3); // prettier-ignore
  return { ...board, choices: [right, ...wrong].sort((a, b) => a - b) };
}

export function buildBoard(plan: Plan, random: Random): Board {
  for (let attempt = 0; attempt < 20000; attempt++) {
    const board =
      plan.kind === 'set'
        ? trySet(plan, random)
        : plan.kind === 'pick'
          ? tryPick(plan, random)
          : plan.kind === 'take'
            ? tryTake(plan, random)
            : tryCount(plan, random);
    if (board) return board;
  }
  throw new Error(`No machine for ${JSON.stringify(plan)}`);
}
