/**
 * The horse a child races with: its name, what kind of horse it is, its colours and markings. Lumi, the
 * white unicorn with the rainbow mane, is the horse every child starts with.
 */
export type HorseKind = 'unicorn' | 'pegasus' | 'alicorn' | 'pony';
export const horseKinds: readonly HorseKind[] = ['unicorn', 'pegasus', 'alicorn', 'pony'];

/**
 * A coat colour, the darker shade for the far legs, the muzzle and the hooves, and the colour
 * of its markings: white on every coat but white, where they are a soft lilac grey.
 */
export interface CoatPaint {
  readonly coat: string;
  readonly shade: string;
  readonly mark: string;
  /** Sparkle coats have a finish: a metal shine, a pearly rainbow sheen, or a sky of stars. */
  readonly finish?: 'metal' | 'pearl' | 'stars';
}
const WHITE_MARK = '#fffdfd';
export const COATS = {
  snow: { coat: '#fffdfd', shade: '#e7d8ee', mark: '#cbb7e3' },
  blush: { coat: '#ffd9e6', shade: '#f2abc6', mark: WHITE_MARK },
  lilac: { coat: '#e3d3ff', shade: '#bda6ef', mark: WHITE_MARK },
  mint: { coat: '#cdf3dd', shade: '#9fd9b6', mark: WHITE_MARK },
  sky: { coat: '#cfe8ff', shade: '#9fc6ef', mark: WHITE_MARK },
  peach: { coat: '#ffd8bb', shade: '#f0b48e', mark: WHITE_MARK },
  butter: { coat: '#fff0b0', shade: '#e6cc78', mark: WHITE_MARK },
  caramel: { coat: '#e3ac78', shade: '#b97c4c', mark: '#fff6ea' },
  cocoa: { coat: '#8f5f48', shade: '#674232', mark: '#fff6ea' },
  midnight: { coat: '#48437a', shade: '#2f2b58', mark: '#f4f0ff' },
  pearl: { coat: '#fbf4ff', shade: '#e3d3f5', mark: '#d4c0ee', finish: 'pearl' },
  golden: { coat: '#ffd56b', shade: '#d9a23a', mark: WHITE_MARK, finish: 'metal' },
  galaxy: { coat: '#2c2a6e', shade: '#1c1a4d', mark: '#f4f0ff', finish: 'stars' },
} as const satisfies Record<string, CoatPaint>;
export type CoatId = keyof typeof COATS;
export const coatIds = Object.keys(COATS) as CoatId[];

/** Three colours a mane and tail are woven from, lock by lock. */
export type ManePaint = readonly [string, string, string];
export const MANES = {
  rainbow: ['#ff8fb8', '#ffd36b', '#8fd3ff'],
  candy: ['#ff9ed1', '#ffc3e3', '#ff7bbd'],
  ocean: ['#5fb8ff', '#9be6ff', '#3f86e0'],
  sunset: ['#ff8a5c', '#ffc65c', '#ff5f8f'],
  meadow: ['#6fd690', '#c6f28a', '#45b872'],
  berry: ['#b06ce8', '#e5a0ff', '#7d4bd1'],
  snow: ['#ffffff', '#eef2ff', '#d9d2ff'],
  night: ['#4b3a70', '#6d4a9a', '#2f2650'],
  fire: ['#ff5a3c', '#ffb13b', '#ffe066'],
  aurora: ['#4fe0bd', '#7aa8ff', '#c77dff'],
  glitter: ['#ffe38a', '#ffffff', '#e2d0ff'],
} as const satisfies Record<string, ManePaint>;
export type ManeId = keyof typeof MANES;
export const maneIds = Object.keys(MANES) as ManeId[];
/** Manes with a metal shine on every lock. */
export const SHINY_MANES: ReadonlySet<ManeId> = new Set(['glitter']);

/**
 * Sparkle specials: coats and manes a child buys once with race sparkles and keeps for good.
 * A race pays out about 150 to 250 sparkles, so each takes two to four races to save up for.
 */
