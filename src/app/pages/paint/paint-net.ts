/** A town as a net: corners, and the streets between them. No page, no pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Street {
  readonly a: number;
  readonly b: number;
  /** How far the middle is pushed to the side, as a share of the length; 0 is a straight street. */
  readonly bend?: number;
  /** Only from `a` to `b`. */
  readonly oneWay?: boolean;
}
export interface Town {
  /** The town stands on a field of so many places; the corners may lie between them. */
  readonly cols: number;
  readonly rows: number;
  readonly corners: readonly Point[];
  readonly streets: readonly Street[];
  /** Where every truck stands. Null: the child chooses. */
  readonly starts: readonly (number | null)[];
  /** So many streets a full tank paints. Null: it never runs out. */
  readonly tank: number | null;
  /** The corners with a paint shop. */
  readonly shops: readonly number[];
  /** One of these streets is built, or closed, before the painting starts. */
  readonly choice: { readonly kind: 'build' | 'close'; readonly streets: readonly number[] } | null;
  /** Islands in a lake with bridges, or a town. */
  readonly lake: boolean;
  /** A picture that must not be laid on its side. */
  readonly upright?: boolean;
  /** The corner with the flag: the way has to end there. */
  readonly goal?: number;
  /** The golden street: it is painted last of all. */
  readonly last?: number;
  /** Every street wants one of two colours, and the truck changes its own after every street. */
  readonly colors?: readonly (0 | 1)[];
  /** This street is closed until somebody has been at the corner with the key. */
  readonly gate?: { readonly street: number; readonly key: number };
  /** The two ends of a tunnel: whoever is at one of them is at the other one, too. */
  readonly tunnel?: readonly [number, number];
  /** Between the two halves of the town there is a river: here, on the field. */
  readonly river?: number;
  /** So often somebody may drive over a painted street, on a plank. */
  readonly planks?: number;
}
export interface Step {
  readonly street: number;
  readonly truck: number;
  readonly from: number;
  readonly to: number;
  /** On a plank, over paint that is still wet. */
  readonly over?: boolean;
}
/** Where things stand: enough to know what is possible next. */
export interface Standing {
  readonly town: Town;
  readonly at: readonly (number | null)[];
  readonly trail: readonly Step[];
  readonly chosen: number | null;
}

export const otherEnd = ({ a, b }: Street, from: number): number => (from === a ? b : a);

/** Whether this street is there at all: some have to be built first, and one may be closed. */
export function isThere({ town, chosen }: Standing, street: number): boolean {
  const { choice } = town;
  if (!choice?.streets.includes(street)) return true;
  return choice.kind === 'build' ? chosen === street : chosen !== street;
}
export const isPainted = ({ trail }: Standing, street: number): boolean =>
  trail.some((step) => step.street === street);
/** The streets that are still white. */
export const whiteStreets = (now: Standing): readonly number[] =>
  now.town.streets.flatMap((_, n) => (isThere(now, n) && !isPainted(now, n) ? [n] : []));

/** So many streets the paint in this truck is good for. */
export function paintLeft({ town, trail }: Standing, truck: number): number {
  if (town.tank === null) return Infinity;
  let left = town.tank;
  for (const step of trail)
    if (step.truck === truck) left = town.shops.includes(step.to) ? town.tank : left - 1;
  return left;
}
/** So many planks are still on the truck. */
export const planksLeft = ({ town, trail }: Standing): number =>
  (town.planks ?? 0) - trail.filter(({ over }) => over).length;
/** Whether somebody has fetched the key, or there is none. */
export const hasKey = ({ town: { gate }, trail, at }: Standing): boolean =>
  !gate || at.includes(gate.key) || trail.some(({ from, to }) => from === gate.key || to === gate.key); // prettier-ignore
/** The colour the truck has now, where streets want a certain one. */
export const colorNow = ({ trail }: Standing): 0 | 1 => (trail.length % 2) as 0 | 1;
/** Why this white street has to wait, although it is there. */
export function waits(now: Standing, street: number): 'last' | 'color' | 'gate' | null {
  const { last, colors, gate } = now.town;
  if (last === street && whiteStreets(now).length > 1) return 'last';
  if (colors && colors[street] !== colorNow(now)) return 'color';
  return gate?.street === street && !hasKey(now) ? 'gate' : null;
}
/** The corners somebody is at who stands here: a tunnel has two ends. */
export const mouths = ({ tunnel }: Town, corner: number): readonly number[] =>
  tunnel?.includes(corner) ? tunnel : [corner];
