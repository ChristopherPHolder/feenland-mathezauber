import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, shuffle } from '../../core/random';
import { type Cable, type Circuit, flow, lit, positions } from './volt-circuit';
import { voltLevels } from './volt-levels';
import { bowOf, clearOf, feetOf, lampsOf, type Plan, type PlanId, PLANS, type RoomCount, type Spot, switchesOf } from './volt-plans'; // prettier-ignore
import { LEADS, STOPS, type ThingId } from './volt-things';

/**
 * What the lamps should do. `lit`: all of them shine; `bright`: with full strength; `switch`: the one
 * switch turns everything on and off; `own`: every lamp has its own; `both`: only when both are
 * closed; `either`: one is enough; `fan`: every fan turns the way it is wished; `choose`: a switch with
 * two ways lights the one or the other; `stairs`: two of them, and each always changes the light;
 * `night`: the first lamp always shines, the second has a switch; `main`: the first switch is for the
 * whole house, the second for the second lamp.
 */
export type WireGoal =
  | 'lit'
  | 'bright'
  | 'switch'
  | 'own'
  | 'both'
  | 'either'
  | 'fan'
  | 'choose'
  | 'stairs'
  | 'night'
  | 'main';
/** The way a fan is to turn: 1 with the clock, −1 against it; 0 is a lamp. */
export type Turn = -1 | 0 | 1;
interface WireSpec {
  readonly kind: 'wire';
  readonly rooms: RoomCount;
  readonly spots: readonly Spot[];
  readonly goal: WireGoal;
  /** Cables that are there from the start and stay. */
  readonly given: readonly Cable[];
  /** The switches with two ways. */
  readonly ways?: readonly number[];
}
export type TaskSpec =
  | WireSpec
  /** Fans in some of the rooms: each of these is a way they may be wished to turn. */
  | (WireSpec & { readonly turns: readonly (readonly Turn[])[] })
  /** Lay things into the gap until all are found that lead, or that do not. */
  | { readonly kind: 'gap'; readonly want: 'leads' | 'stops'; readonly find: number; readonly of: number } // prettier-ignore
  /** Which lamps are going to shine? */
  | {
      readonly kind: 'guess';
      readonly plans: readonly PlanId[];
      readonly by: 'cut' | 'switch' | 'out' | 'whole';
      readonly shine: 'all' | 'some' | 'none';
      /** Only those count that shine with full strength. */
      readonly bright?: true;
    }
  /** Something is wrong, and it is to be seen. */
  | { readonly kind: 'fault'; readonly plans: readonly PlanId[]; readonly how: FaultKind }
  /** A cable is broken inside. The lamps say which one. */
  | { readonly kind: 'where'; readonly plans: readonly PlanId[]; readonly marks: number }
  /** Some want light and some want to sleep. */
  | { readonly kind: 'press'; readonly plan: PlanId }
  /** One cable is too many: with it the battery gets hot, or a lamp is left out. */
  | { readonly kind: 'spare'; readonly from: readonly Whole[]; readonly does: 'hot' | 'dark' }
  /** The cables are inside the wall. Trying things out says which plan is the right one. */
  | { readonly kind: 'hidden'; readonly plans: readonly PlanId[] };
