import { type Cable, type Circuit, flow, type Foot, lit, positions } from './volt-circuit';
import { feetOf, lampsOf, type Laid, type Plan, PLANS, switchesOf } from './volt-plans';
import { circuitOf, darkBy, shining, type VoltTask, type WireGoal, without } from './volt-stages';
import { leads, type ThingId } from './volt-things';

/**
 * The rules of The Dark Doll's House, without a page: one house, one circuit, and what happens when
 * the current is turned on. What the lamps do always comes from `volt-circuit.ts`.
 */
export interface VoltPlay {
  readonly task: VoltTask;
  /** wire: all cables, the given ones first. */
  readonly cables: readonly Cable[];
  /** wire: a cable starts here and waits for its other end. */
  readonly picked: Foot | null;
  /** press: the switches that are closed. */
  readonly closed: readonly number[];
  /** guess: the lamps that are marked. */
  readonly marked: readonly number[];
  /** gap: what was tried, and what lies in the gap. */
  readonly tried: readonly ThingId[];
  readonly inGap: ThingId | null;
  /** Things and marks that are crossed out. */
  readonly struck: readonly (ThingId | number)[];
  readonly misses: number;
  readonly helped: boolean;
  readonly solved: boolean;
}
export const startPlay = (task: VoltTask): VoltPlay => ({
  task,
  cables: task.kind === 'wire' ? task.given : [],
  picked: null,
  closed: [],
  marked: [],
  tried: [],
  inGap: null,
  struck: [],
  misses: 0,
  helped: false,
  solved: false,
});
/** The house of a task: its rooms, its switches and the cables along its walls. */
export function planOf(task: VoltTask): Plan {
  switch (task.kind) {
    case 'wire':
      return { rooms: task.rooms, spots: task.spots, cables: [] };
    case 'gap':
      return PLANS.ONE_GAP;
    default:
      return PLANS[task.plan];
  }
}
const same = (one: readonly number[], other: readonly number[]) =>
  one.length === other.length && one.every((n) => other.includes(n));
const toggled = (all: readonly number[], n: number): readonly number[] =>
  all.includes(n) ? all.filter((one) => one !== n) : [...all, n].sort((one, other) => one - other);

// ---- Cables ------------------------------------------------------------------------------------------------

export const MOST_CABLES = 9;
const joins = (one: Cable, a: Foot, b: Foot) =>
  (one.a === a && one.b === b) || (one.a === b && one.b === a);
/** How many cables were there from the start. */
export const givenIn = ({ task }: VoltPlay): number =>
  task.kind === 'wire' ? task.given.length : 0;

/** From one foot to another one. The same two feet again take the cable away. */
export function connect(play: VoltPlay, a: Foot, b: Foot): VoltPlay {
  const given = givenIn(play);
  const at = play.cables.findIndex((one) => joins(one, a, b));
  const free = { ...play, picked: null };
  if (play.task.kind !== 'wire' || play.solved || a === b) return free;
  if (at >= 0)
    return at < given ? free : { ...free, cables: play.cables.filter((_, n) => n !== at) };
  return play.cables.length >= MOST_CABLES ? free : { ...free, cables: [...play.cables, { a, b }] };
}
/** A foot is tapped: here a cable begins, or ends. */
export function tapFoot(play: VoltPlay, foot: Foot): VoltPlay {
  if (play.task.kind !== 'wire' || play.solved) return play;
  return play.picked === null ? { ...play, picked: foot } : connect(play, play.picked, foot);
}
/** Takes the last own cable away. */
export const undo = (play: VoltPlay): VoltPlay => ({
  ...play,
  picked: null,
  cables: play.cables.slice(0, Math.max(givenIn(play), play.cables.length - 1)),
});
/** Feet without any cable: there the current cannot go on. */
export const looseFeet = (play: VoltPlay): readonly Foot[] =>
  play.task.kind !== 'wire'
    ? []
    : feetOf(play.task).filter((foot) => !play.cables.some(({ a, b }) => a === foot || b === foot));

// ---- Switches and guesses --------------------------------------------------------------------------------

export const flip = (play: VoltPlay, n: number): VoltPlay =>
  play.task.kind === 'press' && !play.solved ? { ...play, closed: toggled(play.closed, n) } : play;
export const mark = (play: VoltPlay, lamp: number): VoltPlay =>
  play.task.kind === 'guess' && !play.solved
    ? { ...play, marked: toggled(play.marked, lamp) }
    : play;

// ---- What the current does -----------------------------------------------------------------------------

