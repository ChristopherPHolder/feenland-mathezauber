/** Path and colour helpers for the avatar portrait. */

const round = (value: number) => Math.round(value * 100) / 100;

/** An ellipse as a path, so every shape is a path; `turn` tilts it clockwise, in degrees. */
export function oval(cx: number, cy: number, rx: number, ry = rx, turn = 0): string {
  const angle = (turn * Math.PI) / 180;
  const dx = round(rx * Math.cos(angle));
  const dy = round(rx * Math.sin(angle));
  const start = `${round(cx - dx)} ${round(cy - dy)}`;
  const end = `${round(cx + dx)} ${round(cy + dy)}`;
  return `M${start}A${rx} ${ry} ${turn} 1 0 ${end}A${rx} ${ry} ${turn} 1 0 ${start}z`;
}

/** A five-pointed star of radius `r`, one point up. */
export function star(cx: number, cy: number, r: number): string {
  const points = Array.from({ length: 10 }, (_, at) => {
    const angle = (at * Math.PI) / 5 - Math.PI / 2;
    const reach = at % 2 ? r * 0.48 : r;
    return `${round(cx + reach * Math.cos(angle))} ${round(cy + reach * Math.sin(angle))}`;
  });
  return `M${points.join('L')}z`;
}

export type Rgb = [number, number, number];

/** The ink token (`--ink`) and white as numbers: shades are mixed here rather than in CSS. */
export const INK: Rgb = [23, 37, 85];
export const WHITE: Rgb = [255, 255, 255];

/** What a colour that is not a hex colour is drawn as. */
export const FALLBACK = '#b9a3d6';

function channels(hex: string | Rgb): Rgb {
  if (typeof hex === 'object' && hex) return hex;
  const match = typeof hex === 'string' ? /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim()) : null;
  if (!match) return channels(FALLBACK);
  const digits =
    match[1].length === 3
      ? [...match[1]].map((digit) => digit + digit).join('')
      : match[1].toLowerCase();
  return [0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16)) as Rgb;
}

/** `from` moved `share` (0–1) of the way to `to`, as `#rrggbb`; `mix(c, c, 0)` tidies `c`. */
export function mix(from: string, to: string | Rgb, share: number): string {
  const a = channels(from);
  const b = channels(to);
  return `#${a
    .map((value, at) =>
      Math.round(value + (b[at] - value) * share)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
