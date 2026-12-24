import { animal, bunting, dragon, eye, fairy, flag, GOLD, INK } from '../figures';
import type { Parts } from '../parts';
import { CREAM, DARK_WOOD, loop, type Scene, WOOD } from './scene';

const gondola: Scene = (p, move, put) => {
  for (const [x, z, r, h, c] of [
    [-1.9, -1.45, 1.55, 3.3, '#7f90b6'],
    [0.15, -1.75, 1.75, 4.2, '#8c9cc0'],
    [2.1, -1.4, 1.45, 3, '#98a8c8'],
  ] as const) {
    p.cone(c, [x, h / 2, z], r, h);
    p.cone('#ffffff', [x, h * 0.8, z], r * 0.44, h * 0.42);
  }
  for (const [x, z, h] of [
    [-3.1, 0.7, 2],
    [3.1, 0.3, 3.1],
  ] as const) {
    p.rod('#59638c', [x, 0, z], [x, h, z], 0.13, 0.13).box(
      '#59638c',
      [x, h, z],
      [0.75, 0.12, 0.16],
    );
  }
  p.rod('#4a5478', [-3.3, 2.02, 0.68], [3.3, 3.14, 0.3], 0.045);
  // The cabin with its bunnies looking out.
  const cabin = move('ride', 0.6, 1.3);
  cabin.rod('#4a5478', [0, 2.55, 0.5], [0, 2, 0.5], 0.06);
  cabin
    .box('#ea4f5f', [0, 1.35, 0.5], [1.7, 1.15, 0.95])
    .box('#ffffff', [0, 1.97, 0.5], [1.85, 0.14, 1.08]);
  cabin
    .box('#bfe8ff', [0, 1.55, 0.98], [1.45, 0.52, 0.03])
    .box(GOLD, [0, 1.02, 0.98], [1.7, 0.12, 0.03]);
  for (const x of [-0.45, 0, 0.45]) {
    cabin.ball('#ffffff', [x, 1.5, 1.02], [0.17, 0.17, 0.08]);
    for (const side of [-1, 1])
      cabin
        .ball('#ffffff', [x + side * 0.08, 1.74, 1.02], [0.045, 0.13, 0.04])
        .ball(INK, [x + side * 0.06, 1.53, 1.1], 0.025);
  }
  p.box('#b97d47', [-2.05, 0.4, 1.05], [1.3, 0.8, 0.8]);
  p.box('#ffffff', [-2.38, 0.98, 1.05], [0.95, 0.13, 1.05], [0, 0, 0.6]).box(
    '#ffffff',
    [-1.72, 0.98, 1.05],
    [0.95, 0.13, 1.05],
    [0, 0, -0.6],
  );
  // A snowman waves the cabins off.
  p.ball('#ffffff', [1.95, 0.42, 1.15], 0.46).ball('#ffffff', [1.95, 1.05, 1.15], 0.33);
  p.cone('#ff8a3d', [1.95, 1.05, 1.55], 0.06, 0.28, [Math.PI / 2, 0, 0]).can(
    INK,
    [1.95, 1.42, 1.15],
    0.22,
    0.26,
  );
  p.can(INK, [1.95, 1.3, 1.15], 0.34, 0.05).ring('#e8503a', [1.95, 0.78, 1.15], 0.28, 0.08, [
    Math.PI / 2,
    0,
    0,
  ]);
  for (const side of [-1, 1]) p.ball(INK, [1.95 + side * 0.12, 1.14, 1.45], 0.045);
  put('snowPine', -3.3, -0.5, 0.95);
  put('snowPine', 3.3, -0.75, 0.9);
};

const clockTower: Scene = (p, move, put) => {
  // The village square: cobbles, houses with lit windows, and Pip the owl by his clock.
  p.patch('#cbbfae', [0, 0.05, 0.35], 3.3, 2.1).patch('#ded4c4', [0, 0.062, 0.45], 2.5, 1.5);
  for (let ring = 0; ring < 12; ring++) {
    const a = (ring / 12) * Math.PI * 2;
    p.patch('#b7a996', [Math.cos(a) * 2.05, 0.075, 0.45 + Math.sin(a) * 1.2], 0.24, 0.16);
  }
  p.box('#c96f55', [0, 1.7, -0.25], [1.75, 3.4, 1.5])
    .box('#e8dcc8', [0, 0.16, -0.25], [2.1, 0.32, 1.85])
    .box('#e8dcc8', [0, 3.42, -0.25], [2.05, 0.2, 1.8]);
  p.cone('#4a5fc0', [0, 4.3, -0.25], 1.5, 1.6).ball(GOLD, [0, 5.15, -0.25], 0.16);
  p.can('#fffaf0', [0, 2.45, 0.54], 0.74, 0.1, [Math.PI / 2, 0, 0]).ring(
    GOLD,
    [0, 2.45, 0.6],
    0.74,
    0.09,
  );
  for (let hour = 0; hour < 12; hour++) {
    const a = (hour / 12) * Math.PI * 2;
    p.ball(INK, [Math.sin(a) * 0.57, 2.45 + Math.cos(a) * 0.57, 0.61], hour % 3 ? 0.04 : 0.065);
  }
  p.rod(INK, [0, 2.45, 0.66], [-0.27, 2.68, 0.66], 0.06).rod(
    INK,
    [0, 2.45, 0.69],
    [0.1, 2.93, 0.69],
    0.045,
  );
  p.dome(DARK_WOOD, [0, 0.3, 0.5], [0.36, 0.9, 0.1]);
  p.rod(DARK_WOOD, [-0.85, 2.2, 0.42], [-1.55, 2.2, 0.42], 0.08);
  const bell = move('sway', 2.4, 0.05);
  bell
    .rod(DARK_WOOD, [-1.3, 2.2, 0.42], [-1.3, 1.95, 0.42], 0.05)
    .dome(GOLD, [-1.3, 1.55, 0.42], [0.32, 0.46, 0.32])
    .ball('#c98a00', [-1.3, 1.52, 0.42], 0.11);
  const owl = move('bob', 2.2, 0.1);
  owl
    .ball('#7a6bc0', [1.35, 2.05, 0.45], [0.42, 0.52, 0.36])
    .ball('#d9d0f7', [1.35, 1.95, 0.68], [0.28, 0.34, 0.18]);
  for (const side of [-1, 1]) {
    eye(owl, 1.35 + side * 0.17, 2.3, 0.72, 0.16);
    owl.cone('#7a6bc0', [1.35 + side * 0.27, 2.62, 0.45], 0.12, 0.28, [0, 0, -side * 0.3]);
  }
  owl.cone('#ffa63d', [1.35, 2.15, 0.9], 0.07, 0.18, [Math.PI / 2, 0, 0]);
  p.rod(DARK_WOOD, [0.85, 1.52, 0.42], [1.85, 1.52, 0.42], 0.08);
  put('house', -2.4, -1.1, 1.5);
  put('house', 2.45, -1.15, 1.45);
  put('house', -2.75, 0.45, 1.1);
  put('lamp', 2.6, 0.75, 1.15);
  put('lamp', -1.5, 1.1);
};

