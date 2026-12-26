import type { Scene } from './scene';

const [STONE, SHADE, MOSS, DARK] = ['#e0c795', '#bfa06c', '#5fae4d', '#2c4a3f'];
const [SUN, GLOW, WOOD, GLASS] = ['#ffd23e', '#fff0a0', '#8b5a2b', '#c9f1ff'];
const [FROG, LIGHT, INK] = ['#5fc94a', '#b8ec8e', '#2b2140'];

/** The Sunbeam Palace: a sunbeam goes from the gate to a mirror and wakes the frog in front of it. */
const ray: Scene = (p, move, put) => {
  // The palace: steps, a hall with a dark gate, and a tower with a golden dome on each side
  p.box(SHADE!, [0, 0.2, -1.5], [5.2, 0.4, 2.1]);
  p.box(STONE!, [0, 1.35, -1.7], [3.1, 2, 1.4]);
  p.box(SHADE!, [0, 2.45, -1.7], [3.5, 0.26, 1.7]);
  p.box(STONE!, [0, 2.8, -1.7], [2, 0.5, 1.2]);
  p.ball(SUN!, [0, 3.35, -1.7], [0.95, 0.85, 0.75]);
  p.rod(SUN!, [0, 4, -1.7], [0, 4.65, -1.7], 0.08);
  p.box(DARK!, [0, 1.05, -0.98], [1.1, 1.35, 0.1]);
  p.ball(DARK!, [0, 1.72, -0.98], [0.55, 0.5, 0.06]);
  for (const x of [-2.15, 2.15]) {
    p.rod(STONE!, [x, 0.3, -1.6], [x, 2.7, -1.6], 0.5);
    p.rod(SHADE!, [x, 2.65, -1.6], [x, 2.85, -1.6], 0.62);
    p.ball(SUN!, [x, 2.95, -1.6], [0.52, 0.56, 0.52]);
    p.box(DARK!, [x, 1.85, -1.12], [0.24, 0.55, 0.08]);
  }
  // The jungle grows over it
  for (const [x, y, z] of [
    [-1.35, 2.6, -1],
    [-1.1, 2.3, -0.95],
    [1.5, 2.55, -1],
    [2.5, 2.7, -1.2],
    [-2.5, 0.75, -1.2],
  ] as const)
    // prettier-ignore
    p.ball(MOSS!, [x, y, z], [0.34, 0.24, 0.24]);

  // The sunbeam: out of the gate, to the mirror, and over to the frog
  const beam = move('pulse', 1.6, 0.03);
  for (const [color, r] of [
    [SUN, 0.13],
    [GLOW, 0.085],
  ] as const) {
    // prettier-ignore
    beam.rod(color!, [0, 1.05, -0.9], [2.35, 1.05, 0.7], r);
    beam.rod(color!, [2.35, 1.05, 0.7], [-0.55, 1.05, 0.95], r);
  }
  // The mirror on its foot
  p.rod(WOOD!, [2.5, 0.05, 0.75], [2.5, 0.5, 0.75], 0.14);
  p.rod(WOOD!, [2.5, 0.08, 0.75], [2.5, 0.16, 0.75], 0.42);
  p.rod(SUN!, [2.42, 1.1, 0.74], [2.62, 1.12, 0.78], 0.74);
  p.rod(GLASS!, [2.36, 1.1, 0.73], [2.46, 1.1, 0.75], 0.6);

  // The frog on its plinth, wide awake and as big as a house
  p.rod(STONE!, [-1.25, 0, 1.1], [-1.25, 0.42, 1.1], 1.02);
  const frog = move('bob', 2.4, 0.08);
  const [x, y, z] = [-1.25, 0.95, 1.1];
  frog.ball(FROG!, [x, y, z], [0.82, 0.58, 0.62]);
  frog.ball(LIGHT!, [x, y - 0.1, z + 0.22], [0.58, 0.4, 0.46]);
  for (const side of [-1, 1]) {
    frog.ball(FROG!, [x + side * 0.72, y - 0.25, z + 0.12], [0.34, 0.27, 0.44]);
    frog.rod(FROG!, [x + side * 0.42, y - 0.1, z + 0.5], [x + side * 0.5, y - 0.45, z + 0.68], 0.1);
    frog.ball('#ff9a3c', [x + side * 0.52, y - 0.46, z + 0.74], [0.19, 0.08, 0.15]);
    frog.ball(FROG!, [x + side * 0.38, y + 0.55, z + 0.12], 0.29);
    frog.ball('#ffffff', [x + side * 0.38, y + 0.58, z + 0.29], 0.2);
    frog.ball(INK!, [x + side * 0.36, y + 0.58, z + 0.45], 0.1);
  }
  frog.rod(INK!, [x - 0.26, y + 0.14, z + 0.62], [x, y + 0.06, z + 0.67], 0.035);
  frog.rod(INK!, [x, y + 0.06, z + 0.67], [x + 0.26, y + 0.14, z + 0.62], 0.035);

  put('palm', -2.95, -0.4, 0.9);
  put('palm', 3, -0.7, 0.9);
  put('flowers', 0.9, 1.75, 1);
  put('bush', 3.3, 1.5, 0.8);
};

export const RAY_LANDS: Readonly<Record<string, Scene>> = { 'sunbeam-palace': ray };
