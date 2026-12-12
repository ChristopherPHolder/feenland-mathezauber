import { PICTURE_PASSWORD_LENGTH, PICTURES } from '../../app/core/accounts/accounts-api';
import { base64url, fromBase64url, randomInt } from './tokens';

/**
 * Picture passwords: three different pictures (ids 0–11) in order, 1,320 possible sequences.
 * That is far too few to resist guessing on its own, so the lockout (5 tries, then 15 minutes)
 * is what protects a child; the salted PBKDF2 hash only keeps a leaked database from showing the
 * sequences at a glance. The iteration count is stored with each hash so it can change later.
 */
export type PictureSequence = readonly [number, number, number];

const ITERATIONS = 20_000;

export function isPictureSequence(value: unknown): value is PictureSequence {
  return (
    Array.isArray(value) &&
    value.length === PICTURE_PASSWORD_LENGTH &&
    value.every((id) => Number.isInteger(id) && id >= 0 && id < PICTURES.length) &&
    new Set(value).size === value.length
  );
}

export function randomPictures(): PictureSequence {
  const ids = PICTURES.map((_, id) => id);
  const picked: number[] = [];
  while (picked.length < PICTURE_PASSWORD_LENGTH) {
    const [id] = ids.splice(randomInt(ids.length), 1);
    picked.push(id ?? 0);
  }
  return [picked[0] ?? 0, picked[1] ?? 1, picked[2] ?? 2];
}

async function derive(sequence: PictureSequence, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(sequence.join('-')),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** `pbkdf2-sha256$<iterations>$<salt>$<hash>`, base64url. */
export async function hashPictures(sequence: PictureSequence): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(sequence, salt, ITERATIONS);
  return `pbkdf2-sha256$${ITERATIONS}$${base64url(salt)}$${base64url(hash)}`;
}

export async function verifyPictures(
  sequence: PictureSequence,
  stored: string | null,
): Promise<boolean> {
  const [scheme, iterations, salt, hash] = (stored ?? '').split('$');
  if (scheme !== 'pbkdf2-sha256' || !iterations || !salt || !hash) {
    // Spend the same time as a real check, so a missing profile does not answer faster.
    await derive(sequence, new Uint8Array(16), ITERATIONS);
    return false;
  }
  const expected = fromBase64url(hash);
  const actual = await derive(sequence, fromBase64url(salt), Number(iterations));
  let difference = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i++) difference |= (actual[i] ?? 0) ^ (expected[i] ?? 0);
  return difference === 0;
}
