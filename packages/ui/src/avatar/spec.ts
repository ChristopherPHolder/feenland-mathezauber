/**
 * A player's avatar: a child they make to look like themselves, as a fairy with wings or a
 * dragon rider with their own dragon. It is a small JSON spec, stored and synced, never an image;
 * the 3D model and every portrait are drawn from it.
 *
 * Every colour is a CSS hex colour (`#rrggbb`). The swatch lists below are what the creator
 * offers, but any hex reads back, so a palette can change without breaking a save.
 */

/** A fairy with wings, or a dragon rider with a dragon. */
export type AvatarKind = 'fairy' | 'rider';

/** Drawn as a girl (lashes, a softer face) or a boy; everything else is open to both. */
export type AvatarFigure = 'girl' | 'boy';

export type AvatarHair =
  | 'long'
  | 'ponytail'
  | 'pigtails'
  | 'buns'
  | 'braid'
  | 'bob'
  | 'curly'
  | 'afro'
  | 'short'
  | 'spiky';

export type AvatarGlasses = 'none' | 'round' | 'square' | 'star';

/**
 * The top half. A dress (petals) covers the bottom half too; leaves is a fairy's leaf tunic;
 * a vest is a dragon rider's leather vest over a shirt.
 */
export type AvatarTop = 'dress' | 'leaves' | 'vest' | 'tunic' | 'tee' | 'hoodie' | 'jacket';

export type AvatarBottom = 'skirt' | 'shorts' | 'trousers' | 'leggings';

export type AvatarShoes = 'boots' | 'leafBoots' | 'sneakers' | 'slippers';

/** A rider's cape, a fairy's leaf cape, or none. */
export type AvatarCape = 'none' | 'cape' | 'leafCape';

/** What the child holds: a star wand, a lantern with a star in it, or nothing. */
export type AvatarHeld = 'none' | 'wand' | 'lantern';

export type AvatarHat =
  | 'none'
  | 'flower'
  | 'tiara'
  | 'crown'
  | 'wizard'
  | 'goggles'
  | 'leaf'
  | 'helmet'
  | 'cap'
  | 'beanie'
  | 'bow'
  | 'star';

export type AvatarWings = 'butterfly' | 'dragonfly' | 'leaf' | 'petal';

/** The rider's dragon: its family gives its crest and tail tip (as in the hatchery). */
export type AvatarDragon = 'fire' | 'water' | 'leaf' | 'star' | 'cloud' | 'rainbow';

export interface AvatarSpec {
  readonly v: 2;
  readonly kind: AvatarKind;
  readonly figure: AvatarFigure;
  readonly skin: string;
  readonly eyes: string;
  readonly hair: AvatarHair;
  readonly hairColour: string;
  readonly freckles: boolean;
  readonly glasses: AvatarGlasses;
  readonly top: AvatarTop;
  readonly topColour: string;
  readonly bottom: AvatarBottom;
  readonly bottomColour: string;
  readonly shoes: AvatarShoes;
  readonly shoesColour: string;
  readonly cape: AvatarCape;
  readonly capeColour: string;
  /** A rider's kit: belts and buckles, a satchel, gloves, shoulder and knee pads. */
  readonly gear: boolean;
  readonly held: AvatarHeld;
  readonly hat: AvatarHat;
  /** Only a fairy shows wings, but a rider keeps theirs for when they switch back. */
  readonly wings: AvatarWings;
  readonly wingColour: string;
  /** A rider's baby dragon, who sits beside them; a fairy keeps theirs for later. */
  readonly dragon: AvatarDragon;
  readonly dragonColour: string;
}

export const AVATAR_KINDS: readonly AvatarKind[] = ['fairy', 'rider'];
export const AVATAR_FIGURES: readonly AvatarFigure[] = ['girl', 'boy'];
export const AVATAR_HAIRS: readonly AvatarHair[] = [
  'long',
  'ponytail',
  'pigtails',
  'buns',
  'braid',
  'bob',
  'curly',
  'afro',
  'short',
  'spiky',
];
export const AVATAR_GLASSES: readonly AvatarGlasses[] = ['none', 'round', 'square', 'star'];
export const AVATAR_TOPS: readonly AvatarTop[] = [
  'dress',
  'leaves',
  'vest',
  'tunic',
  'tee',
  'hoodie',
  'jacket',
];
export const AVATAR_BOTTOMS: readonly AvatarBottom[] = ['skirt', 'shorts', 'trousers', 'leggings'];
export const AVATAR_SHOES: readonly AvatarShoes[] = ['boots', 'leafBoots', 'sneakers', 'slippers'];
export const AVATAR_CAPES: readonly AvatarCape[] = ['none', 'cape', 'leafCape'];
export const AVATAR_HELD: readonly AvatarHeld[] = ['none', 'wand', 'lantern'];
export const AVATAR_HATS: readonly AvatarHat[] = [
  'none',
  'flower',
  'tiara',
  'crown',
  'wizard',
  'goggles',
  'leaf',
  'helmet',
  'cap',
  'beanie',
  'bow',
  'star',
];
export const AVATAR_WINGS: readonly AvatarWings[] = ['butterfly', 'dragonfly', 'leaf', 'petal'];
export const AVATAR_DRAGONS: readonly AvatarDragon[] = [
  'fire',
  'water',
  'leaf',
  'star',
  'cloud',
  'rainbow',
];

