import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, shuffle } from '../../core/random';
import type { ToyId } from '../../shared/toys/toy-list';
import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import { xrayLevels } from './xray-levels';
import { type OrganId, ORGANS, type PartId, type PatientId, PATIENTS } from './xray-parts';

/** What there is to do for one patient. */
export type TaskSpec =
  /** Something was swallowed. `food` may stay where it is. */
  | { readonly kind: 'things'; readonly many: number; readonly food?: number }
  /** Only the shadow of what was swallowed is to be seen: what is it? `alike`: shapes like it. */
  | { readonly kind: 'shadow'; readonly cards: number; readonly alike?: true }
  /** Find a part by its name, or by what it does. `blind`: without the light. */
  | { readonly kind: 'part' | 'does'; readonly from: PartSet; readonly blind?: true }
  | { readonly kind: 'crack' }
  /** Several plaster casts; under one of them the bone has healed. */
  | { readonly kind: 'cast'; readonly casts: number }
  /** A bone is missing: which one of the cards is it? With its outline, or only a question mark. */
  | { readonly kind: 'gap'; readonly cards: number; readonly outline?: true }
  /** The child's own left or right, seen from the front or from behind. */
  | { readonly kind: 'side'; readonly behind?: true }
  /** A bone of the child is shown: where does the animal have the same? */
  | { readonly kind: 'same'; readonly limbs?: true }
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
  | 'animals'
  | 'blindOrgans'
  | 'blindBones';
export type FilmKind = 'things' | 'food' | 'part' | 'crack' | 'who' | 'way' | 'does' | 'shadow' | 'cast' | 'gap' | 'side' | 'same' | 'blind'; // prettier-ignore
export interface XrayStage {
  /** The number of the level. It stays, wherever the level stands in the game. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: FilmKind;
  readonly tasks: readonly TaskSpec[];
}
const times = (many: number, task: TaskSpec): readonly TaskSpec[] =>
  Array.from({ length: many }, () => task);
const FOOD: TaskSpec = { kind: 'way', way: 'food' };
const AIR: TaskSpec = { kind: 'way', way: 'air' };
const FRONT: TaskSpec = { kind: 'side' };
const BEHIND: TaskSpec = { kind: 'side', behind: true };
const ORGAN: TaskSpec = { kind: 'part', from: 'blindOrgans', blind: true };
const BONE: TaskSpec = { kind: 'part', from: 'blindBones', blind: true };

/** The levels by their numbers. The catalog says in which order they are played. */
const STAGES: readonly Omit<XrayStage, 'stage' | 'group' | 'example'>[] = [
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
      { kind: 'shadow', cards: 4, alike: true },
      { kind: 'cast', casts: 3 },
      { kind: 'who', cards: 4, alike: true },
      { kind: 'does', from: 'organJobs' },
      { kind: 'gap', cards: 4 },
      FOOD,
      { kind: 'same', limbs: true },
      ORGAN,
    ],
  },
  // 15: only a shadow
  {
    film: 'shadow',
    tasks: [...times(3, { kind: 'shadow', cards: 3 }), ...times(3, { kind: 'shadow', cards: 4, alike: true })], // prettier-ignore
  },
  // 16: which plaster cast may come off?
  {
    film: 'cast',
    tasks: [...times(2, { kind: 'cast', casts: 2 }), ...times(4, { kind: 'cast', casts: 3 })],
  },
  // 17: a bone is missing
  {
    film: 'gap',
    tasks: [...times(3, { kind: 'gap', cards: 3, outline: true }), ...times(3, { kind: 'gap', cards: 4 })], // prettier-ignore
  },
  // 18: its left, not yours
  { film: 'side', tasks: [FRONT, FRONT, FRONT, BEHIND, BEHIND, FRONT, BEHIND] },
  // 19: your arm, its wing
  {
    film: 'same',
    tasks: [...times(3, { kind: 'same' }), ...times(4, { kind: 'same', limbs: true })],
  },
  // 20: without the light
  { film: 'blind', tasks: [BONE, ORGAN, BONE, ORGAN, ORGAN, BONE, ORGAN] },
];
export const xrayStages = stagesFrom<XrayStage>(
  xrayLevels,
  STAGES.map((one, n) => ({ ...one, stage: n + 1 })),
);
export const xrayStage = (id: string | null | undefined): XrayStage | undefined =>
  xrayStages.find(({ stage }) => id === `xray-${stage}`);

