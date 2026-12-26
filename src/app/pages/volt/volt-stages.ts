import { pick, type Random, shuffle } from '../../core/random';
import { type Cable, type Circuit, lit, positions } from './volt-circuit';
import { TOTAL_STAGES } from './volt-levels';
import { lampsOf, type Plan, type PlanId, PLANS, type RoomCount, type Spot, switchesOf } from './volt-plans'; // prettier-ignore
import { LEADS, STOPS, type ThingId } from './volt-things';

/**
 * What the lamps should do. `lit`: all of them shine; `bright`: with full strength; `switch`: the one
 * switch turns everything on and off; `own`: every lamp has its own; `both`: only when both are
 * closed; `either`: one is enough.
 */
export type WireGoal = 'lit' | 'bright' | 'switch' | 'own' | 'both' | 'either';
interface WireSpec {
  readonly kind: 'wire';
  readonly rooms: RoomCount;
  readonly spots: readonly Spot[];
  readonly goal: WireGoal;
  /** Cables that are there from the start and stay. */
  readonly given: readonly Cable[];
}
export type TaskSpec =
  | WireSpec
  /** Lay things into the gap until all are found that lead, or that do not. */
  | { readonly kind: 'gap'; readonly want: 'leads' | 'stops'; readonly find: number; readonly of: number } // prettier-ignore
  /** Which lamps are going to shine? */
  | {
      readonly kind: 'guess';
      readonly plans: readonly PlanId[];
      readonly by: 'cut' | 'switch' | 'out';
      readonly shine: 'all' | 'some' | 'none';
    }
  /** Something is wrong, and it is to be seen. */
  | { readonly kind: 'fault'; readonly plans: readonly PlanId[]; readonly how: FaultKind }
  /** A cable is broken inside. The lamps say which one. */
  | { readonly kind: 'where'; readonly plans: readonly PlanId[]; readonly marks: number }
  /** Some want light and some want to sleep. */
  | { readonly kind: 'press'; readonly plan: PlanId };
export type FaultKind = 'cut' | 'loose' | 'broken' | 'open';
export type FilmKind = 'wire' | 'switch' | 'side' | 'gap' | 'guess' | 'fault' | 'where' | 'press';
export interface VoltStage {
  readonly stage: number;
  readonly film: FilmKind;
  readonly tasks: readonly TaskSpec[];
}

const cable = (a: string, b: string): Cable => ({ a, b });
const wire = (goal: WireGoal, rooms: RoomCount, spots: readonly Spot[] = [], ...given: readonly Cable[]): TaskSpec => ({ kind: 'wire', goal, rooms, spots, given }); // prettier-ignore
const gap = (want: 'leads' | 'stops', find: number, of: number): TaskSpec => ({ kind: 'gap', want, find, of }); // prettier-ignore
const guess = (by: 'cut' | 'switch' | 'out', shine: 'all' | 'some' | 'none', ...plans: readonly PlanId[]): TaskSpec => ({ kind: 'guess', by, shine, plans }); // prettier-ignore
const fault = (how: FaultKind, ...plans: readonly PlanId[]): TaskSpec => ({ kind: 'fault', how, plans }); // prettier-ignore
const where = (marks: number, ...plans: readonly PlanId[]): TaskSpec => ({ kind: 'where', marks, plans }); // prettier-ignore
const press = (plan: PlanId): TaskSpec => ({ kind: 'press', plan });