const gemMine: Scene = (p, move, put) => {
  for (const [x, z, r, h, turn, c] of [
    [-2, -1.35, 1.35, 2.4, 0.4, '#8c8474'],
    [-0.35, -1.6, 1.6, 3.6, 0.9, '#9d9585'],
    [1.5, -1.45, 1.45, 2.9, 0.2, '#857e6f'],
    [2.8, -0.9, 0.9, 1.7, 0.7, '#a49c8b'],
  ] as const)
    p.gem(c, [x, h * 0.36, z], [r, h * 0.68, r * 0.85], [0, turn, 0]);
  // The way in, propped with timber and lit by a lamp.
  p.dome('#2b2438', [-0.7, 0, -0.1], [0.82, 1.45, 0.25]);
  p.rod(WOOD, [-1.6, 0, 0.1], [-1.6, 1.6, 0.1], 0.15, 0.15).rod(
    WOOD,
    [0.2, 0, 0.1],
    [0.2, 1.6, 0.1],
    0.15,
    0.15,
  );
  p.box('#b97d47', [-0.7, 1.72, 0.1], [2.3, 0.3, 0.34]).ball('#ffe066', [-0.7, 1.38, 0.24], 0.16);
  // Rails out of the hill and round to the front.
  const rails = [
    [-0.7, 0],
    [-0.6, 0.8],
    [0.2, 1.3],
    [1.6, 1.35],
    [3.1, 0.75],
  ] as const;
  p.band('#8a6a4c', rails, 0.85, 0.05).band('#a39a89', rails, 0.62, 0.062);
  for (const [x, z] of [
    [-0.66, 0.45],
    [-0.28, 1.02],
    [0.45, 1.34],
    [1.2, 1.4],
    [1.95, 1.27],
    [2.6, 1],
  ] as const)
    p.box('#6d4b30', [x, 0.09, z], [0.14, 0.07, 0.8], [0, x < 0 ? 1.2 : 0.1, 0]);
  const cart = move('ride', 0.9, 0.2);
  cart
    .box('#6d5b8e', [1.25, 0.6, 1.2], [1.25, 0.65, 0.85])
    .box('#8a77ae', [1.25, 0.94, 1.2], [1.38, 0.13, 0.96]);
  for (const x of [0.85, 1.65])
    cart.can('#4a4564', [x, 0.24, 1.66], 0.21, 0.09, [Math.PI / 2, 0, 0]);
  for (const [x, z, c] of [
    [0.85, 1.2, '#ff6fa8'],
    [1.2, 1.32, '#5fd6ff'],
    [1.6, 1.12, '#8fe07c'],
    [1.25, 0.95, '#ffd23f'],
  ] as const)
    cart.gem(c, [x, 1.2, z], [0.25, 0.36, 0.25]);
  // Moss the mole with his helmet lamp.
  const moss = move('bob', 2, 0.07);
  moss
    .ball('#6b5a6e', [-2.35, 0.55, 0.05], [0.52, 0.58, 0.46])
    .ball('#8d7a90', [-2.35, 1.2, 0.1], [0.44, 0.4, 0.4]);
  moss
    .ball('#ff9cb8', [-2.35, 1.12, 0.55], 0.13)
    .dome(GOLD, [-2.35, 1.36, 0.1], [0.47, 0.34, 0.44]);
  moss.ball('#fff9d0', [-2.35, 1.5, 0.5], 0.13);
  for (const side of [-1, 1])
    moss
      .ball(INK, [-2.35 + side * 0.17, 1.24, 0.45], 0.055)
      .ball('#ffc0b0', [-2.35 + side * 0.5, 0.55, 0.35], [0.18, 0.13, 0.13]);
  put('gems', 2.25, -0.05, 1.15);
  put('gems', -3.2, 0.55, 1.1);
};

