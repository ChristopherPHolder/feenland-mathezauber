import { type Belt, distance, type Peg, type Run, type Size, type Spot, teethOf, touches, type Way } from './cog-gears'; // prettier-ignore
import { roundTime, TURN } from './cog-frame';

/** Shapes of the machine, and where everything is while it turns. Shared by the 3D and the flat picture. */

export type Corner = readonly [x: number, y: number];
const FULL = Math.PI * 2;
/** Teeth reach this far over a cog's size and stop this far under it, so they reach into each other. */
const TOOTH = 0.17;

/** The outline of a cog round (0, 0), one tooth pointing to +x. */
export function cogOutline(size: Size): readonly Corner[] {
  const teeth = teethOf(size);
  const wide = Math.PI / teeth;
  return Array.from({ length: teeth }, (_, n) => (n / teeth) * FULL).flatMap((turn) =>
    (
      [
        [-0.66, -TOOTH],
        [-0.34, TOOTH * 0.8],
        [0.34, TOOTH * 0.8],
        [0.66, -TOOTH],
      ] as const
    ).map(([by, out]): Corner => {
      // prettier-ignore
      const r = size + out;
      return [Math.cos(turn + by * wide) * r, Math.sin(turn + by * wide) * r];
    }),
  );
}
/** Round holes in a cog, so everybody sees it turn. */
export const holesOf = (
  size: Size,
): readonly { readonly x: number; readonly y: number; readonly r: number }[] => {
  // prettier-ignore
  const count = size + 2;
  return Array.from({ length: count }, (_, n) => {
    const turn = ((n + 0.5) / count) * FULL;
    return { x: Math.cos(turn) * size * 0.58, y: Math.sin(turn) * size * 0.58, r: 0.1 + size * 0.075 }; // prettier-ignore
  });
};

const near = (value: number, step: number) => value - Math.round(value / step) * step;
/**
 * How every cog is turned when the hamster's one stands at 0, so that teeth meet gaps. Nothing for
 * cogs that are reached by a belt, or not at all.
 */
export function phasesOf(spots: readonly Spot[], { steps }: Run): readonly number[] {
  const phases = spots.map(() => 0);
  const order = steps
    .flatMap((step, n) => (step === null ? [] : [{ n, step }]))
    .sort((a, b) => a.step - b.step);
  for (const { n, step } of order) {
    if (!step) continue;
    const cog = spots[n]!;
    const from = order.find((one) => one.step === step - 1 && touches(spots[one.n]!, cog));
    if (!from) continue;
    const before = spots[from.n]!;
    const angle = Math.atan2(cog.y - before.y, cog.x - before.x);
    const [a, b] = [teethOf(before.size), teethOf(cog.size)];
    phases[n] = near(angle + Math.PI - Math.PI / b + ((angle - phases[from.n]!) * a) / b, FULL / b);
  }
  return phases;
}

// ---- Belts ------------------------------------------------------------------------------------------------

/** A belt runs round a drum on each cog. The drums are as big for each other as the cogs are. */
export const drumOf = (size: Size): number => 0.18 + size * 0.42;
/** The way of a belt, closed, as corners close together. It runs clockwise round the first cog. */
export function beltPath(
  a: Peg & { readonly size: Size },
  b: Peg & { readonly size: Size },
  crossed: boolean,
): readonly Corner[] {
  // prettier-ignore
  const [ra, rb] = [drumOf(a.size), drumOf(b.size)];
  const far = distance(a, b);
  const to = Math.atan2(b.y - a.y, b.x - a.x);
  // The straight pieces touch both drums at this angle from the line between them.
  const lean = Math.acos((crossed ? ra + rb : ra - rb) / far);
  const arc = (at: Peg, r: number, from: number, by: number): readonly Corner[] => {
    const count = Math.max(4, Math.ceil(Math.abs(by) / 0.2));
    return Array.from({ length: count + 1 }, (_, n) => {
      const turn = from + (by * n) / count;
      return [at.x + Math.cos(turn) * r, at.y + Math.sin(turn) * r];
    });
  };
  const roundA = arc(a, ra, to + lean, FULL - lean * 2);
  return crossed
    ? [...roundA, ...arc(b, rb, to + Math.PI - lean, -(FULL - lean * 2))]
    : [...roundA, ...arc(b, rb, to - lean, lean * 2)];
}
/** Marks on a belt, evenly spread and moved on by `on`. */
export function alongBelt(
  path: readonly Corner[],
  count: number,
  on: number,
): readonly { readonly x: number; readonly y: number; readonly turn: number }[] {
  // prettier-ignore
  const ends = path.map((_, n) => path[(n + 1) % path.length]!);
  const long = path.map(([x, y], n) => Math.hypot(ends[n]![0] - x, ends[n]![1] - y));
  const whole = long.reduce((sum, one) => sum + one, 0);
  return Array.from({ length: count }, (_, k) => {
    let left = (((on + (k / count) * whole) % whole) + whole) % whole;
    let n = 0;
    while (left > long[n]! && n < path.length - 1) left -= long[n++]!;
    const t = long[n] ? left / long[n]! : 0;
    const [[ax, ay], [bx, by]] = [path[n]!, ends[n]!];
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, turn: Math.atan2(by - ay, bx - ax) };
  });
}
/** How far a belt has come when the hamster's cog has turned this much. */
export const beltAt = (spots: readonly Spot[], { a }: Belt, { turns }: Run, turned: number) =>
  turned * (turns[a] ?? 0) * drumOf(spots[a]?.size ?? 1);

