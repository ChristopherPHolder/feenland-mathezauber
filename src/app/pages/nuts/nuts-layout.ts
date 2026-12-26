import { columnOf, type Parts, type Roll, rowOf, tipped } from './nuts-machine';

/**
 * Where the machine is on the screen, in pixels. The 3D world, the flat scene and the buttons over
 * them use these same places, so a finger on a peg is a finger on that peg.
 */
export interface NutLayout {
  readonly width: number;
  readonly height: number;
  readonly rows: number;
  /** From one place to its neighbour. */
  readonly cell: number;
  /** The top place of the machine. */
  readonly cx: number;
  readonly cy: number;
  /** The upper edge of the strip with the nuts that wait. */
  readonly bar: number;
}
/** How much lower every row is, in cells. */
export const DROP = 0.86;
/** What is over the top place: the flap and the nuts that wait there. */
export const ABOVE = 1.3;
/** From the last row down to the ground the baskets stand on. */
export const BELOW = 1.36;
const DEFAULT = { width: 366, height: 400 };
const LARGEST = 118;
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 42 : 60);
/** Where the ground is, in cells below the top place. */
export const groundOf = (rows: number): number => (rows - 1) * DROP + BELOW;

export function nutLayout(
  boxWidth: number,
  boxHeight: number,
  rows: number,
  { timed = false }: { timed?: boolean } = {},
): NutLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(height) : 0;
  const deep = ABOVE + groundOf(rows) + 0.3;
  const room = height - inset - 6;
  const cell = Math.min(LARGEST, (width - 8) / (rows + 1.5), room / deep);
  // What is left over goes to the crown of the tree first.
  const spare = room - deep * cell;
  return {
    width,
    height,
    rows,
    cell,
    cx: width / 2,
    cy: inset + 4 + spare * 0.62 + ABOVE * cell,
    bar: inset + 3,
  };
}
export interface Spot {
  readonly x: number;
  readonly y: number;
}
/** A place of the machine, in cells from the top one. */
export const spotOf = (place: number): Spot => {
  const row = rowOf(place);
  return { x: columnOf(place) - row / 2, y: row * DROP };
};
/** Where the squirrel sits until it is needed: on the wall of the oak, beside the flap. */
export const PERCH: Spot = { x: 0.86, y: -0.62 };
/** Where a basket stands: on the ground, in cells from the top place. */
export const landingOf = (rows: number, n: number): Spot => ({
  x: n - rows / 2,
  y: groundOf(rows),
});
export const project = ({ cx, cy, cell }: NutLayout, { x, y }: Spot): Spot => ({
  x: cx + x * cell,
  y: cy + y * cell,
});

// ---- How the nuts roll -----------------------------------------------------------------------------------

/** From the flap onto the first part, over one part and down to the next, and into the basket. */
export const FALL = 0.42;
export const STEP = 0.46;
export const LAND = 0.4;
/** One nut after the other: the one before has always left the part. */
export const GAP = 0.78;
/** How far a board leans. */
export const LEAN = 26;
const RADIUS = 0.17;
/** On a part a nut comes to lie so far above its middle. */
const ON = 0.24;
/** And on the head of the owl. */
const ON_OWL = 0.52;
/** So long until everything lies still. */
export const rollTime = (rows: number, nuts: number): number =>
  (nuts - 1) * GAP + FALL + rows * STEP + LAND;

/** How a nut waits at the top: the next one over the flap, the others behind it on the branch. */
export const waiting = (k: number, many: number): Spot => {
  if (!k) return { x: 0, y: -0.78 };
  const row = many > 6 ? 4 : 8;
  const n = k - 1;
  return { x: -0.5 - (n % row) * 0.36, y: -0.86 - Math.floor(n / row) * 0.32 };
};
/** Several nuts in one basket lie beside and on each other. */
const heaped = (n: number): Spot => ({
  x: [0, -0.17, 0.17, -0.08, 0.1, 0, -0.17, 0.17][n % 8]!,
  y: -0.34 - Math.floor(n / 3) * 0.12,
});

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, share: number) => a + (b - a) * share;

export interface NutPose extends Spot {
  /** How far it has rolled over, in turns. */
  readonly turn: number;
  readonly state: 'waits' | 'rolls' | 'lies' | 'lost';
}
/**
 * Where nut `k` is, so many seconds after the flap opened. After `until` nuts it stays shut. `many`
 * have room on the branch.
 */