const market: Scene = (p, move, put) => {
  // Olli's shop on the village square, under strings of flags.
  p.patch('#d9c3a0', [0, 0.05, 0.3], 3.4, 2.15).patch('#ecd9b8', [0, 0.062, 0.45], 2.6, 1.5);
  p.box(WOOD, [0, 0.55, 0.35], [3.3, 1.1, 0.95]).box('#c98d56', [0, 1.14, 0.4], [3.5, 0.13, 1.2]);
  p.box('#8a5a38', [0, 1.55, -0.85], [3.4, 2.9, 0.14]);
  for (const y of [1.75, 2.35]) p.box('#c98d56', [0, y, -0.65], [3, 0.09, 0.4]);
  ['#ff6f91', '#5cc8f2', '#ffc73d', '#8fd46b', '#b58cf0'].forEach((c, toy) => {
    const x = -1.2 + toy * 0.6;
    if (toy % 2) p.ball(c, [x, 1.99, -0.6], 0.2);
    else p.box(c, [x, 1.97, -0.6], [0.34, 0.36, 0.28]);
  });
  for (const x of [-1.62, 1.62])
    p.rod(DARK_WOOD, [x, 0, -0.7], [x, 3.1, -0.7], 0.1, 0.1).rod(
      DARK_WOOD,
      [x, 1.1, 0.85],
      [x, 2.7, 0.85],
      0.08,
    );
  for (let stripe = 0; stripe < 8; stripe++) {
    const c = stripe % 2 ? '#ffffff' : '#ef5a78';
    p.box(c, [-1.61 + stripe * 0.46, 2.95, 0.1], [0.46, 0.1, 2], [0.24, 0, 0]);
    p.ball(c, [-1.61 + stripe * 0.46, 2.68, 1.07], [0.23, 0.22, 0.08]);
  }
  animal(move('bob', 2, 0.06), 0, 0, 1.25, 0.92, {
    coat: '#8f6444',
    belly: '#f0d3a8',
    ears: 'round',
  });
  for (const [x, c] of [
    [-1.15, '#ff5f5f'],
    [1.15, '#8fd46b'],
  ] as const) {
    p.box('#e2b27a', [x, 1.32, 0.55], [0.9, 0.26, 0.7]);
    for (let fruit = 0; fruit < 5; fruit++)
      p.ball(
        c,
        [x - 0.26 + (fruit % 3) * 0.26, 1.54 + (fruit > 2 ? 0.14 : 0), 0.5 + (fruit % 2) * 0.22],
        0.18,
      );
  }
  const coin = move('spin', 1.6, 1);
  coin
    .can(GOLD, [0, 3.85, 0], 0.55, 0.14, [Math.PI / 2, 0, 0])
    .can('#ffe48a', [0, 3.85, 0], 0.4, 0.17, [Math.PI / 2, 0, 0]);
  for (const x of [-3, 3]) p.rod('#fff1d8', [x, 0, -0.6], [x, 2.6, -0.6], 0.07);
  bunting(p, [-3, 2.6, -0.6], [-1.6, 3, -0.6], 4, ['#5cc8f2', '#ffc73d', '#ef5a78']);
  bunting(p, [1.6, 3, -0.6], [3, 2.6, -0.6], 4, ['#8fd46b', '#ef5a78', '#ffc73d']);
  put('crate', -2.65, 0.55, 1.3);
  put('crate', 2.65, 0.6, 1.3);
};

function baker(p: Parts, x: number, y: number, z: number) {
  animal(p, x, y, z, 1.05, { coat: '#9b6238', belly: '#fff6ea', ears: 'round' });
  p.can('#ffffff', [x, y + 1.72, z], 0.34, 0.3).ball(
    '#ffffff',
    [x, y + 1.95, z],
    [0.46, 0.25, 0.42],
  );
}

const bakery: Scene = (p, move, put) => {
  // A gingerbread bakery on icing, biscuits for paving stones.
  p.patch('#fff2f7', [0, 0.05, 0.4], 3.25, 2);
  for (const [x, z, r] of [
    [0, 1.35, 0.42],
    [0.75, 1.75, 0.36],
    [-0.7, 1.8, 0.38],
  ] as const) {
    p.can('#d99a58', [x, 0.1, z], r, 0.1);
    for (const [dx, dz] of [
      [0.12, 0.1],
      [-0.14, 0.05],
      [0.02, -0.15],
    ] as const)
      p.ball('#6b3d24', [x + dx, 0.16, z + dz], 0.06);
  }
  p.box('#d9915a', [0, 1.05, -0.65], [2.8, 2.1, 1.7]);
  for (const side of [-1, 1]) {
    p.box('#fff6f0', [side * 0.8, 2.6, -0.65], [2.25, 0.24, 2.15], [0, 0, -side * 0.72]);
    for (let drip = 0; drip < 4; drip++)
      p.ball('#fff6f0', [side * (0.3 + drip * 0.42), 2.98 - drip * 0.37, 0.42], [0.16, 0.24, 0.1]);
  }
  for (let drop = 0; drop < 7; drop++) {
    const x = -1.32 + drop * 0.44;
    p.ball(
      ['#ff6f91', '#7ac8f5', '#ffd23f', '#8fe07c'][drop % 4]!,
      [x, 3.42 - Math.abs(x) * 0.87, 0.5],
      0.17,
    );
  }
  for (const [side, along, z, c] of [
    [-1, 0.45, -0.3, '#7ac8f5'],
    [-1, 1.15, -0.9, '#ff6f91'],
    [1, 0.5, -0.8, '#ffd23f'],
    [1, 1.15, -0.2, '#8fe07c'],
  ] as const)
    p.ball(c, [side * along, 3.36 - along * 0.88, z], 0.17);
  p.dome('#8c5a34', [0, 0, 0.18], [0.46, 1.25, 0.1]).ball(GOLD, [0.24, 0.55, 0.3], 0.06);
  for (const x of [-0.92, 0.92])
    p.can('#fff0b8', [x, 1.3, 0.22], 0.32, 0.06, [Math.PI / 2, 0, 0]).ring(
      '#ffffff',
      [x, 1.3, 0.25],
      0.33,
      0.07,
    );
  p.can('#b56b3c', [0.95, 3.35, -0.95], 0.24, 0.95).can('#fff6f0', [0.95, 3.85, -0.95], 0.29, 0.15);
  const steam = move('bob', 1.3, 0.3);
  steam.ball('#ffffff', [0.98, 4.25, -0.95], 0.24).ball('#ffffff', [1.2, 4.65, -0.95], 0.17);
  baker(move('bob', 2, 0.08), -1.85, 0, 0.7);
  const cake = move('sway', 1.5, 0.04);
  cake.can('#f0a860', [2, 0.45, 0.65], 0.72, 0.7).can('#ff9cc4', [2, 0.84, 0.65], 0.75, 0.16);
  cake.can('#f0a860', [2, 1.12, 0.65], 0.48, 0.46).can('#fff3b0', [2, 1.38, 0.65], 0.5, 0.13);
  cake.ball('#e83e5f', [2, 1.56, 0.65], 0.17);
  put('candyCane', -2.55, -1.05, 1.25);
  put('candyCane', 2.5, -0.95, 1.25);
};

