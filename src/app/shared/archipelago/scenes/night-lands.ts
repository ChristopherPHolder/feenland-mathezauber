import { animal, eye, fairy, GOLD, INK } from '../figures';
import { DARK_WOOD, type Scene, WOOD } from './scene';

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

export const NIGHT_LANDS: Readonly<Record<string, Scene>> = {
  'star-catcher': starCatcher,
  fireworks,
  'hundred-garden': garden,
  potions,
  'mushroom-drums': drums,
};