/** The circuit as it is now; for wires with the switches as given. */
export function circuitNow(play: VoltPlay, closed?: readonly number[]): Circuit {
  const { task, solved } = play;
  const plan = planOf(task);
  switch (task.kind) {
    case 'wire':
      return circuitOf(plan, closed, { cables: play.cables });
    case 'gap':
      return circuitOf(plan, [], { bridged: !!play.inGap && leads(play.inGap) });
    case 'guess':
      return circuitOf(plan, task.closed, { out: task.out, cables: without(plan, task.cut) });
    case 'press':
      return circuitOf(plan, play.closed);
    case 'where':
      return circuitOf(plan, undefined, { cables: without(plan, solved ? null : task.at) });
    case 'fault': {
      const { fault } = task;
      if (solved) return circuitOf(plan);
      const open = switchesOf(plan).filter((n) => !(fault.on === 'switch' && fault.n === n));
      return circuitOf(plan, open, {
        out: fault.on === 'lamp' ? [fault.n] : [],
        cables: without(plan, fault.on === 'cable' ? fault.n : null),
      });
    }
  }
}
/** Which lamps should shine with these switches closed. */
export function wanted(
  goal: WireGoal,
  plan: Pick<Plan, 'rooms' | 'spots'>,
  closed: readonly number[],
): readonly number[] {
  const [lamps, switches] = [lampsOf(plan), switchesOf(plan)];
  switch (goal) {
    case 'lit':
    case 'bright':
      return lamps;
    case 'switch':
    case 'both':
      return closed.length === switches.length ? lamps : [];
    case 'either':
      return closed.length ? lamps : [];
    case 'own':
      return closed;
  }
}

export type Result =
  | 'solved'
  /** gap: one of several. */
  | 'found'
  /** wire: hot; nothing shines; not all shine; too weak; a switch is not obeyed. */
  | 'short'
  | 'open'
  | 'some'
  | 'weak'
  | 'stays'
  | 'dies'
  /** gap: it lets nothing through; it does let it through. */
  | 'blocks'
  | 'passes'
  | 'otherwise'
  /** press: somebody sits in the dark; somebody was woken up. */
  | 'dark'
  | 'wakes'
  /** fault: that is all right. where: then the lamps would look different. */
  | 'fine'
  | 'elsewhere'
  | 'none';
export interface Outcome {
  readonly play: VoltPlay;
  readonly result: Result;
  /** The current is on, with these switches closed, one after the other. */
  readonly shows: readonly (readonly number[])[];
}
const nothing = (play: VoltPlay): Outcome => ({ play, result: 'none', shows: [] });
const won = (play: VoltPlay, shows: Outcome['shows'] = []): Outcome => ({
  play: { ...play, picked: null, solved: true },
  result: 'solved',
  shows,
});
const miss = (play: VoltPlay, result: Result, shows: Outcome['shows'] = []): Outcome => ({
  play: { ...play, picked: null, misses: play.misses + 1 },
  result,
  shows,
});
/** How the switches are tried out in front of the child once everything is right. */
const SHOW: Readonly<Record<WireGoal, Outcome['shows']>> = {
  lit: [[]],
  bright: [[]],
  switch: [[1], [], [1]],
  own: [[1], [2], [1, 2]],
  both: [[1], [2], [1, 2]],
  either: [[1], [2], [1, 2]],
};

