import type { Parts } from './parts';

export const INK = '#26315c';
export const GOLD = '#ffcb3d';

export function eye(p: Parts, x: number, y: number, z: number, r: number) {
  p.ball('#ffffff', [x, y, z], r);
  p.ball(INK, [x, y + r * 0.1, z + r * 0.62], r * 0.58);
  p.ball('#ffffff', [x + r * 0.2, y + r * 0.35, z + r * 1.05], r * 0.18);
}

/** A little dragon, facing the camera; about 1.9 tall at size 1. */
export function dragon(
  p: Parts,
  x: number,
  y: number,
  z: number,
  s: number,
  body: string,
  belly: string,
) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * s,
    y + dy * s,
    z + dz * s,
  ];
  p.ball(body, at(0, 0.55, 0), [0.5 * s, 0.55 * s, 0.48 * s]);
  p.ball(belly, at(0, 0.5, 0.2), [0.36 * s, 0.42 * s, 0.34 * s]);
  p.ball(body, at(0, 1.25, 0.12), [0.46 * s, 0.4 * s, 0.42 * s]);
  p.ball(body, at(0, 1.14, 0.45), [0.28 * s, 0.2 * s, 0.24 * s]);
  eye(p, x - 0.2 * s, y + 1.36 * s, z + 0.42 * s, 0.13 * s);
  eye(p, x + 0.2 * s, y + 1.36 * s, z + 0.42 * s, 0.13 * s);
  for (const side of [-1, 1]) {
    p.cone('#ffe1a0', at(side * 0.24, 1.7, -0.02), 0.09 * s, 0.36 * s, [0, 0, -side * 0.3]);
    p.ball(
      belly,
      at(side * 0.72, 0.95, -0.2),
      [0.44 * s, 0.3 * s, 0.06 * s],
      [0, -side * 0.4, side * 0.6],
    );
    p.ball(body, at(side * 0.26, 0.1, 0.3), [0.17 * s, 0.12 * s, 0.24 * s]);
  }
  p.rod(body, at(0.2, 0.3, -0.3), at(0.85, 0.2, -0.25), 0.2 * s, 0.07 * s);
  p.cone(belly, at(0.95, 0.24, -0.25), 0.14 * s, 0.26 * s, [0, 0, -1.2]);
}

export interface Coat {
  readonly coat: string;
  readonly belly: string;
  readonly ears?: 'long' | 'round' | 'pointed';
  readonly nose?: string;
}

/** A sitting forest animal, facing the camera; about 1.6 tall at size 1 without its ears. */
export function animal(p: Parts, x: number, y: number, z: number, s: number, look: Coat) {
  const { coat, belly, ears, nose = '#4a3340' } = look;
  p.ball(coat, [x, y + 0.48 * s, z], [0.44 * s, 0.5 * s, 0.4 * s]);
  p.ball(belly, [x, y + 0.44 * s, z + 0.2 * s], [0.3 * s, 0.36 * s, 0.26 * s]);
  p.ball(coat, [x, y + 1.18 * s, z + 0.05 * s], [0.42 * s, 0.38 * s, 0.38 * s]);
  p.ball(belly, [x, y + 1.06 * s, z + 0.33 * s], [0.22 * s, 0.16 * s, 0.14 * s]);
  p.ball(nose, [x, y + 1.13 * s, z + 0.47 * s], 0.07 * s);
  for (const side of [-1, 1]) {
    eye(p, x + side * 0.18 * s, y + 1.28 * s, z + 0.34 * s, 0.1 * s);
    p.ball(coat, [x + side * 0.24 * s, y + 0.09 * s, z + 0.28 * s], [0.16 * s, 0.11 * s, 0.24 * s]);
    if (ears === 'long')
      p.ball(
        coat,
        [x + side * 0.2 * s, y + 1.78 * s, z],
        [0.12 * s, 0.4 * s, 0.09 * s],
        [0, 0, -side * 0.2],
      ).ball(
        nose,
        [x + side * 0.2 * s, y + 1.78 * s, z + 0.07 * s],
        [0.06 * s, 0.28 * s, 0.04 * s],
        [0, 0, -side * 0.2],
      );
    else if (ears === 'round')
      p.ball(coat, [x + side * 0.32 * s, y + 1.5 * s, z], 0.16 * s).ball(
        belly,
        [x + side * 0.32 * s, y + 1.5 * s, z + 0.1 * s],
        0.09 * s,
      );
    else if (ears === 'pointed')
      p.cone(coat, [x + side * 0.26 * s, y + 1.58 * s, z], 0.14 * s, 0.36 * s, [
        0,
        0,
        -side * 0.25,
      ]);
  }
}

/** A fairy in a dress with see-through-bright wings and a wand; about 1.7 tall at size 1. */
export function fairy(
  p: Parts,
  x: number,
  y: number,
  z: number,
  s: number,
  dress: string,
  hair: string,
) {
  for (const side of [-1, 1]) {
    p.ball(
      '#e8f7ff',
      [x + side * 0.42 * s, y + 1 * s, z - 0.16 * s],
      [0.2 * s, 0.44 * s, 0.04 * s],
      [0, 0, -side * 0.75],
    );
    p.ball(
      '#cfeaff',
      [x + side * 0.36 * s, y + 0.62 * s, z - 0.16 * s],
      [0.14 * s, 0.28 * s, 0.04 * s],
      [0, 0, -side * 2.1],
    );
    p.rod(
      '#ffd9b8',
      [x + side * 0.14 * s, y + 0.82 * s, z],
      [x + side * 0.42 * s, y + (side > 0 ? 1 : 0.55) * s, z + 0.16 * s],
      0.05 * s,
    );
  }
  p.cone(dress, [x, y + 0.5 * s, z], 0.36 * s, 0.95 * s);
  p.ball('#ffd9b8', [x, y + 1.18 * s, z], [0.29 * s, 0.28 * s, 0.27 * s]);
  p.ball(hair, [x, y + 1.29 * s, z - 0.07 * s], [0.33 * s, 0.27 * s, 0.3 * s]);
  p.ball(hair, [x, y + 1.6 * s, z - 0.08 * s], 0.14 * s);
  for (const side of [-1, 1])
    p.ball(INK, [x + side * 0.1 * s, y + 1.16 * s, z + 0.27 * s], 0.04 * s);
  p.rod(
    '#fff3cf',
    [x + 0.42 * s, y + 0.95 * s, z + 0.18 * s],
    [x + 0.56 * s, y + 1.35 * s, z + 0.2 * s],
    0.025 * s,
  );
  p.gem(GOLD, [x + 0.58 * s, y + 1.46 * s, z + 0.2 * s], 0.13 * s);
}

export function flag(p: Parts, x: number, y: number, z: number, color: string) {
  p.rod('#e9d7b4', [x, y, z], [x, y + 0.6, z], 0.03);
  p.box(color, [x + 0.2, y + 0.48, z], [0.38, 0.22, 0.03]);
}

/** Little flags on a string that sags between two points. */
export function bunting(
  p: Parts,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  flags: number,
  colors: readonly string[],
) {
  const at = (share: number): [number, number, number] => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share - 0.35 * Math.sin(Math.PI * share),
    from[2] + (to[2] - from[2]) * share,
  ];
  for (let index = 0; index <= flags; index++) {
    p.rod('#fff6e2', at(index / (flags + 1)), at((index + 1) / (flags + 1)), 0.02);
    if (index === 0) continue;
    const [x, y, z] = at(index / (flags + 1));
    p.cone(colors[index % colors.length]!, [x, y - 0.14, z], 0.13, 0.28, [Math.PI, 0, 0]);
  }
}
