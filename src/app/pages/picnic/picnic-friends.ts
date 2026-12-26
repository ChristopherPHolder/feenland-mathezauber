import type { AnimalKind } from '../../shared/animals/animals';

/**
 * The picnic friends. Each level finished for the first time brings the next one, in this order,
 * and they stay on the blanket. Guests at the blanket during play come from all of them.
 */
export const FRIENDS = [
  'hedgehog',
  'bunny',
  'frog',
  'mouse',
  'fox',
  'duck',
  'bear',
  'owl',
  'squirrel',
  'lamb',
  'cat',
  'badger',
  'raccoon',
  'panda',
  'koala',
  'pig',
  'otter',
  'lion',
  'cow',
  'penguin',
] as const satisfies readonly AnimalKind[];

export type FriendKind = AnimalKind;

/** The friend a level brings to the picnic the first time it is finished. */
export const friendForStage = (stage: number): FriendKind =>
  FRIENDS[(Math.max(1, stage) - 1) % FRIENDS.length];

/** The friends at the blanket for one share: `count` in a row, a different set each share. */
export function guestsFor(index: number, stage: number, count: number): FriendKind[] {
  const start = (index * 5 + stage * 3) % FRIENDS.length;
  return Array.from({ length: count }, (_, at) => FRIENDS[(start + at) % FRIENDS.length]);
}
