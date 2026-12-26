import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { pick, type Random, shuffle } from '../../core/random';
import { planetsLevels } from './planets-cards';
import {
  type Body,
  cluesFor,
  EARTHS,
  type Fact,
  FACT_IDS,
  FACTS,
  fewestFlights,
  fitOf,
  goalOf,
  listedTrip,
  type Planet,
  PLANETS,
  shortestTrip,
  type Wish,
} from './planets-sky';

// ---- The rules of a task ---------------------------------------------------------------------------

/** The comet sweeps planets off their paths; the child puts them back. */
export interface PathRules {
  readonly kind: 'path';
  /** So many paths, counted from the Sun. */
  readonly paths: number;
  /** So many of the planets fly off. */
  readonly loose: number;
  /** All planets are to be seen in their places first. */
  readonly look: boolean;
  /** These are among those that fly off. */
  readonly surely?: readonly Planet[];
  /** They lie in the box wrapped in clouds: only one of these signs says who it is. */
  readonly veil?: readonly Fact[];
}
/** Some of the planets are back on the wrong paths: two at a time swap places. */
export interface SwapRules {
  readonly kind: 'swap';
  readonly paths: number;
  /** So many in every group that has traded its places round. */
  readonly groups: readonly number[];
}
/** Every body into the ring of its true size. */
export interface SizeRules {
  readonly kind: 'size';
  /** One of these sets. */
  readonly sets: readonly (readonly Body[])[];
  /** This one stands in its ring already, to measure the others by. */
  readonly given?: Body;
  /** So many more planets than rings: they stay in the box. */
  readonly spare?: number;
}
/** The rocket flies to every planet on its list, in any order. */
export interface FlyRules {
  readonly kind: 'fly';
  readonly stops: number;
  readonly wishes: readonly Wish['kind'][];
  readonly facts: readonly Fact[];
  /** The names stand beside the planets. */
  readonly names: boolean;
  /** More fuel than the shortest trip needs. */
  readonly spare: number;
  /** Just as the list says, the fuel would not do: the child has to plan. */
  readonly plan: boolean;
  /** It sets off from any planet, not from home. */
  readonly anywhere?: boolean;
  /** A small tank, and so many planets with a pump that fills it up. */
  readonly pumps?: number;
  readonly tank?: number;
}
export type TaskRules = PathRules | SwapRules | SizeRules | FlyRules;
export interface PlanetsStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly tasks: readonly TaskRules[];
}

const path = (paths: number, loose: number, look: boolean, surely?: Planet[]): PathRules => ({
  kind: 'path',
  paths,
  loose,
  look,
  surely,
});
const swap = (paths: number, ...groups: number[]): SwapRules => ({ kind: 'swap', paths, groups });
const size = (...sets: Body[][]): SizeRules => ({ kind: 'size', sets });
const more = (spare: number, given: Body | undefined, ...sets: Body[][]): SizeRules => ({
  kind: 'size',
  sets,
  given,
  spare,
});
const fly = (stops: number, spare: number, rules: Partial<FlyRules>): FlyRules => ({
  kind: 'fly',
  stops,
  wishes: ['fact'],
  facts: FACT_IDS,
  names: false,
  spare,
  plan: false,
  ...rules,
});
/** What most children have heard of or can see. */
const EASY: readonly Fact[] = [
  'closest',
  'hottest',
  'home',
  'red',
  'biggest',
  'rings',
  'lying',
  'farthest',
];
/** Signs that say who it is, and not where it belongs. */
const SIGNS = FACT_IDS.filter((fact) => fact !== 'closest' && fact !== 'farthest');
const KNOWN: readonly Fact[] = [...EASY, 'smallest', 'fastest', 'sea', 'longYear', 'wind'];
const EASY_SIGNS = SIGNS.filter((fact) => KNOWN.includes(fact));