const glass: Scene = (p, move, put) => {
  // The great window, and its colours falling onto the floor in front of it.
  const panes = ['#ff7f9f', '#ffc73d', '#6fc8ff', '#8fe07c', '#b58cf0', '#ff9f5c'];
  p.patch('#efe2f7', [0, 0.05, 0.4], 3.2, 2);
  for (let x = 0; x < 6; x++)
    for (let z = 0; z < 3; z++)
      p.box(
        panes[(x * 2 + z) % 6]!,
        [-1.5 + x * 0.6 + z * 0.12, 0.06, 0.45 + z * 0.55],
        [0.52, 0.05, 0.47],
        [0, 0.2, 0],
      );
  for (const x of [-1.6, 1.6])
    p.box('#f4dcb4', [x, 1.7, -0.75], [0.4, 3.4, 0.5]).ball(GOLD, [x, 3.5, -0.75], 0.22);
  p.box('#f4dcb4', [0, 0.18, -0.75], [3.5, 0.36, 0.65]);
  p.ring('#f4dcb4', [0, 2.75, -0.75], 1.55, 0.24, undefined, 0.5);
  for (let x = 0; x < 4; x++)
    for (let y = 0; y < 4; y++)
      p.box(panes[(x * 2 + y) % 6]!, [-1.02 + x * 0.68, 0.72 + y * 0.6, -0.75], [0.6, 0.52, 0.12]);
  for (let ray = 0; ray < 5; ray++) {
    const a = ((ray + 0.5) / 5) * Math.PI;
    p.cone(panes[ray]!, [Math.cos(a) * 0.78, 2.9 + Math.sin(a) * 0.72, -0.75], 0.4, 1.15, [
      0,
      0,
      a + Math.PI / 2,
    ]);
  }
  p.ball('#fff6d0', [0, 2.88, -0.62], [0.34, 0.34, 0.14]);
  fairy(move('bob', 1.8, 0.25), -1.7, 0.35, 0.5, 1.15, '#4fa8e8', '#ffd45e');
  // The frog prince waits for his window.
  const frog = move('bob', 2.2, 0.08);
  frog
    .ball('#69c95a', [1.85, 0.5, 0.55], [0.56, 0.48, 0.48])
    .ball('#e4f7b0', [1.85, 0.42, 0.8], [0.38, 0.34, 0.26]);
  for (const side of [-1, 1]) {
    frog.ball('#69c95a', [1.85 + side * 0.27, 0.98, 0.62], 0.21);
    eye(frog, 1.85 + side * 0.27, 1, 0.71, 0.155);
  }
  for (const [dx, h] of [
    [-0.16, 0.24],
    [0, 0.32],
    [0.16, 0.24],
  ] as const)
    frog.cone(GOLD, [1.85 + dx, 1.28, 0.5], 0.09, h);
  put('glassTree', -2.75, -0.95, 1.25);
  put('glassTree', 2.75, -0.95, 1.25);
};