export function nutAt(
  rows: number,
  rolls: readonly Roll[],
  k: number,
  time: number,
  until = rolls.length,
  many = rolls.length,
): NutPose {
  if (k >= until) time = Math.min(time, (until - 1) * GAP + 0.3);
  const { steps, lands } = rolls[k]!;
  const t = time - k * GAP;
  if (t < 0) {
    // They move up, one place each time a nut goes.
    const gone = Math.max(0, Math.floor(time / GAP) + 1);
    const share = clamp((time - (gone - 1) * GAP) / 0.3);
    const [from, to] = [waiting(k - gone + 1, many), waiting(k - gone, many)];
    return {
      x: mix(from.x, to.x, share),
      y: mix(from.y, to.y, share),
      turn: 0,
      state: 'waits',
    };
  }
  const top = waiting(0, many);
  if (t < FALL) {
    const share = t / FALL;
    return { x: 0, y: mix(top.y, -ON, share * share), turn: 0, state: 'rolls' };
  }
  const n = Math.floor((t - FALL) / STEP);
  const share = ((t - FALL) / STEP) % 1;
  const step = steps[Math.min(n, steps.length - 1)]!;
  const at = spotOf(step.place);
  const base = steps.slice(0, n).reduce((sum, { way }) => sum + (way ?? 0) * 0.4, 0);
  if (step.way === null) {
    // Nothing is there: straight down, out of the machine.
    const since = t - FALL - (steps.length - 1) * STEP;
    if (step.owl) {
      const hop = Math.abs(Math.sin(since * 9)) * 0.3 * Math.max(0, 1 - since * 1.6);
      return { x: at.x, y: at.y - ON_OWL - hop, turn: base, state: 'lost' };
    }
    const down = groundOf(rows) - RADIUS;
    const y = Math.min(down, at.y - ON + since * since * 5);
    return { x: at.x + 0.12, y, turn: base + since, state: y < down ? 'rolls' : 'lost' };
  }
  if (n >= steps.length) {
    const basket = landingOf(rows, lands!);
    const before = rolls.slice(0, k).filter((one) => one.lands === lands).length;
    const lies = heaped(before);
    const since = clamp((t - FALL - rows * STEP) / LAND);
    const hop = Math.abs(Math.sin(since * Math.PI * 1.5)) * (1 - since) * 0.2;
    return {
      x: basket.x + lies.x * since,
      y: basket.y + lies.y - hop,
      turn: base + since * 0.2,
      state: 'lies',
    };
  }
  const { way } = step;
  const last = n === steps.length - 1;
  const next = last ? landingOf(rows, lands!) : spotOf(steps[n + 1]!.place);
  // Down the board, and then through the air.
  const edge = { x: at.x + way * 0.3, y: at.y - 0.1 };
  const rolls1 = 0.5;
  if (share < rolls1) {
    const s = share / rolls1;
    return {
      x: mix(at.x, edge.x, s * s * 0.6 + s * 0.4),
      y: mix(at.y - ON, edge.y, s * s),
      turn: base + way * 0.3 * s,
      state: 'rolls',
    };
  }
  const s = (share - rolls1) / (1 - rolls1);
  const end = next.y - (last ? 0.34 : steps[n + 1]!.owl ? ON_OWL : ON);
  return {
    x: mix(edge.x, next.x, s),
    y: mix(edge.y, end, s * s),
    turn: base + way * (0.3 + 0.1 * s),
    state: 'rolls',
  };
}
/** When nut `k` reaches the middle of the part in this row. */
export const passesAt = (k: number, row: number): number => k * GAP + FALL + row * STEP;
/** The parts, so many seconds after the flap opened: every nut that has come by has tipped a switch. */
export function partsAt(parts: Parts, rolls: readonly Roll[], time: number): Parts {
  let now = parts;
  rolls.forEach(({ steps }, k) => {
    steps.forEach(({ place, way }, row) => {
      if (way !== null && time > passesAt(k, row) + STEP * 0.45) now = tipped(now, place);
    });
  });
  return now;
}
/** How many nuts lie in every basket by now. */
export const landedBy = (rows: number, rolls: readonly Roll[], time: number): readonly number[] =>
  Array.from(
    { length: rows + 1 },
    (_, n) =>
      rolls.filter(({ lands }, k) => lands === n && time > passesAt(k, rows) + LAND * 0.3).length,
  );
