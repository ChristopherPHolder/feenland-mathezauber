import { pick, type Random, shuffle } from '../../core/random';
import {
  type Body,
  EARTHS,
  type Fact,
  FACT_IDS,
  FACTS,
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
}
/** Every body into the ring of its true size. */
export interface SizeRules {
  readonly kind: 'size';
  /** One of these sets. */
  readonly sets: readonly (readonly Body[])[];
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
}
export type TaskRules = PathRules | SizeRules | FlyRules;
export interface PlanetsStage {
  readonly stage: number;
  readonly tasks: readonly TaskRules[];
}

const path = (paths: number, loose: number, look: boolean, surely?: Planet[]): PathRules => ({
  kind: 'path',
  paths,
  loose,
  look,
  surely,
});
const size = (...sets: Body[][]): SizeRules => ({ kind: 'size', sets });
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

export const planetsStages: readonly PlanetsStage[] = (
  [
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
  ] satisfies TaskRules[][]
).map((tasks, index) => ({ stage: index + 1, tasks }));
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
}
export interface SizeTask {
  readonly kind: 'size';
  /** From small to large: a ring for each of them. */
  readonly rings: readonly Body[];
  readonly loose: readonly Body[];
}
export interface FlyTask {
  readonly kind: 'fly';
  readonly from: Planet;
  readonly wishes: readonly Wish[];
  readonly fuel: number;
  readonly names: boolean;
}
export type Task = PathTask | SizeTask | FlyTask;

/** Mixed, and never in the order it is about: that would give it away. */
function mixed<T>(random: Random, list: readonly T[]): readonly T[] {
  if (list.length < 2) return list;
  for (;;) {
    const next = shuffle(random, list);
    if (next.some((one, n) => one !== list[n])) return next;
  }
}

function openPath({ paths, loose, look, surely = [] }: PathRules, random: Random): PathTask {
  const planets = PLANETS.slice(0, paths);
  const others = shuffle(
    random,
    planets.filter((planet) => !surely.includes(planet)),
  );
  const gone = new Set([...surely, ...others].slice(0, loose));
  return {
    kind: 'path',
    planets,
    loose: mixed(
      random,
      planets.filter((planet) => gone.has(planet)),
    ),
    look,
  };
}
function openSize({ sets }: SizeRules, random: Random): SizeTask {
  const rings = [...pick(random, sets)].sort((a, b) => EARTHS[a] - EARTHS[b]);
  return { kind: 'size', rings, loose: mixed(random, rings) };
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
    case 'next':
      return [
        ...(inner ? [{ kind, of: inner, way: 'out' } as const] : []),
        ...(outer ? [{ kind, of: outer, way: 'in' } as const] : []),
      ];
  }
}
function openFly(rules: FlyRules, random: Random): FlyTask {
  const { stops, wishes: kinds, facts, names, spare, plan } = rules;
  for (;;) {
    // The first flights set off from home, a tour from anywhere in the middle.
    const from = plan ? pick(random, PLANETS.slice(1, 7)) : 'earth';
    const goals = shuffle(
      random,
      PLANETS.filter((planet) => planet !== from),
    ).slice(0, stops);
    const wishes = goals.map((goal, n) => {
      const some = wishesFor(goal, kinds[n % kinds.length]!, facts);
      return some.length ? pick(random, some) : null;
    });
    if (wishes.includes(null)) continue;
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
export const movesOf = (task: Task): number =>
  task.kind === 'fly' ? new Set(task.wishes.map(goalOf)).size : task.loose.length;