export type SpecialId = `coat:${CoatId}` | `mane:${ManeId}`;
export const SPECIALS: Readonly<Partial<Record<SpecialId, number>>> = {
  'coat:pearl': 300,
  'coat:golden': 500,
  'coat:galaxy': 800,
  'mane:fire': 200,
  'mane:aurora': 400,
  'mane:glitter': 600,
};
export function specialPrice(id: SpecialId): number | undefined {
  return SPECIALS[id];
}
export const specialIds = Object.keys(SPECIALS) as SpecialId[];
/** The coats and manes every child has from the start. */
export const freeCoatIds = coatIds.filter((coat) => !specialPrice(`coat:${coat}`));
export const freeManeIds = maneIds.filter((mane) => !specialPrice(`mane:${mane}`));
/** The specials this horse wears, which the child must own for the horse to keep them. */
export function specialsOf(horse: Pick<Horse, 'coat' | 'mane'>): SpecialId[] {
  return ([`coat:${horse.coat}`, `mane:${horse.mane}`] as const).filter(
    (id) => specialPrice(id) !== undefined,
  );
}

/**
 * Patches a real horse can have: a star or a blaze on the face, socks, spots, or the big
 * patches of a pinto.
 */
export type Marking = 'none' | 'star' | 'blaze' | 'socks' | 'spots' | 'pinto';
export const markings: readonly Marking[] = ['none', 'star', 'blaze', 'socks', 'spots', 'pinto'];

/** A horn's colour and the darker groove that winds round it. */
export type HornPaint = readonly [string, string];
export const HORNS = {
  gold: ['#ffd54a', '#e2a400'],
  silver: ['#eceff7', '#a3abc4'],
  rose: ['#ffb8d2', '#e0709c'],
  crystal: ['#c4f4ff', '#62bfe0'],
} as const satisfies Record<string, HornPaint>;
export type HornId = keyof typeof HORNS;
export const hornIds = Object.keys(HORNS) as HornId[];

/**
 * How the mane and tail are done: flowing (Lumi's), long enough to sweep, short and standing up
 * like a brush, or the mane in plaits.
 */
export type HairStyle = 'flowing' | 'long' | 'short' | 'braids';
export const hairStyles: readonly HairStyle[] = ['flowing', 'long', 'short', 'braids'];

/** Eye colours; the iris gets a dark pupil, so every colour still looks like an eye. */
export const EYES = {
  dark: '#26224a',
  blue: '#3f8cff',
  green: '#29ad6a',
  violet: '#9b5cff',
  pink: '#ff5fa2',
} as const satisfies Record<string, string>;
export type EyeId = keyof typeof EYES;
export const eyeIds = Object.keys(EYES) as EyeId[];

/** Hoof colours. Natural hooves are a dark take on the coat's shade; the rest are painted. */
export interface HoofPaint {
  readonly colour: string | null;
  readonly metal?: boolean;
}
export const HOOVES = {
  natural: { colour: null },
  gold: { colour: '#ffd54a', metal: true },
  silver: { colour: '#dfe3ef', metal: true },
  rose: { colour: '#ff8fbf' },
} as const satisfies Record<string, HoofPaint>;
export type HoofId = keyof typeof HOOVES;
export const hoofIds = Object.keys(HOOVES) as HoofId[];

/**
 * Wing colours, from the front flight feather to the back one; the shorter coverts on top take
 * `covert`. Soft wings have no colours of their own: they are a pale take on the coat.
 */
export interface WingPaint {
  readonly feathers: readonly string[];
  readonly covert?: string;
  readonly metal?: boolean;
}
export const WINGS = {
  soft: { feathers: [] },
  rainbow: {
    feathers: ['#ff8fb8', '#ffb36b', '#ffe066', '#7ddf9b', '#7cc7ff', '#b79bff'],
    covert: '#fff6fb',
  },
  gold: { feathers: ['#ffd56b', '#ffc94a'], covert: '#ffe7a3', metal: true },
  dusk: { feathers: ['#ffb3d9', '#c79bff', '#8fb8ff'], covert: '#efe6ff' },
} as const satisfies Record<string, WingPaint>;
export type WingId = keyof typeof WINGS;
export const wingIds = Object.keys(WINGS) as WingId[];
/** The colour of flight feather `index` of `count`, spread evenly over the wing's colours. */
export function featherColour(wings: WingId, index: number, count: number): string | null {
  const { feathers } = WINGS[wings] as WingPaint;
  if (!feathers.length) return null;
  return feathers[Math.min(feathers.length - 1, Math.floor((index / count) * feathers.length))];
}

