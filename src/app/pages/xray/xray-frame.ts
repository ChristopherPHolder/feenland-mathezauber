import type { ToyId } from '../../shared/toys/toy-list';
import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import { isNear, partsOf, showsOrgans, type XrayPlay } from './xray-game';
import type { XrayNeeds } from './xray-layout';
import type { Body, PartId, PatientId } from './xray-parts';
import { isPaired } from './xray-stages';

export interface Light {
  readonly at: Dot;
  readonly r: number;
}
export type Half = 'low' | 'high';
export interface Gap {
  readonly part: PartId;
  readonly half: Half | null;
  readonly outline: boolean;
  /** Where the question mark stands. */
  readonly at: Dot;
}
/**
 * Everything needed to draw one moment of the clinic. The room (in 3D or flat), the patient and the
 * light draw the same frame and decide nothing.
 */
export interface XrayFrame {
  /** A number of its own for every fresh patient. */
  readonly number: number;
  readonly patient: PatientId;
  readonly organs: boolean;
  /** The child has come close. */
  readonly near: boolean;
  /** A paper screen stands before the patient. */
  readonly screen: 'none' | 'shut' | 'open';
  /** The light shows the shape of the body round the bones. */
  readonly shape: boolean;
  readonly light: Light;
  /** How warm the edge of the light is (0 to 1). Null: no help was asked for. */
  readonly warm: number | null;
  readonly things: readonly { readonly toy: ToyId; readonly at: Dot; readonly out: boolean }[];
  /** Of the things only their shadow is to be seen. */
  readonly dark: boolean;
  readonly crack: (Body['cracks'][number] & { readonly mended: boolean }) | null;
  /** Plaster casts: with a crack under them still, or taken off. */
  readonly casts: readonly (Body['cracks'][number] & { readonly n: number; readonly cracked: boolean; readonly off: boolean })[]; // prettier-ignore
  /** The bone that is missing. The child has only lost one of two. */
  readonly gap: Gap | null;
  /** The child has turned its back to us. */
  readonly behind: boolean;
  /** Of the part that was found only the piece on this side of the sheet. */
  readonly half: Half | null;
  /** Parts that were found, and one that was tapped by mistake. */
  readonly lit: readonly PartId[];
  readonly wrong: PartId | null;
  /** What travels through the body, and where it is. */
  readonly traveller: { readonly toy: ToyId | null; readonly at: Dot } | null;
  /** The doctor is asleep, the light is small. */
  readonly tired: boolean;
  /** How tired the doctor is while the time runs out: 0 awake (and always without a clock), 1 asleep. */
  readonly sleepy: number;
  /** play; done: a look at it all; it goes home; everybody is well. */
  readonly mood: 'play' | 'glad' | 'leaves' | 'party';
  /** Who comes back for the party. */
  readonly guests: readonly PatientId[];
}
export const needsOf = ({ near }: Pick<XrayFrame, 'near'>, timed: boolean): XrayNeeds => ({
  near,
  timed,
});

/** The child has lost only one of two hands. */
export const halfFor = (patient: PatientId, part: PartId): Half | null =>
  patient === 'child' && isPaired(part) ? 'low' : null;
function gapOf({ task, solved }: XrayPlay): Gap | null {
  if (task.kind !== 'gap' || solved) return null;
  const { patient, part, outline } = task;
  const half = halfFor(patient, part);
  const hits = bodyOf(patient).bones.find(({ id }) => id === part)!.hits.filter(([x]) => !half || x < 60); // prettier-ignore
  const middle = (axis: 0 | 1) => hits.reduce((sum, hit) => sum + hit[axis], 0) / hits.length;
  return { part, half, outline, at: [middle(0), middle(1)] };
}
/** Before the mouth, or before the nose: there the way begins. */
const BEFORE: Dot = [82, 31];
export function frameOf(
  play: XrayPlay,
  more: Pick<XrayFrame, 'number' | 'light'> &
    Partial<Pick<XrayFrame, 'warm' | 'tired' | 'sleepy' | 'mood' | 'wrong' | 'guests'>>,
): XrayFrame {
  const { task, out, step, solved } = play;
  const { patient } = task;
  const crack = task.kind === 'crack' ? bodyOf(patient).cracks[task.crack]! : null;
  const stations = task.kind === 'way' ? task.stations.slice(0, step) : [];
  const last = stations.at(-1);
  const hits = partsOf(task).find(({ id }) => id === last)?.hits ?? [];
  const middle = hits[Math.floor(hits.length / 2)];
  return {
    warm: null,
    tired: false,
    sleepy: 0,
    mood: 'play',
    wrong: null,
    guests: [],
    ...more,
    patient,
    organs: showsOrgans(task),
    near: isNear(task) && more.mood !== 'party',
    screen: task.kind !== 'who' ? 'none' : solved ? 'open' : 'shut',
    shape: !(task.kind === 'who' && task.alike),
    things:
      task.kind === 'things' || task.kind === 'shadow'
        ? task.things.map(({ toy, at }, n) => ({ toy, at, out: out.has(n) }))
        : [],
    dark: task.kind === 'shadow' && !solved,
    crack: crack && { ...crack, mended: solved },
    casts:
      task.kind === 'cast'
        ? task.casts.map((n) => ({ ...bodyOf(patient).cracks[n]!, n, cracked: n !== task.healed, off: solved && n === task.healed })) // prettier-ignore
        : [],
    gap: gapOf(play),
    behind: task.kind === 'side' && task.behind,
    half:
      task.kind === 'side'
        ? (task.side === 'left') === task.behind ? 'low' : 'high'
        : task.kind === 'gap' ? halfFor(patient, task.part) : null, // prettier-ignore
    lit: task.kind === 'way' ? stations : solved && 'part' in task ? [task.part] : [],
    traveller:
      task.kind === 'way' ? { toy: task.toy, at: middle ? [middle[0], middle[1]] : BEFORE } : null,
  };
}
/** How wide the light opens when a part is found: the whole photo. */
export const WHOLE_PHOTO = 110;
/** Where the light goes when a patient is well: open for a look at the inside, or out. */
export function lightWhen(frame: XrayFrame): Light {
  const { mood, light, lit, crack, things, screen } = frame;
  if (mood === 'play') return light;
  if (mood === 'party') return { at: light.at, r: 0 };
  const opens = mood !== 'leaves' && lit.length && !crack && !things.length && screen === 'none';
  return { at: opens ? [60, 50] : light.at, r: opens ? WHOLE_PHOTO : 0 };
}

/** A look at the patient that is well again, and at the whole way, which is longer. */
export const LOOKS_AT = 1.9;
/** One goes, the next one comes. */
export const LEAVES = 0.55;
/** All of them are well: until the finish card comes. */
export const PARTY = 3.6;
