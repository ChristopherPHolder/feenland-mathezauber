import type { Scene } from './scene';

const [STONE, SHADE, GOLD, TEAL, BONE] = ['#fff3dc', '#e6d3ab', '#e0b14a', '#2f6673', '#fffaf0'];
const [BLUE, INK, RED] = ['#7f93b8', '#2b2140', '#b5384a'];

/** The Time Museum: a temple with a clock, a long-necked skeleton that is on its way out, and Dora. */
const museum: Scene = (p, move, put) => {
  // Steps, the hall behind the columns, and the roof with its clock
  p.box(SHADE!, [0, 0.35, -1.3], [6, 0.35, 3]);
  p.box(STONE!, [0, 0.65, -1.4], [5.5, 0.35, 2.6]);
  p.box(TEAL!, [0, 2.2, -2], [4.8, 2.8, 1.4]);
  for (const x of [-2.3, -1.15, 1.15, 2.3]) {
    p.rod(STONE!, [x, 0.8, -0.6], [x, 3.4, -0.6], 0.27);
    p.box(GOLD!, [x, 3.45, -0.6], [0.75, 0.2, 0.75]);
    p.box(GOLD!, [x, 0.88, -0.6], [0.75, 0.16, 0.75]);
  }
  p.box(STONE!, [0, 3.8, -1.3], [5.7, 0.55, 2.4]);
  p.box(GOLD!, [-1.42, 4.75, -1.3], [3.3, 0.26, 2.5], [0, 0, 0.47]);
  p.box(GOLD!, [1.42, 4.75, -1.3], [3.3, 0.26, 2.5], [0, 0, -0.47]);
  p.box(STONE!, [0, 4.35, -1.35], [3, 0.8, 2]);
  p.rod(BONE!, [0, 4.6, -0.4], [0, 4.6, -0.12], 0.62);
  p.rod(INK!, [0, 4.6, -0.08], [0, 4.98, -0.08], 0.07);
  p.rod(INK!, [0, 4.6, -0.08], [0.28, 4.45, -0.08], 0.07);
  p.box(RED!, [0, 0.42, 0.9], [1.3, 0.1, 2.6]);

  // The long-necked skeleton has come out on the steps, and its tail is still in the hall.
  const bones = move('sway', 1.1, 0.05);
  const back = [
    [-3, 0.45, 1.7],
    [-2.5, 0.85, 1.25],
    [-1.95, 1.3, 0.95],
    [-1.4, 1.75, 0.85],
    [-0.8, 1.95, 0.9],
    [-0.2, 2, 1],
    [0.3, 2.35, 1.1],
    [0.65, 2.95, 1.15],
    [0.9, 3.6, 1.15],
    [1.05, 4.25, 1.1],
    [1.15, 4.85, 1.05],
  ] as const;
  back.forEach(([x, y, z], n) => {
    bones.ball(BONE!, [x, y, z], 0.27 - 0.025 * Math.abs(n - 4));
    const next = back[n + 1];
    if (next) bones.rod(BONE!, [x, y, z], [...next], 0.11);
  });
  for (const [x, z] of [
    [-1.35, 1.15],
    [-1.2, 0.6],
    [-0.2, 1.3],
    [-0.05, 0.75],
  ])
    bones.rod(BONE!, [x!, 1.75, z!], [x!, 0.2, z!], 0.12);
  for (const x of [-1, -0.75, -0.5]) bones.rod(SHADE!, [x, 1.85, 1.1], [x + 0.08, 1.1, 1.25], 0.07);
  bones.ball(BONE!, [1.35, 5.05, 1.1], [0.42, 0.28, 0.32]);
  bones.ball(BONE!, [1.72, 4.95, 1.15], [0.32, 0.18, 0.24]);
  bones.ball(INK!, [1.4, 5.13, 1.4], 0.1);

  // Dora the dodo with her cap and her lantern
  const dora = move('bob', 1.5, 0.07);
  dora.ball(BLUE!, [2.5, 0.95, 1.45], [0.62, 0.62, 0.56]);
  dora.ball('#e6ecf6', [2.5, 0.88, 1.75], [0.42, 0.46, 0.32]);
  dora.ball(BLUE!, [2.5, 1.7, 1.5], 0.42);
  dora.rod('#f2c15a', [2.5, 1.62, 1.85], [2.5, 1.4, 2.25], 0.15);
  for (const side of [-1, 1]) dora.ball(INK!, [2.5 + side * 0.2, 1.8, 1.86], 0.075);
  dora.rod('#33518f', [2.5, 2, 1.5], [2.5, 2.25, 1.5], 0.4);
  dora.ball('#ffe27a', [3.2, 0.95, 1.7], 0.22);
  dora.rod(INK!, [3.2, 1.12, 1.7], [3.2, 1.35, 1.7], 0.05);
  // A parcel nobody has opened yet
  p.box('#7a5ab8', [-2.9, 0.65, 0.1], [0.8, 0.75, 0.8]);
  p.box(GOLD!, [-2.9, 0.67, 0.1], [0.18, 0.77, 0.84]);
  p.box(GOLD!, [-2.9, 0.67, 0.1], [0.84, 0.77, 0.18]);
  put('bush', -3.5, 0.3, 0.9);
  put('bush', 3.6, 0, 0.9);
};

export const MUSEUM_LANDS: Readonly<Record<string, Scene>> = { 'time-museum': museum };