/** A house that somebody has wired well. */
export type Whole = Pick<WireSpec, 'rooms' | 'spots'> & { readonly cables: readonly Cable[] };
export type FaultKind = 'cut' | 'loose' | 'broken' | 'open';
export type FilmKind = 'wire' | 'switch' | 'side' | 'gap' | 'guess' | 'fault' | 'where' | 'press' | 'spare' | 'fan' | 'bright' | 'stairs' | 'night' | 'hidden'; // prettier-ignore
export interface VoltStage {
  /** The number in its id. Where the level stands in the row is another matter. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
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
const bright = (by: 'out' | 'whole', shine: 'all' | 'some' | 'none', ...plans: readonly PlanId[]): TaskSpec => ({ kind: 'guess', by, shine, plans, bright: true }); // prettier-ignore
const hidden = (...plans: readonly PlanId[]): TaskSpec => ({ kind: 'hidden', plans });
const fans = (spots: readonly Spot[], ...turns: readonly (readonly Turn[])[]): TaskSpec => ({ kind: 'wire', goal: 'fan', rooms: turns[0]!.length as RoomCount, spots, given: [], turns }); // prettier-ignore
/** With switches that have two ways. */
const turn = (goal: 'choose' | 'stairs', ...given: readonly Cable[]): TaskSpec =>
  goal === 'choose'
    ? { kind: 'wire', goal, rooms: 2, spots: LEFT, ways: [1], given }
    : { kind: 'wire', goal, rooms: 1, spots: ['left', 'room'], ways: [1, 2], given };
const whole = (rooms: RoomCount, spots: readonly Spot[], ...pairs: readonly string[]): Whole => ({
  rooms,
  spots,
  cables: pairs.map((pair) => cable(...(pair.split(' ') as [string, string]))),
});

const LEFT: readonly Spot[] = ['left'];
const RIGHT: readonly Spot[] = ['right'];
const TWO: readonly Spot[] = ['left', 'right'];
const ONE_LAMP = whole(1, [], 'b- l1a', 'b+ l1b');
const ONE_LAMP_SWITCH = whole(1, LEFT, 'b- s1b', 's1a l1a', 'b+ l1b');
const TWO_IN_ROW = whole(2, [], 'b- l1a', 'l1b l2a', 'b+ l2b');
const TWO_BESIDE = whole(2, [], 'b- l1a', 'b+ l1b', 'b+ l2a', 'b- l2b');
/** What there is to do, by the number in the id. */
const STAGES: readonly Omit<VoltStage, 'stage' | 'group' | 'example'>[] = [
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
      hidden('SIDE_2_OWN', 'SIDE_2_CROSSED', 'SIDE_2_MAIN'),
      bright('whole', 'some', 'ROW_ABOVE', 'ROW_BELOW'),
      wire('main', 2, TWO),
    ],
  },
  {
    film: 'spare',
    tasks: [
      { kind: 'spare', does: 'hot', from: [ONE_LAMP] },
      { kind: 'spare', does: 'hot', from: [ONE_LAMP_SWITCH] },
      { kind: 'spare', does: 'hot', from: [TWO_IN_ROW] },
      { kind: 'spare', does: 'dark', from: [TWO_IN_ROW] },
      { kind: 'spare', does: 'hot', from: [TWO_BESIDE] },
    ],
  },
  {
    film: 'fan',
    tasks: [
      fans([], [1], [-1]),
      fans([], [1], [-1]),
      fans(LEFT, [1], [-1]),
      fans([], [0, 1], [0, -1], [1, 0], [-1, 0]),
      fans([], [1, -1], [-1, 1]),
    ],
  },
  {
    film: 'bright',
    tasks: [
      bright('whole', 'none', 'ROW_2'),
      bright('whole', 'some', 'ALONE_LEFT', 'ALONE_RIGHT'),
      bright('whole', 'some', 'ROW_ABOVE', 'ROW_BELOW'),
      bright('whole', 'none', 'FLOORS_4', 'SIDES_4'),
      bright('out', 'some', 'ALONE_LEFT', 'ALONE_RIGHT', 'ROW_ABOVE', 'ROW_BELOW'),
      bright('whole', 'some', 'ROW_ABOVE', 'ROW_BELOW'),
    ],
  },
  {
    film: 'stairs',
    tasks: [
      guess('switch', 'none', 'STAIRS'),
      press('TURN_2'),
      guess('switch', 'all', 'STAIRS'),
      turn('choose', cable('b-', 's1c'), cable('s1a', 'l1a')),
      turn('stairs', cable('b-', 's1c'), cable('s1a', 's2a')),
      turn('stairs'),
    ],
  },
  {
    film: 'night',
    tasks: [
      wire('night', 2, RIGHT, cable('b-', 'l1a'), cable('b+', 'l1b')),
      wire('night', 2, RIGHT),
      wire('main', 2, TWO, cable('b+', 's1b'), cable('b-', 'l1a'), cable('s1a', 'l1b')),
      wire('main', 2, TWO, cable('b+', 's1b')),
    ],
  },
  {
    film: 'hidden',
    tasks: [
      hidden('ROW_2', 'SIDE_2'),
      hidden('ROW_2_SWITCH', 'SIDE_2_SWITCH', 'SIDE_2_LEFT'),
      hidden('SIDE_2_OWN', 'SIDE_2_CROSSED', 'SIDE_2_MAIN'),
      hidden('FLOORS_4', 'SIDES_4'),
      hidden('SIDE_2_OWN', 'SIDE_2_CROSSED', 'SIDE_2_MAIN'),
    ],
  },
];
/** Every level in the order of the row. */
export const voltStages: readonly VoltStage[] = stagesFrom<VoltStage>(
  voltLevels,
  STAGES.map((one, n) => ({ ...one, stage: n + 1 })),
);
export const voltStage = (id: string | null | undefined): VoltStage | undefined =>
  voltStages.find(({ stage }) => id === `volt-${stage}`);

export type Fault =
  | { readonly on: 'cable'; readonly n: number; readonly how: 'cut' | 'loose' }
  | { readonly on: 'lamp' | 'switch'; readonly n: number };