/** Skin tones, light to deep. */
export const SKIN_TONES = [
  '#fde4d2',
  '#f7d0b4',
  '#ecb994',
  '#dca077',
  '#c3845a',
  '#a2663f',
  '#7f4a2b',
  '#5c331e',
] as const;

/** Eye colours with names for the swatches' labels. */
export const EYE_COLOURS = {
  brown: '#6b3b1c',
  dark: '#2e1d14',
  hazel: '#8c6a2c',
  amber: '#c07a16',
  green: '#3d8c4e',
  blue: '#3a78d4',
  grey: '#77889a',
  violet: '#7d4fd0',
} as const;

/** Hair colours: the real ones first, then the fun ones. */
export const HAIR_COLOURS = {
  black: '#231c18',
  darkBrown: '#4b2d1b',
  brown: '#7b4a26',
  auburn: '#9e3e1f',
  ginger: '#d9692b',
  blonde: '#eac35c',
  platinum: '#f3e7c6',
  pink: '#ff7bb8',
  blue: '#4f8cff',
  purple: '#9b5de5',
  mint: '#4fd1b0',
} as const;

/** Clothes, wings and dragons: the eight favourite colours, then white, cream and night. */
export const OUTFIT_COLOURS = {
  red: '#e5484d',
  orange: '#f76b15',
  yellow: '#ffc53d',
  green: '#46a758',
  turquoise: '#12a594',
  blue: '#3e63dd',
  purple: '#8e4ec6',
  pink: '#d6409f',
  white: '#f6f4fb',
  cream: '#f1dfbf',
  brown: '#8a5a3b',
  night: '#2c2f4a',
} as const;

export type EyeColourName = keyof typeof EYE_COLOURS;
export type HairColourName = keyof typeof HAIR_COLOURS;
export type OutfitColourName = keyof typeof OUTFIT_COLOURS;

/**
 * The look each kind starts in, for a girl or a boy: a flower fairy in petals or an adventure
 * fairy in leaves, or a dragon rider in a leather vest and cape with goggles. Switching kind in
 * the creator dresses the child in the new kind's clothes and keeps their face and hair.
 */
export function kindOutfit(kind: AvatarKind, figure: AvatarFigure) {
  const girl = figure === 'girl';
  if (kind === 'fairy')
    return girl
      ? ({
          top: 'dress',
          topColour: '#ff7eb6',
          bottom: 'leggings',
          bottomColour: '#f1dfbf',
          shoes: 'leafBoots',
          shoesColour: '#a86ad8',
          cape: 'none',
          capeColour: '#6cc46f',
          gear: false,
          held: 'wand',
          hat: 'flower',
        } as const)
      : ({
          top: 'leaves',
          topColour: '#5cae58',
          bottom: 'shorts',
          bottomColour: '#3f8a45',
          shoes: 'leafBoots',
          shoesColour: '#8a5a3b',
          cape: 'leafCape',
          capeColour: '#5cae58',
          gear: false,
          held: 'lantern',
          hat: 'leaf',
        } as const);
  return {
    top: 'vest',
    topColour: '#8a5a3b',
    bottom: girl ? 'leggings' : 'trousers',
    bottomColour: '#3b3350',
    shoes: 'boots',
    shoesColour: '#7a4a2b',
    cape: 'cape',
    capeColour: girl ? '#8e4ec6' : '#3e63dd',
    gear: true,
    held: 'none',
    hat: 'goggles',
  } as const;
}

/** A child in their kind's outfit, keeping everything that is them (face, hair, colours). */
export function asKind(spec: AvatarSpec, kind: AvatarKind): AvatarSpec {
  return { ...spec, ...kindOutfit(kind, spec.figure), kind };
}

