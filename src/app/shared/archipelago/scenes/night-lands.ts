import { animal, bunting, eye, fairy, GOLD, INK } from '../figures';
import type { Parts } from '../parts';
import { CREAM, DARK_WOOD, loop, PINK, type Scene, WOOD } from './scene';

const starCatcher: Scene = (p, move, put) => {
  // Nova on the glowing number line, the moon behind her, stars on their way down.
  p.patch('#4a55b8', [0, 0.05, 0.3], 3.3, 2.1).patch('#5f6bd0', [0.3, 0.062, 0.5], 2.4, 1.4);
  const moon = move('sway', 0.9, 0.05);
  moon.crescent('#ffe99a', [0, 3, -1.55], 1.5);
  p.box('#8fdcff', [0, 1.05, 0.5], [6, 0.14, 0.5]).box('#e4f8ff', [0, 1.14, 0.5], [6, 0.05, 0.2]);
  for (let post = 0; post < 5; post++) {
    const x = -2.8 + post * 1.4;
    p.rod('#6f7be0', [x, 0, 0.5], [x, 1.35, 0.5], 0.1, 0.1);
    p.ball(post % 2 ? '#ffffff' : GOLD, [x, 1.48, 0.55], post % 2 ? 0.15 : 0.2);
  }
  fairy(move('ride', 0.9, 0.7), 0.35, 1.12, 0.5, 1.15, '#8a5fd6', '#ffb0c8');
  const falling = move('bob', 1.4, 0.5);
  falling.star('#ffd84a', [2, 2.75, 0.2], 0.55);
  for (const side of [-1, 1]) falling.ball(INK, [2 + side * 0.11, 2.8, 0.41], [0.045, 0.07, 0.04]);
  move('bob', 1.9, 0.4).star('#ffe89a', [-2.35, 2.35, 0.2], 0.38);
  move('bob', 1.2, 0.45).star('#fff2b8', [1.05, 3.7, -0.8], 0.3);
  put('starPost', 2.95, -0.7, 1.1);
  put('starPost', -2.95, -0.6);
};

const fireworks: Scene = (p, move, put) => {
  // Launching from the bank of the lake, with lights along the shore and guests in front.
  p.patch('#20307a', [0, 0.05, -0.75], 3.3, 1.35).patch('#3a55b8', [0.3, 0.062, -0.75], 2.6, 0.9);
  for (const [x, c] of [
    [-1.5, '#ff9cc4'],
    [0, '#ffe58a'],
    [1.5, '#8fe0ff'],
  ] as const)
    p.patch(c, [x, 0.075, -0.65], 0.3, 0.42);
  p.box(DARK_WOOD, [0, 0.2, 0.55], [3.1, 0.38, 0.95]);
  for (const [x, c] of [
    [-1.1, '#ff6f91'],
    [0, '#ffd23f'],
    [1.1, '#67d5f5'],
  ] as const) {
    p.can(c, [x, 0.95, 0.55], 0.32, 1.2).cone('#ffffff', [x, 1.75, 0.55], 0.41, 0.55);
    p.can('#ffffff', [x, 0.75, 0.55], 0.335, 0.14).can('#ffffff', [x, 1.15, 0.55], 0.335, 0.14);
  }
  for (const [x, y, z, r, a, b, speed] of [
    [0, 4.1, -1.4, 1.35, '#ffd23f', '#ff6f91', 2.1],
    [-2.15, 2.9, -1.3, 0.95, '#67d5f5', '#ffffff', 2.8],
    [2.2, 3.05, -1.3, 1, '#c79bff', '#ffe58a', 2.4],
  ] as const) {
    const burst = move('pulse', speed, 0.12);
    for (let ray = 0; ray < 12; ray++) {
      const angle = (ray / 12) * Math.PI * 2;
      const long = ray % 2 ? r : r * 0.7;
      const end: [number, number, number] = [
        x + Math.cos(angle) * long,
        y + Math.sin(angle) * long,
        z,
      ];
      burst.rod(
        ray % 2 ? a : b,
        [x + Math.cos(angle) * r * 0.22, y + Math.sin(angle) * r * 0.22, z],
        end,
        0.055,
      );
      burst.ball(ray % 2 ? a : b, end, 0.13);
    }
    burst.ball('#ffffff', [x, y, z], 0.14);
  }
  for (let light = 0; light < 9; light++) {
    const a = Math.PI * (1.08 + (light / 8) * 0.84);
    p.ball(
      ['#ffe58a', '#ff9cc4', '#8fe0ff'][light % 3]!,
      [Math.cos(a) * 3.5, 0.42, -0.6 + Math.sin(a) * 1.6],
      0.13,
    );
  }
  for (const [x, c] of [
    [1.15, '#f0a860'],
    [1.75, '#ffffff'],
    [2.35, '#8a5f3c'],
  ] as const)
    p.ball(c, [x, 0.3, 1.6], [0.24, 0.32, 0.22])
      .ball(c, [x, 0.72, 1.6], 0.21)
      .ball(c, [x - 0.14, 0.92, 1.6], 0.08)
      .ball(c, [x + 0.14, 0.92, 1.6], 0.08);
  put('rocket', -2.75, 0.75, 1.15);
  put('rocket', 2.7, 0.4, 1.1);
};

