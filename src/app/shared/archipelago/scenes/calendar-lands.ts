import { eye, GOLD, INK } from '../figures';
import type { Parts, Xyz } from '../parts';
import { CREAM, type Scene } from './scene';

const SHUTTERS = ['#8fc3ea', '#f3a273', '#a3d592', '#f7a3bd'] as const;
/** Monday to Sunday, as on the pages of the game. */
const WEEK = ['#4f86d9', '#e8812e', '#3f9d62', '#8a63c9', '#e2b01c', '#2a9aa8', '#d8433b'] as const;
const FRONT = -0.2;

/** What is in the windows that stand open: a snowflake, a tulip, the sun, a pumpkin. */
const THINGS: Readonly<Partial<Record<number, (p: Parts, at: Xyz) => void>>> = {
  0: (p, at) => p.star('#ffffff', at, 0.2),
  2: (p, [x, y, z]) =>
    p
      .rod('#3f9d62', [x, y - 0.2, z], [x, y, z], 0.035)
      .ball('#ee4f86', [x, y + 0.06, z], [0.13, 0.15, 0.08]),
  5: (p, at) => p.star('#ffb81f', at, 0.21).ball('#ffe27a', at, [0.14, 0.14, 0.1]),
  7: (p, [x, y, z]) =>
    p
      .ball('#ffffff', [x, y, z], 0.18)
      .ball('#e8504f', [x + 0.05, y, z + 0.04], [0.08, 0.17, 0.16])
      .ball('#3f8df0', [x - 0.1, y, z + 0.03], [0.07, 0.14, 0.14]),
  9: (p, [x, y, z]) =>
    p
      .ball('#f08a2c', [x, y - 0.03, z], [0.2, 0.16, 0.12])
      .rod('#4c7a36', [x, y + 0.1, z], [x + 0.03, y + 0.2, z], 0.035),
};

/** One window of the house: a frame, its sill with a sign, and shutters shut or wide open. */
function window(p: Parts, index: number) {
  const [column, row] = [index % 4, Math.floor(index / 4)];
  const [x, y] = [-1.29 + column * 0.86, 3.22 - row * 0.84];
  const color = SHUTTERS[(column + row * 2 + (row === 1 ? 1 : 0)) % 4]!;
  const thing = THINGS[index];
  p.box('#fffaf0', [x, y, FRONT + 0.02], [0.7, 0.6, 0.08]);
  p.box(thing ? '#ffe9a0' : color, [x, y, FRONT + 0.07], [0.6, 0.5, 0.04]);
  for (const side of [-1, 1]) {
    if (thing)
      p.box(
        color,
        [x + side * 0.38, y, FRONT + 0.17],
        [0.24, 0.52, 0.05],
        [0, side * 0.95 + (side < 0 ? Math.PI : 0), 0],
      );
    else {
      p.box(color, [x + side * 0.15, y, FRONT + 0.11], [0.27, 0.5, 0.05]);
      for (const dy of [-0.12, 0.12])
        p.box('#ffffff', [x + side * 0.15, y + dy, FRONT + 0.14], [0.17, 0.035, 0.02]);
    }
  }
  thing?.(p, [x, y, FRONT + 0.15]);
  p.box('#b5733f', [x, y - 0.35, FRONT + 0.11], [0.76, 0.07, 0.2]);
}