export type VoltTask =
  | (WireSpec & { readonly fans?: readonly Turn[] })
  | { readonly kind: 'gap'; readonly want: 'leads' | 'stops'; readonly things: readonly ThingId[] }
  | {
      readonly kind: 'guess';
      readonly plan: PlanId;
      readonly closed: readonly number[];
      readonly out: readonly number[];
      readonly cut: number | null;
      readonly bright?: true;
    }
  | { readonly kind: 'fault'; readonly plan: PlanId; readonly fault: Fault }
  /** `at` is one of the marked cables. */
  | { readonly kind: 'where'; readonly plan: PlanId; readonly marks: readonly number[]; readonly at: number } // prettier-ignore
  /** `start`: the switches that are closed in the beginning. */
  | {
      readonly kind: 'press';
      readonly plan: PlanId;
      readonly wish: readonly number[];
      readonly start?: readonly number[];
    }
  /** `at` is the cable too many. */
  | (Whole & { readonly kind: 'spare'; readonly does: 'hot' | 'dark'; readonly at: number })
  | { readonly kind: 'hidden'; readonly plan: PlanId; readonly cards: readonly PlanId[] };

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
  ...(plan.ways && { ways: plan.ways }),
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
    case 'wire': {
      if (!('turns' in spec)) return spec;
      const { turns, ...rest } = spec;
      return fresh(turns.map((fans) => ({ ...rest, fans })));
    }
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
        const task = { kind: 'guess', plan: id, closed: switches, out: [], cut: null, ...(spec.bright && { bright: spec.bright }) } as const; // prettier-ignore
        const some =
          spec.by === 'whole'
            ? [task]
            : spec.by === 'cut'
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
      // A switch with two ways may stand either way when the child comes.
      const starts = plan.ways ? positions(switchesOf(plan)) : [[]];
      for (const closed of positions(switchesOf(plan))) {
        const wish = lit(circuitOf(plan, closed));
        // Somebody wants to sleep, unless there is only one room.
        if (wish.length && (plan.rooms === 1 || wish.length < plan.rooms)) wishes.set(wish.join(), wish); // prettier-ignore
      }
      const all = [...wishes.values()].flatMap(
        (wish) =>
        starts
          .filter((start) => lit(circuitOf(plan, start)).join() !== wish.join())
          .map((start) => ({ kind: 'press', plan: spec.plan, wish, ...(plan.ways && { start }) }) as const), // prettier-ignore
      );
      return fresh(all);
    }
    case 'spare':
      return spareIn(pick(random, spec.from), spec.does, before, random);
    case 'hidden': {
      const cards = shuffle(random, spec.plans);
      const left = cards.filter((id) => !before.some((task) => task.kind === 'hidden' && task.plan === id)); // prettier-ignore
      return { kind: 'hidden', plan: pick(random, left.length ? left : cards), cards };
    }
  }
}
/** What comes of a house when one of its cables is taken away. */
export const isWell = (circuit: Circuit): boolean => {
  const { glow, short } = flow(circuit);
  return !short && circuit.lamps.every((n) => glow[n]! > 0);
};
/**
 * A house with one cable too many. Only that one can be meant: with any other one gone, the battery
 * still gets hot or a lamp is dark. And every cable has a place where a finger can only mean it.
 */
function spareIn(
  base: Whole,
  does: 'hot' | 'dark',
  before: readonly VoltTask[],
  random: Random,
): VoltTask {
  const plan: Plan = { ...base, cables: [] };
  const feet = feetOf(plan);
  const joined = (a: string, b: string) =>
    base.cables.some((one) => (one.a === a && one.b === b) || (one.a === b && one.b === a));
  const pairs = feet.flatMap((a, n) => feet.slice(n + 1).map((b) => cable(a, b)));
  const good = ({ a, b }: Cable) => {
    if (joined(a, b)) return false;
    const cables = [...base.cables, cable(a, b)];
    const now = circuitOf(plan, undefined, { cables });
    if (does === 'hot' ? !flow(now).short : flow(now).short || isWell(now)) return false;
    return base.cables.every(
      (_, gone) => !isWell({ ...now, cables: cables.filter((__, n) => n !== gone) }),
    );
  };
  const clear = (extra: Cable) => {
    const ways = [...base.cables, extra].map(({ a, b }) => bowOf(plan, a, b));
    return ways.every((_, n) => clearOf(plan, ways, n).room >= CLEAR);
  };
  const used = before.flatMap((task) => (task.kind === 'spare' ? [task.cables[task.at]!] : []));
  // Those that were there before come last. Measuring takes long, so only until one is found.
  const mixed = shuffle(random, pairs);
  const seen = (one: Cable) => used.some((was) => same(was, one));
  const extra = [...mixed.filter((one) => !seen(one)), ...mixed.filter(seen)].find(
    (one) => good(one) && clear(one),
  )!;
  const cables = shuffle(random, [...base.cables, extra]);
  return { ...base, kind: 'spare', does, cables, at: cables.indexOf(extra) };
}
/** So far from everything else there is a place on every cable, in units of the house. */
const CLEAR = 5;

/** The lamps that shine in a guess, or those that shine with full strength. */
export function shining(task: Extract<VoltTask, { kind: 'guess' }>): readonly number[] {
  const plan: Plan = PLANS[task.plan];
  const now = circuitOf(plan, task.closed, { out: task.out, cables: without(plan, task.cut) });
  if (!task.bright) return lit(now);
  const { glow } = flow(now);
  return now.lamps.filter((n) => glow[n]! >= FULL);
}
/** From here on a lamp shines with full strength. */
export const FULL = 0.9;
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