const garden: Scene = (p, move, put) => {
  // The stepping stones of the hundred square, some of them lit.
  for (let x = 0; x < 7; x++)
    for (let z = 0; z < 4; z++) {
      const lit = (x * 3 + z * 5) % 7 < 2;
      p.box(
        lit ? '#ffe489' : z % 2 === x % 2 ? '#6f8fa8' : '#7f9fb6',
        [-2.55 + x * 0.85, 0.1, -0.75 + z * 0.75],
        [0.74, 0.2, 0.64],
      );
    }
  p.ring('#e7ddff', [0, 1.75, -1.75], 1.5, 0.2).ball(
    '#fff6d0',
    [0, 1.75, -1.85],
    [1.36, 1.36, 0.16],
  );
  for (const [x, y, r] of [
    [-0.5, 2.15, 0.2],
    [0.45, 1.4, 0.26],
    [0.25, 2.35, 0.14],
  ] as const)
    p.ball('#f0dfa4', [x, y, -1.7], [r, r, 0.05]);
  const momo = move('bob', 2.8, 0.3);
  animal(momo, -0.05, 0.22, 0.4, 1.3, {
    coat: '#ffffff',
    belly: '#ffeef4',
    ears: 'long',
    nose: '#ff8fb0',
  });
  for (const [x, z] of [
    [-2.65, -1.55],
    [2.65, -1.55],
    [3.3, 0.35],
  ] as const)
    put('lantern', x, z, 1.35);
  const flies = move('bob', 1.7, 0.4);
  for (const [x, y, z] of [
    [-1.7, 1.2, 0.2],
    [1.6, 1.5, -0.2],
    [2.2, 0.9, 0.9],
    [-2.4, 1.6, -0.6],
  ] as const)
    flies.ball('#fff29a', [x, y, z], 0.1);
};

