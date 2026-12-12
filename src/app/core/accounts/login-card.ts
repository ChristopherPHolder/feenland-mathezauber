import { USERNAME_PATTERN } from './accounts-api';

/** The page a login card's QR code opens: `/start/login?username=otter-427`. */
export const LOGIN_PATH = '/start/login';

/**
 * What a printed login card's QR code holds: the app's login page with the username, so a
 * phone's own camera opens the right page too. `origin` is the app's, such as
 * `https://feenland.example`.
 */
export function loginCardUrl(origin: string, username: string): string {
  return `${origin}${LOGIN_PATH}?username=${encodeURIComponent(username)}`;
}

/** Reads a scanned login card: the URL above, or just the username. Null for anything else. */
export function parseLoginCard(text: string): string | null {
  const trimmed = text.trim();
  const bare = normaliseUsername(trimmed);
  if (bare) return bare;
  try {
    const url = new URL(trimmed);
    if (url.pathname !== LOGIN_PATH) return null;
    return normaliseUsername(url.searchParams.get('username') ?? '');
  } catch {
    return null;
  }
}

/** A typed username as the server knows it (`Otter-427 ` → `otter-427`), or null. */
export function normaliseUsername(typed: string): string | null {
  const username = typed.trim().toLowerCase().replace(/\s+/g, '');
  return USERNAME_PATTERN.test(username) && username.length <= 30 ? username : null;
}