export type Side = 'left' | 'right';
export interface Swallowed {
  readonly toy: ToyId;
  readonly at: Dot;
  /** It is food, so it may stay. */
  readonly food: boolean;
}
export type XrayTask =
  | { readonly kind: 'things'; readonly patient: PatientId; readonly things: readonly Swallowed[] }
  | {
      readonly kind: 'shadow';
      readonly patient: PatientId;
      readonly things: readonly Swallowed[];
      readonly cards: readonly ToyId[];
    }
  | {
      readonly kind: 'part' | 'does';
      readonly patient: PatientId;
      readonly part: PartId;
      /** The doctor rests: the child taps where it thinks the part is. */
      readonly blind?: boolean;
    }
  | { readonly kind: 'crack'; readonly patient: PatientId; readonly crack: number }
  | {
      readonly kind: 'cast';
      readonly patient: PatientId;
      /** Bones in plaster, by their place in the list of cracks; one of them has healed. */
      readonly casts: readonly number[];
      readonly healed: number;
    }
  | {
      readonly kind: 'gap';
      readonly patient: PatientId;
      readonly part: PartId;
      readonly cards: readonly PartId[];
      readonly outline: boolean;
    }
  | {
      readonly kind: 'side';
      readonly patient: 'child';
      readonly part: SidedId;
      /** The child's own side. */
      readonly side: Side;
      readonly behind: boolean;
    }
  | {
      readonly kind: 'same';
      readonly patient: PatientId;
      readonly part: PartId;
      /** What is shown of the child. */
      readonly mine: readonly PartId[];
    }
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
/** Things that can be told by their shadow, those side by side whose shapes are alike. */
export const SHAPES = [
  ['firetruck', 'train', 'tractor', 'bike', 'scooter'],
  ['lamp', 'globe', 'candle', 'balloon'],
  ['guitar', 'trumpet', 'torch'],
  ['plane', 'helicopter', 'kite'],
  ['boots', 'scarf', 'hat'],
  ['chair', 'table', 'drum'],
] as const satisfies readonly (readonly ToyId[])[];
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
  // Those that can be found from outside.
  blindOrgans: child('brain', 'heart', 'lungs', 'stomach', 'smallGut'),
  blindBones: child('skull', 'ribs', 'pelvis', 'knee', 'upperArm', 'thigh', 'shin', 'foreArm'),
};
/** Parts there are two of, one on each side. */
export const PAIRED = ['hand', 'foot', 'knee', 'upperArm', 'foreArm', 'thigh', 'shin'] as const;
export type PairedId = (typeof PAIRED)[number];
export const isPaired = (part: PartId): part is PairedId =>
  (PAIRED as readonly PartId[]).includes(part);
/** What is asked with left and right. */
export const SIDED = [
  'hand',
  'foot',
  'knee',
  'foreArm',
  'thigh',
] as const satisfies readonly PairedId[];
export type SidedId = (typeof SIDED)[number];

/** Bones that can be missing. Of each little list only one is on the cards: they look alike. */
export const GAPS: readonly (readonly [PatientId, readonly (readonly PartId[])[]])[] = [
  ['child', [['skull'], ['ribs'], ['pelvis'], ['hand'], ['thigh', 'upperArm'], ['foot']]],
  ['dog', [['skull'], ['ribs'], ['tail', 'neck'], ['hindLeg', 'frontLeg']]],
  ['penguin', [['skull'], ['ribs'], ['wing', 'thigh'], ['tail'], ['foot']]],
  ['parrot', [['skull'], ['ribs'], ['wing', 'hindLeg'], ['tail']]],
  ['turtle', [['skull'], ['ribs'], ['hindLeg', 'frontLeg'], ['tail']]],
  ['cat', [['skull'], ['ribs'], ['tail', 'neck'], ['hindLeg', 'frontLeg']]],
  ['giraffe', [['skull'], ['ribs'], ['neck'], ['hindLeg', 'frontLeg']]],
];
const ARM = ['upperArm', 'foreArm', 'hand'] as const;
const LEG = ['thigh', 'knee', 'shin', 'foot'] as const;
/** The same bones in the child and in an animal: those that look alike, and then arms and legs. */
type Same = readonly [patient: PatientId, part: PartId, mine: readonly PartId[]];
export const SAME: readonly Same[] = [
  ['snake', 'spine', ['spine']],
  ['fish', 'skull', ['skull']],
  ['turtle', 'ribs', ['ribs']],
  ['snake', 'ribs', ['ribs']],
  ['giraffe', 'spine', ['spine']],
  ['rabbit', 'skull', ['skull']],
];
export const SAME_LIMBS: readonly Same[] = [
  ['parrot', 'wing', ARM],
  ['penguin', 'wing', ARM],
  ['dog', 'frontLeg', ARM],
  ['elephant', 'frontLeg', ARM],
  ['frog', 'hindLeg', LEG],
  ['cat', 'hindLeg', LEG],
  ['penguin', 'knee', ['knee']],
  ['bat', 'hand', ['hand']],
  ['bat', 'upperArm', ['upperArm']],
];
/** Who looks like whom inside. */
const ALIKE: readonly (readonly PatientId[])[] = [
  ['dog', 'cat', 'rabbit', 'giraffe', 'elephant'],
  ['parrot', 'penguin', 'bat', 'child'],
  ['frog', 'rabbit', 'turtle', 'cat'],
  ['fish', 'snake', 'turtle', 'penguin'],
];
const EASY: readonly PatientId[] = ['fish', 'snake', 'elephant', 'giraffe', 'bat', 'turtle', 'parrot', 'rabbit', 'child', 'frog']; // prettier-ignore

