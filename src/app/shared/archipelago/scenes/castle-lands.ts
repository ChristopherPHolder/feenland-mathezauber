import { animal, dragon, eye, fairy, flag, GOLD, INK } from '../figures';
import type { Parts } from '../parts';
import { CREAM, DARK_WOOD, loop, PINK, RAINBOW, type Scene, WOOD } from './scene';

/** A round, cheeky monster with horns, as they come to the castle. */
function monster(p: Parts, x: number, z: number, s: number, fur: string, horn: string) {
  p.ball(fur, [x, 0.5 * s, z], [0.52 * s, 0.5 * s, 0.46 * s]);
  for (const side of [-1, 1]) {
    p.cone(horn, [x + side * 0.28 * s, 1.05 * s, z], 0.1 * s, 0.32 * s, [0, 0, -side * 0.4]);
    eye(p, x + side * 0.18 * s, 0.68 * s, z + 0.38 * s, 0.14 * s);
    p.ball(fur, [x + side * 0.3 * s, 0.08 * s, z + 0.2 * s], [0.18 * s, 0.11 * s, 0.22 * s]);
    p.ball(fur, [x + side * 0.56 * s, 0.5 * s, z + 0.1 * s], [0.13 * s, 0.26 * s, 0.13 * s]);
  }
  p.ball(INK, [x, 0.38 * s, z + 0.43 * s], [0.2 * s, 0.07 * s, 0.05 * s]);
  for (const side of [-1, 1])
    p.cone('#ffffff', [x + side * 0.1 * s, 0.37 * s, z + 0.48 * s], 0.035 * s, 0.1 * s, [
      Math.PI,
      0,
      0,
    ]);
}

const castle: Scene = (p, move, put) => {
  // A moat all round, a drawbridge, and monsters on the far bank.
  p.band('#e9d9ae', loop(3.05, 2.05, 0.1), 0.98, 0.045, true);
  p.band('#49b6e6', loop(3.05, 2.05, 0.1), 0.72, 0.06, true);
  p.band('#9fe2f7', loop(3.05, 2.05, 0.1), 0.2, 0.072, true);
  for (let plank = 0; plank < 6; plank++)
    p.box(plank % 2 ? WOOD : '#b97d47', [0, 0.12, 1.45 + plank * 0.24], [0.95, 0.09, 0.21]);
  p.box(CREAM, [0, 0.95, 0], [2.6, 1.9, 1.3]);
  p.box('#f6e0bd', [0, 1.95, 0], [2.7, 0.16, 1.4]);
  for (let notch = 0; notch < 5; notch++)
    p.box(CREAM, [-1.08 + notch * 0.54, 2.13, 0.6], [0.3, 0.26, 0.2]);
  p.can('#ffe8c8', [0, 2.3, -0.2], 0.68, 2.1).cone(PINK, [0, 4, -0.2], 0.95, 1.45);
  flag(p, 0, 4.6, -0.2, GOLD);
  for (const x of [-1.5, 1.5]) {
    p.can('#ffeed6', [x, 1.35, 0.4], 0.55, 2.7).cone('#d9508a', [x, 3.25, 0.4], 0.78, 1.2);
    p.ball('#7fc4f2', [x, 1.8, 0.92], [0.15, 0.24, 0.08]);
    flag(p, x, 3.75, 0.4, x < 0 ? '#7fc4f2' : '#8fd46b');
  }
  p.dome('#8c5a34', [0, 0, 0.62], [0.46, 1.05, 0.12]);
  p.ball('#7fc4f2', [0, 2.6, 0.45], [0.16, 0.24, 0.08]);
  p.ball(GOLD, [0.2, 0.45, 0.75], 0.05);
  monster(move('bob', 2.6, 0.14), 3.05, 1.45, 1.05, '#e8463f', '#ffd98a');
  monster(move('bob', 2.1, 0.12), 3.35, -0.75, 0.8, '#4a8ee8', '#e4f2ff');
  monster(move('bob', 2.3, 0.12), -3.3, -0.65, 0.85, '#8d62d9', '#ffd98a');
  put('pine', -2.2, -2.1, 1.1);
  put('pine', 2.2, -2.15, 1.05);
};

