/**
 * What the game knows about the solar system. Sizes, distances and years come from NASA's planetary
 * fact sheet (nssdc.gsfc.nasa.gov/planetary/factsheet). Only things that will still be true when
 * this child is grown up are asked: never how many moons a planet has, because more are found every
 * few years.
 */
export const PLANETS = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
] as const;
export type Planet = (typeof PLANETS)[number];
/** The Sun is no planet, but it belongs into the row of sizes. */
export type Body = Planet | 'sun';

/** How many Earths fit side by side into each of them. */
export const EARTHS: Readonly<Record<Body, number>> = {
  sun: 109,
  mercury: 0.383,
  venus: 0.949,
  earth: 1,
  mars: 0.532,
  jupiter: 11.21,
  saturn: 9.45,
  uranus: 4.01,
  neptune: 3.88,
};
/** How many days a planet takes for one trip round the Sun. */
export const YEAR_DAYS: Readonly<Record<Planet, number>> = {
  mercury: 88,
  venus: 224.7,
  earth: 365.2,
  mars: 687,
  jupiter: 4331,
  saturn: 10747,
  uranus: 30589,
  neptune: 59800,
};
export const pathOf = (planet: Planet): number => PLANETS.indexOf(planet);

/** Venus is almost as big as the Earth, and Neptune as Uranus: they fit into each other's ring. */
const ALMOST = 0.07;
/** Does a body fill a ring made for another one? */
export function fitOf(body: Body, ring: Body): 'fits' | 'big' | 'small' {
  const share = EARTHS[body] / EARTHS[ring];
  if (Math.abs(share - 1) <= ALMOST) return 'fits';
  return share > 1 ? 'big' : 'small';
}

/** What makes a planet special. Each of these is true of one planet only. */
export const FACTS = {
  closest: 'mercury',
  smallest: 'mercury',
  fastest: 'mercury',
  hottest: 'venus',
  clouds: 'venus',
  slowSpin: 'venus',
  home: 'earth',
  sea: 'earth',
  oneMoon: 'earth',
  red: 'mars',
  rovers: 'mars',
  volcano: 'mars',
  biggest: 'jupiter',
  spot: 'jupiter',
  shortDay: 'jupiter',
  rings: 'saturn',
  floats: 'saturn',
  lying: 'uranus',
  found: 'uranus',
  farthest: 'neptune',
  longYear: 'neptune',
  wind: 'neptune',
} as const satisfies Readonly<Record<string, Planet>>;
export type Fact = keyof typeof FACTS;
export const FACT_IDS = Object.keys(FACTS) as readonly Fact[];
export const factsOf = (planet: Planet): readonly Fact[] =>
  FACT_IDS.filter((fact) => FACTS[fact] === planet);

/** The sign a planet wears while the star map helps. */
export const MAIN_FACT: Readonly<Record<Planet, Fact>> = {
  mercury: 'fastest',
  venus: 'hottest',
  earth: 'home',
  mars: 'red',
  jupiter: 'biggest',
  saturn: 'rings',
  uranus: 'lying',
  neptune: 'farthest',
};

/** Where a rocket is sent. */
export type Wish =
  | { readonly kind: 'name'; readonly planet: Planet }
  | { readonly kind: 'fact'; readonly fact: Fact }
  /** The third planet from the Sun. */
  | { readonly kind: 'nth'; readonly n: number }
  /** Between two neighbours, or one path further in or out. */
  | { readonly kind: 'between'; readonly planet: Planet }
  | { readonly kind: 'next'; readonly of: Planet; readonly way: 'in' | 'out' }
  | Clues;
/** Two clues that only one planet goes with: how big it is, and on which side of another one. */
export interface Clues {
  readonly kind: 'clues';
  readonly planet: Planet;
  readonly size: 'bigger' | 'smaller';
  readonly than: Planet;
  readonly way: 'in' | 'out';
  readonly of: Planet;
}

export function goalOf(wish: Wish): Planet {
  switch (wish.kind) {
    case 'name':
    case 'between':
    case 'clues':
      return wish.planet;
    case 'fact':
      return FACTS[wish.fact];
    case 'nth':
      return PLANETS[wish.n - 1]!;
    case 'next':
      return PLANETS[pathOf(wish.of) + (wish.way === 'out' ? 1 : -1)]!;
  }
}

