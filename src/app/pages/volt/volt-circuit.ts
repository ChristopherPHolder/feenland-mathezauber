/**
 * How current flows in The Dark Doll's House. Nothing here is scripted: a lamp shines when current
 * really runs through it, and two lamps in a row really are weaker than one.
 */

/**
 * Where a cable can be fixed: `b+`, `b-`, `l1a`, `l1b`, `s1a`, `s1b`, `ga`, `gb`; `j1` is a joint. A
 * switch with two ways has a third foot, `s1c`, that is always joined to one of the other two.
 */
export type Foot = string;
export interface Cable {
  readonly a: Foot;
  readonly b: Foot;
}
export interface Circuit {
  /** The numbers of the lamps and of the switches. */
  readonly lamps: readonly number[];
  readonly switches: readonly number[];
  readonly cables: readonly Cable[];
  /** Switches that are closed. One with two ways leads to its foot `b` then, and to `a` otherwise. */
  readonly closed: readonly number[];
  /** The switches with two ways. */
  readonly ways?: readonly number[];
  /** Lamps that are not in their socket, or broken: nothing gets through. */
  readonly out?: readonly number[];
  /** There is something in the gap that lets the current through. */
  readonly bridged?: boolean;
}
export interface Flow {
  /** The current through every lamp: 1 is a lamp that has the battery for itself. */
  readonly glow: Readonly<Record<number, number>>;
  /** The way it runs through every lamp: 1 from foot `a` to foot `b`, −1 the other way. */
  readonly turns: Readonly<Record<number, -1 | 0 | 1>>;
  /** The current found a way from + to − without any lamp: the battery gets hot, nothing shines. */
  readonly short: boolean;
  /** Which feet are joined to each other without a lamp between them. */
  readonly nodeOf: (foot: Foot) => number;
}

/** What the switches join, the way they stand now. */
const joined = ({ closed, ways = [] }: Circuit): readonly (readonly [Foot, Foot])[] => [
  ...closed.filter((n) => !ways.includes(n)).map((n) => [`s${n}a`, `s${n}b`] as const),
  ...ways.map((n) => [`s${n}c`, closed.includes(n) ? `s${n}b` : `s${n}a`] as const),
];

/** Feet that are joined by cables, closed switches and a full gap are one and the same place. */
function nodes(circuit: Circuit): (foot: Foot) => number {
  const parent = new Map<Foot, Foot>();
  const root = (foot: Foot): Foot => {
    const up = parent.get(foot);
    if (up === undefined) {
      parent.set(foot, foot);
      return foot;
    }
    return up === foot ? foot : root(up);
  };
  const join = (a: Foot, b: Foot) => void parent.set(root(a), root(b));
  for (const { a, b } of circuit.cables) join(a, b);
  for (const [a, b] of joined(circuit)) join(a, b);
  if (circuit.bridged) join('ga', 'gb');
  const numbers = new Map<Foot, number>();
  return (foot) => {
    const at = root(foot);
    if (!numbers.has(at)) numbers.set(at, numbers.size);
    return numbers.get(at)!;
  };
}

export function flow(circuit: Circuit): Flow {
  const nodeOf = nodes(circuit);
  const [plus, minus] = [nodeOf('b+'), nodeOf('b-')];
  const lamps = circuit.lamps.filter((n) => !circuit.out?.includes(n));
  const dark = Object.fromEntries(circuit.lamps.map((n) => [n, 0 as const]));
  if (plus === minus) return { glow: dark, turns: dark, short: true, nodeOf };
  const ends = lamps.map((n) => [nodeOf(`l${n}a`), nodeOf(`l${n}b`)] as const);
  const size = Math.max(plus, minus, ...ends.flat()) + 1;
  // Every place has a height between 1 at + and 0 at −; it is the mean of the places its lamps lead to.
  const height: number[] = Array.from({ length: size }, (_, at) => (at === plus ? 1 : 0));
  // A dead end takes the height of its only neighbour, so nothing flows there.
  const near = height.flatMap((_, at) => {
    if (at === plus || at === minus) return [];
    const next = ends.flatMap(([a, b]) => (a === b ? [] : a === at ? [b] : b === at ? [a] : []));
    return next.length ? [{ at, next }] : [];
  });
  for (let round = 0, moved = 1; round < 400 && moved > 1e-9; round++) {
    moved = 0;
    for (const { at, next } of near) {
      const now = next.reduce((sum, to) => sum + height[to]!, 0) / next.length;
      moved = Math.max(moved, Math.abs(now - height[at]!));
      height[at] = now;
    }
  }
  const glow: Record<number, number> = { ...dark };
  const turns: Record<number, -1 | 0 | 1> = { ...dark };
  lamps.forEach((n, i) => {
    const [a, b] = ends[i]!;
    const through = Math.abs(height[a]! - height[b]!);
    if (through < 0.02) return;
    glow[n] = Math.round(through * 100) / 100;
    turns[n] = height[a]! > height[b]! ? 1 : -1;
  });
  return { glow, turns, short: false, nodeOf };
}

export const lit = (circuit: Circuit): readonly number[] => {
  const { glow } = flow(circuit);
  return circuit.lamps.filter((n) => glow[n]! > 0);
};
/** Every way the switches can be: none closed, one closed, … all closed. */
export const positions = (switches: readonly number[]): readonly (readonly number[])[] =>
  switches.reduce<readonly (readonly number[])[]>(
    (all, n) => all.flatMap((closed) => [closed, [...closed, n]]),
    [[]],
  );

/**
 * Which way the current runs through every cable, from + round to −: 1 from `a` to `b`, −1 the other
 * way, 0 if it is still. For this every cable is a little bit of a hindrance, as real ones are.
 */
export function runs(circuit: Circuit): readonly (-1 | 0 | 1)[] {
  const { cables, bridged, lamps, out } = circuit;
  const still = () => cables.map(() => 0 as const);
  const { glow, short } = flow(circuit);
  if (short || !lamps.some((n) => glow[n]! > 0)) return still();
  const EASY = 40;
  const links: readonly (readonly [Foot, Foot, number])[] = [
    ...cables.map(({ a, b }) => [a, b, EASY] as const),
    ...joined(circuit).map(([a, b]) => [a, b, EASY] as const),
    ...(bridged ? [['ga', 'gb', EASY] as const] : []),
    ...lamps.filter((n) => !out?.includes(n)).map((n) => [`l${n}a`, `l${n}b`, 1] as const),
  ];
  const feet = [...new Set(links.flatMap(([a, b]) => [a, b]))];
  const height = new Map<Foot, number>(feet.map((foot) => [foot, foot === 'b+' ? 1 : 0]));
  const near = new Map(
    feet.map((foot) => [
      foot,
      links.flatMap(([a, b, by]) => (a === foot ? [[b, by] as const] : b === foot ? [[a, by] as const] : [])), // prettier-ignore
    ]),
  );
  for (let round = 0; round < 1500; round++)
    for (const foot of feet) {
      if (foot === 'b+' || foot === 'b-') continue;
      const to = near.get(foot)!;
      const all = to.reduce((sum, [, by]) => sum + by, 0);
      height.set(foot, to.reduce((sum, [other, by]) => sum + by * height.get(other)!, 0) / all);
    }
  return cables.map(({ a, b }) => {
    const through = EASY * (height.get(a)! - height.get(b)!);
    return Math.abs(through) < 0.05 ? 0 : through > 0 ? 1 : -1;
  });
}
