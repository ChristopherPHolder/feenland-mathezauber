import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import type { Part, PartId } from './xray-parts';
import { isOrgan, type Side, type XrayTask } from './xray-stages';

/**
 * The rules of The X-ray Clinic, without a page: one patient, one light, and what a tap in the light
 * brings. All places are on the patient's sheet of 120 by 120.
 */

/** What can be tapped in the light. */
export type Target =
  | { readonly on: 'thing'; readonly n: number }
  /** `side` is the child's own side, where that counts. */
  | { readonly on: 'part'; readonly part: PartId; readonly side?: Side }
  | { readonly on: 'cast'; readonly n: number }
  | { readonly on: 'crack' };
export interface XrayPlay {
  readonly task: XrayTask;
  /** things: these are out. */
  readonly out: ReadonlySet<number>;
  /** way: so many stations are found. */
  readonly step: number;
  /** What was tapped and was not it; and the cards that are gone. */
  readonly tried: readonly PartId[];
  readonly struck: readonly string[];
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
/** What can be chosen from cards, and the right one: animals, things or bones. */
export const cardsOf = (task: XrayTask): readonly string[] => ('cards' in task ? task.cards : []);
export const isAnswer = (task: XrayTask, card: string): boolean =>
  card === (task.kind === 'shadow' ? task.things[0]!.toy : task.kind === 'gap' ? task.part : task.patient); // prettier-ignore
/** The doctor rests, and the child has to know where to tap. */
export const isBlind = (task: XrayTask): boolean => 'blind' in task && !!task.blind;
/** The child's own side: turned to us, its left is on our right. */
export const sideAt = (x: number, behind: boolean): Side => (x > 60 !== behind ? 'left' : 'right');
/** The child comes closer when its organs are looked at. */
export const isNear = (task: XrayTask): boolean => showsOrgans(task);
export const partsOf = (task: XrayTask): readonly Part[] => {
  const { bones, organs } = bodyOf(task.patient);
  if (task.kind === 'gap') return bones.filter(({ id }) => id !== task.part);
  if (!showsOrgans(task)) return bones;
  // Nose and mouth only belong to the ways.
  return organs.filter(({ id }) => task.kind === 'way' || (id !== 'nose' && id !== 'mouth'));
};

/** A finger is wide: this far beside a thing still means the thing. */
const REACH = 4.5;
const BLIND = 2.5;
export const THING_SIZE = 5;
export const CRACK_SIZE = 5;
export const CAST_SIZE = 6;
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
  if (task.kind === 'cast') {
    const { cracks } = bodyOf(task.patient);
    const [first] = task.casts
      .map((n) => ({ n, by: far(cracks[n]!.at, at) - CAST_SIZE }))
      .filter(({ by }) => by <= REACH)
      .sort((one, other) => one.by - other.by);
    return first ? { on: 'cast', n: first.n } : null;
  }
  // From outside nobody hits a part to the hair: near the right one is right.
  const asked = task.kind === 'part' && task.blind ? task.part : null;
  const [first] = partsOf(task)
    .map(({ id, hits }) => ({
      id,
      by: Math.min(...hits.map(([x, y, r]) => far([x, y], at) - r)) - (id === asked ? BLIND : 0),
    })) // prettier-ignore
    .filter(({ by }) => by <= REACH)
    .sort((one, other) => one.by - other.by);
  if (!first) return null;
  return { on: 'part', part: first.id, ...(task.kind === 'side' ? { side: sideAt(at[0], task.behind) } : {}) }; // prettier-ignore
}

export type Result =
  /** The patient is done; one of several is found; it was something else; nothing happened. */
  | 'solved'
  | 'found'
  | 'food'
  | 'healthy'
  /** cast: this bone still has its crack. side: the right part, on the other side. */
  | 'cracked'
  | 'otherSide'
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
  if (target.on === 'cast') {
    if (task.kind !== 'cast') return { play, result: 'none' };
    return target.n === task.healed
      ? { play: { ...play, solved: true }, result: 'solved' }
      : miss(play, 'cracked');
  }
  const { part } = target;
  switch (task.kind) {
    case 'side':
      if (part !== task.part) return miss(play, 'other', part);
      return target.side === task.side
        ? { play: { ...play, solved: true }, result: 'solved' }
        : miss(play, 'otherSide');
    case 'part':
    case 'does':
    case 'same':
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
/** One of the cards. */
export function guess(play: XrayPlay, card: string): Outcome {
  const { task } = play;
  if (!cardsOf(task).includes(card) || play.solved || play.struck.includes(card))
    return { play, result: 'none' };
  if (isAnswer(task, card)) {
    // The thing comes out, and then everybody sees what it was.
    const out = task.kind === 'shadow' ? new Set([0]) : play.out;
    return { play: { ...play, out, solved: true }, result: 'solved' };
  }
  const { play: after, result } = miss(play, 'other');
  return { play: { ...after, struck: [...play.struck, card] }, result };
}

/** Where the things lie that are still looked for: for the light that gets warmer. */
export function goals({ task, out, step }: XrayPlay): readonly Dot[] {
  switch (task.kind) {
    case 'things':
    case 'shadow':
      return task.things.flatMap(({ at, food }, n) => (food || out.has(n) ? [] : [at]));
    case 'crack':
      return [bodyOf(task.patient).cracks[task.crack]!.at];
    case 'cast':
      return [bodyOf(task.patient).cracks[task.healed]!.at];
    case 'who':
      return [];
    default: {
      const part = task.kind === 'way' ? task.stations[step] : task.part;
      const { bones, organs } = bodyOf(task.patient);
      const hits = [...bones, ...organs].find(({ id }) => id === part)?.hits ?? [];
      const all = hits.map(([x, y]): Dot => [x, y]);
      return task.kind === 'side' ? all.filter(([x]) => sideAt(x, task.behind) === task.side) : all; // prettier-ignore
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
  const wrong = cardsOf(task).filter((card) => !isAnswer(task, card) && !struck.includes(card));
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
/** While the doctor rests, and what it shows of a part that was tapped by mistake. */
export const RESTS = 6.5;
export const TIRED = 0.62;
export const lightSize = (task: XrayTask, awake: number): number => {
  const size = isBlind(task) ? RESTS : (task.kind === 'who' && task.alike) || isNear(task) ? SMALL : LIGHT; // prettier-ignore
  return size * (TIRED + (1 - TIRED) * Math.max(0, Math.min(1, awake)));
};
/** Where it waits for a new patient: beside it, so that nothing is told yet. */
export const lightStart = (task: XrayTask): Dot =>
  isBlind(task) ? (isNear(task) ? [20, 16] : [12, 22]) : isNear(task) ? [92, 22] : [24, 24];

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
      return task.blind ? 15 : 24;
    case 'shadow':
    case 'gap':
    case 'side':
      return 24;
    case 'cast':
      return 12 + 8 * task.casts.length;
    case 'does':
    case 'same':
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
