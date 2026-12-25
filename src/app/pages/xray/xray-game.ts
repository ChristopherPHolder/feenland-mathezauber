import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import type { Part, PartId, PatientId } from './xray-parts';
import { isOrgan, type XrayTask } from './xray-stages';

/**
 * The rules of The X-ray Clinic, without a page: one patient, one light, and what a tap in the light
 * brings. All places are on the patient's sheet of 120 by 120.
 */

/** What can be tapped in the light. */
export type Target =
  | { readonly on: 'thing'; readonly n: number }
  | { readonly on: 'part'; readonly part: PartId }
  | { readonly on: 'crack' };
export interface XrayPlay {
  readonly task: XrayTask;
  /** things: these are out. */
  readonly out: ReadonlySet<number>;
  /** way: so many stations are found. */
  readonly step: number;
  /** What was tapped and was not it; for `who` the cards that are gone. */
  readonly tried: readonly PartId[];
  readonly struck: readonly PatientId[];
  readonly misses: number;
  readonly helped: boolean;
  readonly solved: boolean;
}
export const startPlay = (task: XrayTask): XrayPlay => ({
  task,
  out: new Set(),
  step: 0,
  tried: [],
  struck: [],
  misses: 0,
  helped: false,
  solved: false,
});

/** Do we see the organs? Then only those can be tapped. */
export const showsOrgans = (task: XrayTask): boolean =>
  task.kind === 'way' || ('part' in task && isOrgan(task.part));
/** The child comes closer when its organs are looked at. */
export const isNear = (task: XrayTask): boolean => showsOrgans(task);
export const partsOf = (task: XrayTask): readonly Part[] => {
  const { bones, organs } = bodyOf(task.patient);
  if (!showsOrgans(task)) return bones;
  // Nose and mouth only belong to the ways.
  return organs.filter(({ id }) => task.kind === 'way' || (id !== 'nose' && id !== 'mouth'));
};

/** A finger is wide: this far beside a thing still means the thing. */
const REACH = 4.5;
export const THING_SIZE = 5;
export const CRACK_SIZE = 5;
const far = ([x, y]: Dot, [a, b]: Dot) => Math.hypot(x - a, y - b);

/** What lies under a tap. The nearest one counts. */
export function targetAt({ task, out }: XrayPlay, at: Dot): Target | null {
  if (task.kind === 'things') {
    const [first] = task.things
      .map((thing, n) => ({ n, by: far(thing.at, at) - THING_SIZE }))
      .filter(({ n, by }) => !out.has(n) && by <= REACH)
      .sort((one, other) => one.by - other.by);
    return first ? { on: 'thing', n: first.n } : null;
  }
  if (task.kind === 'crack') {
    const crack = bodyOf(task.patient).cracks[task.crack]!;
    if (far(crack.at, at) <= CRACK_SIZE + 2) return { on: 'crack' };
  }
  const [first] = partsOf(task)
    .map(({ id, hits }) => ({ id, by: Math.min(...hits.map(([x, y, r]) => far([x, y], at) - r)) }))
    .filter(({ by }) => by <= REACH)
    .sort((one, other) => one.by - other.by);
  return first ? { on: 'part', part: first.id } : null;
}

export type Result =
  /** The patient is done; one of several is found; it was something else; nothing happened. */
  | 'solved'
  | 'found'
  | 'food'
  | 'healthy'
  | 'other'
  /** The other way: air does not go there, food does not go here. */
  | 'wrongWay'
  | 'later'
  | 'known'
  | 'none';
export interface Outcome {
  readonly play: XrayPlay;
  readonly result: Result;
}
const miss = (play: XrayPlay, result: Result, part?: PartId): Outcome => ({
  play: {
    ...play,
    misses: play.misses + 1,
    tried: part && !play.tried.includes(part) ? [...play.tried, part] : play.tried,
  },
  result,
});