/** Cracks that lie so far apart that each has room for a plaster cast. */
export function apart(patient: PatientId): readonly number[] {
  const { cracks } = bodyOf(patient);
  const all: number[] = [];
  for (const [n, { at, part }] of cracks.entries())
    // Between the little bones of a tail nobody can see whether one has healed.
    if (part !== 'tail' && all.every((one) => Math.hypot(at[0] - cracks[one]!.at[0], at[1] - cracks[one]!.at[1]) > CAST_ROOM)) all.push(n); // prettier-ignore
  return all;
}
const CAST_ROOM = 13;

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
    case 'shadow': {
      const patient = fresh(HUNGRY, seen);
      const had = before.flatMap((task) => (task.kind === 'shadow' ? [task.things[0]!.toy] : []));
      const toy = fresh<ToyId>(SHAPES.flat(), (one) => had.includes(one));
      const alike = (one: ToyId) => SHAPES.some((all: readonly ToyId[]) => all.includes(toy) && all.includes(one)); // prettier-ignore
      const others = shuffle(random, SHAPES.flat()).filter((one) => one !== toy);
      // First those whose shapes are like it, or none of them at all.
      const near = spec.alike ? others.filter(alike).slice(0, 2) : [];
      const cards = shuffle(random, [toy, ...near, ...others.filter((one) => !alike(one))].slice(0, spec.cards)); // prettier-ignore
      return { kind: 'shadow', patient, things: [{ toy, at: pick(random, bodyOf(patient).belly), food: false }], cards }; // prettier-ignore
    }
    case 'part':
    case 'does': {
      const [patient, part] = fresh(PART_SETS[spec.from], ([who, what]) =>
        before.some((task) => 'part' in task && task.part === what && task.patient === who),
      );
      return { kind: spec.kind, patient, part, ...(spec.blind ? { blind: true } : {}) };
    }
    case 'cast': {
      const able = PATIENTS.filter((one) => {
        const room = apart(one).length;
        return spec.casts > 2 ? room >= spec.casts : room === 2;
      });
      const patient = fresh(able, seen);
      const casts = shuffle(random, apart(patient)).slice(0, spec.casts);
      return { kind: 'cast', patient, casts, healed: casts[0]! };
    }
    case 'gap': {
      const [patient, groups] = fresh(GAPS, ([one]) => seen(one));
      const missing = (one: PartId) => before.some((task) => task.kind === 'gap' && task.part === one); // prettier-ignore
      const group = fresh(groups, (some) => some.some(missing));
      const part = pick(random, group);
      const others = shuffle(random, groups.filter((one) => one !== group)).map((one) => pick(random, one)); // prettier-ignore
      const cards = shuffle(random, [part, ...others.slice(0, spec.cards - 1)]);
      return { kind: 'gap', patient, part, cards, outline: !!spec.outline };
    }
    case 'side': {
      const all = SIDED.flatMap((part) => [{ part, side: 'left' as Side }, { part, side: 'right' as Side }]); // prettier-ignore
      const asked = before.flatMap((task) => (task.kind === 'side' ? [task] : []));
      const last = asked.at(-1);
      const twice = !!last && asked.at(-2)?.side === last.side;
      const { part, side } = fresh(
        // Never three times the same side in a row, or the hand just goes on.
        twice ? all.filter((one) => one.side !== last.side) : all,
        (one) => asked.some((task) => task.part === one.part && task.side === one.side),
      );
      return { kind: 'side', patient: 'child', part, side, behind: !!spec.behind };
    }
    case 'same': {
      const [patient, part, mine] = fresh(spec.limbs ? SAME_LIMBS : SAME, ([who, what]) =>
        before.some((task) => 'part' in task && (task.part === what || task.patient === who)),
      );
      return { kind: 'same', patient, part, mine };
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
export function openClinic(
  { tasks }: Pick<XrayStage, 'tasks'>,
  random: Random,
): readonly XrayTask[] {
  const all: XrayTask[] = [];
  for (const spec of tasks) all.push(openTask(spec, all, random));
  return all;
}
/** Are the organs to be seen, or the bones? */
export const isOrgan = (part: PartId): part is OrganId =>
  (ORGANS as readonly PartId[]).includes(part);
