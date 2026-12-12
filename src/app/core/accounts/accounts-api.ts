/**
 * The accounts API's shared vocabulary (docs/architecture/accounts.md): the choices a profile
 * can hold and the shapes the Worker sends back.
 *
 * The app and the Worker both import this file, so it holds plain TypeScript only. The Worker
 * validates every request against these lists, so the app should offer exactly these choices.
 */

/**
 * The picture-password pictures, by their stable id (the array index). A picture password is
 * three different ids in order, such as `[4, 0, 9]` for fish, sun, heart.
 */
export const PICTURES = [
  'sun',
  'moon',
  'star',
  'apple',
  'fish',
  'cat',
  'flower',
  'tree',
  'boat',
  'heart',
  'house',
  'ball',
] as const;

export type PictureName = (typeof PICTURES)[number];
/** How many pictures a picture password has. */
export const PICTURE_PASSWORD_LENGTH = 3;

/**
 * The avatar's parts, as `packages/ui/src/avatar/spec.ts` lists them (a spec test keeps the two
 * equal; the Worker cannot import the design system).
 */
export const AVATAR_KINDS = ['fairy', 'rider'] as const;
export const AVATAR_FIGURES = ['girl', 'boy'] as const;
export const AVATAR_HAIRS = [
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
] as const;
export const AVATAR_GLASSES = ['none', 'round', 'square', 'star'] as const;
export const AVATAR_TOPS = ['dress', 'leaves', 'vest', 'tunic', 'tee', 'hoodie', 'jacket'] as const;
export const AVATAR_BOTTOMS = ['skirt', 'shorts', 'trousers', 'leggings'] as const;
export const AVATAR_SHOES = ['boots', 'leafBoots', 'sneakers', 'slippers'] as const;
export const AVATAR_CAPES = ['none', 'cape', 'leafCape'] as const;
export const AVATAR_HELD = ['none', 'wand', 'lantern'] as const;
export const AVATAR_HATS = [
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
] as const;
export const AVATAR_WINGS = ['butterfly', 'dragonfly', 'leaf', 'petal'] as const;
export const AVATAR_DRAGONS = ['fire', 'water', 'leaf', 'star', 'cloud', 'rainbow'] as const;

/** The first avatars' creatures and hats, still accepted from a client that is not updated. */
export const FIRST_AVATAR_CREATURES = ['fairy', 'unicorn', 'dragon', 'otter'] as const;
export const FIRST_AVATAR_HATS = [
  'none',
  'flower',
  'crown',
  'wizard',
  'bow',
  'cap',
  'star',
] as const;
export const COLOURS = [
  'red',
  'orange',
  'yellow',
  'green',
  'turquoise',
  'blue',
  'purple',
  'pink',
] as const;
export const GENDERS = ['girl', 'boy'] as const;
export const GROUP_KINDS = ['family', 'classroom'] as const;

export type Colour = (typeof COLOURS)[number];
export type Gender = (typeof GENDERS)[number];
export type GroupKind = (typeof GROUP_KINDS)[number];

/**
 * A player's look, stored as this small JSON spec and never as an image: the child they made
 * (`AvatarSpec` in the design system). Every colour is `#rrggbb`.
 */
export interface Avatar {
  readonly v: 2;
  readonly kind: (typeof AVATAR_KINDS)[number];
  readonly figure: (typeof AVATAR_FIGURES)[number];
  readonly skin: string;
  readonly eyes: string;
  readonly hair: (typeof AVATAR_HAIRS)[number];
  readonly hairColour: string;
  readonly freckles: boolean;
  readonly glasses: (typeof AVATAR_GLASSES)[number];
  readonly top: (typeof AVATAR_TOPS)[number];
  readonly topColour: string;
  readonly bottom: (typeof AVATAR_BOTTOMS)[number];
  readonly bottomColour: string;
  readonly shoes: (typeof AVATAR_SHOES)[number];
  readonly shoesColour: string;
  readonly cape: (typeof AVATAR_CAPES)[number];
  readonly capeColour: string;
  readonly gear: boolean;
  readonly held: (typeof AVATAR_HELD)[number];
  readonly hat: (typeof AVATAR_HATS)[number];
  readonly wings: (typeof AVATAR_WINGS)[number];
  readonly wingColour: string;
  readonly dragon: (typeof AVATAR_DRAGONS)[number];
  readonly dragonColour: string;
}

/**
 * A first-version avatar (a creature in two colours with a hat), as a client from before the
 * avatar creator still sends it. It is stored as given; clients turn it into an `Avatar` on read.
 */
export interface FirstAvatar {
  readonly creature: (typeof FIRST_AVATAR_CREATURES)[number];
  readonly body: string;
  readonly accent: string;
  readonly hat: (typeof FIRST_AVATAR_HATS)[number];
}

/** What a profile's avatar may hold: what clients send, of either version. */
export type StoredAvatar = Avatar | FirstAvatar;

/** A child's profile as grown-ups see it. Dates are ISO 8601 strings. */
export interface Kid {
  readonly id: string;
  readonly name: string;
  /** `null` only for a grown-up's own player. */
  readonly username: string | null;
  readonly age: number | null;
  readonly gender: Gender | null;
  readonly colour: Colour | null;
  readonly readAloud: boolean;
  readonly birthMonth: number | null;
  readonly classYear: number | null;
  readonly avatar: StoredAvatar | null;
  readonly createdAt: string;
  readonly lastPlayedAt: string | null;
}

/** A signed-in player: their profile plus the groups they belong to. */
export interface Player extends Kid {
  readonly kind: 'child' | 'adult';
  readonly groups: readonly {
    readonly id: string;
    readonly kind: GroupKind;
    readonly name: string;
  }[];
}

/** One synced save: a `feenland.*` storage key and its stored text. */
export interface SaveDoc {
  readonly key: string;
  /** The stored text, as local storage holds it; `null` when the key was removed. */
  readonly value: string | null;
  readonly rev: number;
  readonly updatedAt: string;
}

/** Keys the sync accepts: the app's own storage keys. */
export const SAVE_KEY_PATTERN = /^feenland\.[a-zA-Z0-9._-]{1,80}$/;
/** A child's username: a creature word and 2–4 digits, such as `otter-427`. */
export const USERNAME_PATTERN = /^[a-z]+-[0-9]{2,4}$/;
