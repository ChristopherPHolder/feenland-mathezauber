/**
 * Small tools to draw bodies: soft limbs, bones, a spine, ribs and a skull, as SVG paths on a sheet
 * of 120 by 120. A body and its bones are drawn from the same joints, so the bones always lie
 * inside the body.
 */

export type Dot = readonly [x: number, y: number];
/** A place on the body with the thickness there. */
export type Joint = readonly [x: number, y: number, r: number];

const n = (value: number) => Math.round(value * 100) / 100;
const at = ([x, y]: Dot) => `${n(x)} ${n(y)}`;

export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): string => {
  const a = (turn * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a) * rx, Math.sin(a) * rx];
  const arc = `A${n(rx)} ${n(ry)} ${n(turn)} 1 1`;
  return `M${at([x - dx, y - dy])}${arc} ${at([x + dx, y + dy])}${arc} ${at([x - dx, y - dy])}z`;
};

/** The box round a path of this file, for a picture of one part alone. Arcs are all round ovals. */
export function boxOf(d: string): {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
} {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [, command, rest] of d.matchAll(/([MLCQAHV])([^A-Za-z]*)/g)) {
    const all = (rest!.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (command === 'H') xs.push(...all);
    else if (command === 'V') ys.push(...all);
    else if (command === 'A') {
      // Half an oval, from its left end to its right one or back: it is as high as it is thick.
      const [, ry, , , , x, y] = all as [number, number, number, number, number, number, number];
      xs.push(x);
      ys.push(y - ry, y + ry);
    } else all.forEach((value, i) => (i % 2 ? ys : xs).push(value));
  }
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/** Only the pieces of a path on one side of the sheet: one of two hands. */
export const halfOf = (d: string, side: 'low' | 'high'): string =>
  (d.match(/M[^M]*/g) ?? []).filter((piece) => (parseFloat(piece.slice(1)) < 60) === (side === 'low')).join(''); // prettier-ignore

/** A soft shape round a chain of joints, like a sausage with changing thickness. */
export function limb(...joints: readonly Joint[]): string {
  return joints
    .map(([x, y, r], i) => {
      const round = oval(x, y, r);
      const next = joints[i + 1];
      if (!next) return round;
      const [x2, y2, r2] = next;
      const long = Math.hypot(x2 - x, y2 - y) || 1;
      const lean = Math.acos(Math.max(-1, Math.min(1, (r - r2) / long)));
      const way = Math.atan2(y2 - y, x2 - x);
      const side = (s: number, cx: number, cy: number, cr: number): Dot => [
        cx + Math.cos(way + s * lean) * cr,
        cy + Math.sin(way + s * lean) * cr,
      ];
      const corners = [side(-1, x, y, r), side(-1, x2, y2, r2), side(1, x2, y2, r2), side(1, x, y, r)]; // prettier-ignore
      return `${round}M${corners.map(at).join('L')}z`;
    })
    .join('');
}

/** A smooth line through dots; closed: a smooth shape. */
export function smooth(dots: readonly Dot[], closed = false): string {
  const last = dots.length - 1;
  const dot = (i: number) =>
    closed ? dots[(i + dots.length) % dots.length]! : dots[Math.max(0, Math.min(last, i))]!;
  let path = `M${at(dots[0]!)}`;
  for (let i = 0; i < (closed ? dots.length : last); i++) {
    const [a, b, c, d] = [dot(i - 1), dot(i), dot(i + 1), dot(i + 2)];
    path += `C${at([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${at([c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6])} ${at(c)}`; // prettier-ignore
  }
  return closed ? `${path}z` : path;
}

/** Places along a chain of joints, `share` from 0 to 1, with the direction there (radians). */
export function along(chain: readonly Dot[], share: number): { at: Dot; way: number } {
  const lengths = chain
    .slice(1)
    .map((b, i) => Math.hypot(b[0] - chain[i]![0], b[1] - chain[i]![1]));
  let rest = lengths.reduce((sum, one) => sum + one, 0) * Math.max(0, Math.min(1, share));
  let i = 0;
  while (i < lengths.length - 1 && rest > lengths[i]!) rest -= lengths[i++]!;
  const [a, b] = [chain[i]!, chain[i + 1]!];
  const part = rest / (lengths[i] || 1);
  return {
    at: [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part],
    way: Math.atan2(b[1] - a[1], b[0] - a[0]),
  };
}
/** A chain with rounded corners: the same way, in many small steps. */
export function rounded(chain: readonly Dot[], steps = 10): readonly Dot[] {
  const last = chain.length - 1;
  const dot = (i: number) => chain[Math.max(0, Math.min(last, i))]!;
  const out: Dot[] = [];
  for (let i = 0; i < last; i++)
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const [a, b, c, d] = [dot(i - 1), dot(i), dot(i + 1), dot(i + 2)];
      const one = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([one(0), one(1)]);
    }
  return [...out, chain[last]!];
}

