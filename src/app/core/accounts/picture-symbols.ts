import type { PictureName } from './accounts-api';

/**
 * How the picture-password pictures look until they get their own art: one familiar symbol
 * each, always shown beside the picture's name, so a card reads the same printed in black and
 * white.
 */
export const PICTURE_SYMBOLS: Readonly<Record<PictureName, string>> = {
  sun: '☀️',
  moon: '🌙',
  star: '⭐',
  apple: '🍎',
  fish: '🐟',
  cat: '🐱',
  flower: '🌸',
  tree: '🌳',
  boat: '⛵',
  heart: '❤️',
  house: '🏠',
  ball: '⚽',
};