/** The current is turned on. */
export function power(play: VoltPlay): Outcome {
  const { task } = play;
  if (play.solved) return nothing(play);
  switch (task.kind) {
    case 'wire': {
      const all = switchesOf(task);
      const { glow, short } = flow(circuitNow(play, all));
      const shine = lampsOf(task).filter((n) => glow[n]! > 0);
      if (short) return miss(play, 'short', [all]);
      if (!shine.length) return miss(play, 'open', [all]);
      if (shine.length < task.rooms) return miss(play, 'some', [all]);
      if (task.goal === 'bright' && shine.some((n) => glow[n]! < 0.9))
        return miss(play, 'weak', [all]);
      for (const closed of positions(all)) {
        const now = circuitNow(play, closed);
        const [is, should] = [lit(now), wanted(task.goal, task, closed)];
        if (flow(now).short) return miss(play, 'short', [closed]);
        if (!same(is, should))
          return miss(play, is.some((n) => !should.includes(n)) ? 'stays' : 'dies', [all, closed]);
      }
      return won(play, SHOW[task.goal]);
    }
    case 'guess':
      return same(play.marked, shining(task))
        ? won(play, [task.closed])
        : miss(play, 'otherwise', [task.closed]);
    case 'press': {
      const shine = lit(circuitNow(play));
      const shows = [play.closed];
      if (same(shine, task.wish)) return won(play, shows);
      return miss(play, shine.some((n) => !task.wish.includes(n)) ? 'wakes' : 'dark', shows);
    }
    default:
      return nothing(play);
  }
}
/** gap: a thing is laid in, and the lamp says whether anything gets through. */
export function put(play: VoltPlay, thing: ThingId): Outcome {
  const { task, tried, struck } = play;
  if (task.kind !== 'gap' || play.solved || tried.includes(thing) || struck.includes(thing))
    return nothing(play);
  const laid = { ...play, inGap: thing, tried: [...tried, thing] };
  const good = leads(thing) === (task.want === 'leads');
  if (!good) return miss({ ...laid, struck: [...struck, thing] }, task.want === 'leads' ? 'blocks' : 'passes', [[]]); // prettier-ignore
  return goodOnes(play).every((one) => laid.tried.includes(one))
    ? won(laid, [[]])
    : { play: laid, result: 'found', shows: [[]] };
}
/** gap: everything that is looked for. */
export const goodOnes = ({ task }: Pick<VoltPlay, 'task'>): readonly ThingId[] =>
  task.kind === 'gap' ? task.things.filter((one) => leads(one) === (task.want === 'leads')) : [];

/** What can be tapped when something is broken. */
export type Part = { readonly on: 'cable' | 'lamp' | 'switch'; readonly n: number };
export function inspect(play: VoltPlay, { on, n }: Part): Outcome {
  const { task, struck } = play;
  if (play.solved) return nothing(play);
  if (task.kind === 'fault')
    return task.fault.on === on && task.fault.n === n ? won(play) : miss(play, 'fine');
  if (task.kind !== 'where' || on !== 'cable' || !task.marks.includes(n) || struck.includes(n))
    return nothing(play);
  return n === task.at ? won(play) : miss({ ...play, struck: [...struck, n] }, 'elsewhere');
}
/** where: the rooms that would be dark if this mark were the broken one. */
export const wouldBeDark = ({ task }: VoltPlay, n: number): readonly number[] =>
  task.kind === 'where' ? darkBy(PLANS[task.plan], n) : [];

/** Something to go on with; never the answer. Where there is a choice, a wrong one goes away. */
export function helpFor(play: VoltPlay): VoltPlay {
  const { task, struck, tried } = play;
  const helped = { ...play, helped: true };
  const [wrong, left] =
    task.kind === 'gap'
      ? [task.things.filter((one) => !goodOnes(play).includes(one)), task.things.filter((one) => !tried.includes(one) && !struck.includes(one)).length] // prettier-ignore
      : task.kind === 'where'
        ? [task.marks.filter((n) => n !== task.at), task.marks.length - struck.length]
        : [[], 0];
  const [away] = (wrong as readonly (ThingId | number)[]).filter((one) => !struck.includes(one));
  const open = task.kind === 'gap' ? goodOnes(play).filter((one) => !tried.includes(one)).length : 1; // prettier-ignore
  // One wrong one always stays, or there is nothing left to think about.
  return away !== undefined && left > open + 1 ? { ...helped, struck: [...struck, away] } : helped;
}

// ---- Points and stars ----------------------------------------------------------------------------------

export const HOUSE_POINTS = 10;
export const CLEAN_POINTS = 5;
export const CANDLE_POINTS = 15;
/** Right at the first go and without help. */
export const isClean = ({ misses, helped }: VoltPlay): boolean => !misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type VoltPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the candle has burnt down. */
export const VOLT_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: VoltPace; label: string; share: number }[];
export const parseVoltPace = (value: unknown): VoltPace =>
  VOLT_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a house needs at the normal pace. */
const usual = (task: VoltTask): number => {
  switch (task.kind) {
    case 'wire':
      // Every foot has to be found, and then thought about.
      return 15 + 5 * (feetOf(task).length - task.given.length * 2);
    case 'gap':
      return 12 + 5 * task.things.length;
    case 'guess':
      return 15 + 5 * PLANS[task.plan].rooms;
    case 'fault':
      return 20;
    case 'where':
      return 25 + 5 * task.marks.length;
    case 'press':
      return 20 + 6 * PLANS[task.plan].spots.length;
  }
};
export const taskSeconds = (pace: VoltPace, task: VoltTask): number =>
  Math.round((VOLT_PACES.find(({ id }) => id === pace)!.share * usual(task)) / 5) * 5;

export type { Laid };