/** A long bone with its two knobs at each end. */
export function bone(from: Dot, to: Dot, w: number): string {
  const way = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const [ux, uy] = [Math.cos(way), Math.sin(way)];
  const side = ([x, y]: Dot, s: number, by: number): Dot => [x - uy * s * by, y + ux * s * by];
  const knob = w * 0.72;
  const [a, b] = [from, to];
  const shaft = [side(a, -1, w * 0.5), side(b, -1, w * 0.5), side(b, 1, w * 0.5), side(a, 1, w * 0.5)]; // prettier-ignore
  const knobs = [a, b].flatMap((end) => [1, -1].map((s) => side(end, s, w * 0.5)));
  return `M${shaft.map(at).join('L')}z${knobs.map(([x, y]) => oval(x, y, knob)).join('')}`;
}

/** The little bones of a back, a neck or a tail, each with a short spike on its outer side. */
export function backbone(
  chain: readonly Dot[],
  many: number,
  from: number,
  to = from,
  spike = 0.7,
): string {
  const line = rounded(chain);
  return Array.from({ length: many }, (_, i) => {
    const share = (i + 0.5) / many;
    const { at: middle, way } = along(line, share);
    const size = from + (to - from) * share;
    const long =
      (line.slice(1).reduce((sum, b, k) => sum + Math.hypot(b[0] - line[k]![0], b[1] - line[k]![1]), 0) / many) * 0.38; // prettier-ignore
    const place = (u: number, v: number): Dot => [
      middle[0] + Math.cos(way) * u - Math.sin(way) * v,
      middle[1] + Math.sin(way) * u + Math.cos(way) * v,
    ];
    const box = `M${[place(-long, -size), place(long, -size), place(long, size), place(-long, size)].map(at).join('L')}z`; // prettier-ignore
    const top = spike
      ? `M${[place(-long * 0.6, -size), place(-long * 0.5, -size - size * spike), place(long * 0.3, -size - size * spike), place(long * 0.6, -size)].map(at).join('L')}z` // prettier-ignore
      : '';
    return box + top;
  }).join('');
}

/** A thick curved line as a shape with round ends: a rib, a jaw, a gut. */
export function stroke(dots: readonly Dot[], from: number, to = from): string {
  const line = rounded(dots, 6);
  const sides = [-1, 1].map((s) =>
    line.map(([x, y], i): Dot => {
      const a = line[Math.max(0, i - 1)]!;
      const b = line[Math.min(line.length - 1, i + 1)]!;
      const way = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const w = from + (to - from) * (i / (line.length - 1));
      return [x - Math.sin(way) * w * s, y + Math.cos(way) * w * s];
    }),
  );
  const [first, last] = [line[0]!, line.at(-1)!];
  return `M${[...sides[0]!, ...sides[1]!.reverse()].map(at).join('L')}z${oval(first[0], first[1], from)}${oval(last[0], last[1], to)}`; // prettier-ignore
}

/** A skull from the side: the round part, the snout, the jaw below it. Holes are drawn apart. */
export function sideSkull(
  [x, y, r]: Joint,
  [sx, sy, sr]: Joint,
  jaw = 1,
): { readonly bone: string; readonly holes: string } {
  const way = Math.atan2(sy - y, sx - x);
  const flip = Math.cos(way) < 0 ? -1 : 1;
  const place = (u: number, v: number): Dot => [
    x + Math.cos(way) * u - Math.sin(way) * v * flip,
    y + Math.sin(way) * u + Math.cos(way) * v * flip,
  ];
  const long = Math.hypot(sx - x, sy - y);
  const [hx, hy] = place(r * 0.05, r * 0.78);
  const [jx, jy] = place(long * 0.92, r * 0.5 + sr * 1.5 * jaw);
  const [ex, ey] = place(r * 0.52, -r * 0.05);
  const [nx, ny] = place(long * 0.96, -sr * 0.35);
  return {
    bone: limb([x, y, r], [sx, sy, sr]) + stroke([[hx, hy], place(long * 0.4, r * 0.86 + sr * 0.5 * jaw), [jx, jy]], sr * 0.55, sr * 0.38), // prettier-ignore
    holes: oval(ex, ey, r * 0.33, r * 0.36) + oval(nx, ny, sr * 0.3, sr * 0.24),
  };
}
