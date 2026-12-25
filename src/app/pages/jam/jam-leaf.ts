// The rules of Caterpillar Jam: who lies where on the leaf, how far each one can crawl, and what
// the fewest moves are. Nothing here knows about pictures.

/** Lies along a row and crawls right and left, or along a column and crawls down and up. */
export type Lie = 'across' | 'upright';
export interface Crawler {
  /** Its letter on the plan. "A" and "B" want to leave. */
  readonly id: string;
  readonly lie: Lie;
  readonly length: number;
  /** The row or column it lies in; it never leaves that. */
  readonly lane: number;
  /** Its first cell in the lane, from the left or from the top. */
  readonly at: number;
}
/** One moment on a leaf. */
export interface Leaf {
  readonly cols: number;
  readonly rows: number;
  /** Cells with a drop of dew, which nobody can push away. */
  readonly drops: readonly number[];
  readonly crawlers: readonly Crawler[];
}
/** One that wants to leave: to the right when it lies across, upwards when it lies upright. */
export const wantsOut = ({ id }: Crawler): boolean => id === 'A' || id === 'B';

/** Reads a plan: rows with "/" between them, "." free, "o" dew, one letter per caterpillar. */
export function readLeaf(plan: string): Leaf {
  const rows = plan.split('/');
  const cols = rows[0]!.length;
  const cells = [...rows.join('')];
  const ids = [...new Set(cells.filter((cell) => cell !== '.' && cell !== 'o'))].sort((a, b) =>
    a < b ? -1 : 1,
  );
  return {
    cols,
    rows: rows.length,
    drops: cells.flatMap((cell, at) => (cell === 'o' ? [at] : [])),
    crawlers: ids.map((id) => {
      const own = cells.flatMap((cell, at) => (cell === id ? [at] : []));
      const across = own[1] === own[0]! + 1;
      const col = own[0]! % cols;
      const row = Math.floor(own[0]! / cols);
      return {
        id,
        lie: across ? 'across' : 'upright',
        length: own.length,
        lane: across ? row : col,
        at: across ? col : row,
      };
    }),
  };
}
/** The same leaf seen from below: top and bottom change places. Only where nobody leaves upwards. */
export function flipped(leaf: Leaf): Leaf {
  const { cols, rows, crawlers, drops } = leaf;
  return {
    ...leaf,
    drops: drops.map((at) => (rows - 1 - Math.floor(at / cols)) * cols + (at % cols)),
    crawlers: crawlers.map((one) =>
      one.lie === 'across'
        ? { ...one, lane: rows - 1 - one.lane }
        : { ...one, at: rows - one.at - one.length },
    ),
  };
}

const cellOf = (leaf: Pick<Leaf, 'cols'>, lie: Lie, lane: number, at: number): number =>
  lie === 'across' ? lane * leaf.cols + at : at * leaf.cols + lane;
/** The cells a caterpillar covers, from the left or from the top. */
export const cellsOf = (leaf: Pick<Leaf, 'cols'>, one: Crawler): readonly number[] =>
  Array.from({ length: one.length }, (_, n) => cellOf(leaf, one.lie, one.lane, one.at + n));
const laneLength = ({ cols, rows }: Leaf, { lie }: Crawler): number =>
  lie === 'across' ? cols : rows;

/** Who or what lies on every cell: an id, "o" for dew, or null. */
function covered(leaf: Leaf): (string | null)[] {
  const on = Array<string | null>(leaf.cols * leaf.rows).fill(null);
  for (const at of leaf.drops) on[at] = 'o';
  for (const one of leaf.crawlers) for (const cell of cellsOf(leaf, one)) on[cell] = one.id;
  return on;
}
export const crawlerOf = (leaf: Leaf, id: string): Crawler | undefined =>
  leaf.crawlers.find((one) => one.id === id);

/** From where to where a caterpillar can crawl now, as its first cell. */
export function roomOf(leaf: Leaf, one: Crawler): readonly [from: number, to: number] {
  const on = covered(leaf);
  const free = (at: number) => on[cellOf(leaf, one.lie, one.lane, at)] === null;
  let from = one.at;
  while (from > 0 && free(from - 1)) from--;
  let to = one.at;
  while (to + one.length < laneLength(leaf, one) && free(to + one.length)) to++;
  return [from, to];
}
export const moved = (leaf: Leaf, id: string, at: number): Leaf => ({
  ...leaf,
  crawlers: leaf.crawlers.map((one) => (one.id === id ? { ...one, at } : one)),
});