/**
 * The avatar everyone starts from, before they make their own: Lily the flower fairy, or Finn
 * the adventure fairy for a boy.
 */
export function startingAvatar(
  figure: AvatarFigure = 'girl',
  kind: AvatarKind = 'fairy',
): AvatarSpec {
  const girl = figure === 'girl';
  return {
    v: 2,
    kind,
    figure,
    skin: SKIN_TONES[1],
    eyes: girl ? EYE_COLOURS.violet : EYE_COLOURS.green,
    hair: girl ? (kind === 'rider' ? 'ponytail' : 'braid') : 'spiky',
    hairColour: girl ? (kind === 'rider' ? HAIR_COLOURS.auburn : '#d23f86') : HAIR_COLOURS.brown,
    freckles: girl,
    glasses: 'none',
    ...kindOutfit(kind, figure),
    wings: 'butterfly',
    wingColour: girl ? '#ffa6d8' : '#b9f0c8',
    dragon: girl ? 'star' : 'water',
    dragonColour: girl ? OUTFIT_COLOURS.purple : OUTFIT_COLOURS.blue,
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const SHORT_HEX = /^#[0-9a-f]{3}$/i;

/** `#abc` as `#aabbcc`, lower case; null when it is not a hex colour. */
function hex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (HEX.test(value)) return value.toLowerCase();
  if (SHORT_HEX.test(value)) {
    const [, r, g, b] = value.toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

function oneOf<T extends string>(value: unknown, list: readonly T[]): T | null {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
    ? (value as T)
    : null;
}

/** The nearest of `colours` to `colour`, by plain RGB distance. */
function nearest(colour: string, colours: readonly string[]): string {
  const rgb = (value: string) => [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16));
  const [r, g, b] = rgb(colour);
  let best = colours[0]!;
  let bestDistance = Infinity;
  for (const option of colours) {
    const [or, og, ob] = rgb(option);
    const distance = (r! - or!) ** 2 + (g! - og!) ** 2 + (b! - ob!) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = option;
    }
  }
  return best;
}

/** The first avatars (fairy, unicorn, dragon or otter in two colours with a hat), as stored. */
const OLD_CREATURES = ['fairy', 'unicorn', 'dragon', 'otter'];
const OLD_HATS: Readonly<Record<string, AvatarHat>> = {
  flower: 'flower',
  crown: 'crown',
  wizard: 'wizard',
  bow: 'bow',
  cap: 'cap',
  star: 'star',
};

/**
 * A first-version avatar as the new kind of avatar: its body colour becomes the outfit, cape and
 * the rider's dragon, its accent the hair (the nearest hair colour) and the wings, and its hat
 * stays. Fairies and unicorns become fairies; dragons and otters become dragon riders.
 */
function fromFirstAvatar(body: string, accent: string, creature: string, hat: unknown) {
  const rider = creature === 'dragon' || creature === 'otter';
  const start = startingAvatar('girl', rider ? 'rider' : 'fairy');
  const kept: AvatarSpec = {
    ...start,
    hairColour: nearest(accent, Object.values(HAIR_COLOURS)),
    topColour: body,
    capeColour: body,
    hat: (typeof hat === 'string' && OLD_HATS[hat]) || start.hat,
    wingColour: accent,
    dragonColour: body,
  };
  return kept;
}

/**
 * Reads a stored avatar, or returns null for anything that is not one. A first-version avatar
 * becomes a new one, and a part this build does not know (or a missing one) is taken from the
 * starting avatar, so an older or newer save always gives a whole avatar.
 */
export function readAvatar(stored: unknown): AvatarSpec | null {
  if (!stored || typeof stored !== 'object') return null;
  const value = stored as Record<string, unknown>;
  if (value['v'] !== 2) {
    const body = hex(value['body']);
    const accent = hex(value['accent']);
    const creature = value['creature'];
    if (!body || !accent || typeof creature !== 'string' || !OLD_CREATURES.includes(creature))
      return null;
    return fromFirstAvatar(body, accent, creature, value['hat']);
  }
  const kind = oneOf(value['kind'], AVATAR_KINDS);
  if (!kind) return null;
  const figure = oneOf(value['figure'], AVATAR_FIGURES) ?? 'girl';
  const start = startingAvatar(figure, kind);
  return {
    v: 2,
    kind,
    figure,
    skin: hex(value['skin']) ?? start.skin,
    eyes: hex(value['eyes']) ?? start.eyes,
    hair: oneOf(value['hair'], AVATAR_HAIRS) ?? start.hair,
    hairColour: hex(value['hairColour']) ?? start.hairColour,
    freckles: value['freckles'] === true,
    glasses: oneOf(value['glasses'], AVATAR_GLASSES) ?? 'none',
    top: oneOf(value['top'], AVATAR_TOPS) ?? start.top,
    topColour: hex(value['topColour']) ?? start.topColour,
    bottom: oneOf(value['bottom'], AVATAR_BOTTOMS) ?? start.bottom,
    bottomColour: hex(value['bottomColour']) ?? start.bottomColour,
    shoes: oneOf(value['shoes'], AVATAR_SHOES) ?? start.shoes,
    shoesColour: hex(value['shoesColour']) ?? start.shoesColour,
    cape: oneOf(value['cape'], AVATAR_CAPES) ?? 'none',
    capeColour: hex(value['capeColour']) ?? start.capeColour,
    gear: value['gear'] === true,
    held: oneOf(value['held'], AVATAR_HELD) ?? 'none',
    hat: oneOf(value['hat'], AVATAR_HATS) ?? 'none',
    wings: oneOf(value['wings'], AVATAR_WINGS) ?? start.wings,
    wingColour: hex(value['wingColour']) ?? start.wingColour,
    dragon: oneOf(value['dragon'], AVATAR_DRAGONS) ?? start.dragon,
    dragonColour: hex(value['dragonColour']) ?? start.dragonColour,
  };
}

/** True when two avatars look the same. */
export function sameAvatar(a: AvatarSpec, b: AvatarSpec): boolean {
  return avatarKey(a) === avatarKey(b);
}

/** A short text that is the same for two avatars exactly when they look the same. */
export function avatarKey(spec: AvatarSpec): string {
  return [
    spec.kind,
    spec.figure,
    spec.skin,
    spec.eyes,
    spec.hair,
    spec.hairColour,
    spec.freckles ? 1 : 0,
    spec.glasses,
    spec.top,
    spec.topColour,
    spec.bottom,
    spec.bottomColour,
    spec.shoes,
    spec.shoesColour,
    spec.cape,
    spec.capeColour,
    spec.gear ? 1 : 0,
    spec.held,
    spec.hat,
    spec.kind === 'fairy' ? spec.wings : spec.dragon,
    spec.kind === 'fairy' ? spec.wingColour : spec.dragonColour,
  ].join('|');
}

const pick = <T>(list: readonly T[], random: () => number): T =>
  list[Math.floor(random() * list.length) % list.length]!;

/**
 * A surprise avatar: the kind and figure stay (the child chose who they are), the rest is new.
 * Bottoms never clash with a dress, and a short-haired figure keeps short-ish hair half the time.
 */
export function surpriseAvatar(spec: AvatarSpec, random: () => number = Math.random): AvatarSpec {
  const outfit = Object.values(OUTFIT_COLOURS);
  const realHair = Object.values(HAIR_COLOURS).slice(0, 7);
  const hairColours = random() < 0.8 ? realHair : Object.values(HAIR_COLOURS);
  const top = pick(
    spec.kind === 'fairy'
      ? AVATAR_TOPS.filter((one) => one !== 'vest')
      : AVATAR_TOPS.filter((one) => one !== 'dress' && one !== 'leaves'),
    random,
  );
  return {
    ...spec,
    hair: pick(AVATAR_HAIRS, random),
    hairColour: pick(hairColours, random),
    freckles: random() < 0.3,
    glasses: random() < 0.75 ? 'none' : pick(AVATAR_GLASSES.slice(1), random),
    top,
    topColour: pick(outfit, random),
    bottom: pick(AVATAR_BOTTOMS, random),
    bottomColour: pick(outfit, random),
    shoes: pick(AVATAR_SHOES, random),
    shoesColour: pick(outfit, random),
    cape: random() < 0.5 ? 'none' : spec.kind === 'fairy' ? 'leafCape' : 'cape',
    capeColour: pick(outfit, random),
    gear: spec.kind === 'rider' ? random() < 0.8 : false,
    held: spec.kind === 'fairy' ? pick(AVATAR_HELD, random) : random() < 0.3 ? 'lantern' : 'none',
    hat: random() < 0.3 ? 'none' : pick(AVATAR_HATS.slice(1), random),
    wings: pick(AVATAR_WINGS, random),
    wingColour: pick(outfit, random),
    dragon: pick(AVATAR_DRAGONS, random),
    dragonColour: pick(outfit, random),
  };
}