const weaver: Scene = (p, move, put) => {
  // Tilda's loom at the forest festival, a blanket on it, and the weaver bird on the upper beam.
  p.patch('#e2cf7c', [0, 0.05, 0.4], 3.2, 2);
  for (const x of [-1.6, 1.6]) {
    p.can('#5f3d22', [x, 0.09, -0.3], 0.45, 0.18).can(WOOD, [x, 1.55, -0.3], 0.15, 3.1);
    for (const y of [0.8, 2.1]) p.can(GOLD, [x, y, -0.3], 0.19, 0.09);
    p.ball(GOLD, [x, 3.2, -0.3], 0.22);
  }
  for (const y of [0.5, 2.85]) p.can('#dca869', [0, y, -0.3], 0.14, 3.5, [0, 0, Math.PI / 2]);
  const cloth = ['#3f3a78', '#7c2f5b', '#1f5d5a', '#8a4a1f'];
  const beads = ['#ea4b50', '#ffc62e', '#46b04f', '#ff86bd', '#3d8df0', '#f08a35'];
  p.box('#ffe3a6', [0, 1.7, -0.24], [2.65, 2.1, 0.08]);
  cloth.forEach((band, row) => {
    const y = 2.46 - row * 0.5;
    p.box(band, [0, y, -0.18], [2.55, 0.43, 0.06]);
    for (let n = 0; n < 6; n++) {
      const color = beads[(row * 2 + (row % 2 ? n % 3 : n % 2)) % 6]!;
      const at: [number, number, number] = [-1.03 + n * 0.41, y, -0.12];
      if (n % 2) p.box(color, at, [0.25, 0.25, 0.09], [0, 0, Math.PI / 4]);
      else p.ball(color, at, [0.17, 0.17, 0.07]);
    }
  });
  for (let n = 0; n < 9; n++)
    p.rod('#ffe3a6', [-1.2 + n * 0.3, 0.68, -0.2], [-1.2 + n * 0.3, 0.4, -0.12], 0.035);
  const tilda = move('bob', 2.6, 0.09);
  tilda
    .ball('#ffc928', [0.35, 3.35, -0.25], [0.42, 0.46, 0.4])
    .ball('#fff0b8', [0.35, 3.27, -0.03], [0.28, 0.32, 0.22])
    .ball('#d98f1e', [0.76, 3.32, -0.33], [0.14, 0.35, 0.25], [0, 0, 0.3])
    .ball('#d98f1e', [-0.06, 3.32, -0.33], [0.14, 0.35, 0.25], [0, 0, -0.3])
    .ball('#ffc928', [0.35, 3.95, -0.2], [0.36, 0.34, 0.33])
    .ball('#5b3423', [0.35, 3.9, -0.06], [0.3, 0.19, 0.23])
    .cone('#4a4451', [0.35, 3.82, 0.3], 0.1, 0.3, [Math.PI / 2, 0, 0])
    .cone('#ff9f2e', [0.35, 4.36, -0.27], 0.09, 0.3);
  for (const x of [0.21, 0.49]) eye(tilda, x, 4, 0.11, 0.11);
  for (const x of [-3.05, 3.05]) p.rod(WOOD, [x, 0, -0.6], [x, 2.5, -0.6], 0.08);
  bunting(p, [-3.05, 2.5, -0.6], [-1.6, 3.1, -0.4], 4, beads);
  bunting(p, [1.6, 3.1, -0.4], [3.05, 2.5, -0.6], 4, beads);
  put('yarn', -1.15, 1.05, 1.25);
  put('yarn', 1.35, 1.15, 1.35);
  put('yarn', 2.35, 0.55, 1.1);
  put('tent', -2.6, -1.45, 1.35);
  put('tent', 2.6, -1.45, 1.35);
};

const theatre: Scene = (p, move, put) => {
  // The open-air stage in the park, with rows of benches and the audience before it.
  p.patch('#f2dcae', [0, 0.05, 0.6], 3.3, 2).patch('#e9738a', [0, 0.062, 1.2], 0.55, 1.35);
  p.box('#8a5a33', [0, 0.22, 0], [3.7, 0.44, 1.9]).box(
    '#c98a4b',
    [0, 0.47, 0.05],
    [3.5, 0.08, 1.8],
  );
  p.box('#bfe6f7', [0, 1.6, -0.55], [2.9, 2.2, 0.1]);
  p.ball('#fff4b8', [0.62, 2.3, -0.48], [0.24, 0.24, 0.05]);
  p.dome('#8fcf6b', [-0.55, 0.5, -0.45], [0.95, 0.6, 0.1]).dome(
    '#75bd5b',
    [0.7, 0.5, -0.42],
    [0.85, 0.42, 0.1],
  );
  for (const side of [-1, 1]) {
    p.can('#f3dcb0', [side * 1.62, 1.55, -0.25], 0.15, 2.2)
      .can(GOLD, [side * 1.62, 0.56, -0.25], 0.22, 0.16)
      .can(GOLD, [side * 1.62, 2.66, -0.25], 0.22, 0.16);
    // The curtain in folds, drawn aside and tied with a golden cord.
    for (let fold = 0; fold < 4; fold++)
      p.rod(
        fold % 2 ? '#c93a55' : '#e2506b',
        [side * (1.42 - fold * 0.2), 2.6, -0.2],
        [side * (1.42 - fold * 0.05), 0.55, -0.1],
        0.13,
        0.1,
      );
    p.ball(GOLD, [side * 1.32, 1.35, 0], [0.22, 0.07, 0.12]);
  }
  for (let swag = 0; swag < 6; swag++)
    p.ball(swag % 2 ? '#c93a55' : '#e2506b', [-1.38 + swag * 0.55, 2.62, -0.08], [0.31, 0.3, 0.13]);
  p.box('#f3dcb0', [0, 2.86, -0.3], [3.8, 0.22, 0.5]).cone('#e2506b', [0, 3.35, -0.45], 1.3, 0.85);
  p.star(GOLD, [0, 3, 0.05], 0.34).ball(GOLD, [0, 3.84, -0.45], 0.13);
  const fox = move('bob', 2.6, 0.07);
  fox.cone('#5b83d6', [-0.42, 0.86, 0.53], 0.36, 0.95).ball('#f08a3c', [-0.42, 1.48, 0.56], 0.35);
  fox.ball(CREAM, [-0.42, 1.38, 0.82], [0.2, 0.15, 0.14]).ball(INK, [-0.42, 1.44, 0.96], 0.05);
  for (const dx of [-0.2, 0.2])
    fox.cone('#f08a3c', [-0.42 + dx, 1.84, 0.52], 0.12, 0.28, [0, 0, -dx]);
  eye(fox, -0.55, 1.56, 0.64, 0.08);
  eye(fox, -0.29, 1.56, 0.64, 0.08);
  const frog = move('bob', 3.1, 0.06);
  frog
    .cone('#ffcf5c', [0.5, 0.82, 0.58], 0.36, 0.85)
    .ball('#7cc45a', [0.5, 1.36, 0.6], [0.38, 0.31, 0.33]);
  frog.ball('#d9efb0', [0.5, 1.24, 0.84], [0.24, 0.13, 0.12]);
  eye(frog, 0.34, 1.62, 0.56, 0.12);
  eye(frog, 0.66, 1.62, 0.56, 0.12);
  for (const puppet of [fox, frog]) {
    puppet.group.scale.setScalar(1.18);
    puppet.group.position.set(0, -0.08, 0);
  }
  for (let light = 0; light < 5; light++) p.ball('#fff0a0', [-1.4 + light * 0.7, 0.55, 0.98], 0.1);
  // Two guests have come early.
  for (const [x, fur, belly, ears] of [
    [-1.55, '#a9a4b8', '#e9e4f2', 'round'],
    [1.55, '#fff6ea', '#ffe1ea', 'long'],
  ] as const) {
    p.box('#c98a4b', [x, 0.3, 1.5], [1.5, 0.12, 0.5]);
    for (const leg of [-0.6, 0.6]) p.box(DARK_WOOD, [x + leg, 0.14, 1.5], [0.12, 0.28, 0.4]);
    animal(p, x + 0.2, 0.36, 1.45, 0.55, { coat: fur, belly, ears, nose: '#5b4a5e' });
  }
  for (const x of [-3.05, 3.05]) p.rod(CREAM, [x, 0, -0.4], [x, 2.6, -0.4], 0.07);
  const lights = ['#ffcf5c', '#ff8fa3', '#8fd0f5'];
  bunting(p, [-3.05, 2.6, -0.4], [-1.85, 3, 0.2], 4, lights);
  bunting(p, [1.85, 3, 0.2], [3.05, 2.6, -0.4], 4, lights);
  put('mask', -2.75, 0.55, 1.2);
  put('mask', 2.75, 0.55, 1.2);
};