const walls: Scene = (p, move, put) => {
  // The building site between two watchtowers; the troll waits behind the wall.
  p.patch('#e8d49a', [0, 0.045, 0.6], 3.3, 1.75);
  p.patch('#f3e4b8', [0, 0.056, 0.7], 2.5, 1.2);
  for (const x of [-2.75, 2.75]) {
    p.can('#d9cfbd', [x, 1.05, -0.55], 0.62, 2.1).can('#ece3d2', [x, 2.12, -0.55], 0.72, 0.16);
    p.cone('#e0598f', [x, 2.85, -0.55], 0.82, 1.3).ball(GOLD, [x, 3.55, -0.55], 0.1);
    p.ball(INK, [x, 1.4, 0.05], [0.11, 0.2, 0.05]);
  }
  const tints = ['#f2795c', '#f59b5e', '#f9c265', '#e8669a', '#f2795c', '#7fc4f2'];
  let brick = 0;
  for (let row = 0; row < 3; row++)
    for (let index = 0; index < 3 - row; index++) {
      const x = (index - (2 - row) / 2) * 1.2;
      const y = 0.45 + row * 0.8;
      p.box(tints[brick++]!, [x, y, 0.35], [1.14, 0.74, 0.8]);
      p.box('#fff5e6', [x, y, 0.77], [0.78, 0.44, 0.04]);
    }
  const troll = move('bob', 1.5, 0.16);
  troll.ball('#8a6a4c', [1.15, 2.1, -0.75], [0.72, 0.68, 0.58]);
  troll.ball('#a98662', [1.15, 1.92, -0.32], [0.4, 0.26, 0.26]);
  troll.ball('#c49a72', [1.15, 2.1, -0.1], [0.16, 0.13, 0.14]);
  for (const side of [-1, 1]) {
    eye(troll, 1.15 + side * 0.24, 2.36, -0.26, 0.14);
    troll.ball('#8a6a4c', [1.15 + side * 0.74, 2.2, -0.75], [0.26, 0.17, 0.1]);
    troll.ball('#6b4f36', [1.15 + side * 0.3, 2.68, -0.75], [0.3, 0.22, 0.35]);
  }
  fairy(move('bob', 2.4, 0.2), -1.35, 1.75, 0.3, 0.85, '#ffb35c', '#8a4a2a');
  put('bricks', -2.05, 1.25, 1.1);
  put('bricks', 2.15, 1.05, 1.2);
  put('roadCone', 2.95, 1.35);
};

/** A pony in a gallop to the right. */
function pony(p: Parts, x: number, z: number, s: number, coat: string, horn: boolean) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * s,
    dy * s,
    z + dz * s,
  ];
  p.ball(coat, at(-0.1, 1.05, 0), [0.85 * s, 0.46 * s, 0.42 * s]);
  for (const [dx, dz, kick] of [
    [-0.7, 0.2, -0.3],
    [-0.6, -0.2, -0.1],
    [0.45, 0.2, 0.35],
    [0.5, -0.2, 0.15],
  ] as const)
    p.rod(coat, at(dx, 0.95, dz), at(dx + kick, 0.12, dz), 0.13 * s, 0.09 * s).ball(
      '#c9a7f0',
      at(dx + kick, 0.1, dz),
      0.12 * s,
    );
  p.rod(coat, at(0.5, 1.2, 0), at(0.98, 1.85, 0), 0.3 * s, 0.2 * s);
  p.ball(coat, at(1.08, 1.96, 0), [0.35 * s, 0.28 * s, 0.25 * s]);
  p.ball('#ffe3ef', at(1.36, 1.84, 0), [0.21 * s, 0.17 * s, 0.18 * s]);
  if (horn) p.cone(GOLD, at(1.24, 2.45, 0), 0.09 * s, 0.6 * s, [0, 0, -0.35]);
  for (const dz of [-0.14, 0.14]) p.cone(coat, at(0.92, 2.28, dz), 0.09 * s, 0.25 * s);
  p.ball(INK, at(1.2, 2, 0.23), 0.06 * s);
  RAINBOW.forEach((c, curl) => {
    const hair = horn ? c : ['#d7b6ff', '#f3e6ff'][curl % 2]!;
    p.ball(hair, at(0.82 - curl * 0.13, 2.15 - curl * 0.2, 0), [0.18 * s, 0.17 * s, 0.22 * s]);
    p.ball(hair, at(-0.95 - curl * 0.09, 1.22 - curl * 0.1, 0), [0.17 * s, 0.14 * s, 0.13 * s]);
  });
}