/** A tap in the light. */
export function choose(play: XrayPlay, target: Target): Outcome {
  const { task } = play;
  if (play.solved) return { play, result: 'none' };
  if (target.on === 'thing') {
    if (task.kind !== 'things' || play.out.has(target.n)) return { play, result: 'none' };
    if (task.things[target.n]!.food) return miss(play, 'food');
    const out = new Set([...play.out, target.n]);
    const solved = task.things.every(({ food }, n) => food || out.has(n));
    return { play: { ...play, out, solved }, result: solved ? 'solved' : 'found' };
  }
  if (target.on === 'crack')
    return task.kind === 'crack'
      ? { play: { ...play, solved: true }, result: 'solved' }
      : { play, result: 'none' };
  const { part } = target;
  switch (task.kind) {
    case 'part':
    case 'does':
      return part === task.part
        ? { play: { ...play, solved: true }, result: 'solved' }
        : miss(play, 'other', part);
    case 'crack':
      return miss(play, 'healthy', part);
    case 'way': {
      const { stations } = task;
      const n = stations.indexOf(part);
      if (n === play.step) {
        const step = play.step + 1;
        const solved = step === stations.length;
        return { play: { ...play, step, solved, tried: [] }, result: solved ? 'solved' : 'found' };
      }
      // Where it has been already is no mistake.
      if (n >= 0 && n < play.step) return { play, result: 'known' };
      return miss(play, n > play.step ? 'later' : 'wrongWay', part);
    }
    default:
      return { play, result: 'none' };
  }
}
/** who: a card. */
export function guess(play: XrayPlay, card: PatientId): Outcome {
  const { task } = play;
  if (task.kind !== 'who' || play.solved || play.struck.includes(card))
    return { play, result: 'none' };
  if (card === task.patient) return { play: { ...play, solved: true }, result: 'solved' };
  const { play: after, result } = miss(play, 'other');
  return { play: { ...after, struck: [...play.struck, card] }, result };
}

/** Where the things lie that are still looked for: for the light that gets warmer. */
export function goals({ task, out, step }: XrayPlay): readonly Dot[] {
  switch (task.kind) {
    case 'things':
      return task.things.flatMap(({ at, food }, n) => (food || out.has(n) ? [] : [at]));
    case 'crack':
      return [bodyOf(task.patient).cracks[task.crack]!.at];
    case 'who':
      return [];
    default: {
      const part = task.kind === 'way' ? task.stations[step] : task.part;
      const hits = partsOf(task).find(({ id }) => id === part)?.hits ?? [];
      return hits.map(([x, y]) => [x, y]);
    }
  }
}
/** How near the light is: 0 far away, 1 there. */
export function warmth(play: XrayPlay, lens: Dot): number {
  const near = Math.min(...goals(play).map((goal) => far(goal, lens)));
  return Math.max(0, Math.min(1, 1 - (near - 6) / 50));
}

/**
 * Something to go on with; never the answer. For parts the page says where they are in words, for
 * things and cracks the light gets warmer, and of the cards a wrong one goes away.
 */
export function helpFor(play: XrayPlay): XrayPlay {
  const { task, struck } = play;
  if (task.kind !== 'who') return { ...play, helped: true };
  const wrong = task.cards.filter((card) => card !== task.patient && !struck.includes(card));
  // Two always stay to choose from.
  return {
    ...play,
    helped: true,
    struck: wrong.length > 1 ? [...struck, wrong[0]!] : struck,
  };
}

// ---- The light -------------------------------------------------------------------------------------------

/** How big the light is, on the sheet; it gets smaller as the firefly gets tired. */
const LIGHT = 18;
const SMALL = 14.5;
export const TIRED = 0.62;
export const lightSize = (task: XrayTask, awake: number): number => {
  const size = task.kind === 'who' && task.alike ? SMALL : isNear(task) ? SMALL : LIGHT;
  return size * (TIRED + (1 - TIRED) * Math.max(0, Math.min(1, awake)));
};
/** Where it waits for a new patient: beside it, so that nothing is told yet. */
export const lightStart = (task: XrayTask): Dot => (isNear(task) ? [92, 22] : [24, 24]);

// ---- Points and stars ----------------------------------------------------------------------------------

export const PATIENT_POINTS = 10;
export const CLEAN_POINTS = 5;
export const LIGHT_POINTS = 15;
/** Found at the first go and without help. */
export const isClean = ({ misses, helped }: XrayPlay): boolean => !misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1;
}

export type XrayPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the firefly has to rest. */
export const XRAY_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: XrayPace; label: string; share: number }[];
export const parseXrayPace = (value: unknown): XrayPace =>
  XRAY_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a patient needs at the normal pace. */
const usual = (task: XrayTask): number => {
  switch (task.kind) {
    case 'things':
      return 12 + 8 * task.things.length;
    case 'part':
      return 24;
    case 'does':
      return 30;
    case 'crack':
      return 24;
    case 'who':
      return task.alike ? 35 : 25;
    case 'way':
      return 12 + 8 * task.stations.length;
  }
};
export const taskSeconds = (pace: XrayPace, task: XrayTask): number =>
  Math.round((XRAY_PACES.find(({ id }) => id === pace)!.share * usual(task)) / 5) * 5;