const potions: Scene = (p, move, put) => {
  // The witch's crooked hut, and the cauldron boiling in front of it.
  p.patch('#7a5fb8', [0, 0.05, 0.4], 2.9, 1.8);
  p.can('#8a6bb0', [-1.75, 0.85, -1.1], 0.95, 1.7).cone('#3b2f66', [-1.7, 2.45, -1.1], 1.4, 1.8);
  p.cone('#3b2f66', [-1.45, 3.5, -1.1], 0.48, 1.1, [0, 0, -0.45]).ball(
    '#8fe36a',
    [-1.2, 3.98, -1.1],
    0.14,
  );
  p.dome('#2b2147', [-1.65, 0, -0.2], [0.32, 0.95, 0.1]);
  p.ball('#ffe066', [-2.3, 1.15, -0.34], [0.19, 0.22, 0.08]).ball(
    '#ffe066',
    [-1.05, 1.25, -0.45],
    [0.16, 0.18, 0.08],
  );
  // The shelf with the numbers' bottles.
  p.box('#6b4a36', [1.9, 0.7, -1.2], [2.3, 0.12, 0.5]).box(
    '#6b4a36',
    [1.9, 1.55, -1.3],
    [2.3, 0.12, 0.5],
  );
  for (const x of [0.85, 2.95]) p.box('#55392a', [x, 1, -1.25], [0.14, 2, 0.5]);
  ['#ff5fa8', '#4fb8ff', '#8fe36a', '#ffb13d', '#b06bff', '#ff5fa8'].forEach((c, index) => {
    const x = 1.25 + (index % 3) * 0.65;
    const y = index < 3 ? 0.98 : 1.83;
    p.ball(c, [x, y, -1.05], 0.23)
      .can('#e8f6ff', [x, y + 0.26, -1.05], 0.08, 0.18)
      .can(WOOD, [x, y + 0.38, -1.05], 0.1, 0.09);
  });
  for (const a of [0.4, 1.6, 2.7, 3.9, 5.2])
    p.rod(
      DARK_WOOD,
      [0.1 + Math.cos(a) * 1.2, 0.08, 0.65 + Math.sin(a) * 0.8],
      [0.1, 0.2, 0.65],
      0.14,
      0.14,
    );
  p.cone('#ff9b3d', [-0.25, 0.4, 1.5], 0.28, 0.75).cone('#ffd23f', [0.35, 0.32, 1.5], 0.2, 0.55);
  p.ball('#3b3f63', [0.1, 1.02, 0.65], [1.25, 0.84, 1.2]).ring(
    '#555a86',
    [0.1, 1.84, 0.65],
    1,
    0.15,
    [Math.PI / 2, 0, 0],
  );
  p.can('#7fe36f', [0.1, 1.88, 0.65], 0.95, 0.14);
  const bubbles = move('bob', 2.4, 0.22);
  bubbles
    .ball('#b6f59f', [-0.3, 2.1, 0.8], 0.3)
    .ball('#a4ef8c', [0.5, 2.08, 0.5], 0.24)
    .ball('#d4ffc2', [0.15, 2.65, 0.6], 0.2)
    .ball('#d4ffc2', [0.55, 3.1, 0.6], 0.14);
  const spoon = move('sway', 1.6, 0.12);
  spoon.rod('#b97d47', [0.5, 1.9, 0.6], [1.15, 3.05, 0.45], 0.09, 0.09);
  put('bottle', -2.65, 0.75, 1.1);
  put('bottle', 2.55, 0.85, 1.25);
};

