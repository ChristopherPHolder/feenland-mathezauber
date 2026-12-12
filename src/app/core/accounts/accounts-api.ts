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

export const AVATAR_CREATURES = ['fairy', 'unicorn', 'dragon', 'otter'] as const;
export const AVATAR_HATS = ['none', 'flower', 'crown', 'wizard', 'bow', 'cap', 'star'] as const;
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

export type AvatarCreature = (typeof AVATAR_CREATURES)[number];
export type AvatarHat = (typeof AVATAR_HATS)[number];
export type Colour = (typeof COLOURS)[number];
export type Gender = (typeof GENDERS)[number];
export type GroupKind = (typeof GROUP_KINDS)[number];

/** A player's look, stored as this small JSON spec and never as an image. */
export interface Avatar {
  readonly creature: AvatarCreature;
  /** `#rrggbb`. */
  readonly body: string;
  /** `#rrggbb`. */
  readonly accent: string;
  readonly hat: AvatarHat;
}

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
  readonly avatar: Avatar | null;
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
