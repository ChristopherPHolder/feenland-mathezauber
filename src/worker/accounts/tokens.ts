/**
 * Player and device tokens: 32 random bytes, base64url, handed out once and stored only as their
 * SHA-256 hash (hex). A token stands for exactly one player profile or one classroom roster.
 */
export const TOKEN_BYTES = 32;

export function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function fromBase64url(text: string): Uint8Array {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function newToken(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The token in `Authorization: Bearer <token>`, if it has the shape of one. */
export function bearer(request: Request): string | null {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('Authorization') ?? '');
  return match?.[1] ?? null;
}

/** A short random id for rows (groups, token handles). */
export function newId(): string {
  return crypto.randomUUID();
}

/** `length` characters from an alphabet without look-alikes (no 0/o, 1/l/i). */
export function randomCode(length: number, alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

/** A uniformly random integer in [0, max). */
export function randomInt(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buffer);
    const value = buffer[0] ?? 0;
    if (value < limit) return value % max;
  }
}

/** A 6-digit pairing code, `000000`–`999999`. */
export function pairingCode(): string {
  return String(randomInt(1_000_000)).padStart(6, '0');
}
