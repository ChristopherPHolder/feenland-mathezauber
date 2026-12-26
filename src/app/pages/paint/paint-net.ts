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
}
export interface Step {
  readonly street: number;
  readonly truck: number;
  readonly from: number;
  readonly to: number;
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
/** Where this truck can go from where it stands. */
export function openStreets(now: Standing, truck: number): readonly number[] {
  const from = now.at[truck];
  if (from === null || from === undefined || paintLeft(now, truck) < 1) return [];
  if (now.town.choice && now.chosen === null) return [];
  return now.town.streets.flatMap(({ a, b, oneWay }, n) =>
    (a === from || (b === from && !oneWay)) && isThere(now, n) && !isPainted(now, n) ? [n] : [],
  );
}
export function drive(now: Standing, truck: number, street: number): Standing {
  const from = now.at[truck]!;
  const to = otherEnd(now.town.streets[street]!, from);
  return {
    ...now,
    at: now.at.map((corner, n) => (n === truck ? to : corner)),
    trail: [...now.trail, { street, truck, from, to }],
  };
}
export const allPainted = (now: Standing): boolean =>
  !(now.town.choice && now.chosen === null) && !whiteStreets(now).length;
/** Nobody can go anywhere, although there are white streets left. */
export const isStuck = (now: Standing): boolean =>
  now.at.every((corner) => corner !== null) &&
  !(now.town.choice && now.chosen === null) &&
  !allPainted(now) &&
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
    if (allPainted(at)) return at;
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

/** How often somebody who drives anywhere gets stuck: 0 is a town that nobody can get wrong. */
export function trapShare(town: Town, random: () => number, tries = 40): number {
  const any = <T>(of: readonly T[]): T => of[Math.floor(random() * of.length)]!;
  let stuck = 0;
  for (let n = 0; n < tries; n++) {
    let now = any(beginnings(startOf(town)));
    for (;;) {
      const moves = now.at.flatMap((_, truck) => openStreets(now, truck).map((street) => [truck, street] as const)); // prettier-ignore
      if (!moves.length) break;
      now = drive(now, ...any(moves));
    }
    if (!allPainted(now)) stuck++;
  }
  return stuck / tries;
}