type Clue = Pick<Clues, 'size' | 'than' | 'way' | 'of'>;
const sizeFits = (planet: Planet, { size, than }: Clue): boolean =>
  planet !== than && EARTHS[planet] > EARTHS[than] === (size === 'bigger');
const wayFits = (planet: Planet, { way, of }: Clue): boolean =>
  way === 'in' ? pathOf(planet) < pathOf(of) : pathOf(planet) > pathOf(of);
/** Everybody the two clues mean, and everybody one of them alone would mean. */
export const meantBy = (clue: Clue) => ({
  both: PLANETS.filter((one) => sizeFits(one, clue) && wayFits(one, clue)),
  size: PLANETS.filter((one) => sizeFits(one, clue)),
  way: PLANETS.filter((one) => wayFits(one, clue)),
});
/** All pairs of clues that lead to this planet and to no other. Neither of them is enough alone. */
export function cluesFor(planet: Planet): readonly Clues[] {
  const others = PLANETS.filter((one) => one !== planet);
  return others.flatMap((than) =>
    // Whether Venus or the Earth is the bigger one is nothing a child can see.
    fitOf(planet, than) === 'fits'
      ? []
      : others.flatMap((of) => {
          // Two clues about one and the same planet read like a slip.
          if (of === than) return [];
          const size = EARTHS[planet] > EARTHS[than] ? 'bigger' : 'smaller';
          const way = pathOf(planet) < pathOf(of) ? 'in' : 'out';
          const clue = { size, than, way, of } as const;
          const meant = meantBy(clue);
          return meant.both.length === 1 && meant.size.length > 1 && meant.way.length > 1
            ? [{ kind: 'clues', planet, ...clue } as const]
            : [];
        }),
  );
}
/** Every path the rocket crosses costs one drop of fuel. */
export const wayBetween = (from: Planet, to: Planet): number => Math.abs(pathOf(from) - pathOf(to));

/** The fuel for seeing all of them on the shortest trip: first to the nearer end, then back. */
export function shortestTrip(from: Planet, goals: readonly Planet[]): number {
  if (!goals.length) return 0;
  const start = pathOf(from);
  const paths = goals.map(pathOf);
  const inner = Math.max(0, start - Math.min(...paths));
  const outer = Math.max(0, Math.max(...paths) - start);
  return inner + outer + Math.min(inner, outer);
}
/** The fuel for seeing them one after the other, just as they are listed. */
export function listedTrip(from: Planet, goals: readonly Planet[]): number {
  let at = from;
  let sum = 0;
  for (const goal of goals) {
    sum += wayBetween(at, goal);
    at = goal;
  }
  return sum;
}

/**
 * How many flights it takes at least to see all of these with a small tank, filled up wherever
 * there is a pump. Null when the rocket would be stuck.
 */
export function fewestFlights(
  from: { readonly at: Planet; readonly fuel: number },
  goals: readonly Planet[],
  pumps: readonly Planet[],
  tank: number,
): number | null {
  interface Stop {
    readonly at: number;
    readonly fuel: number;
    readonly left: number;
  }
  const bit = PLANETS.map((planet) => {
    const n = goals.indexOf(planet);
    return n < 0 ? 0 : 1 << n;
  });
  const full = PLANETS.map((planet) => pumps.includes(planet));
  let stops: Stop[] = [{ at: pathOf(from.at), fuel: from.fuel, left: (1 << goals.length) - 1 }];
  const seen = new Set<number>();
  for (let flights = 0; stops.length; flights++) {
    if (stops.some(({ left }) => !left)) return flights;
    const next: Stop[] = [];
    for (const { at, fuel, left } of stops)
      for (let to = 0; to < PLANETS.length; to++) {
        const way = Math.abs(to - at);
        if (!way || way > fuel) continue;
        const stop = {
          at: to,
          fuel: full[to] ? tank : fuel - way,
          left: left & ~bit[to]!,
        };
        const key = (stop.left * 32 + stop.fuel) * 8 + to;
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(stop);
      }
    stops = next;
  }
  return null;
}