// ---- Arrows -------------------------------------------------------------------------------------------------

/** An arrow that goes round (0, 0), open at the back where a dancer's head would hide it. */
export function arrowOutline(way: Way, r: number, thick: number, more = 0): readonly Corner[] {
  const [inner, outer] = [r - thick / 2 - more, r + thick / 2 + more];
  // From behind on one side, round the front, to behind on the other one.
  const from = -Math.PI / 2 + way * (0.62 - more / r);
  const by = way * (FULL - 2.05 + (more * 1.2) / r);
  const count = 26;
  const round = (size: number) =>
    Array.from({ length: count + 1 }, (_, n): Corner => {
      const turn = from + (by * n) / count;
      return [Math.cos(turn) * size, Math.sin(turn) * size];
    });
  const end = from + by;
  const head = thick * 1.15 + more * 1.7;
  const tip = end + way * ((thick * 1.7 + more * 2) / r);
  return [
    ...round(outer),
    [Math.cos(end) * (r + head), Math.sin(end) * (r + head)],
    [Math.cos(tip) * r, Math.sin(tip) * r],
    [Math.cos(end) * (r - head), Math.sin(end) * (r - head)],
    ...[...round(inner)].reverse(),
  ];
}
export const cornersToPath = (corners: readonly Corner[]): string =>
  `M${corners.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')}z`;
/** How far from the middle of a cog its arrows lie: a wish outside, what it does further in. */
export const WISH = (size: number): number => Math.max(0.98, size * 0.8);
export const TELL = (size: number): number => Math.max(0.62, size * 0.5);

// ---- The machine at work ------------------------------------------------------------------------------------

/** How far everything has turned. One of these belongs to every picture of a machine. */
export class Drive {
  /** How far the hamster's cog has turned, clockwise. */
  turned = 0;
  private number = -1;
  private key = '';
  private run?: Run;
  private spots: readonly Spot[] = [];
  private belts: readonly Belt[] = [];
  private phases: readonly number[] = [];
  private angles: number[] = [];
  private spins: number[] = [];
  private strands: number[] = [];

  /** Another machine, or another cog in it. */
  take(number: number, spots: readonly Spot[], belts: readonly Belt[], now: Run) {
    if (number !== this.number) {
      this.number = number;
      this.turned = 0;
      this.key = '';
      this.angles = [];
      this.spins = [];
      this.strands = belts.map(() => 0);
    }
    // The hamster has moved, or a belt is crossed: from here on everything turns another way.
    const drives = `${now.steps.indexOf(0)} ${belts.map(({ crossed }) => +crossed).join('')}`;
    const key = `${drives} ${spots.map((spot) => spot?.size ?? 0).join('')}`;
    if (key === this.key) return;
    const other = !!this.key && !this.key.startsWith(`${drives} `);
    this.key = key;
    this.run = now;
    this.spots = spots;
    this.belts = belts;
    if (other) return this.rest();
    this.phases = phasesOf(spots, now);
    spots.forEach((_, n) => {
      this.spins[n] ??= 0;
      // What stands still stays as it is; what is reached fits its teeth in.
      if (now.steps[n] !== null || this.angles[n] === undefined) this.angles[n] = this.at(n);
    });
  }
  /** It goes on from how everything lies there now. */
  private rest() {
    this.phases = [...this.angles];
    this.turned = 0;
  }
  /** The rounds are counted from the start. */
  again() {
    this.rest();
    this.spins = this.spins.map(() => 0);
  }
  private at = (n: number) => (this.phases[n] ?? 0) + (this.run?.turns[n] ?? 0) * this.turned;
  /** The hamster's cog turns on by this much, unless everything is stuck. */
  step(by: number) {
    const { run } = this;
    if (!run || run.stuck || !by) return;
    this.turned += by;
    run.turns.forEach((turn, n) => {
      if (turn === null) return;
      this.angles[n] = this.at(n);
      this.spins[n] = (this.spins[n] ?? 0) + turn * by;
    });
    this.belts.forEach((belt, n) => {
      this.strands[n] = (this.strands[n] ?? 0) + beltAt(this.spots, belt, run, by);
    });
  }
  /** How a cog lies there now. */
  angle = (n: number): number => this.angles[n] ?? 0;
  /** How far whoever stands on it has been carried round. */
  spin = (n: number): number => this.spins[n] ?? 0;
  strand = (n: number): number => this.strands[n] ?? 0;
  /** So many whole rounds. */
  rounds = (n: number): number => Math.floor(Math.abs(this.spin(n)) / FULL + 0.02);
}
/** How far the hamster's cog turns in so many seconds. In a calm picture it goes slowly. */
export function turnBy(seconds: number, turned: number, rounds: number, calm: boolean): number {
  if (!rounds) return ((seconds * FULL) / TURN) * (calm ? 0.35 : 1);
  return Math.min((seconds * FULL) / roundTime(rounds), Math.max(0, rounds * FULL - turned));
}