const race: Scene = (p, move, put) => {
  // The rainbow track goes all round the island, on clouds.
  RAINBOW.forEach((c, lane) =>
    p.band(c, loop(3.55 - lane * 0.19, 2.45 - lane * 0.19, 0.1, 16), 0.2, 0.06, true),
  );
  RAINBOW.forEach((c, band) => p.ring(c, [0, -0.1, -1.6], 2.5 - band * 0.2, 0.12, undefined, 0.5));
  for (const x of [-2, 2]) p.ball('#ffffff', [x, 0.25, -1.45], [0.75, 0.42, 0.45]);
  // The chequered finish line and its posts.
  for (let x = 0; x < 6; x++)
    for (let z = 0; z < 2; z++)
      p.box(
        (x + z) % 2 ? '#ffffff' : INK,
        [1.95 + x * 0.21, 0.08, 0.15 + z * 0.21],
        [0.21, 0.03, 0.21],
      );
  for (const x of [1.75, 3.35]) p.rod('#fff1d8', [x, 0, 0], [x, 1.7, 0], 0.07);
  for (let x = 0; x < 8; x++)
    for (let y = 0; y < 2; y++)
      p.box((x + y) % 2 ? '#ffffff' : INK, [1.86 + x * 0.2, 1.42 + y * 0.18, 0], [0.2, 0.18, 0.05]);
  pony(move('bob', 6, 0.16), -0.35, 1.25, 1, '#ffffff', true);
  pony(move('bob', 5.2, 0.13), -1.75, -0.35, 0.66, '#cbb3f2', false);
  put('blossom', 0.4, -0.55, 0.75);
  put('tulip', 1.2, -0.2);
};

const treasureLock: Scene = (p, move, put) => {
  // A crystal cave: the golden dial on the floor, the chest in its middle, Pip on a hop.
  p.patch('#4b3a69', [0, 0.05, 0.35], 2.95, 2.15);
  p.band('#8f6ad0', loop(2.5, 1.75, 0.35, 16), 0.42, 0.065, true);
  p.band(GOLD, loop(2.78, 1.98, 0.35, 16), 0.13, 0.075, true);
  p.band(GOLD, loop(2.22, 1.52, 0.35, 16), 0.1, 0.075, true);
  for (let tick = 0; tick < 16; tick++) {
    const a = (tick / 16) * Math.PI * 2;
    p.can(
      tick % 4 ? '#d9c6ff' : GOLD,
      [Math.cos(a) * 2.5, 0.1, 0.35 + Math.sin(a) * 1.75],
      0.13,
      0.08,
    );
  }
  for (const [x, z, r, h, c] of [
    [-2.7, -1.35, 0.85, 1.9, '#4d3d68'],
    [-1.55, -2.05, 0.95, 2.7, '#5b4a78'],
    [-0.2, -2.3, 1, 3.1, '#4d3d68'],
    [1.2, -2.15, 0.95, 2.8, '#65538a'],
    [2.55, -1.45, 0.9, 2.1, '#5b4a78'],
  ] as const)
    p.gem(c, [x, h * 0.38, z], [r, h * 0.72, r * 0.7], [0, x, 0.06 * x]);
  p.box('#9c6234', [0, 0.5, 0.2], [1.75, 0.95, 1.05]);
  for (const x of [-0.72, 0, 0.72]) p.box(GOLD, [x, 0.51, 0.2], [0.15, 1, 1.12]);
  p.can('#b06f3c', [0, 1.42, -0.3], 0.52, 1.75, [0, 0, Math.PI / 2]);
  for (const x of [-0.72, 0, 0.72]) p.can(GOLD, [x, 1.42, -0.3], 0.55, 0.15, [0, 0, Math.PI / 2]);
  for (let coin = 0; coin < 16; coin++) {
    const a = coin * 2.4;
    const r = 0.7 * Math.sqrt(coin / 16);
    p.ball(
      coin % 4 ? GOLD : ['#ff6f91', '#67d5f5', '#8fe07c'][coin % 3]!,
      [Math.cos(a) * r, 1.12 - r * 0.16, 0.2 + Math.sin(a) * r * 0.55],
      [0.16, 0.11, 0.16],
    );
  }
  p.box('#ffd95e', [0, 0.62, 0.78], [0.5, 0.46, 0.12]).ball(INK, [0, 0.62, 0.85], 0.08);
  const pip = move('bob', 2.2, 0.35);
  pip.ball('#ffef8a', [1.9, 1.05, 1.15], [0.3, 0.32, 0.36]).ball('#4a3a5c', [1.9, 1.4, 1.2], 0.24);
  for (const side of [-1, 1]) {
    pip.ball('#e8f7ff', [1.9 + side * 0.36, 1.35, 1], [0.32, 0.14, 0.05], [0, 0, side * 0.5]);
    eye(pip, 1.9 + side * 0.1, 1.45, 1.38, 0.08);
  }
  put('gems', -3.1, 0.2, 1.15);
  put('gems', 3.2, -0.2, 1.2);
  put('coins', -1.55, 1.05, 1.2);
};