const drums: Scene = (p, move, put) => {
  // Pom the hedgehog on the big drum of a whole band of mushrooms.
  p.patch('#3f3a86', [0, 0.05, 0.3], 3.2, 2).patch('#5650a8', [0, 0.062, 0.4], 2.4, 1.4);
  for (const [x, z, s, cap] of [
    [0, -0.35, 1.45, '#e5524f'],
    [-1.95, 0.3, 0.85, '#f0a23a'],
    [1.95, 0.4, 0.85, '#38b6c8'],
    [-1.75, -1.55, 1.15, '#8a5fe0'],
    [1.8, -1.55, 1.2, '#ff5f8f'],
  ] as const) {
    p.can('#fff0d9', [x, 0.5 * s, z], 0.42 * s, s);
    p.dome(cap, [x, 0.85 * s, z], [0.98 * s, 0.66 * s, 0.98 * s]);
    p.can('#fff6e6', [x, 1.5 * s, z], 0.68 * s, 0.12 * s);
    p.ring(GOLD, [x, 1.52 * s, z], 0.7 * s, 0.05 * s, [Math.PI / 2, 0, 0]);
    for (let dot = 0; dot < 5; dot++) {
      const a = 0.35 + dot * 0.62;
      p.ball(
        '#ffffff',
        [x + Math.cos(a) * 0.84 * s, 1.14 * s, z + Math.sin(a) * 0.84 * s],
        0.13 * s,
      );
    }
  }
  const pom = move('bob', 5, 0.42);
  const top = 2.25;
  for (let quill = 0; quill < 14; quill++) {
    const a = (quill / 14) * Math.PI * 2;
    pom.cone('#6b4a34', [Math.cos(a) * 0.42, top + 0.55 + Math.sin(a) * 0.42, -0.5], 0.14, 0.5, [
      0,
      0,
      a - Math.PI / 2,
    ]);
  }
  pom.ball('#8a6244', [0, top + 0.55, -0.5], [0.52, 0.5, 0.4]);
  pom
    .ball('#f3d3a4', [0, top + 0.5, -0.2], [0.38, 0.38, 0.24])
    .ball(INK, [0, top + 0.48, 0.06], 0.08);
  for (const side of [-1, 1]) {
    eye(pom, side * 0.17, top + 0.66, 0, 0.1);
    pom.rod('#f3d3a4', [side * 0.42, top + 0.45, -0.3], [side * 0.72, top + 0.75, -0.1], 0.08);
    pom
      .rod(WOOD, [side * 0.72, top + 0.75, -0.1], [side * 1.05, top + 1.2, -0.05], 0.05)
      .ball('#fff0d9', [side * 1.07, top + 1.24, -0.05], 0.12);
  }
  const notes = move('bob', 1.8, 0.35);
  for (const [x, y, c] of [
    [-2.6, 2.6, '#ffe066'],
    [2.75, 2.7, '#8ff0e0'],
  ] as const) {
    notes
      .ball(c, [x, y, -0.6], [0.2, 0.15, 0.12], [0, 0, 0.4])
      .rod(c, [x + 0.17, y, -0.6], [x + 0.17, y + 0.75, -0.6], 0.045);
    notes.ball(c, [x + 0.3, y + 0.66, -0.6], [0.17, 0.08, 0.05], [0, 0, -0.5]);
  }
  put('glowMushroom', -0.95, 1.05);
  put('glowMushroom', 1.05, 1.15, 0.85);
};