/** The rounds by the number in the level's id. Their order in the game is in `planets-cards.ts`. */
const RULES: readonly (readonly TaskRules[])[] = [
  // The paths round the Sun.
  [path(4, 2, true), path(4, 4, true), path(4, 4, true)],
  [path(4, 4, false), path(6, 3, true, ['jupiter', 'saturn']), path(6, 6, true)],
  [path(6, 6, false), path(8, 4, true, ['uranus', 'neptune']), path(8, 5, true)],
  // All eight.
  [path(8, 4, false), path(8, 5, true), path(8, 6, true)],
  [path(8, 6, false), path(8, 8, true)],
  [path(8, 5, false), path(8, 8, false)],
  // Big and small.
  [
    size(['mercury', 'earth', 'jupiter'], ['mars', 'earth', 'saturn']),
    size(['mars', 'uranus', 'jupiter'], ['mercury', 'neptune', 'saturn']),
    size(['mercury', 'earth', 'uranus', 'jupiter'], ['mars', 'venus', 'neptune', 'saturn']),
  ],
  [
    size(['mercury', 'mars', 'earth'], ['mercury', 'mars', 'venus']),
    size(['earth', 'neptune', 'saturn', 'jupiter'], ['venus', 'uranus', 'saturn', 'jupiter']),
    size(['earth', 'jupiter', 'sun']),
  ],
  [
    size(
      ['mercury', 'mars', 'venus', 'uranus', 'saturn'],
      ['mercury', 'mars', 'earth', 'neptune', 'jupiter'],
    ),
    size([...PLANETS]),
  ],
  // Off with the rocket.
  [
    fly(2, 5, { names: true, facts: EASY }),
    fly(2, 5, { names: true, facts: EASY }),
    fly(3, 5, { names: true, facts: EASY }),
  ],
  [
    fly(2, 5, { wishes: ['fact', 'name'] }),
    fly(3, 5, { wishes: ['fact', 'name', 'fact'] }),
    fly(3, 5, {}),
  ],
  [
    fly(2, 4, { wishes: ['nth', 'next'] }),
    fly(3, 4, { wishes: ['between', 'nth', 'next'] }),
    fly(3, 4, { wishes: ['next', 'between', 'nth'] }),
  ],
  // The great tour.
  [
    fly(2, 1, { wishes: ['name'], names: true, plan: true }),
    fly(3, 1, { wishes: ['name'], plan: true }),
    fly(3, 0, { wishes: ['name', 'fact', 'name'], facts: EASY, plan: true }),
  ],
  [
    fly(3, 1, { plan: true }),
    fly(3, 0, { wishes: ['fact', 'nth', 'fact'], plan: true }),
    fly(4, 0, { wishes: ['fact', 'between', 'fact', 'name'], plan: true }),
  ],
  // 15: wrapped in clouds.
  [
    { ...path(6, 3, false, ['jupiter', 'saturn']), veil: EASY_SIGNS },
    { ...path(8, 4, false), veil: EASY_SIGNS },
    { ...path(8, 5, false), veil: SIGNS },
  ],
  // 16: back, but on the wrong paths.
  [swap(6, 2), swap(8, 2, 2), swap(8, 3, 2)],
  // 17: more planets than rings.
  [
    more(2, 'earth', ['mars', 'earth', 'saturn'], ['mercury', 'earth', 'neptune']),
    more(2, 'earth', ['mercury', 'earth', 'uranus', 'saturn'], ['mars', 'earth', 'neptune', 'jupiter']), // prettier-ignore
    more(2, undefined, ['mercury', 'venus', 'neptune', 'saturn'], ['mars', 'earth', 'uranus', 'jupiter']), // prettier-ignore
  ],
  // 18: two clues for one planet.
  [
    fly(1, 5, { wishes: ['clues'], names: true }),
    fly(2, 5, { wishes: ['clues'], anywhere: true }),
    fly(3, 5, { wishes: ['clues'], anywhere: true }),
  ],
  // 19: a small tank, and pumps on the way.
  [
    fly(1, 0, { wishes: ['name'], names: true, tank: 3, pumps: 1 }),
    fly(2, 0, { wishes: ['name', 'fact'], facts: EASY, tank: 3, pumps: 2 }),
    fly(3, 0, { wishes: ['fact', 'name'], facts: EASY, tank: 4, pumps: 1 }),
  ],
  // 20: something of everything.
  [
    swap(8, 4),
    { ...path(8, 4, false), veil: SIGNS },
    more(2, 'earth', ['mercury', 'earth', 'uranus', 'jupiter'], ['mars', 'earth', 'neptune', 'saturn']), // prettier-ignore
    fly(2, 0, { wishes: ['clues', 'fact'], tank: 3, pumps: 2 }),
  ],
];
/** The levels in the order they are played. */
export const planetsStages = stagesFrom<PlanetsStage>(
  planetsLevels,
  RULES.map((tasks, index) => ({ stage: index + 1, tasks })),
);
export const planetsStage = (id: string | null | undefined): PlanetsStage | undefined =>
  planetsStages.find(({ stage }) => id === `planets-${stage}`);

