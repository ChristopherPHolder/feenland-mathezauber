import { pick, type Random, shuffle } from '../../core/random';
import type { ToyId } from '../../shared/toys/toy-list';
import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import { TOTAL_STAGES } from './xray-levels';
import { type OrganId, ORGANS, type PartId, type PatientId, PATIENTS } from './xray-parts';

/** What there is to do for one patient. */
export type TaskSpec =
  /** Something was swallowed. `food` may stay where it is. */
  | { readonly kind: 'things'; readonly many: number; readonly food?: number }
  /** Find a part by its name, or by what it does. */
  | { readonly kind: 'part' | 'does'; readonly from: PartSet }
  | { readonly kind: 'crack' }
  /** Somebody stands behind the paper screen. */
  | { readonly kind: 'who'; readonly cards: number; readonly alike?: true }
  /** The way of a bite or of a breath through the body. */
  | { readonly kind: 'way'; readonly way: 'food' | 'air' };
export type PartSet =
  | 'firstBones'
  | 'bones'
  | 'boneJobs'
  | 'organs'
  | 'organJobs'
  | 'tubes'
  | 'animals';
export type FilmKind = 'things' | 'food' | 'part' | 'crack' | 'who' | 'way' | 'does';
export interface XrayStage {
  readonly stage: number;
  readonly film: FilmKind;
  readonly tasks: readonly TaskSpec[];
}
const times = (many: number, task: TaskSpec): readonly TaskSpec[] =>
  Array.from({ length: many }, () => task);
const FOOD: TaskSpec = { kind: 'way', way: 'food' };
const AIR: TaskSpec = { kind: 'way', way: 'air' };

const STAGES: readonly Omit<XrayStage, 'stage'>[] = [
  {
    film: 'things',
    tasks: [...times(2, { kind: 'things', many: 1 }), ...times(3, { kind: 'things', many: 2 })],
  },
  {
    film: 'food',
    tasks: [
      { kind: 'things', many: 1, food: 1 },
      ...times(2, { kind: 'things', many: 1, food: 2 }),
      ...times(2, { kind: 'things', many: 2, food: 1 }),
    ],
  },
  { film: 'part', tasks: times(6, { kind: 'part', from: 'firstBones' }) },
  { film: 'crack', tasks: times(6, { kind: 'crack' }) },
  { film: 'who', tasks: times(6, { kind: 'who', cards: 3 }) },
  { film: 'part', tasks: times(6, { kind: 'part', from: 'organs' }) },
  { film: 'part', tasks: times(7, { kind: 'part', from: 'bones' }) },
  {
    film: 'way',
    tasks: [FOOD, ...times(2, { kind: 'part', from: 'tubes' }), FOOD, { kind: 'part', from: 'tubes' }, FOOD], // prettier-ignore
  },
  { film: 'does', tasks: times(7, { kind: 'does', from: 'organJobs' }) },
  { film: 'who', tasks: times(7, { kind: 'who', cards: 4, alike: true }) },
  { film: 'way', tasks: [AIR, FOOD, AIR, { kind: 'part', from: 'tubes' }, FOOD, AIR] },
  { film: 'part', tasks: times(7, { kind: 'part', from: 'animals' }) },
  { film: 'does', tasks: times(7, { kind: 'does', from: 'boneJobs' }) },
  {
    film: 'does',
    tasks: [
      { kind: 'things', many: 1, food: 2 },
      { kind: 'part', from: 'bones' },
      { kind: 'who', cards: 4, alike: true },
      { kind: 'does', from: 'organJobs' },
      { kind: 'crack' },
      FOOD,
      { kind: 'part', from: 'animals' },
      { kind: 'does', from: 'boneJobs' },
    ],
  },
];
export const xrayStages: readonly XrayStage[] = STAGES.map((one, n) => ({ ...one, stage: n + 1 }));
export const xrayStage = (id: string | null | undefined): XrayStage | undefined =>
  xrayStages.find(({ stage }) => id === `xray-${stage}`);
if (xrayStages.length !== TOTAL_STAGES) throw new Error('xray: levels and stages differ');

export interface Swallowed {
  readonly toy: ToyId;
  readonly at: Dot;
  /** It is food, so it may stay. */
  readonly food: boolean;
}
export type XrayTask =
  | { readonly kind: 'things'; readonly patient: PatientId; readonly things: readonly Swallowed[] }
  | { readonly kind: 'part' | 'does'; readonly patient: PatientId; readonly part: PartId }
  | { readonly kind: 'crack'; readonly patient: PatientId; readonly crack: number }
  | {
      readonly kind: 'who';
      readonly patient: PatientId;
      readonly cards: readonly PatientId[];
      readonly alike: boolean;
    }
  | {
      readonly kind: 'way';
      readonly patient: 'child';
      readonly way: 'food' | 'air';
      readonly toy: ToyId | null;
      readonly stations: readonly PartId[];
    };

/** What nobody should swallow. */
export const TOY_THINGS = [
  'firetruck',
  'bus',
  'train',
  'plane',
  'candle',
  'torch',
  'drum',
  'trumpet',
  'football',
  'globe',
  'beachball',
  'wool',
  'scarf',
  'boots',
  'hat',
  'socks',
  'lamp',
  'balloon',
] as const satisfies readonly ToyId[];
export const FOODS = [
  'strawberry',
  'cherries',
  'tomato',
  'apple',
  'lemon',
  'banana',
  'cheese',
  'pear',
  'cucumber',
  'blueberries',
  'orange',
] as const satisfies readonly ToyId[];
/** Easy to swallow in the picture book, and with room for it. */
const HUNGRY: readonly PatientId[] = ['dog', 'cat', 'rabbit', 'elephant', 'turtle', 'penguin', 'frog', 'fish', 'giraffe']; // prettier-ignore