const fair: Scene = (p, move, put) => {
  // Rosa's stall with the glass bag, the big wheel behind it and the ice-cream cart beside it.
  p.patch('#8a63bd', [0, 0.05, 0.35], 3.4, 2.1);
  p.band('#f7d592', loop(2.75, 1.5, 0.5), 0.34, 0.062, true);
  // The big wheel, its cars like glowing lamps.
  const hub = [-0.95, 2.5, -1.35] as const;
  for (const side of [-1, 1])
    p.rod('#8f6be8', [hub[0] + side * 1, 0, -1.4], [hub[0], hub[1], -1.4], 0.12, 0.09);
  p.ring('#ffd76a', hub, 1.55, 0.085).ring('#ff8fbf', hub, 1.05, 0.05);
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * Math.PI * 2 + 0.2;
    const x = hub[0] + Math.sin(a) * 1.55;
    const y = hub[1] + Math.cos(a) * 1.55;
    p.rod('#d8c8ff', [...hub], [x, y, hub[2]], 0.03);
    const car = ['#ff6d7a', '#4fb3ff', '#ffc62e', '#5fd08a'][n % 4]!;
    p.can(car, [x, y - 0.2, -1.15], 0.26, 0.32).ball('#fff3b0', [x, y - 0.1, -0.94], 0.1);
  }
  p.ball('#fff3b0', [hub[0], hub[1], -1.2], 0.24);
  // The stall: a striped awning over a counter.
  p.box('#8a3f9e', [1.05, 0.48, 0.35], [2.5, 0.96, 0.8]);
  for (let n = 0; n < 5; n++) p.gem(GOLD, [0.15 + n * 0.45, 0.5, 0.79], [0.13, 0.16, 0.08]);
  p.box(GOLD, [1.05, 1.01, 0.4], [2.7, 0.12, 1]);
  for (const x of [-0.12, 2.22]) p.rod(CREAM, [x, 0.9, 0.2], [x, 2.85, 0.1], 0.065);
  for (let stripe = 0; stripe < 7; stripe++) {
    const x = -0.12 + stripe * 0.39;
    const color = stripe % 2 ? '#fff6e6' : PINK;
    p.box(color, [x, 2.95, -0.02], [0.39, 0.1, 0.95], [0.35, 0, 0]);
    p.can(color, [x, 2.76, 0.42], 0.195, 0.08, [Math.PI / 2, 0, 0]);
  }
  // The bag of balls, as clear as glass in the game: here the balls lie in a bowl.
  p.dome('#e8f4ff', [1.62, 1.42, 0.62], [0.46, 0.36, 0.36], [Math.PI, 0, 0]);
  p.ring('#ffffff', [1.62, 1.42, 0.62], 0.42, 0.05, [Math.PI / 2, 0, 0]);
  for (const [dx, dy, dz, color] of [
    [-0.24, 0.02, 0.1, '#e2404e'],
    [0.04, 0, 0.2, '#2f7ce6'],
    [0.27, 0.03, 0.06, '#e2404e'],
    [-0.1, 0.22, 0, '#ffca2e'],
    [0.15, 0.23, 0.02, '#e2404e'],
  ] as const)
    p.ball(color, [1.62 + dx, 1.46 + dy, 0.62 + dz], 0.17);
  const rosa = move('bob', 2.4, 0.07);
  raccoon(rosa, 0.62, 1.68, 0.62);
  // The ice-cream cart under its umbrella.
  p.box('#7fd6c9', [-2.35, 0.62, 0.45], [1.15, 0.7, 0.75]);
  p.box(CREAM, [-2.35, 1, 0.45], [1.28, 0.1, 0.88]);
  for (const x of [-2.72, -1.98])
    p.ring(GOLD, [x, 0.3, 0.88], 0.24, 0.06).ball(GOLD, [x, 0.3, 0.88], 0.08);
  p.rod(CREAM, [-2.35, 1, 0.3], [-2.35, 2.2, 0.3], 0.05);
  p.cone(PINK, [-2.35, 2.3, 0.3], 0.85, 0.5).ball(GOLD, [-2.35, 2.58, 0.3], 0.1);
  for (const [x, color] of [
    [-2.7, '#ff9cc4'],
    [-2.35, '#fff3d6'],
    [-2, '#7a4a34'],
  ] as const)
    p.ball(color, [x, 1.14, 0.62], [0.17, 0.16, 0.17]);
  const lamps = ['#ffe58a', '#ff9cc4', '#8fd8ff'];
  bunting(p, [-0.95, 4, -1.2], [2.22, 3.15, -0.3], 6, lamps);
  put('balloons', 2.95, -0.45, 1.5);
  put('iceCone', -3.1, -0.65, 1.2);
};

/** Rosa behind her counter: a raccoon with her mask and round ears. */
function raccoon(p: Parts, x: number, y: number, z: number) {
  p.ball('#8f8aa3', [x, y - 0.42, z - 0.06], [0.34, 0.36, 0.28]);
  p.ball('#8f8aa3', [x, y, z], [0.42, 0.36, 0.34]);
  p.ball('#f4eff8', [x, y - 0.1, z + 0.2], [0.3, 0.2, 0.2]);
  for (const side of [-1, 1]) {
    p.ball('#4a4462', [x + side * 0.17, y + 0.05, z + 0.25], [0.17, 0.12, 0.1], [0, 0, side * 0.3]);
    p.ball('#8f8aa3', [x + side * 0.3, y + 0.32, z - 0.04], [0.14, 0.16, 0.08]);
    p.ball('#f4eff8', [x + side * 0.3, y + 0.31, z + 0.03], [0.08, 0.1, 0.05]);
    eye(p, x + side * 0.15, y + 0.06, z + 0.31, 0.08);
  }
  p.ball(INK, [x, y - 0.06, z + 0.42], 0.06);
}