const duel: Scene = (p, move, put) => {
  // A sandy ring in the wood: Ember the dragon against the Pebble Pixie.
  p.patch('#e6c48c', [0, 0.05, 0.35], 3.2, 2.1);
  p.patch('#fbe4b8', [0, 0.065, 0.4], 2.75, 1.72);
  p.band('#ff9d5c', loop(3.0, 1.92, 0.38, 16), 0.12, 0.078, true);
  dragon(move('bob', 2.6, 0.1), -1.35, 0.06, 0.35, 1.28, '#f0632f', '#ffd9a0');
  const pixie = move('bob', 2.1, 0.09);
  pixie.ball('#a59d8f', [1.45, 0.95, 0.3], [0.86, 0.92, 0.74]);
  pixie
    .ball('#8f8779', [1.45, 1.86, 0.28], [0.6, 0.2, 0.5])
    .ball('#6fa84f', [1.45, 1.98, 0.28], [0.48, 0.16, 0.42]);
  pixie.ball(INK, [1.45, 0.62, 0.98], [0.22, 0.09, 0.06]);
  for (const side of [-1, 1]) {
    eye(pixie, 1.45 + side * 0.28, 1.22, 0.9, 0.2);
    pixie.rod('#5a5348', [1.45 + side * 0.12, 1.42, 1.1], [1.45 + side * 0.45, 1.55, 1], 0.05);
    pixie.ball('#a59d8f', [1.45 + side * 0.92, 0.85, 0.4], [0.22, 0.32, 0.24]);
    pixie.ball('#8f8779', [1.45 + side * 0.4, 0.12, 0.55], [0.28, 0.16, 0.34]);
  }
  const bolt = move('pulse', 5, 0.3);
  bolt
    .rod('#ffe14d', [0.28, 2.75, 0.1], [-0.12, 2.05, 0.1], 0.13, 0.12)
    .rod('#ffe14d', [-0.12, 2.05, 0.1], [0.32, 2, 0.1], 0.12, 0.12)
    .cone('#ffe14d', [0.08, 1.62, 0.1], 0.14, 0.9, [Math.PI, 0, -0.35]);
  for (const [x, z, c] of [
    [-2.4, -1.5, '#ff6f91'],
    [2.4, -1.5, '#5cc8f2'],
  ] as const) {
    p.rod('#8a5a33', [x, 0, z], [x, 2.2, z], 0.08);
    p.box(c, [x + 0.42, 1.75, z], [0.8, 0.75, 0.05]);
    p.star('#fff6cf', [x + 0.42, 1.75, z + 0.06], 0.2);
  }
  put('roundTree', -1.3, -2.15, 1.15);
  put('roundTree', 0.15, -2.35, 1.3);
  put('roundTree', 1.45, -2.2, 1.1);
};

