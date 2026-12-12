/*
 * @feenland/ui — the Feenland design system. Dumb, presentational building blocks only: they
 * take everything through inputs and content projection and report through outputs. Nothing
 * here injects an app service, reads storage, routes or translates. See ../README.md.
 */
export {
  Avatar,
  AVATAR_CREATURES,
  AVATAR_HATS,
  type AvatarCreature,
  type AvatarHat,
  type AvatarMood,
  type AvatarSpec,
  avatarPalette,
  type AvatarPalette,
  mixColour,
} from './avatar';
export { AvatarBuilder, type AvatarBuilderLabels, type AvatarColour } from './avatar-builder';
export { CoachDialog } from './coach-dialog';
export { DragonFace, type DragonFaceColors } from './dragon-face';
export { Emblem } from './emblem';
export { StackedFraction } from './fraction';
export { GameBar } from './game-bar';
export { Icon, type IconKind } from './icon';
export { LOGIN_PICTURES, LoginPicture, type LoginPictureName } from './login-picture';
export { NumberPad } from './number-pad';
export { RewardBurst, type RewardBurstKind } from './reward-burst';
export { SoundToggle } from './sound-toggle';
export { StarRating } from './star-rating';
export { WinningsDialog, type WinningsAward, type WinningsAwardKind } from './winnings-dialog';
