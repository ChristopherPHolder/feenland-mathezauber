import { USERNAME_PATTERN } from '../../app/core/accounts/accounts-api';
import { randomInt } from './tokens';

/**
 * Children's usernames: a lowercase creature word and three digits, such as `otter-427`. A
 * grown-up may change one to any free name of the form `word-12` to `word-1234`.
 */
export const USERNAME_WORDS = [
  'otter',
  'fox',
  'rabbit',
  'hedgehog',
  'squirrel',
  'owl',
  'badger',
  'deer',
  'beaver',
  'panda',
  'koala',
  'dolphin',
  'turtle',
  'penguin',
  'puffin',
  'unicorn',
  'dragon',
  'fairy',
  'pony',
  'kitten',
  'puppy',
  'lamb',
  'duck',
  'frog',
  'bee',
  'ladybird',
  'butterfly',
  'seal',
  'lynx',
  'robin',
] as const;

export const MAX_USERNAME_LENGTH = 30;

export function isUsername(value: unknown): value is string {
  return (
    typeof value === 'string' && value.length <= MAX_USERNAME_LENGTH && USERNAME_PATTERN.test(value)
  );
}

/** A random `word-123`; `digits` grows when the short ones run out. */
export function randomUsername(digits = 3): string {
  const word = USERNAME_WORDS[randomInt(USERNAME_WORDS.length)] ?? 'otter';
  const low = 10 ** (digits - 1);
  return `${word}-${low + randomInt(9 * low)}`;
}