const dragons: Scene = (p, move, put) => {
  // The hatchery: one big spotted egg in its nest, and the little ones who are out already.
  p.patch('#c9ef9d', [0, 0.05, 0.2], 2.7, 1.9);
  for (let twig = 0; twig < 20; twig++) {
    const a = (twig / 20) * Math.PI * 2;
    const b = a + 0.75;
    const y = 0.16 + (twig % 3) * 0.16;
    p.rod(
      ['#d98f4a', '#e8a75f', '#c47a3a'][twig % 3]!,
      [Math.cos(a) * 1.35, y, -0.35 + Math.sin(a) * 1],
      [Math.cos(b) * 1.35, y + 0.1, -0.35 + Math.sin(b) * 1],
      0.13,
      0.13,
    );
  }
  p.can('#f0c98a', [0, 0.2, -0.35], 1.1, 0.26);
  const egg = move('sway', 2, 0.06);
  egg.ball('#dff2b8', [0, 1.55, -0.35], [0.98, 1.32, 0.95]);
  for (const [dx, dy, r] of [
    [-0.42, 0.55, 0.2],
    [0.35, 0.1, 0.24],
    [-0.3, -0.35, 0.19],
    [0.15, 0.85, 0.15],
    [0.6, 0.55, 0.13],
    [0.1, -0.7, 0.14],
  ] as const)
    egg.ball(
      '#7fc25a',
      [dx, 1.55 + dy, -0.35 + Math.sqrt(1 - (dx / 0.98) ** 2 - (dy / 1.32) ** 2) * 0.95],
      [r, r, 0.06],
    );
  dragon(move('bob', 3, 0.14), -2.35, 0, 0.45, 0.8, '#6ccf7a', '#e6ffd6');
  dragon(move('bob', 2.5, 0.12), 2.35, 0, 0.35, 0.85, '#ff8fb8', '#ffe4ee');
  p.dome('#ffe0b8', [1.35, 0.02, 1.45], [0.34, 0.3, 0.34], [Math.PI, 0, 0]);
  put('lilacRock', -2.2, -1.7, 1.5);
  put('lilacRock', -0.75, -2.3, 1.25);
  put('lilacRock', 1.05, -2.25, 1.35);
  put('lilacRock', 2.45, -1.6, 1.45);
};

const picnic: Scene = (p, move, put) => {
  for (let x = 0; x < 8; x++)
    for (let z = 0; z < 5; z++)
      p.box(
        (x + z) % 2 ? '#ffffff' : '#f0627c',
        [-1.75 + x * 0.5, 0.06, -0.55 + z * 0.5],
        [0.5, 0.07, 0.5],
      );
  // The pie, a slice already out, and the friends who share it.
  p.can('#ffffff', [0, 0.14, 0.55], 0.98, 0.07).can('#d9954c', [0, 0.27, 0.55], 0.86, 0.2);
  p.can('#ffd98a', [0, 0.38, 0.55], 0.76, 0.05);
  for (let cut = 0; cut < 3; cut++) {
    const a = (cut / 3) * Math.PI;
    p.rod(
      '#b8733a',
      [Math.cos(a) * 0.76, 0.42, 0.55 + Math.sin(a) * 0.76],
      [-Math.cos(a) * 0.76, 0.42, 0.55 - Math.sin(a) * 0.76],
      0.03,
    );
  }
  p.ball('#e8503a', [0, 0.46, 0.55], 0.12);
  animal(move('bob', 2.2, 0.06), -1.45, 0.06, 0.1, 1.05, {
    coat: '#b9bfcc',
    belly: '#f1f3f8',
    ears: 'round',
    nose: '#ff9cb8',
  });
  animal(move('bob', 1.9, 0.06), 1.45, 0.06, 0.1, 1.05, {
    coat: '#e8803c',
    belly: '#fff0dc',
    ears: 'pointed',
  });
  p.can('#c98d4d', [0.05, 0.42, -0.95], 0.5, 0.74).ring(
    '#a86f3f',
    [0.05, 0.78, -0.95],
    0.46,
    0.06,
    [0, 0, 0],
    0.5,
  );
  p.ball('#ff6f6f', [-0.15, 0.85, -0.85], 0.19).ball('#8fd46b', [0.22, 0.86, -0.85], 0.18);
  // Ants on their way to the crumbs.
  for (let ant = 0; ant < 6; ant++)
    p.ball('#5b3a34', [2.35 + ant * 0.2, 0.12, 1.45 - ant * 0.24], [0.09, 0.07, 0.08]);
  p.rod('#ffffff', [2.55, 0, -0.7], [2.6, 2.1, -0.7], 0.06);
  const shade = move('sway', 1.1, 0.03);
  ['#ff7f9f', '#ffffff', '#ff7f9f'].forEach((c, ring) =>
    shade.dome(c, [2.6, 1.65 + ring * 0.13, -0.7], [1.1 - ring * 0.34, 0.6, 1 - ring * 0.31]),
  );
  put('appleTree', -2.7, -1.25, 1.2);
  put('appleTree', -1.05, -2.1, 1.15);
  put('appleTree', 0.95, -2.2, 1.25);
};

