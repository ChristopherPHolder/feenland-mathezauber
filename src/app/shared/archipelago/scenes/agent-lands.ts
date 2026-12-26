import type { Scene } from './scene';

const [WALL, WALL2, ROOF, ROOF2] = ['#8a6fc4', '#7458ad', '#3f3a78', '#322d63'];
const [BRASS, STEEL, LIT, TEAL] = ['#e8b04a', '#b9c3d6', '#ffe27a', '#2f8f8a'];
const LETTERS = ['#e5463f', '#ffcf33', '#4a90e2'];

/** Agent Chameleon: a crooked house with a lit attic, an aerial and a chameleon on its roof. */
const agent: Scene = (p, move, put) => {
  // The crooked house
  p.box(WALL!, [-0.9, 1.05, -1.3], [2.7, 2.1, 1.9]);
  p.box(WALL2!, [-0.9, 2.12, -1.3], [2.95, 0.16, 2.1]);
  p.box(WALL!, [-0.9, 2.7, -1.3], [2, 1.05, 1.7]);
  for (const side of [-1, 1])
    p.box(ROOF!, [-0.9 + side * 0.72, 3.5, -1.3], [1.95, 0.2, 2.25], [0, 0, side * -0.72]);
  p.box(ROOF2!, [-0.9, 4.12, -1.3], [0.34, 0.22, 2.3]);
  // Round attic window, lit, with the shadow of a hat
  p.can(BRASS!, [-0.9, 2.95, -0.42], 0.52, 0.1, [Math.PI / 2, 0, 0]);
  p.can(LIT!, [-0.9, 2.95, -0.36], 0.42, 0.08, [Math.PI / 2, 0, 0]);
  p.box(ROOF2!, [-0.9, 2.82, -0.3], [0.56, 0.08, 0.04]);
  p.box(ROOF2!, [-0.9, 2.95, -0.3], [0.32, 0.22, 0.04]);
  // Door with a peephole, and two shuttered windows
  p.box(TEAL!, [-0.9, 0.68, -0.32], [0.74, 1.3, 0.1]);
  p.ball(BRASS!, [-0.9, 0.98, -0.25], [0.1, 0.1, 0.05]);
  p.ball(BRASS!, [-0.64, 0.62, -0.24], 0.06);
  for (const x of [-1.85, 0.05]) {
    p.box(LIT!, [x, 1.3, -0.33], [0.5, 0.56, 0.06]);
    for (const y of [1.14, 1.3, 1.46]) p.box(ROOF!, [x, y, -0.29], [0.54, 0.07, 0.05]);
  }

  // Aerial with rings that sends the messages
  p.can(STEEL!, [0.75, 3.35, -1.7], 0.07, 2.7);
  for (const [y, w] of [
    [3.7, 1.1],
    [4.1, 0.8],
    [4.5, 0.5],
  ] as const)
    p.box(STEEL!, [0.75, y, -1.7], [w, 0.07, 0.07]);
  move('pulse', 3.2, 0.9).ball('#ff5d52', [0.75, 4.82, -1.7], 0.2);

  // The chameleon on the ridge, tail in a curl, looking out
  const lizard = move('sway', 0.9, 0.07);
  lizard.ball('#6cc04a', [-0.95, 4.62, -0.6], [0.5, 0.36, 0.36]);
  lizard.ball('#6cc04a', [-0.42, 4.86, -0.5], [0.32, 0.29, 0.29]);
  lizard.ball('#4e9d33', [-0.62, 5.12, -0.55], [0.2, 0.2, 0.09]);
  lizard.ball('#ffffff', [-0.32, 4.95, -0.27], 0.13);
  lizard.ball('#2a2140', [-0.28, 4.96, -0.17], 0.07);
  for (const [x, y, r] of [
    [-1.45, 4.55, 0.16],
    [-1.68, 4.72, 0.13],
    [-1.66, 4.97, 0.11],
    [-1.44, 5.02, 0.09],
  ] as const)
    lizard.ball('#6cc04a', [x, y, -0.6], r);

  // The decoding machine in the yard: a big letter wheel on a brass stand
  p.box(TEAL!, [2.15, 0.45, 0.1], [1.5, 0.8, 0.9]);
  p.box(BRASS!, [2.15, 0.9, 0.1], [1.65, 0.12, 1.05]);
  p.can(BRASS!, [2.15, 1.95, 0.1], 1.02, 0.18, [Math.PI / 2, 0, 0]);
  p.can('#fff8e4', [2.15, 1.95, 0.18], 0.9, 0.12, [Math.PI / 2, 0, 0]);
  p.can('#cfe9e6', [2.15, 1.95, 0.26], 0.56, 0.1, [Math.PI / 2, 0, 0]);
  for (let n = 0; n < 12; n++) {
    const angle = (n / 12) * Math.PI * 2;
    const [x, y] = [Math.sin(angle), Math.cos(angle)];
    p.ball(LETTERS[n % 3]!, [2.15 + x * 0.73, 1.95 + y * 0.73, 0.26], [0.1, 0.1, 0.05]);
  }
  p.ball(BRASS!, [2.15, 1.95, 0.34], [0.16, 0.16, 0.08]);
  for (const [n, colour] of LETTERS.entries())
    p.ball(colour, [1.75 + n * 0.4, 0.5, 0.58], [0.13, 0.13, 0.07]);

  // Letters on a line between house and machine: folded secret messages
  p.can('#5a4338', [3.45, 0.9, -1.5], 0.08, 1.8);
  p.box('#e5463f', [3.45, 1.7, -1.45], [0.75, 0.55, 0.55]);
  p.box('#fff8e4', [3.45, 1.78, -1.16], [0.5, 0.3, 0.04]);
  put('lamp', -3.2, -0.6, 1);
  put('bush', 0.9, -0.4, 0.7);
  put('pine', -3.3, -1.9, 0.9);
};

export const AGENT_LANDS: Readonly<Record<string, Scene>> = { 'agent-chameleon': agent };
