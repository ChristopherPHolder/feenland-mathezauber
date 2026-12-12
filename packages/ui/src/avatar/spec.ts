/** The creatures a player can be. Each has its own portrait in this folder. */
export type AvatarCreature = 'fairy' | 'unicorn' | 'dragon' | 'otter';

/** What a player wears on their head. */
export type AvatarHat = 'none' | 'flower' | 'crown' | 'wizard' | 'bow' | 'cap' | 'star';

/**
 * How a player looks: small enough to store as JSON and to sync, never an image.
 *
 * - `body`: the fairy's dress, the unicorn's coat, the dragon's scales, the otter's fur.
 * - `accent`: the fairy's hair and wing tint, the unicorn's mane, the dragon's belly, horns and
 *   wing membrane, the otter's belly and scarf.
 *
 * Both are CSS hex colours (`#rgb` or `#rrggbb`); every shade is worked out from them.
 */
export interface AvatarSpec {
  readonly creature: AvatarCreature;
  readonly body: string;
  readonly accent: string;
  readonly hat: AvatarHat;
}

export const AVATAR_CREATURES: readonly AvatarCreature[] = ['fairy', 'unicorn', 'dragon', 'otter'];

export const AVATAR_HATS: readonly AvatarHat[] = [
  'none',
  'flower',
  'crown',
  'wizard',
  'bow',
  'cap',
  'star',
];