/** The end where somebody who stands here drives into this street; null: it does not begin here. */
export function entry(town: Town, street: number, corner: number): number | null {
  const { a, b, oneWay } = town.streets[street]!;
  const here = mouths(town, corner);
  return here.includes(a) ? a : here.includes(b) && !oneWay ? b : null;
}
/** Where this truck can go from where it stands. */
export function openStreets(now: Standing, truck: number): readonly number[] {
  const from = now.at[truck];
  if (from === null || from === undefined || paintLeft(now, truck) < 1) return [];
  if (now.town.choice && now.chosen === null) return [];
  const plank = planksLeft(now) > 0;
  return now.town.streets.flatMap((_, n) => {
    if (entry(now.town, n, from) === null || !isThere(now, n)) return [];
    return (isPainted(now, n) ? plank : waits(now, n) === null) ? [n] : [];
  });
}
/** The corner this truck comes to on that street. */
export const goesTo = ({ town, at }: Standing, truck: number, street: number): number =>
  otherEnd(town.streets[street]!, entry(town, street, at[truck]!)!);
export function drive(now: Standing, truck: number, street: number): Standing {
  const from = entry(now.town, street, now.at[truck]!)!;
  const to = goesTo(now, truck, street);
  const over = isPainted(now, street) ? { over: true } : {};
  return {
    ...now,
    at: now.at.map((corner, n) => (n === truck ? to : corner)),
    trail: [...now.trail, { street, truck, from, to, ...over }],
  };
}
export const allPainted = (now: Standing): boolean =>
  !(now.town.choice && now.chosen === null) && !whiteStreets(now).length;
/** Everything is painted, and where there is a flag, a truck stands there. */
export const isDone = (now: Standing): boolean =>
  allPainted(now) && (now.town.goal === undefined || now.at.includes(now.town.goal));
/** Nobody can go anywhere, although the town is not done. */
export const isStuck = (now: Standing): boolean =>
  now.at.every((corner) => corner !== null) &&
  !(now.town.choice && now.chosen === null) &&
  !isDone(now) &&
  now.at.every((_, truck) => !openStreets(now, truck).length);

export const startOf = (town: Town): Standing => ({
  town,
  at: town.starts,
  trail: [],
  chosen: null,
});

/** All the ways to begin: for a town where the child chooses the corner, one for every corner. */
function beginnings(now: Standing): readonly Standing[] {
  const { town } = now;
  if (town.choice && now.chosen === null)
    return town.choice.streets.flatMap((chosen) => beginnings({ ...now, chosen }));
  const free = now.at.indexOf(null);
  if (free < 0) return [now];
  return town.corners.flatMap((_, corner) =>
    beginnings({ ...now, at: now.at.map((at, n) => (n === free ? corner : at)) }),
  );
}
/** One way to paint everything from here, or null when there is none. */
export function solve(now: Standing): Standing | null {
  // So many steps at most; the towns are small, and nobody waits for longer than this.
  let steps = 200_000;
  const search = (at: Standing): Standing | null => {
    if (isDone(at)) return at;
    if (--steps < 0) return null;
    for (let truck = 0; truck < at.at.length; truck++) {
      // The trucks do not meet: whatever the first one does could also be done before the second.
      if (truck < (at.trail.at(-1)?.truck ?? 0) && at.town.tank === null) continue;
      for (const street of openStreets(at, truck)) {
        const found = search(drive(at, truck, street));
        if (found) return found;
      }
    }
    return null;
  };
  // Where the paint is no matter, the first trucks go first; so every order of trucks is found.
  for (const begin of beginnings(now)) {
    const found = search(begin);
    if (found) return found;
  }
  return null;
}
export const canBeDone = (now: Standing): boolean => solve(now) !== null;

/** How many streets meet at every corner. */
export const meeting = (streets: readonly Street[], corners: number): readonly number[] =>
  Array.from({ length: corners }, (_, n) => streets.filter(({ a, b }) => a === n || b === n).length); // prettier-ignore

/** Somebody drives anywhere until there is no way on. */
export function drift(town: Town, random: () => number): Standing {
  const any = <T>(of: readonly T[]): T => of[Math.floor(random() * of.length)]!;
  let now = any(beginnings(startOf(town)));
  for (;;) {
    const moves = now.at.flatMap((_, truck) => openStreets(now, truck).map((street) => [truck, street] as const)); // prettier-ignore
    if (!moves.length || isDone(now)) return now;
    now = drive(now, ...any(moves));
  }
}
/** How often somebody who drives anywhere gets stuck: 0 is a town that nobody can get wrong. */
export function trapShare(town: Town, random: () => number, tries = 40): number {
  let stuck = 0;
  for (let n = 0; n < tries; n++) if (!isDone(drift(town, random))) stuck++;
  return stuck / tries;
}