const LEFT: readonly Spot[] = ['left'];
const TWO: readonly Spot[] = ['left', 'right'];
const STAGES: readonly Omit<VoltStage, 'stage'>[] = [
  {
    film: 'wire',
    tasks: [
      wire('lit', 1, [], cable('b-', 'l1a')),
      wire('lit', 1),
      wire('lit', 2, [], cable('b-', 'l1a')),
      wire('lit', 2),
    ],
  },
  { film: 'gap', tasks: [gap('leads', 1, 3), gap('leads', 2, 4), gap('leads', 2, 4), gap('leads', 3, 5)] }, // prettier-ignore
  {
    film: 'switch',
    tasks: [
      wire('switch', 1, LEFT, cable('b-', 's1b'), cable('b+', 'l1b')),
      wire('switch', 1, LEFT, cable('b-', 's1b')),
      wire('switch', 1, LEFT),
      wire('both', 1, TWO, cable('b-', 's1b')),
      wire('switch', 2, LEFT),
    ],
  },
  {
    film: 'guess',
    tasks: [
      guess('switch', 'none', 'ONE_SWITCH'),
      guess('cut', 'none', 'ONE', 'ROW_2'),
      guess('switch', 'all', 'ONE_BOTH', 'ROW_2_SWITCH'),
      guess('switch', 'some', 'SIDE_2_ONE'),
      guess('switch', 'none', 'ONE_BOTH'),
      guess('switch', 'some', 'SIDE_2_OWN'),
    ],
  },
  {
    film: 'fault',
    tasks: [
      fault('cut', 'ONE', 'ONE_SWITCH'),
      fault('open', 'ONE_BOTH', 'ROW_2_SWITCH'),
      fault('broken', 'ROW_2'),
      fault('loose', 'ONE_BOTH', 'ROW_2_SWITCH'),
      fault('open', 'SIDE_2_OWN'),
      fault('cut', 'SIDE_2_OWN', 'SIDE_4'),
    ],
  },
  { film: 'gap', tasks: [gap('leads', 2, 5), gap('leads', 3, 6), gap('leads', 3, 6), gap('leads', 4, 6)] }, // prettier-ignore
  {
    film: 'side',
    tasks: [
      wire('bright', 2, [], cable('b-', 'l1a'), cable('b+', 'l1b')),
      wire('bright', 2, [], cable('b-', 'l1a')),
      wire('bright', 2),
      wire('either', 1, TWO, cable('b-', 's1b'), cable('s1a', 'l1a')),
    ],
  },
  {
    film: 'press',
    tasks: [press('ONE_BOTH'), press('SIDE_2_OWN'), press('SIDE_2_CROSSED'), press('SIDE_2_MAIN'), press('SIDE_4_HALVES'), press('SIDE_2_CROSSED')], // prettier-ignore
  },
  {
    film: 'guess',
    tasks: [
      guess('out', 'none', 'ROW_2'),
      guess('out', 'some', 'SIDE_2'),
      guess('out', 'some', 'SIDE_4'),
      guess('out', 'some', 'FLOORS_4'),
      guess('out', 'some', 'SIDE_2', 'SIDE_4'),
      guess('out', 'some', 'FLOORS_4'),
    ],
  },
  { film: 'gap', tasks: [gap('stops', 1, 4), gap('stops', 2, 5), gap('stops', 3, 6), gap('stops', 4, 6)] }, // prettier-ignore
  {
    film: 'switch',
    tasks: [
      wire('own', 2, TWO, cable('b-', 's1b'), cable('s1a', 'l1a'), cable('b+', 'l1b')),
      wire('own', 2, TWO, cable('b-', 's1b'), cable('s1a', 'l1a')),
      wire('own', 2, TWO),
      wire('either', 1, TWO),
    ],
  },
  { film: 'where', tasks: [where(3, 'SIDE_2'), where(3, 'SIDE_2', 'SIDE_2_OWN'), where(3, 'SIDE_4'), where(4, 'SIDE_4'), where(4, 'FLOORS_4'), where(4, 'SIDE_4')] }, // prettier-ignore
  {
    film: 'press',
    tasks: [press('SIDE_4_HALVES'), press('SIDE_2_MAIN'), press('SIDE_4_ALL'), press('SIDE_2_CROSSED'), press('SIDE_4_ALL'), press('SIDE_4_ALL')], // prettier-ignore
  },
  {
    film: 'side',
    tasks: [
      wire('bright', 2),
      gap('stops', 2, 5),
      where(4, 'SIDE_4', 'FLOORS_4'),
      press('SIDE_4_ALL'),
      guess('out', 'some', 'FLOORS_4', 'SIDE_4'),
      wire('own', 2, TWO),
    ],
  },
];
export const voltStages: readonly VoltStage[] = STAGES.map((one, n) => ({ ...one, stage: n + 1 }));
export const voltStage = (id: string | null | undefined): VoltStage | undefined =>
  voltStages.find(({ stage }) => id === `volt-${stage}`);
if (voltStages.length !== TOTAL_STAGES) throw new Error('volt: levels and stages differ');

export type Fault =
  | { readonly on: 'cable'; readonly n: number; readonly how: 'cut' | 'loose' }
  | { readonly on: 'lamp' | 'switch'; readonly n: number };
export type VoltTask =
  | WireSpec
  | { readonly kind: 'gap'; readonly want: 'leads' | 'stops'; readonly things: readonly ThingId[] }
  | {
      readonly kind: 'guess';
      readonly plan: PlanId;
      readonly closed: readonly number[];
      readonly out: readonly number[];
      readonly cut: number | null;
    }
  | { readonly kind: 'fault'; readonly plan: PlanId; readonly fault: Fault }
  /** `at` is one of the marked cables. */
  | { readonly kind: 'where'; readonly plan: PlanId; readonly marks: readonly number[]; readonly at: number } // prettier-ignore
  | { readonly kind: 'press'; readonly plan: PlanId; readonly wish: readonly number[] };

/** A plan with all its cables whole, as a circuit. */
export const circuitOf = (
  plan: Plan,
  closed: readonly number[] = switchesOf(plan),
  more: Partial<Circuit> = {},
): Circuit => ({
  lamps: lampsOf(plan),
  switches: switchesOf(plan),
  cables: plan.cables,
  closed,
  ...more,
});
export const without = (plan: Plan, cut: number | null): readonly Cable[] =>
  plan.cables.filter((_, n) => n !== cut);

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