// ---- Making a task ---------------------------------------------------------------------------------

export interface PathTask {
  readonly kind: 'path';
  /** The planets of this sky, from the Sun outwards. */
  readonly planets: readonly Planet[];
  /** Those that fly off, in the order they lie in the box. */
  readonly loose: readonly Planet[];
  readonly look: boolean;
  /** What stands on the cloud round each of them. */
  readonly veil?: Readonly<Partial<Record<Planet, Fact>>>;
}
export interface SwapTask {
  readonly kind: 'swap';
  readonly planets: readonly Planet[];
  /** Who sits where at first, from the Sun outwards. */
  readonly mixed: readonly Planet[];
}
export interface SizeTask {
  readonly kind: 'size';
  /** From small to large: a ring for each of them. */
  readonly rings: readonly Body[];
  /** There may be some in the box that no ring is for. */
  readonly loose: readonly Body[];
}
export interface FlyTask {
  readonly kind: 'fly';
  readonly from: Planet;
  readonly wishes: readonly Wish[];
  readonly fuel: number;
  readonly names: boolean;
  /** Planets with a pump: landing there fills the tank. */
  readonly pumps?: readonly Planet[];
}
export type Task = PathTask | SwapTask | SizeTask | FlyTask;

/** Mixed, and never in the order it is about: that would give it away. */
function mixed<T>(random: Random, list: readonly T[]): readonly T[] {
  if (list.length < 2) return list;
  for (;;) {
    const next = shuffle(random, list);
    if (next.some((one, n) => one !== list[n])) return next;
  }
}

function openPath(rules: PathRules, random: Random): PathTask {
  const { paths, loose, look, surely = [], veil } = rules;
  const planets = PLANETS.slice(0, paths);
  const others = shuffle(
    random,
    planets.filter((planet) => !surely.includes(planet)),
  );
  const gone = new Set([...surely, ...others].slice(0, loose));
  const signs = veil && {
    veil: Object.fromEntries(
      [...gone].map((planet) => [
        planet,
        pick(
          random,
          veil.filter((fact) => FACTS[fact] === planet),
        ),
      ]),
    ),
  };
  return {
    kind: 'path',
    planets,
    loose: mixed(
      random,
      planets.filter((planet) => gone.has(planet)),
    ),
    look,
    ...signs,
  };
}
function openSwap({ paths, groups }: SwapRules, random: Random): SwapTask {
  const planets = PLANETS.slice(0, paths);
  const some = shuffle(random, planets);
  const mixed = [...planets];
  let from = 0;
  for (const count of groups) {
    const group = some.slice(from, (from += count));
    group.forEach((planet, n) => (mixed[PLANETS.indexOf(planet)] = group[(n + 1) % count]!));
  }
  return { kind: 'swap', planets, mixed };
}
function openSize({ sets, given, spare = 0 }: SizeRules, random: Random): SizeTask {
  const rings = [...pick(random, sets)].sort((a, b) => EARTHS[a] - EARTHS[b]);
  const wanted = rings.filter((ring) => ring !== given);
  // Nobody who would fit as well as the one it is for.
  const others = shuffle(
    random,
    PLANETS.filter((planet) => rings.every((ring) => fitOf(planet, ring) !== 'fits')),
  ).slice(0, spare);
  return { kind: 'size', rings, loose: mixed(random, [...wanted, ...others]) };
}

