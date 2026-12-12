/**
 * The shapes a portrait is drawn from and the palette their paints resolve to. A creature is a
 * list of plain path shapes painted by role (`body`, `accentShade`, …), so any two colours work:
 * the shades, lights and outlines are mixed from them here.
 */

/** A paint role, resolved against the player's colours, or a fixed colour. */
export type Paint =
  | 'body'
  | 'bodyShade'
  | 'bodyLight'
  | 'bodyPale'
  | 'accent'
  | 'accentShade'
  | 'accentLight'
  | 'line'
  | 'accentLine'
  | 'skin'
  | 'skinShade'
  | 'eye'
  | 'white'
  | 'blush'
  | 'mouth'
  | `#${string}`
  | `var(--${string})`;

export interface Shape {
  readonly d: string;
  readonly fill?: Paint;
  readonly stroke?: Paint;
  /** Stroke width in viewBox units; 1.6 when there is a stroke. */
  readonly width?: number;
  readonly opacity?: number;
  /** Also draw it mirrored across the portrait's middle (x = 50). */
  readonly both?: boolean;
  /** Draw it only in this mood. */
  readonly mood?: 'idle' | 'cheer';
}

/** Where a hat sits on a creature, in the 100 × 100 portrait. */
export interface HatSeat {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly turn: number;
}

/** A creature's portrait: its shapes, an optional transform for all of them, and its hat seat. */
export interface Portrait {
  readonly shapes: readonly Shape[];
  readonly transform?: string;
  readonly hat: HatSeat;
}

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

/**
 * The same paths drawn twice: first with a thick outline, then filled on top. Shapes that
 * overlap (a neck and a head) then share one outline with no seam between them.
 */
export function silhouette(
  paths: readonly string[],
  fill: Paint,
  width = 3.2,
  line: Paint = 'line',
): Shape[] {
  return [
    ...paths.map((d) => ({ d, fill: line, stroke: line, width })),
    ...paths.map((d) => ({ d, fill })),
  ];
}

type Rgb = [number, number, number];

/** The ink token (`--ink`) as numbers, since shades are mixed here rather than in CSS. */
const INK: Rgb = [23, 37, 85];
const WHITE: Rgb = [255, 255, 255];
const FALLBACK = '#b9a3d6';

function channels(hex: string | Rgb): Rgb {
  if (typeof hex !== 'string') return hex;
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return channels(FALLBACK);
  const digits =
    match[1].length === 3
      ? [...match[1]].map((digit) => digit + digit).join('')
      : match[1].toLowerCase();
  return [0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16)) as Rgb;
}

/** `from` moved `share` (0–1) of the way to `to`. */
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

export type Palette = Readonly<Record<Exclude<Paint, `#${string}` | `var(${string}`>, string>>;

/** Every paint role for a body and an accent colour. */
export function palette(body: string, accent: string): Palette {
  return {
    body: mix(body, body, 0),
    bodyShade: mix(body, INK, 0.2),
    bodyLight: mix(body, WHITE, 0.4),
    bodyPale: mix(body, '#fff8ec', 0.78),
    accent: mix(accent, accent, 0),
    accentShade: mix(accent, INK, 0.22),
    accentLight: mix(accent, WHITE, 0.5),
    line: mix(body, INK, 0.62),
    accentLine: mix(accent, INK, 0.6),
    skin: '#ffdcc4',
    skinShade: '#f2b89b',
    eye: '#1f1d40',
    white: '#fffefb',
    blush: '#ff8fae',
    mouth: '#a5304f',
  };
}

export function resolve(paint: Paint | undefined, colours: Palette): string | null {
  if (!paint) return null;
  return paint.startsWith('#') || paint.startsWith('var(')
    ? paint
    : colours[paint as keyof Palette];
}