const post: Scene = (p, move, put) => {
  // Lanes between gardens, and the red post office with its landing pad.
  p.patch('#92d168', [0, 0.05, 0.4], 3.5, 2.2);
  for (const x of [-1.35, 1.35]) p.box('#f4e2b4', [x, 0.055, 0.5], [0.24, 0.02, 3.9]);
  p.box('#f4e2b4', [0, 0.06, 0.62], [6.6, 0.02, 0.24]);
  p.box('#fff4dc', [0, 0.55, -0.75], [2.1, 1.1, 1.2]);
  p.box('#d3283a', [0, 0.1, -0.75], [2.2, 0.2, 1.3]);
  for (const side of [-1, 1])
    p.box('#d3283a', [side * 0.62, 1.5, -0.75], [1.62, 0.16, 1.7], [0, 0, -side * 0.66]);
  p.rod('#951a28', [0, 2.02, -1.6], [0, 2.02, 0.1], 0.1);
  p.box('#fff4dc', [0, 1.3, -0.17], [1.1, 0.5, 0.06]);
  p.dome('#951a28', [-0.6, 0.1, -0.13], [0.27, 0.72, 0.06]);
  p.box('#7a4b2a', [0.45, 0.68, -0.13], [0.86, 0.52, 0.08]).box(
    '#ffe9a0',
    [0.45, 0.68, -0.08],
    [0.74, 0.4, 0.05],
  );
  p.box('#c98a4b', [0.45, 0.42, 0], [1, 0.08, 0.3]);
  // A great envelope is its sign.
  p.box('#ffffff', [0, 1.52, 0.02], [0.92, 0.6, 0.1]);
  p.cone('#e4d9c3', [0, 1.62, 0.07], 0.42, 0.36, [Math.PI, 0, 0]).ball(
    '#d3283a',
    [0, 1.48, 0.12],
    0.1,
  );
  // Houses of the neighbours: a blue tent of a house, a tower, a mushroom.
  p.box('#fbe6cf', [-2.45, 0.42, -1.1], [0.8, 0.84, 0.8]);
  for (const side of [-1, 1])
    p.box('#3f7fd0', [-2.45 + side * 0.32, 1.12, -1.1], [1.3, 0.13, 1.1], [0, 0, -side * 1.05]);
  p.ball('#ffe9a0', [-2.45, 0.92, -0.66], [0.13, 0.13, 0.05]);
  p.can('#e9def7', [2.35, 0.75, -1.25], 0.46, 1.5).cone('#8a5fc4', [2.35, 2.1, -1.25], 0.72, 1.3);
  for (const x of [2.17, 2.53]) p.ball('#ffe9a0', [x, 1.12, -0.82], [0.12, 0.13, 0.06]);
  p.can('#fff3e2', [-2.55, 0.32, 1.35], 0.32, 0.64).dome(
    '#f08a2c',
    [-2.55, 0.55, 1.35],
    [0.66, 0.56, 0.62],
  );
  for (const [x, y, z] of [
    [-2.55, 0.98, 1.72],
    [-2.9, 0.82, 1.72],
    [-2.18, 0.84, 1.7],
  ] as const)
    p.ball('#ffffff', [x, y, z], [0.12, 0.12, 0.06]);
  // The pad, and the dragon about to land on it with a letter.
  p.can('#fdf3dc', [1.05, 0.08, 1.25], 0.86, 0.12).can('#d3283a', [1.05, 0.11, 1.25], 0.72, 0.12);
  p.can('#fdf3dc', [1.05, 0.14, 1.25], 0.5, 0.1);
  const flyer = move('bob', 1.7, 0.16);
  dragon(flyer, 1.05, 0.75, 1.15, 0.84, '#2cc0b3', '#ffb23e');
  flyer
    .can('#2b4aa0', [1.05, 2.18, 1.2], 0.3, 0.2)
    .ball('#2b4aa0', [1.05, 2.3, 1.2], [0.36, 0.1, 0.34]);
  flyer.ball(GOLD, [1.05, 2.2, 1.5], 0.07).box('#ffffff', [1.05, 1.02, 1.72], [0.66, 0.42, 0.07]);
  flyer.ball('#d3283a', [1.05, 1, 1.78], 0.08);
  // A letter sails in by itself.
  const mail = move('sway', 2.1, 0.12);
  mail.box('#ffe27a', [-1.5, 2.65, 0.3], [0.6, 0.4, 0.06], [-0.2, 0.3, 0.25]);
  mail.ball('#d3283a', [-1.5, 2.65, 0.36], 0.07);
  flag(p, -0.85, 1.95, -0.75, GOLD);
  put('mailbox', -0.5, 1.2, 1.05);
  put('flowers', 2.75, 0.35, 1);
  put('flowers', -1.75, -0.2, 0.9);
};

