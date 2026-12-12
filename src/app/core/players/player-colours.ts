import {
  type AvatarFigure,
  type AvatarKind,
  type AvatarSpec,
  readAvatar,
  startingAvatar,
} from './avatar-spec';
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

/** Wings and a baby dragon that go well with each favourite colour. */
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

/**
 * A player's first avatar: the starting fairy or dragon rider (`startingAvatar`) as a girl or a
 * boy, in their favourite colour (a fairy's clothes, a rider's cape over the leather vest), with
 * wings or a baby dragon in a colour that goes with it.
 */
export function defaultAvatar(
  colour: PlayerColour | null,
  kind: AvatarKind = 'fairy',
  figure: AvatarFigure = 'girl',
): AvatarSpec {
  const favourite = colour ?? 'turquoise';
  const main = COLOUR_HEX[favourite];
  const accent = ACCENT_FOR[favourite];
  const start = startingAvatar(figure, kind);
  return {
    ...start,
    topColour: kind === 'rider' ? start.topColour : main,
    capeColour: main,
    wingColour: accent,
    dragonColour: accent,
  };
}

/**
 * The look to draw for an avatar as the server or storage holds it: read (a first-version
 * avatar comes back as a new one), else the first avatar in the favourite colour.
 */
export function avatarLook(stored: unknown, colour: PlayerColour | null): AvatarSpec {
  return readAvatar(stored) ?? defaultAvatar(colour);
}
