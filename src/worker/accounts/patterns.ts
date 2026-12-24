import { isPattern, randomPattern, type Pattern } from '../../app/core/accounts/pattern-lock';
import { base64url, fromBase64url, randomInt } from './tokens';

/**
 * Pattern locks (issue #603): 4 to 9 dots of a 3 × 3 grid in order. A new pattern has four dots,
 * which makes about 1,600 drawable patterns: far too few to resist guessing on its own, so the
 * lockout (5 tries, then 15 minutes) is what protects a child; the salted PBKDF2 hash only keeps
 * a leaked database from showing the patterns at a glance. The iteration count is stored with
 * each hash so it can change later. The hashed text starts with `pattern:`, so a hash of an old
 * picture password (three ids, before #603) never matches any pattern.
 */
export { isPattern, type Pattern };

const ITERATIONS = 20_000;

/** A new random four-dot pattern, drawn with a cryptographic random source. */
export function newPattern(): Pattern {
  return randomPattern(randomInt);
}

async function derive(pattern: Pattern, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`pattern:${pattern.join('-')}`),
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
export async function hashPattern(pattern: Pattern): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(pattern, salt, ITERATIONS);
  return `pbkdf2-sha256$${ITERATIONS}$${base64url(salt)}$${base64url(hash)}`;
}

export async function verifyPattern(pattern: Pattern, stored: string | null): Promise<boolean> {
  const [scheme, iterations, salt, hash] = (stored ?? '').split('$');
  if (scheme !== 'pbkdf2-sha256' || !iterations || !salt || !hash) {
    // Spend the same time as a real check, so a missing profile does not answer faster.
    await derive(pattern, new Uint8Array(16), ITERATIONS);
    return false;
  }
  const expected = fromBase64url(hash);
  const actual = await derive(pattern, fromBase64url(salt), Number(iterations));
  let difference = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i++) difference |= (actual[i] ?? 0) ^ (expected[i] ?? 0);
  return difference === 0;
}
