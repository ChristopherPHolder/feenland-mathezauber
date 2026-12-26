import type { AnimalKind } from '../../shared/animals/animals';

/**
 * Who leads the way over the bridge on a level, by its stage number, with two little hedgehogs
 * behind. Once the level is finished the friend stays at the lodge and lights its lantern.
 */
export const BRIDGE_FRIENDS: readonly AnimalKind[] = [
  'hedgehog',
  'bunny',
  'frog',
  'mouse',
  'duck',
  'fox',
  'squirrel',
  'bear',
  'owl',
  'cat',
  'otter',
  'raccoon',
  'lamb',
  'badger',
  'panda',
  'koala',
  'pig',
  'lion',
  'cow',
  'hamster',
];

export function bridgeFriend(stage: number): AnimalKind {
  return BRIDGE_FRIENDS[stage - 1] ?? 'hedgehog';
}
