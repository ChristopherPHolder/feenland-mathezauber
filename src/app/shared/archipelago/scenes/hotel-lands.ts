import type { Scene } from './scene';

const [WALL, SHADE, ROOF, GOLD, GLOW] = ['#b48fd0', '#8f6bb0', '#4a3470', '#e3ad3f', '#ffe27a'];
const [SHEET, INK, RED] = ['#fffaf5', '#2b2140', '#c9506b'];

/** The Ghost Hotel: a crooked tall house with lit windows, a brass bell before it and three guests. */
const hotel: Scene = (p, move, put) => {
  // Three floors, each a little askew, and a tower
  p.box(SHADE!, [0, 0.3, -1.4], [5, 0.4, 2.8]);
  p.box(WALL!, [0, 1.3, -1.5], [4.4, 1.7, 2.2]);
  p.box(SHADE!, [0.05, 2.2, -1.5], [4.7, 0.2, 2.4], [0, 0, 0.02]);
  p.box(WALL!, [-0.35, 2.95, -1.5], [3.4, 1.4, 2], [0, 0, 0.03]);
  p.rod(ROOF!, [-0.4, 3.55, -1.5], [-0.42, 4.1, -1.5], 1.85);
  p.rod(ROOF!, [-0.42, 4.1, -1.5], [-0.46, 4.7, -1.5], 1.25);
  p.rod(WALL!, [1.75, 2, -1.4], [1.85, 4.3, -1.4], 0.75);
  p.rod(ROOF!, [1.85, 4.3, -1.4], [1.9, 4.75, -1.4], 1.05);
  p.rod(ROOF!, [1.9, 4.75, -1.4], [1.95, 5.5, -1.4], 0.5);
  p.ball(GOLD!, [1.96, 5.65, -1.4], 0.17);
  // The windows are lit, and one after the other goes dark and light again
  const lights = move('pulse', 0.8, 0.05);
  for (const [x, y, z] of [
    [-1.5, 1.45, -0.38],
    [1.5, 1.45, -0.38],
    [-1.25, 2.72, -0.48],
    [0.4, 2.77, -0.48],
    [1.82, 3.4, -0.66],
  ])
    lights.box(GLOW!, [x!, y!, z!], [0.55, 0.75, 0.1]);
  p.box(RED!, [0, 1.05, -0.38], [1, 1.5, 0.12]);
  p.ball(GOLD!, [0.32, 1.05, -0.3], 0.09);
  p.box(GOLD!, [0, 2.05, -0.1], [1.7, 0.16, 0.7], [0.2, 0, 0]);
  p.box(RED!, [0, 0.42, 0.7], [1, 0.1, 2.4]);

  // The bell of the reception desk, big enough to see from the ship
  p.rod(ROOF!, [2.45, 0.2, 1.15], [2.45, 0.5, 1.15], 0.95);
  const bell = move('sway', 1.6, 0.05);
  bell.ball(GOLD!, [2.45, 0.6, 1.15], [0.78, 0.78, 0.78]);
  bell.ball('#a87420', [2.45, 1.45, 1.15], 0.18);

  const ghost = (x: number, y: number, z: number, size: number, speed: number, hat?: string) => {
    const g = move('bob', speed, 0.16);
    g.ball(SHEET!, [x, y + 0.55 * size, z], [0.55 * size, 0.6 * size, 0.5 * size]);
    g.rod(SHEET!, [x, y - 0.45 * size, z], [x, y + 0.5 * size, z], 0.54 * size);
    for (const side of [-1, 0, 1])
      g.ball(SHEET!, [x + side * 0.36 * size, y - 0.5 * size, z + 0.1], 0.22 * size);
    for (const side of [-1, 1]) {
      g.ball(INK!, [x + side * 0.2 * size, y + 0.62 * size, z + 0.45 * size], 0.09 * size);
      g.ball(SHEET!, [x + side * 0.6 * size, y + 0.1 * size, z + 0.15], 0.17 * size);
    }
    if (hat) {
      g.rod(hat, [x, y + 1.08 * size, z], [x, y + 1.16 * size, z], 0.55 * size);
      g.rod(hat, [x, y + 1.1 * size, z], [x, y + 1.55 * size, z], 0.34 * size);
    }
  };
  ghost(-2.6, 1.6, 0.9, 1.05, 1.3, '#3b3550');
  ghost(0.55, 1.35, 1.4, 0.72, 1.7);
  ghost(-0.6, 5.5, -0.9, 0.62, 1.1);
  // A suitcase that has just arrived
  p.box('#8a5a2c', [-1.35, 0.55, 1.35], [0.85, 0.6, 0.4]);
  p.box(GOLD!, [-1.35, 0.55, 1.36], [0.14, 0.62, 0.42]);
  put('lamp', -3.4, -0.3, 1);
  put('lamp', 3.5, -0.2, 1);
};

export const HOTEL_LANDS: Readonly<Record<string, Scene>> = { 'ghost-hotel': hotel };