const lanternLake: Scene = (p, move, put) => {
  // The lake at nightfall: lily pads in rows, a row of three suns lit, and the frog on its jetty.
  p.patch('#3d62b4', [0, 0.05, 0.1], 3.35, 2.25).patch('#5b86d6', [0.35, 0.062, 0.2], 2.6, 1.6);
  const pads = ['#8fd47a', '#7cc77a', '#a2dc82'];
  const lanterns: Readonly<Record<string, 'sun' | 'moon'>> = {
    '0,2': 'sun',
    '1,1': 'sun',
    '2,0': 'sun',
    '0,1': 'moon',
    '2,1': 'moon',
  };
  const glow = move('bob', 1.5, 0.12);
  for (let column = 0; column < 4; column++)
    for (let row = 0; row < 3; row++) {
      const x = -1.95 + column * 1.3;
      const z = -0.75 + row * 1.05;
      p.can(pads[(column + row) % 3]!, [x, 0.13, z], 0.52, 0.1);
      const lit = lanterns[`${column},${row}`];
      if (lit === 'sun') {
        // The finished row lets go of the water and rises, the last one highest.
        const y = 0.62 + (2 - row) * 0.42;
        for (let ray = 0; ray < 10; ray++) {
          const angle = (ray / 10) * Math.PI * 2;
          glow.cone(
            '#f08a24',
            [x + Math.cos(angle) * 0.52, y + Math.sin(angle) * 0.52, z],
            0.13,
            0.3,
            [0, 0, angle - Math.PI / 2],
          );
        }
        glow.ball('#ffd23f', [x, y, z], 0.43).ball('#fff6c9', [x, y, z + 0.2], 0.29);
      } else if (lit === 'moon') {
        p.can('#5f7fe0', [x, 0.25, z], 0.4, 0.14).can('#a9d4ff', [x, 0.52, z], 0.34, 0.44);
        p.can('#eaf4ff', [x, 0.75, z], 0.28, 0.04);
      }
    }
  // The far shore: the jetty, and the frog who plays the moons.
  for (let board = 0; board < 5; board++)
    p.box(board % 2 ? WOOD : DARK_WOOD, [-0.72 + board * 0.36, 0.42, -1.75], [0.33, 0.12, 1.05]);
  for (const x of [-0.8, 0.8]) p.rod(DARK_WOOD, [x, 0, -1.3], [x, 0.8, -1.3], 0.09);
  const frog = move('bob', 2.2, 0.06);
  frog.ball('#6fcf5f', [0, 0.95, -1.75], [0.58, 0.5, 0.48]);
  frog.ball('#d9f5b8', [0, 0.86, -1.42], [0.4, 0.36, 0.2]);
  frog.ball('#6fcf5f', [0, 1.52, -1.7], [0.6, 0.42, 0.46]);
  for (const side of [-1, 1]) {
    frog.ball('#6fcf5f', [side * 0.32, 1.88, -1.66], 0.22);
    eye(frog, side * 0.32, 1.9, -1.5, 0.15);
    frog.ball('#58b84c', [side * 0.5, 0.56, -1.45], [0.26, 0.12, 0.3]);
  }
  frog.rod('#2f6b2f', [-0.24, 1.42, -1.27], [0.24, 1.42, -1.27], 0.03);
  // The two fireflies over the water.
  for (const [x, y, z, tail, speed] of [
    [-2.35, 1.75, 0.5, '#ffd23f', 1.9],
    [2.3, 1.95, -0.2, '#9cc8ff', 2.3],
  ] as const) {
    const fly = move('bob', speed, 0.35);
    fly.ball('#4a3a5c', [x, y, z], [0.17, 0.17, 0.24]).ball(tail, [x, y - 0.08, z - 0.28], 0.25);
    for (const side of [-1, 1])
      fly.ball('#ffffff', [x + side * 0.24, y + 0.18, z], [0.24, 0.05, 0.15], [0, 0, side * 0.5]);
  }
  put('reeds', -3.1, -1, 1.3);
  put('reeds', 3.1, -0.9, 1.2);
  put('reeds', -2.2, -1.75, 1.1);
  put('paperLantern', 3.05, 0.95, 1.1);
};

export const NIGHT_LANDS: Readonly<Record<string, Scene>> = {
  'star-catcher': starCatcher,
  fireworks,
  'hundred-garden': garden,
  potions,
  'mushroom-drums': drums,
  'wishing-fair': fair,
  'lantern-lake': lanternLake,
};
