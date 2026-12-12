import type { AvatarCreature, AvatarSpec } from './avatar-spec';
import { PLAYER_COLOURS, type PlayerColour } from './player-storage';

/** The eight favourite colours a player can pick, as swatches and avatar colours. */
export const COLOUR_HEX: Readonly<Record<PlayerColour, string>> = {
  red: '#e5484d',
  orange: '#f76b15',
  yellow: '#ffc53d',
  green: '#46a758',
  turquoise: '#12a594',
  blue: '#3e63dd',
  purple: '#8e4ec6',
  pink: '#d6409f',
};

/** Hair, mane and wings that go well with each body colour. */
const ACCENT_FOR: Readonly<Record<PlayerColour, string>> = {
  red: '#ffc53d',
  orange: '#8e4ec6',
  yellow: '#f76b15',
  green: '#ffc53d',
  turquoise: '#d6409f',
  blue: '#ffc53d',
  purple: '#12a594',
  pink: '#ffc53d',
};

export const AVATAR_COLOURS = PLAYER_COLOURS.map((name) => ({ name, hex: COLOUR_HEX[name] }));

/** A player's first avatar: the chosen creature in their favourite colour. */
export function defaultAvatar(
  colour: PlayerColour | null,
  creature: AvatarCreature = 'fairy',
): AvatarSpec {
  const body = colour ?? 'turquoise';
  return { creature, body: COLOUR_HEX[body], accent: ACCENT_FOR[body], hat: 'none' };
}