export interface Horse {
  /** What the child called it; empty means the default name in the child's language. */
  readonly name: string;
  readonly kind: HorseKind;
  readonly coat: CoatId;
  readonly mane: ManeId;
  readonly marking: Marking;
  /** Only shows on a horse with a horn, but is kept when the kind changes. */
  readonly horn: HornId;
  readonly hair: HairStyle;
  readonly eyes: EyeId;
  readonly hooves: HoofId;
  /** Only shows on a horse with wings, but is kept when the kind changes. */
  readonly wings: WingId;
}
export const LUMI: Horse = {
  name: '',
  kind: 'unicorn',
  coat: 'snow',
  mane: 'rainbow',
  marking: 'none',
  horn: 'gold',
  hair: 'flowing',
  eyes: 'dark',
  hooves: 'natural',
  wings: 'soft',
};
/** Every part of a horse but its name, for comparing and copying looks. */
const PARTS = [
  'kind',
  'coat',
  'mane',
  'marking',
  'horn',
  'hair',
  'eyes',
  'hooves',
  'wings',
] as const;
/** Long enough for any first name, short enough for the name tag over the track. */
export const NAME_MAX = 12;

/** Spots read best dark on a pale coat and white on a dark one. */
export function spotColour(coat: CoatId): string {
  const paint: CoatPaint = COATS[coat];
  return paint.mark === WHITE_MARK ? paint.shade : paint.mark;
}

export function hasHorn(kind: HorseKind): boolean {
  return kind === 'unicorn' || kind === 'alicorn';
}
export function hasWings(kind: HorseKind): boolean {
  return kind === 'pegasus' || kind === 'alicorn';
}

/** Trims a typed name, folds runs of spaces and stops at `NAME_MAX` characters. */
export function cleanName(name: string): string {
  const folded = name.replace(/\s+/g, ' ').replace(/\p{C}/gu, '').trim();
  return [...folded].slice(0, NAME_MAX).join('').trim();
}

export function sameHorse(a: Horse, b: Horse): boolean {
  return a.name === b.name && sameLook(a, b);
}
/** Whether two horses look alike, whatever they are called. */
export function sameLook(a: Horse, b: Horse): boolean {
  return PARTS.every((part) => a[part] === b[part]);
}

/**
 * A random look from the free coats and manes plus any specials the child owns; the name
 * stays, so "surprise me" never wipes a typed name.
 */
export function randomHorse(
  name: string,
  random: () => number = Math.random,
  owned: readonly SpecialId[] = [],
): Horse {
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  const coats = coatIds.filter(
    (coat) => freeCoatIds.includes(coat) || owned.includes(`coat:${coat}`),
  );
  const manes = maneIds.filter(
    (mane) => freeManeIds.includes(mane) || owned.includes(`mane:${mane}`),
  );
  return {
    name,
    kind: pick(horseKinds),
    coat: pick(coats),
    mane: pick(manes),
    marking: pick(markings),
    horn: pick(hornIds),
    hair: pick(hairStyles),
    eyes: pick(eyeIds),
    hooves: pick(hoofIds),
    wings: pick(wingIds),
  };
}

/** Reads a stored horse, keeping every valid part and falling back to Lumi's for the rest. */
export function readHorse(value: unknown): Horse {
  if (!value || typeof value !== 'object') return LUMI;
  const saved = value as Record<string, unknown>;
  const name = typeof saved['name'] === 'string' ? cleanName(saved['name']) : LUMI.name;
  const kind = horseKinds.find((kind) => kind === saved['kind']) ?? LUMI.kind;
  const coat = coatIds.find((coat) => coat === saved['coat']) ?? LUMI.coat;
  const mane = maneIds.find((mane) => mane === saved['mane']) ?? LUMI.mane;
  const marking = markings.find((marking) => marking === saved['marking']) ?? LUMI.marking;
  const horn = hornIds.find((horn) => horn === saved['horn']) ?? LUMI.horn;
  const hair = hairStyles.find((hair) => hair === saved['hair']) ?? LUMI.hair;
  const eyes = eyeIds.find((eyes) => eyes === saved['eyes']) ?? LUMI.eyes;
  const hooves = hoofIds.find((hooves) => hooves === saved['hooves']) ?? LUMI.hooves;
  const wings = wingIds.find((wings) => wings === saved['wings']) ?? LUMI.wings;
  return { name, kind, coat, mane, marking, horn, hair, eyes, hooves, wings };
}
