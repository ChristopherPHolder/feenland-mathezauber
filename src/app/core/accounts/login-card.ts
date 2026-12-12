import { encode } from 'uqr';
import { USERNAME_PATTERN } from './accounts-api';

/**
 * A kid's printed login card (issue #514) carries a QR code with this link. It names the
 * username only, never a token: a lost card opens the picture-password step and no more, so
 * the five-tries lockout still protects the kid.
 */
export const LOGIN_CARD_PATH = '/start/login';
export const LOGIN_CARD_PARAM = 'username';

/** The link a login card's QR code opens, such as `https://…/start/login?username=otter-427`. */
export function loginCardUrl(origin: string, username: string): string {
  const url = new URL(LOGIN_CARD_PATH, origin);
  url.searchParams.set(LOGIN_CARD_PARAM, username);
  return url.toString();
}

/**
 * The username a scanned code carries: a login-card link from any host, or a bare username.
 * Anything else is `null`.
 */
export function loginCardUsername(scanned: string): string | null {
  const text = scanned.trim();
  if (USERNAME_PATTERN.test(text)) return text;
  try {
    const url = new URL(text);
    const username = url.searchParams.get(LOGIN_CARD_PARAM) ?? '';
    return url.pathname === LOGIN_CARD_PATH && USERNAME_PATTERN.test(username) ? username : null;
  } catch {
    return null;
  }
}

/** A QR code as one SVG path of unit squares, `size` modules wide (quiet zone not included). */
export interface QrDrawing {
  readonly size: number;
  readonly path: string;
}

export function qrDrawing(text: string): QrDrawing {
  const { size, data } = encode(text, { ecc: 'M', border: 0 });
  let path = '';
  data.forEach((row, y) => {
    // Runs of dark modules become one rectangle each, which keeps the path short.
    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && row[x]) x++;
      path += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  });
  return { size, path };
}