export const WAYS: Readonly<Record<'food' | 'air', readonly OrganId[]>> = {
  food: ['mouth', 'gullet', 'stomach', 'smallGut', 'largeGut'],
  air: ['nose', 'windpipe', 'lungs'],
};
type Of = readonly [patient: PatientId, part: PartId];
const child = (...parts: readonly PartId[]): readonly Of[] => parts.map((one) => ['child', one]);
export const PART_SETS: Readonly<Record<PartSet, readonly Of[]>> = {
  firstBones: child('skull', 'spine', 'ribs', 'hand', 'foot', 'pelvis'),
  bones: child('upperArm', 'foreArm', 'thigh', 'knee', 'shin', 'pelvis', 'spine'),
  boneJobs: child('skull', 'spine', 'ribs', 'hand', 'foot', 'pelvis', 'thigh', 'knee'),
  organs: child('brain', 'heart', 'lungs', 'stomach', 'liver', 'smallGut'),
  organJobs: child('brain', 'heart', 'lungs', 'stomach', 'smallGut', 'largeGut', 'gullet', 'windpipe'), // prettier-ignore
  tubes: child('gullet', 'windpipe', 'smallGut', 'largeGut'),
  animals: [
    ['giraffe', 'neck'],
    ['bat', 'hand'],
    ['bat', 'upperArm'],
    ['penguin', 'knee'],
    ['snake', 'ribs'],
    ['turtle', 'spine'],
    ['parrot', 'wing'],
    ['fish', 'spine'],
    ['dog', 'tail'],
    ['elephant', 'skull'],
    ['frog', 'hindLeg'],
    ['cat', 'neck'],
  ],
};
/** Who looks like whom inside. */
const ALIKE: readonly (readonly PatientId[])[] = [
  ['dog', 'cat', 'rabbit', 'giraffe', 'elephant'],
  ['parrot', 'penguin', 'bat', 'child'],
  ['frog', 'rabbit', 'turtle', 'cat'],
  ['fish', 'snake', 'turtle', 'penguin'],
];
const EASY: readonly PatientId[] = ['fish', 'snake', 'elephant', 'giraffe', 'bat', 'turtle', 'parrot', 'rabbit', 'child', 'frog']; // prettier-ignore

function openTask(spec: TaskSpec, before: readonly XrayTask[], random: Random): XrayTask {
  /** One that did not come in this round yet, as long as there are such. */
  const fresh = <T>(all: readonly T[], used: (one: T) => boolean): T => {
    const left = all.filter((one) => !used(one));
    return pick(random, left.length ? left : all);
  };
  const seen = (patient: PatientId) => before.some((task) => task.patient === patient);
  switch (spec.kind) {
    case 'things': {
      const patient = fresh(HUNGRY, seen);
      const { belly } = bodyOf(patient);
      const swallowed = new Set(
        before.flatMap((task) => (task.kind === 'things' ? task.things.map(({ toy }) => toy) : [])),
      );
      const toys = (all: readonly ToyId[], many: number) =>
        shuffle(
          random,
          all.filter((toy) => !swallowed.has(toy)),
        ).slice(0, many);
      const places = shuffle(random, belly);
      const all = [
        ...toys(TOY_THINGS, spec.many).map((toy) => ({ toy, food: false })),
        ...toys(FOODS, spec.food ?? 0).map((toy) => ({ toy, food: true })),
      ];
      return { kind: 'things', patient, things: all.map((one, n) => ({ ...one, at: places[n]! })) };
    }
    case 'part':
    case 'does': {
      const [patient, part] = fresh(PART_SETS[spec.from], ([who, what]) =>
        before.some((task) => 'part' in task && task.part === what && task.patient === who),
      );
      return { kind: spec.kind, patient, part };
    }
    case 'crack': {
      const all = PATIENTS.flatMap((patient) =>
        bodyOf(patient).cracks.map((_, crack) => ({ patient, crack })),
      );
      return { kind: 'crack', ...fresh(all, ({ patient }) => seen(patient)) };
    }
    case 'who': {
      const guessed = (one: PatientId) =>
        before.some((task) => task.kind === 'who' && task.patient === one);
      const patient = fresh(spec.alike ? PATIENTS : EASY, guessed);
      const near = spec.alike ? ALIKE.filter((group) => group.includes(patient)).flat() : [];
      const others = [
        ...new Set([...shuffle(random, near), ...shuffle(random, spec.alike ? PATIENTS : EASY)]),
      ].filter((one) => one !== patient);
      const cards = shuffle(random, [patient, ...others.slice(0, spec.cards - 1)]);
      return { kind: 'who', patient, cards, alike: !!spec.alike };
    }
    case 'way': {
      const eaten = before.flatMap((task) => (task.kind === 'way' && task.toy ? [task.toy] : []));
      const next = (): ToyId =>
        // The way of an apple comes first, as the level says.
        eaten.length ? fresh<ToyId>(FOODS, (one) => eaten.includes(one)) : 'apple';
      const toy = spec.way === 'food' ? next() : null;
      return { kind: 'way', patient: 'child', way: spec.way, toy, stations: WAYS[spec.way] };
    }
  }
}
/** Everybody who comes in this round. */
export function openClinic({ tasks }: XrayStage, random: Random): readonly XrayTask[] {
  const all: XrayTask[] = [];
  for (const spec of tasks) all.push(openTask(spec, all, random));
  return all;
}
/** Are the organs to be seen, or the bones? */
export const isOrgan = (part: PartId): part is OrganId =>
  (ORGANS as readonly PartId[]).includes(part);