const scales: Scene = (p, move, put) => {
  // Bramble the giant cook stands in his vegetable garden and weighs.
  for (const [x, z] of [
    [-2.75, -1.1],
    [-2.9, 0],
    [2.75, -1.1],
    [2.9, 0],
  ] as const) {
    p.ball('#8a5f3c', [x, 0.02, z], [0.85, 0.16, 0.38]);
    for (const step of [-0.45, 0.05, 0.55])
      put(x < 0 ? 'cabbage' : 'pumpkin', x + step, z, x < 0 ? 0.85 : 0.75);
  }
  const giant = move('bob', 1.2, 0.05);
  giant.ball('#4f9a58', [0, 1.35, -1.15], [1.25, 1.35, 0.85]);
  giant.ball('#fff8ea', [0, 1.05, -0.62], [0.8, 1, 0.5]);
  giant.ball('#f0bd92', [0, 3, -1.05], [0.72, 0.72, 0.66]);
  giant.ball('#e59f78', [0, 2.88, -0.42], 0.17);
  giant
    .can('#ffffff', [0, 3.62, -1.1], 0.55, 0.42)
    .ball('#ffffff', [0, 3.98, -1.1], [0.74, 0.36, 0.7]);
  for (const side of [-1, 1]) {
    eye(giant, side * 0.26, 3.08, -0.52, 0.11);
    giant.ball('#6b4426', [side * 0.24, 2.7, -0.45], [0.28, 0.11, 0.12], [0, 0, side * 0.35]);
    giant.rod('#4f9a58', [side * 1.05, 2, -1], [side * 1.55, 1.25, -0.2], 0.3, 0.24);
    giant.ball('#f0bd92', [side * 1.55, 1.15, -0.1], 0.28);
  }
  p.box('#c98d56', [0, 0.42, 0.65], [3.7, 0.16, 1.05]);
  for (const x of [-1.6, 1.6]) p.box(DARK_WOOD, [x, 0.2, 0.65], [0.22, 0.4, 0.7]);
  p.can(GOLD, [0, 0.56, 0.7], 0.42, 0.13).can('#e0a52c', [0, 1.2, 0.7], 0.11, 1.3);
  p.ball(GOLD, [0, 1.92, 0.7], 0.17);
  const beam = move('sway', 1.2, 0.05);
  beam.rod(GOLD, [-1.35, 1.8, 0.7], [1.35, 1.8, 0.7], 0.08);
  for (const x of [-1.25, 1.25]) {
    for (const dx of [-0.38, 0.38]) beam.rod('#b98f2c', [x, 1.78, 0.7], [x + dx, 1.08, 0.7], 0.025);
    beam.dome('#ffd95e', [x, 1.08, 0.7], [0.52, 0.24, 0.48], [Math.PI, 0, 0]);
  }
  beam
    .ball('#ff9d3d', [-1.25, 1.28, 0.75], [0.34, 0.28, 0.3])
    .rod('#4a8a3c', [-1.25, 1.5, 0.75], [-1.2, 1.68, 0.75], 0.05);
  beam.ball('#4fae58', [1.25, 1.27, 0.75], [0.36, 0.27, 0.28]);
};