function openTask(spec: TaskSpec, before: readonly VoltTask[], random: Random): VoltTask {
  /** One that did not come in this round yet, as long as there are such. */
  const fresh = <T extends VoltTask>(all: readonly T[]): T => {
    const left = all.filter((one) => !before.some((task) => same(task, one)));
    return pick(random, left.length ? left : all);
  };
  switch (spec.kind) {
    case 'wire':
      return spec;
    case 'gap': {
      const [good, bad] = spec.want === 'leads' ? [LEADS, STOPS] : [STOPS, LEADS];
      const last = before.flatMap((task) => (task.kind === 'gap' ? task.things : []));
      const some = (all: readonly ThingId[], many: number) => {
        const [fresh, seen] = [false, true].map((was) => shuffle(random, all.filter((one) => last.includes(one) === was))); // prettier-ignore
        return [...fresh!, ...seen!].slice(0, many);
      };
      const things = [...some(good, spec.find), ...some(bad, spec.of - spec.find)];
      return { kind: 'gap', want: spec.want, things: shuffle(random, things) };
    }
    case 'guess': {
      const all = spec.plans.flatMap((id) => {
        const plan: Plan = PLANS[id];
        const [lamps, switches] = [lampsOf(plan), switchesOf(plan)];
        const task = { kind: 'guess', plan: id, closed: switches, out: [], cut: null } as const;
        const some =
          spec.by === 'cut'
            ? plan.cables.map((_, cut) => ({ ...task, cut }))
            : spec.by === 'out'
              ? lamps.map((n) => ({ ...task, out: [n] }))
              : positions(switches).map((closed) => ({ ...task, closed }));
        return some.filter((one) => {
          const { length } = shining(one);
          return spec.shine === 'all' ? length === lamps.length : spec.shine === 'none' ? !length : length && length < lamps.length; // prettier-ignore
        });
      });
      return fresh(all);
    }
    case 'fault': {
      const all = spec.plans.flatMap((id) => {
        const plan: Plan = PLANS[id];
        const on: readonly Fault[] =
          spec.how === 'broken'
            ? lampsOf(plan).map((n) => ({ on: 'lamp', n }))
            : spec.how === 'open'
              ? switchesOf(plan).map((n) => ({ on: 'switch', n }))
              : plan.cables.flatMap(({ a, b }, n) =>
                  // Where three cables meet it is not to be seen which one hangs loose.
                  a[0] === 'j' || b[0] === 'j' ? [] : [{ on: 'cable', n, how: spec.how } as Fault],
                );
        return on.map((one) => ({ kind: 'fault', plan: id, fault: one }) as const);
      });
      return fresh(all);
    }
    case 'where': {
      const all = spec.plans.flatMap((id) => {
        const plan: Plan = PLANS[id];
        return plan.cables.flatMap((_, at) =>
          darkBy(plan, at).length < plan.rooms ? [{ id, plan, at }] : [],
        );
      });
      const left = all.filter(({ id, at }) => !before.some((task) => task.kind === 'where' && task.plan === id && task.at === at)); // prettier-ignore
      const { id, plan, at } = pick(random, left.length ? left : all);
      // Every mark makes other rooms dark, so that the lamps can tell them apart.
      const seen = [darkBy(plan, at).join()];
      const marks = [at];
      for (const n of shuffle(
        random,
        plan.cables.map((_, one) => one),
      )) {
        const dark = darkBy(plan, n).join();
        if (marks.length === spec.marks || !dark || seen.includes(dark)) continue;
        seen.push(dark);
        marks.push(n);
      }
      return { kind: 'where', plan: id, marks: marks.sort((one, other) => one - other), at };
    }
    case 'press': {
      const plan: Plan = PLANS[spec.plan];
      const wishes = new Map<string, readonly number[]>();
      for (const closed of positions(switchesOf(plan))) {
        const wish = lit(circuitOf(plan, closed));
        // Somebody wants to sleep, unless there is only one room.
        if (wish.length && (plan.rooms === 1 || wish.length < plan.rooms)) wishes.set(wish.join(), wish); // prettier-ignore
      }
      return fresh([...wishes.values()].map((wish) => ({ kind: 'press', plan: spec.plan, wish })));
    }
  }
}
/** The lamps that shine in a guess. */
export function shining(task: Extract<VoltTask, { kind: 'guess' }>): readonly number[] {
  const plan: Plan = PLANS[task.plan];
  return lit(circuitOf(plan, task.closed, { out: task.out, cables: without(plan, task.cut) }));
}
/** The rooms that are dark when this cable is broken. */
export function darkBy(plan: Plan, cut: number): readonly number[] {
  const still = lit(circuitOf(plan, undefined, { cables: without(plan, cut) }));
  return lampsOf(plan).filter((n) => !still.includes(n));
}
/** Every house of this round. */
export function openHouse(
  { tasks }: Pick<VoltStage, 'tasks'>,
  random: Random,
): readonly VoltTask[] {
  const all: VoltTask[] = [];
  for (const spec of tasks) all.push(openTask(spec, all, random));
  return all;
}