const express: Scene = (p, move, put) => {
  // One railway loop: out of the tunnel, over the bridge, past the station, and round again.
  const line = 2.32;
  const at = (turn: number, r = line, y = 0): [number, number, number] => [
    Math.sin(turn) * r,
    y,
    Math.cos(turn) * r,
  ];
  p.patch('#c3de78', [0, 0.05, 0], 3.4, 2.75);
  // The brook comes from the pond inside the loop and leaves under the bridge.
  const brook = [
    [0.75, 1.05],
    [1.15, 1.7],
    [1.5, 2.35],
    [1.95, 2.95],
  ] as const;
  p.patch('#4fb8d8', [0.62, 0.062, 0.92], 0.62, 0.36).band('#4fb8d8', brook, 0.62, 0.064);
  p.band('#a9e6f2', brook, 0.2, 0.068);
  p.band('#cbb08c', loop(line, line, 0, 20), 0.86, 0.075, true);
  for (const r of [line - 0.17, line + 0.17])
    p.band('#5f5350', loop(r, r, 0, 20), 0.07, 0.15, true);
  for (let tie = 0; tie < 32; tie++) {
    const turn = (tie / 32) * Math.PI * 2;
    p.box('#7d4f2b', at(turn, line, 0.1), [0.13, 0.06, 0.66], [0, turn, 0]);
  }
  // A stone bridge with low walls where the brook runs below.
  for (const side of [-1, 1])
    for (let stone = 0; stone < 5; stone++) {
      const turn = 0.34 + stone * 0.11;
      p.box('#d8cbb8', at(turn, line + side * 0.5, 0.2), [0.29, 0.34, 0.16], [0, turn, 0]);
      p.box('#b9a78e', at(turn, line + side * 0.5, 0.39), [0.3, 0.07, 0.22], [0, turn, 0]);
    }
  p.dome('#2f6f8a', at(0.56, line + 0.57, 0.02), [0.3, 0.26, 0.05], [0, 0.56, 0]);
  // The mountain with the tunnel through it.
  for (const [x, z, rx, h, rz, c] of [
    [0, -2.2, 1.42, 2.35, 0.92, '#a98d72'],
    [-0.8, -2.25, 0.95, 1.7, 0.8, '#b99c80'],
    [0.85, -2.25, 0.9, 1.55, 0.8, '#b99c80'],
  ] as const)
    p.dome(c, [x, 0, z], [rx, h, rz]);
  p.dome('#8fc256', [0, 1.62, -2.18], [0.94, 0.82, 0.68]).dome(
    '#a4d267',
    [-0.72, 1.12, -2.12],
    [0.62, 0.66, 0.56],
  );
  for (const side of [-1, 1]) {
    const turn = Math.PI - side * 0.64;
    const mouth = at(turn, line, 0.02);
    p.dome('#d8cbb8', mouth, [0.66, 1.16, 0.2], [0, turn + Math.PI / 2, 0]);
    p.dome('#2b2438', mouth, [0.5, 1, 0.24], [0, turn + Math.PI / 2, 0]);
  }
  // The station in the middle, with its clock.
  p.box('#e6d8c3', [-0.35, 0.12, 0.05], [2.5, 0.16, 1.35]);
  p.box('#fff0d2', [-0.4, 0.72, -0.2], [1.75, 1.1, 0.8]);
  for (const side of [-1, 1])
    p.box('#c8653a', [-0.4, 1.5, -0.2 + side * 0.3], [2.05, 0.12, 0.82], [side * 0.72, 0, 0]);
  p.box('#fff0d2', [-0.4, 1.5, 0.16], [0.66, 0.66, 0.2]).cone(
    '#c8653a',
    [-0.4, 2.02, 0.12],
    0.52,
    0.46,
  );
  p.can(GOLD, [-0.4, 1.5, 0.28], 0.27, 0.06, [Math.PI / 2, 0, 0]).can(
    '#ffffff',
    [-0.4, 1.5, 0.31],
    0.21,
    0.05,
    [Math.PI / 2, 0, 0],
  );
  p.rod(INK, [-0.4, 1.5, 0.35], [-0.4, 1.66, 0.35], 0.03).rod(
    INK,
    [-0.4, 1.5, 0.35],
    [-0.29, 1.44, 0.35],
    0.03,
  );
  p.dome('#7d4f2b', [-0.4, 0.2, 0.2], [0.2, 0.62, 0.05]);
  for (const x of [-0.98, 0.18])
    p.box('#8fd0ee', [x, 0.8, 0.21], [0.36, 0.44, 0.04]).box(
      '#ff7f9f',
      [x, 0.53, 0.26],
      [0.46, 0.1, 0.12],
    );
  animal(move('bob', 2.4, 0.05), 0.5, 0.2, 0.45, 0.4, {
    coat: '#9a6238',
    belly: '#f0d2ae',
    ears: 'round',
  });
  // The little train rides round and round, through the mountain and over the bridge.
  const train = move('spin', 0.42, 1);
  const wheel = (turn: number, r: number) => {
    for (const side of [-0.24, 0.24])
      train.can('#3b2b28', at(turn, line + side, 0.15 + r), r, 0.07, [Math.PI / 2, turn, 0]);
  };
  const nose = 0.62;
  train.box('#8a2219', at(nose - 0.02, line, 0.36), [0.98, 0.12, 0.5], [0, nose - 0.02, 0]);
  train.can('#2f7f6a', at(nose + 0.08, line, 0.66), 0.25, 0.68, [0, nose, Math.PI / 2]);
  train.can(GOLD, at(nose + 0.23, line, 0.66), 0.255, 0.07, [0, nose, Math.PI / 2]);
  train.rod('#c8372d', at(nose + 0.15, line, 0.88), at(nose + 0.15, line, 1.3), 0.08, 0.13);
  train.dome(GOLD, at(nose + 0.02, line, 0.86), 0.12);
  train.box('#c8372d', at(nose - 0.16, line, 0.78), [0.42, 0.74, 0.52], [0, nose - 0.16, 0]);
  train.box('#cdeefd', at(nose - 0.16, line, 0.94), [0.24, 0.26, 0.55], [0, nose - 0.16, 0]);
  train.box('#3b2b28', at(nose - 0.16, line, 1.18), [0.54, 0.09, 0.64], [0, nose - 0.16, 0]);
  for (const turn of [nose + 0.16, nose, nose - 0.17]) wheel(turn, 0.15);
  ['#2f6fc4', '#ffb52e', '#2f8f5b'].forEach((color, car) => {
    const turn = nose - 0.5 - car * 0.31;
    train.box(color, at(turn, line, 0.5), [0.6, 0.36, 0.5], [0, turn, 0]);
    train.box('#fff3dc', at(turn, line, 0.69), [0.64, 0.05, 0.54], [0, turn, 0]);
    train.box(color, at(turn, line, 1.1), [0.66, 0.08, 0.58], [0, turn, 0]);
    for (const end of [-0.115, 0.115])
      for (const side of [-0.22, 0.22])
        train.rod(
          '#fff3dc',
          at(turn + end, line + side, 0.68),
          at(turn + end, line + side, 1.08),
          0.03,
        );
    train.ball(['#f08a3c', '#fbf6ee', '#9a77c9'][car]!, at(turn, line, 0.84), 0.17);
    for (const end of [-0.08, 0.08]) wheel(turn + end, 0.11);
  });
  for (const [turn, y, r] of [
    [nose + 0.12, 1.5, 0.13],
    [nose, 1.76, 0.18],
    [nose - 0.16, 2.02, 0.23],
  ] as const)
    train.ball('#ffffff', at(turn, line, y), r);
  put('signal', 3.05, 0.35, 1.05);
  put('waterTower', -2.95, -0.55, 0.9);
};

