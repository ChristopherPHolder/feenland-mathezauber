import type { Scene } from './scene';

const [FRAME, ROOF, TILE, GLASS, INK] = ['#fff1d6', '#d9534f', '#b93f42', '#fff3b0', '#2b2140'];
const [RED, BLUE, BRASS] = ['#ff5d5d', '#35498f', '#ffcf70'];

/** An open doll's house: three rooms with light and one without, and the battery that feeds it. */
const volt: Scene = (p, move, put) => {
  // The house, open at the front, and so flat that the map looks into every room.
  p.box(FRAME!, [0, 2.6, -1.75], [5, 4.8, 0.2]);
  for (const x of [-2.5, 0, 2.5]) p.box(FRAME!, [x, 2.6, -1.3], [0.2, 4.8, 0.9]);
  for (const y of [0.3, 2.6, 4.9]) p.box(FRAME!, [0, y, -1.25], [5.3, 0.2, 1.1]);
  p.box(ROOF!, [-1.42, 5.95, -1.25], [3.5, 0.24, 1.5], [0, 0, 0.62]);
  p.box(TILE!, [1.42, 5.95, -1.25], [3.5, 0.24, 1.5], [0, 0, -0.62]);
  p.box(FRAME!, [0, 5.6, -1.5], [2.6, 1.2, 0.2]);
  p.box(TILE!, [1.5, 6.5, -1.4], [0.6, 1.1, 0.6]);
  // The four rooms; nobody has light in the last one yet.
  const rooms: readonly (readonly [x: number, y: number, wall: string, lit: boolean])[] = [
    [-1.25, 1.45, '#ffd98f', true],
    [1.25, 1.45, '#4a4486', false],
    [-1.25, 3.75, '#cbe8b8', true],
    [1.25, 3.75, '#ffc9dc', true],
  ];
  for (const [x, y, wall, lit] of rooms) {
    p.box(wall, [x, y, -1.6], [2.3, 2.1, 0.1]);
    if (lit) {
      const lamp = move('pulse', 1.4, 0.07);
      lamp.ball('#ffd23e', [x, y + 0.1, -0.75], 0.46);
      lamp.ball(GLASS!, [x, y + 0.12, -0.55], 0.36);
    } else p.ball('#a9a5dc', [x, y + 0.1, -0.75], 0.44);
  }
  p.box('#e7609c', [-1.9, 0.75, -1], [0.7, 0.7, 0.6]);
  p.box('#8a5cd6', [1.7, 2.95, -1], [0.9, 0.45, 0.6]);
  p.box('#5fb7a5', [-2, 3.15, -1.1], [0.6, 0.9, 0.5]);
  // The battery on the grass, and its red cable to the dark room.
  p.rod(BLUE!, [-2.6, 0.62, 1.3], [-1.2, 0.62, 1.3], 0.52);
  p.rod('#ef5a46', [-1.2, 0.62, 1.3], [0.1, 0.62, 1.3], 0.52);
  p.rod(BRASS!, [0.1, 0.62, 1.3], [0.35, 0.62, 1.3], 0.22);
  const way = [
    [0.35, 0.62, 1.3],
    [1.1, 0.35, 1.5],
    [1.75, 0.3, 0.9],
    [1.7, 0.7, 0],
    [1.35, 1.35, -0.55],
  ] as const;
  for (let n = 1; n < way.length; n++) p.rod(RED!, [...way[n - 1]!], [...way[n]!], 0.09);
  // Watti the mouse holds the other end.
  const mouse = move('bob', 1.5, 0.07);
  mouse.ball('#a9a6c8', [2.7, 0.85, 1.35], [0.52, 0.62, 0.46]);
  mouse.ball('#a9a6c8', [2.7, 1.62, 1.4], [0.5, 0.44, 0.44]);
  mouse.ball('#efeaf8', [2.7, 0.8, 1.62], [0.34, 0.42, 0.24]);
  for (const side of [-1, 1]) {
    mouse.ball('#a9a6c8', [2.7 + side * 0.44, 2.05, 1.3], [0.32, 0.34, 0.12]);
    mouse.ball('#f3b0c6', [2.7 + side * 0.44, 2.04, 1.4], [0.2, 0.22, 0.08]);
    mouse.ball(INK!, [2.7 + side * 0.18, 1.7, 1.8], 0.07);
  }
  mouse.ball('#f0699b', [2.7, 1.52, 1.86], 0.09);
  mouse.ball('#ffd23e', [2.7, 2.1, 1.35], [0.42, 0.24, 0.4]);
  put('lamp', -3.4, 0.2, 0.9);
  put('bush', 3.5, -0.6, 0.9);
};

export const VOLT_LANDS: Readonly<Record<string, Scene>> = { 'dark-dollhouse': volt };