/** The cells between somebody who wants to leave and the edge of the leaf. */
export function wayOf(leaf: Leaf, one: Crawler): readonly number[] {
  const cells =
    one.lie === 'across'
      ? Array.from({ length: leaf.cols - one.at - one.length }, (_, n) => one.at + one.length + n)
      : Array.from({ length: one.at }, (_, n) => one.at - 1 - n);
  return cells.map((at) => cellOf(leaf, one.lie, one.lane, at));
}
/** Who lies in the way of those who want to leave. */
export function blockersOf(leaf: Leaf): readonly string[] {
  const on = covered(leaf);
  const ids = leaf.crawlers
    .filter(wantsOut)
    .flatMap((one) => wayOf(leaf, one).map((cell) => on[cell]!))
    .filter((id) => id !== null && id !== 'o');
  return [...new Set(ids)];
}
/** Somebody whose way is free: they crawl off the leaf by themselves. */
export function leaverOf(leaf: Leaf): Crawler | undefined {
  const on = covered(leaf);
  return leaf.crawlers.find(
    (one) => wantsOut(one) && wayOf(leaf, one).every((cell) => on[cell] === null),
  );
}
export const without = (leaf: Leaf, id: string): Leaf => ({
  ...leaf,
  crawlers: leaf.crawlers.filter((one) => one.id !== id),
});
/** The leaf once everybody has left whose way is free. */
export function settled(leaf: Leaf): Leaf {
  const leaver = leaverOf(leaf);
  return leaver ? settled(without(leaf, leaver.id)) : leaf;
}
export const isDone = (leaf: Leaf): boolean => !leaf.crawlers.some(wantsOut);

// ---- The fewest moves ------------------------------------------------------------------------------

export interface Move {
  readonly id: string;
  readonly to: number;
}
/** Stands for somebody who has left. */
const GONE = -1;

/**
 * The shortest way to free everybody, looked up breadth first: one move is one caterpillar, however
 * far it crawls. Null when there is none, or when more positions than `most` had to be looked at.
 * It works on plain numbers, one per caterpillar: a knot has tens of thousands of positions, and a
 * child who asks for help should not wait for them.
 */
export function solve(start: Leaf, most = 60_000): readonly Move[] | null {
  const { cols, rows, crawlers } = start;
  const lanes = crawlers.map((one) => ({
    base: cellOf(start, one.lie, one.lane, 0),
    step: one.lie === 'across' ? 1 : cols,
    most: laneLength(start, one) - one.length,
    length: one.length,
    leaves: wantsOut(one),
    ahead: one.lie === 'across',
  }));
  const on = new Uint8Array(cols * rows);
  const cover = (at: readonly number[]) => {
    on.fill(0);
    for (const cell of start.drops) on[cell] = 1;
    lanes.forEach(({ base, step, length }, n) => {
      if (at[n] !== GONE) for (let k = 0; k < length; k++) on[base + (at[n]! + k) * step] = 1;
    });
  };
  /** Lets everybody go whose way is free, and leaves their cells uncovered. */
  const settle = (at: number[]) => {
    cover(at);
    for (let n = 0; n < lanes.length; n++) {
      const { base, step, length, leaves, ahead, most: end } = lanes[n]!;
      if (!leaves || at[n] === GONE) continue;
      let free = true;
      if (ahead) for (let k = at[n]! + length; k < end + length; k++) free &&= !on[base + k * step];
      else for (let k = 0; k < at[n]!; k++) free &&= !on[base + k * step];
      if (!free) continue;
      at[n] = GONE;
      cover(at);
      n = -1;
    }
    return at;
  };
  const keyOf = (at: readonly number[]) => at.reduce((key, one) => key * 8 + one + 1, 0);
  const done = (at: readonly number[]) => lanes.every(({ leaves }, n) => !leaves || at[n] === GONE);

  const places = [settle(crawlers.map(({ at }) => at))];
  const before = [-1];
  const moves: (Move | null)[] = [null];
  const seen = new Set([keyOf(places[0]!)]);
  for (let here = 0; here < places.length; here++) {
    const at = places[here]!;
    if (done(at)) {
      const way: Move[] = [];
      for (let n = here; moves[n]; n = before[n]!) way.unshift(moves[n]!);
      return way;
    }
    if (seen.size > most) return null;
    lanes.forEach(({ base, step, length, most: end }, n) => {
      if (at[n] === GONE) return;
      for (const way of [-1, 1]) {
        cover(at);
        const free: number[] = [];
        for (let to = at[n]! + way; to >= 0 && to <= end; to += way) {
          if (on[base + (way < 0 ? to : to + length - 1) * step]) break;
          free.push(to);
        }
        for (const to of free) {
          const next = settle(at.map((one, k) => (k === n ? to : one)));
          const key = keyOf(next);
          if (seen.has(key)) continue;
          seen.add(key);
          places.push(next);
          before.push(here);
          moves.push({ id: crawlers[n]!.id, to });
        }
      }
    });
  }
  return null;
}