const meadow: Scene = (p, move, put) => {
  p.band(
    '#f3dfa8',
    [
      [-3.7, 1.15],
      [-1.6, 1.45],
      [0.4, 0.95],
      [2.2, 1.5],
      [3.8, 1.05],
    ],
    0.75,
    0.05,
  );
  // Fern's board with the bars of the count so far.
  for (const x of [-2.35, 0.35]) p.rod(DARK_WOOD, [x, 0, -0.8], [x, 2.7, -0.8], 0.11, 0.11);
  p.box(WOOD, [-1, 1.85, -0.8], [3.05, 1.95, 0.14]).box(
    '#fff9ea',
    [-1, 1.85, -0.7],
    [2.75, 1.68, 0.06],
  );
  [0.55, 1.15, 0.8, 0.35].forEach((h, bar) => {
    const x = -1.95 + bar * 0.64;
    p.box(
      ['#ff7fa8', '#ffc73d', '#66b8ec', '#8fd46b'][bar]!,
      [x, 1.12 + h / 2, -0.64],
      [0.42, h, 0.08],
    );
  });
  p.rod('#5b6b8c', [-2.25, 1.1, -0.62], [0.25, 1.1, -0.62], 0.03);
  const fern = move('bob', 1.6, 0.05);
  fern.cone('#6fa84f', [1.35, 0.6, -0.55], 0.46, 1.2).ball('#ffd9b8', [1.35, 1.42, -0.55], 0.32);
  fern
    .ball('#8a5a33', [1.35, 1.46, -0.65], [0.36, 0.34, 0.3])
    .can('#e8c06a', [1.35, 1.74, -0.72], 0.5, 0.06, [-0.6, 0, 0]);
  fern.dome('#e8c06a', [1.35, 1.74, -0.72], [0.3, 0.28, 0.3], [-0.6, 0, 0]);
  for (const side of [-1, 1]) fern.ball(INK, [1.35 + side * 0.11, 1.42, -0.25], 0.045);
  // The creatures she counts, on their way across.
  const frog = move('bob', 3, 0.32);
  frog
    .ball('#69c95a', [0.25, 0.42, 0.95], [0.5, 0.38, 0.42])
    .ball('#e4f7b0', [0.25, 0.35, 1.16], [0.34, 0.26, 0.24]);
  for (const side of [-1, 1]) {
    frog.ball('#69c95a', [0.25 + side * 0.25, 0.78, 1.02], 0.19);
    eye(frog, 0.25 + side * 0.25, 0.8, 1.1, 0.14);
    frog.ball('#5ab84e', [0.25 + side * 0.46, 0.13, 1.1], [0.2, 0.11, 0.27]);
  }
  const snail = move('ride', 0.4, 0.18);
  snail
    .ball('#f2c79a', [2.35, 0.14, 1.35], [0.55, 0.13, 0.2])
    .ball('#d9774a', [2.2, 0.48, 1.35], [0.36, 0.36, 0.22]);
  snail
    .ring('#ffe0b0', [2.2, 0.48, 1.52], 0.17, 0.05)
    .ball('#f2c79a', [2.82, 0.4, 1.35], [0.17, 0.24, 0.16]);
  for (const dz of [-0.08, 0.1])
    snail
      .rod('#f2c79a', [2.85, 0.55, 1.35 + dz], [2.95, 0.82, 1.35 + dz], 0.03)
      .ball(INK, [2.95, 0.84, 1.35 + dz], 0.05);
  for (const [x, y, z, c, speed] of [
    [2.6, 1.6, -0.4, '#ff7fb5', 3.4],
    [-2.9, 1.35, 0.5, '#ffb03d', 2.9],
  ] as const) {
    const wings = move('bob', speed, 0.4);
    wings.ball(INK, [x, y, z], [0.05, 0.2, 0.05]);
    for (const side of [-1, 1])
      wings
        .ball(c, [x + side * 0.2, y + 0.12, z], [0.2, 0.2, 0.03], [0, side * 0.5, 0])
        .ball(c, [x + side * 0.15, y - 0.12, z], [0.14, 0.13, 0.03], [0, side * 0.5, 0]);
  }
  put('oak', 2.65, -1.35, 1.15);
  put('tulip', 0.9, 0.1);
};

export const CASTLE_LANDS: Readonly<Record<string, Scene>> = {
  'friends-of-ten': castle,
  'number-walls': walls,
  'unicorn-race': race,
  'treasure-lock': treasureLock,
  'dragon-duel': duel,
  dragons,
  picnic,
  scales,
  meadow,
};