/** Wishes of these kinds that lead to this planet. */
function wishesFor(goal: Planet, kind: Wish['kind'], facts: readonly Fact[]): readonly Wish[] {
  const n = PLANETS.indexOf(goal);
  const [inner, outer] = [PLANETS[n - 1], PLANETS[n + 1]];
  switch (kind) {
    case 'name':
      return [{ kind, planet: goal }];
    case 'fact':
      return facts.filter((fact) => FACTS[fact] === goal).map((fact) => ({ kind, fact }));
    case 'nth':
      return [{ kind, n: n + 1 }];
    case 'between':
      return inner && outer ? [{ kind, planet: goal }] : [];
    case 'clues':
      return cluesFor(goal);
    case 'next':
      return [
        ...(inner ? [{ kind, of: inner, way: 'out' } as const] : []),
        ...(outer ? [{ kind, of: outer, way: 'in' } as const] : []),
      ];
  }
}
function openFly(rules: FlyRules, random: Random): FlyTask {
  const {
    stops,
    wishes: kinds,
    facts,
    names,
    spare,
    plan,
    anywhere,
    tank,
    pumps: wells = 0,
  } = rules;
  for (;;) {
    // The first flights set off from home, a tour from anywhere in the middle.
    const from = plan || anywhere ? pick(random, PLANETS.slice(1, 7)) : 'earth';
    const goals = shuffle(
      random,
      PLANETS.filter((planet) => planet !== from),
    ).slice(0, stops);
    const wishes = goals.map((goal, n) => {
      const some = wishesFor(goal, kinds[n % kinds.length]!, facts);
      return some.length ? pick(random, some) : null;
    });
    if (wishes.includes(null)) continue;
    if (tank) {
      const pumps = shuffle(
        random,
        PLANETS.filter((planet) => planet !== from && !goals.includes(planet)),
      ).slice(0, wells);
      const flights = (at: Planet, some: readonly Planet[]) =>
        fewestFlights({ at, fuel: tank }, goals, some, tank);
      // Every pump is needed for something, and nobody the tanker has helped is stuck again.
      if (
        pumps.some(
          (pump) =>
            flights(
              from,
              pumps.filter((one) => one !== pump),
            ) !== null,
        )
      )
        continue;
      if (PLANETS.some((at) => flights(at, pumps) === null)) continue;
      return { kind: 'fly', from, wishes: wishes as Wish[], fuel: tank, names, pumps };
    }
    const fuel = shortestTrip(from, goals) + spare;
    // On a tour the order of the list is a trap: it would need more than there is.
    if (plan && listedTrip(from, goals) <= fuel) continue;
    return { kind: 'fly', from, wishes: wishes as Wish[], fuel, names };
  }
}
export function openTask(rules: TaskRules, random: Random = Math.random): Task {
  switch (rules.kind) {
    case 'path':
      return openPath(rules, random);
    case 'swap':
      return openSwap(rules, random);
    case 'size':
      return openSize(rules, random);
    case 'fly':
      return openFly(rules, random);
  }
}
/** The tasks of a round, easy ones first. */
export const openRound = ({ tasks }: PlanetsStage, random: Random = Math.random): readonly Task[] =>
  tasks.map((rules) => openTask(rules, random));

/** How many moves a task takes at least. */
export function movesOf(task: Task): number {
  switch (task.kind) {
    case 'path':
      return task.loose.length;
    case 'swap': {
      // A group of three is right again after two swaps.
      const seen = new Set<Planet>();
      let moves = 0;
      for (const start of task.planets)
        for (let one = start; !seen.has(one); one = task.mixed[PLANETS.indexOf(one)]!) {
          seen.add(one);
          if (one !== start) moves++;
        }
      return moves;
    }
    case 'size':
      return task.rings.filter((ring) => task.loose.includes(ring)).length;
    case 'fly': {
      const goals = [...new Set(task.wishes.map(goalOf))];
      const { from, fuel, pumps } = task;
      return (pumps && fewestFlights({ at: from, fuel }, goals, pumps, fuel)) || goals.length;
    }
  }
}