/** A house with a window for every month, the year's four seasons round it, and Tilo's page. */
const calendarHouse: Scene = (p, move, put) => {
  // Winter behind on the left, spring before it, then summer and autumn: once round the house.
  p.patch('#f7fbff', [-2.35, 0.05, -0.75], 1.45, 1.6).patch('#f9c6d8', [-2.2, 0.056, 1.15], 1.4, 1);
  p.patch('#a4dd6c', [2.2, 0.052, 1.2], 1.45, 1).patch('#f0b765', [2.4, 0.058, -0.8], 1.4, 1.5);

  p.box('#c9976a', [0, 0.14, -0.95], [3.95, 0.28, 1.75]);
  p.box('#fff3d9', [0, 2.05, -0.95], [3.6, 3.6, 1.42]);
  for (const x of [-1.8, 1.8]) p.box('#b5733f', [x, 2.05, FRONT], [0.17, 3.6, 0.17]);
  p.box('#b5733f', [0, 3.8, FRONT], [3.78, 0.16, 0.2]);
  for (let index = 0; index < 12; index++) window(p, index);

  // The roof in rows of tiles, snow on its winter end.
  for (let row = 0; row < 5; row++) {
    const [y, z] = [3.9 + row * 0.2, -0.1 - row * 0.21];
    p.box(row % 2 ? '#d8433b' : '#e8604f', [0, y, z], [4.2 - row * 0.2, 0.17, 0.4], [0.68, 0, 0]);
    if (row < 2) continue;
    const long = 0.7 + (row - 2) * 0.3;
    const left = -2.08 + row * 0.1;
    p.box('#ffffff', [left + long / 2, y + 0.05, z + 0.03], [long, 0.17, 0.42], [0.68, 0, 0]);
    p.ball('#ffffff', [left + long, y + 0.02, z + 0.08], [0.2, 0.12, 0.2], [0.68, 0, 0]);
  }
  p.box('#c23a35', [0, 4.33, -1.55], [3.7, 0.16, 1.5], [-0.72, 0, 0]);
  p.rod('#a52c2c', [-1.75, 4.84, -1.02], [1.75, 4.84, -1.02], 0.1);
  p.box('#e9c49a', [1.35, 4.95, -1.05], [0.42, 0.75, 0.42]).box(
    '#b5733f',
    [1.35, 5.33, -1.05],
    [0.52, 0.12, 0.52],
  );

  // The front door between two lamps, and seven stones up to it: the days of the week.
  p.box('#b5733f', [0, 0.62, FRONT + 0.02], [0.72, 0.84, 0.1]).dome(
    '#7a4a86',
    [0, 0.26, FRONT + 0.08],
    [0.29, 0.72, 0.06],
  );
  p.ball(GOLD, [0.14, 0.58, FRONT + 0.16], 0.045);
  for (const x of [-0.62, 0.62]) p.ball('#ffe489', [x, 0.86, FRONT + 0.14], 0.1);
  WEEK.forEach((color, day) => {
    const z = 0.32 + day * 0.33;
    const x = Math.sin(day * 0.95) * 0.26;
    p.can(CREAM, [x, 0.07, z], 0.26, 0.09).can(color, [x, 0.1, z], 0.2, 0.09);
  });

  // Tilo has just woken up in the attic: pyjamas, nightcap, and a big stretch.
  p.box(CREAM, [0, 4.42, -0.22], [0.98, 0.72, 0.6]).box(
    '#5d3a24',
    [0, 4.44, 0.09],
    [0.76, 0.5, 0.04],
  );
  for (const side of [-1, 1])
    p.box('#d8433b', [side * 0.3, 4.92, -0.18], [0.78, 0.11, 0.8], [0, 0, -side * 0.6]);
  const tilo = move('bob', 1.9, 0.08);
  tilo.ball('#5b86d8', [0, 4.22, 0.2], [0.26, 0.24, 0.16]);
  tilo.ball('#b08a63', [0, 4.55, 0.26], [0.29, 0.25, 0.23]);
  tilo.ball('#f6e6cf', [0, 4.48, 0.43], [0.16, 0.12, 0.1]).ball('#6b3f33', [0, 4.53, 0.52], 0.045);
  for (const side of [-1, 1]) {
    eye(tilo, side * 0.12, 4.62, 0.41, 0.075);
    tilo
      .ball('#b08a63', [side * 0.26, 4.68, 0.22], 0.12)
      .ball('#f3b9a8', [side * 0.26, 4.68, 0.31], 0.07);
    tilo.rod('#5b86d8', [side * 0.2, 4.25, 0.24], [side * 0.46, 4.5, 0.34], 0.07);
    tilo.ball('#b08a63', [side * 0.48, 4.54, 0.35], 0.075);
  }
  tilo.cone('#5b86d8', [0.05, 4.93, 0.2], 0.22, 0.42, [0, 0, -0.35]);
  tilo.ball('#ffffff', [0.15, 5.12, 0.2], 0.075).can('#ffffff', [0, 4.77, 0.22], 0.23, 0.07);

  // The page of a month on its stand, a little door for every day.
  p.rod('#8a5a33', [1.25, 0, 1.15], [1.25, 0.6, 1.02], 0.07).rod(
    '#8a5a33',
    [2.45, 0, 1.15],
    [2.45, 0.6, 1.02],
    0.07,
  );
  const lean: Xyz = [-0.24, 0, 0];
  const onPage = (x: number, y: number, out = 0): Xyz => [
    1.85 + x,
    1.02 + y + out * 0.24,
    1.05 - y * 0.24 + out,
  ];
  p.box('#b5733f', onPage(0, 0), [1.75, 1.42, 0.1], lean).box(
    '#fffaf0',
    onPage(0, -0.06, 0.05),
    [1.6, 1.16, 0.06],
    lean,
  );
  p.box('#d8433b', onPage(0, 0.58, 0.05), [1.66, 0.22, 0.1], lean);
  for (const x of [-0.5, 0.5]) p.ring('#8d97a8', onPage(x, 0.74, 0.04), 0.09, 0.028);
  for (let day = 0; day < 28; day++) {
    const [column, row] = [day % 7, Math.floor(day / 7)];
    const [x, y] = [-0.66 + column * 0.22, 0.3 - row * 0.25];
    const open = day === 16;
    p.box(
      open ? '#ffd23f' : SHUTTERS[(column + row * 2) % 4]!,
      onPage(x, y, 0.09),
      [0.17, 0.2, open ? 0.03 : 0.06],
      lean,
    );
    if (!open) continue;
    p.star('#ffffff', onPage(x, y, 0.16), 0.09);
    p.box('#ffffff', onPage(x - 0.13, y, 0.18), [0.15, 0.2, 0.03], [0, -1.05, 0]);
  }

  // Each season has its tree.
  put('snowPine', -3.05, -1.35, 1.15);
  put('blossom', -3.05, 0.75, 1.02);
  put('oak', 3.35, 0.42, 0.85);
  put('autumn', 3.05, -1.3, 1.2);
  p.ball('#ffffff', [-2.35, 0.27, -0.05], 0.29).ball('#ffffff', [-2.35, 0.66, -0.05], 0.2);
  p.cone('#f08a2c', [-2.35, 0.67, 0.2], 0.05, 0.2, [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) p.ball(INK, [-2.35 + side * 0.07, 0.73, 0.13], 0.03);
  p.can('#26315c', [-2.35, 0.84, -0.05], 0.2, 0.04).can('#26315c', [-2.35, 0.94, -0.05], 0.12, 0.2);
  for (const [x, z, color] of [
    [-1.45, 0.75, '#ee4f86'],
    [-1.75, 1.15, '#ffc62e'],
    [-1.2, 1.25, '#8a63c9'],
  ] as const) {
    p.rod('#4b9a47', [x, 0, z], [x, 0.3, z], 0.03).ball(color, [x, 0.38, z], [0.1, 0.13, 0.1]);
  }
  p.ball('#f08a2c', [2.3, 0.2, -0.1], [0.28, 0.22, 0.26]).rod(
    '#4c7a36',
    [2.3, 0.38, -0.1],
    [2.35, 0.52, -0.1],
    0.04,
  );
};

export const CALENDAR_LANDS: Readonly<Record<string, Scene>> = {
  'calendar-house': calendarHouse,
};