const book: Scene = (p, move, put) => {
  // The island is a page of squared paper, with crayons, blocks and the open book.
  for (let line = 0; line < 9; line++)
    p.box('#a9cdf0', [-3.2 + line * 0.8, 0.045, 0.3], [0.05, 0.02, 4.6]);
  for (let line = 0; line < 6; line++)
    p.box('#a9cdf0', [0, 0.045, -1.7 + line * 0.8], [7, 0.02, 0.05]);
  p.box('#f58aa8', [-2.62, 0.05, 0.3], [0.06, 0.02, 4.4]);
  for (const side of [-1, 1]) {
    p.box('#4a62c4', [side * 1.12, 1.1, -0.35], [2.3, 0.13, 2.05], [0.72, 0, side * 0.14]);
    p.box('#fffaf0', [side * 1.08, 1.23, -0.3], [2.08, 0.22, 1.84], [0.72, 0, side * 0.14]);
  }
  // A sum on the left page, a picture on the right one.
  for (let dot = 0; dot < 5; dot++)
    p.ball(dot < 3 ? '#f0483e' : '#3f8df0', [-1.62 + dot * 0.3, 1.72 - dot * 0.04, -0.6], 0.13);
  for (let line = 0; line < 2; line++)
    p.box(
      ['#f0699b', '#ffc73d'][line]!,
      [-1.05, 1.27 - line * 0.32, -0.02 + line * 0.34],
      [1.3, 0.05, 0.13],
      [0.72, 0, -0.14],
    );
  p.gem('#8fd46b', [1.1, 1.45, -0.2], [0.42, 0.42, 0.1], [-0.8, 0, 0]);
  p.gem('#6fc8ff', [1.55, 1.12, 0.12], [0.3, 0.3, 0.1], [-0.8, 0, 0]).ball(
    '#ffc73d',
    [0.68, 1.12, 0.12],
    [0.22, 0.2, 0.12],
  );
  const pencil = move('sway', 1.4, 0.08);
  pencil
    .can('#ffc73d', [0.25, 2.65, 0.1], 0.17, 1.7, [0, 0, -0.5])
    .can('#ff8fb0', [0.72, 3.5, 0.1], 0.18, 0.26, [0, 0, -0.5]);
  pencil
    .cone('#f3d9a8', [-0.25, 1.74, 0.1], 0.17, 0.36, [0, 0, Math.PI - 0.5])
    .ball(INK, [-0.33, 1.6, 0.1], 0.06);
  flag(p, 2.9, 0, 0.95, '#f0483e');
  put('apple', 1.75, 1.15, 1.7);
  put('blocks', -1.35, 1.2, 1.25);
  put('crayon', -2.75, -1.2, 1.45);
  put('crayon', -1.95, -1.85, 1.3);
  put('crayon', 2.05, -1.8, 1.35);
  put('crayon', 2.85, -1.05, 1.4);
};

export const VILLAGE_LANDS: Readonly<Record<string, Scene>> = {
  gondola,
  'clock-tower': clockTower,
  'gem-mine': gemMine,
  market,
  bakery,
  'glass-workshop': glass,
  'pattern-weaver': weaver,
  'story-theatre': theatre,
  'dragon-post': post,
  'riddle-express': express,
  book,
};
