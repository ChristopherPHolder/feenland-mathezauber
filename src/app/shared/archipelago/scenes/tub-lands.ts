import { loop, type Scene } from './scene';

const [PINK, ENAMEL, GOLD, AMBER] = ['#f48aa8', '#fffaf5', '#f2b930', '#c98412'];
const [WATER, DEEP, FOAM, DUCK, BEAK, INK] = ['#58c4ee', '#2f9bd4', '#f4fdff', '#ffd23e', '#ff8a3c', '#2b2140']; // prettier-ignore
const [WOOD, WOOD2] = ['#c98d4c', '#8d5a28'];

/** The Bathtub Harbour: a bath as big as a house, a rubber duck on its water and a little raft. */
const harbour: Scene = (p, move, put) => {
  // The bath on its golden feet
  for (const x of [-2.1, 2.1])
    for (const z of [-1.1, 1.1]) {
      p.ball(GOLD!, [x, 0.3, z], [0.36, 0.4, 0.34]);
      p.ball(AMBER!, [x * 1.06, 0.1, z * 1.12], [0.42, 0.14, 0.38]);
    }
  p.dome(PINK!, [0, 2, 0], [3.05, 1.75, 1.75], [Math.PI, 0, 0]);
  p.ball(ENAMEL!, [0, 2, 0], [3.25, 0.16, 1.95]);
  p.patch(DEEP!, [0, 2.17, 0], 2.85, 1.55);
  p.patch(WATER!, [0, 2.19, 0], 2.55, 1.3);
  // Foam at the back
  for (const [x, z, r] of [
    [-2.1, -0.75, 0.42],
    [-1.55, -1.05, 0.5],
    [-0.95, -1.15, 0.36],
    [2.2, -0.65, 0.4],
    [1.75, -1, 0.34],
  ] as const)
    // prettier-ignore
    p.ball(FOAM!, [x, 2.25, z], [r, r * 0.85, r]);

  // The tap, and what comes out of it
  p.rod(GOLD!, [0.55, 1.9, -1.9], [0.55, 3.5, -1.9], 0.15);
  p.rod(GOLD!, [0.55, 3.5, -1.9], [0.55, 3.5, -0.75], 0.15);
  p.ball(GOLD!, [0.55, 3.5, -1.9], 0.18);
  p.can(GOLD!, [0.55, 3.35, -0.75], 0.2, 0.3);
  for (const side of [-1, 1]) p.ball(side < 0 ? '#ff6f61' : '#4fa8e8', [0.55 + side * 0.5, 2.95, -1.9], 0.2); // prettier-ignore
  p.rod(GOLD!, [0.05, 2.95, -1.9], [1.05, 2.95, -1.9], 0.09);
  const drops = move('bob', 5, 0.12);
  drops.rod(WATER!, [0.55, 3.2, -0.75], [0.55, 2.2, -0.75], 0.12);

  // The duck
  const duck = move('bob', 1.8, 0.1);
  duck.ball(DUCK!, [-1.1, 2.62, 0.25], [0.95, 0.62, 0.7]);
  duck.ball(DUCK!, [-0.55, 3.5, 0.3], 0.55);
  duck.ball(DUCK!, [-1.95, 2.95, 0.25], [0.32, 0.24, 0.24]);
  duck.ball('#f4b41f', [-1.2, 2.72, 0.85], [0.5, 0.32, 0.18]);
  duck.ball(BEAK!, [0.02, 3.42, 0.36], [0.28, 0.12, 0.22]);
  duck.ball(INK!, [-0.3, 3.68, 0.74], 0.09);

  // The raft with its flag
  const raft = move('sway', 1.5, 0.07);
  for (let n = 0; n < 5; n++) raft.rod(n % 2 ? WOOD! : '#b87a3c', [1.05 + n * 0.28, 2.3, 0], [1.05 + n * 0.28, 2.3, 1], 0.14); // prettier-ignore
  raft.rod(WOOD2!, [1.6, 2.4, 0.5], [1.6, 4, 0.5], 0.07);
  raft.box('#ff8a4c', [1.98, 3.65, 0.5], [0.7, 0.45, 0.06]);
  raft.ball('#a9b2c6', [2.1, 2.7, 0.6], [0.24, 0.3, 0.22]);
  raft.ball('#a9b2c6', [2.1, 3.08, 0.65], 0.22);
  for (const x of [1.94, 2.27]) raft.ball('#ff9cb0', [x, 3.28, 0.6], [0.12, 0.13, 0.06]);
  raft.ball(INK!, [2.1, 3.1, 0.87], 0.05);

  // Bubbles over it all
  const bubbles = move('bob', 1.1, 0.25);
  for (const [x, y, z, r] of [
    [-2.6, 3.7, -0.7, 0.24],
    [-2.2, 4.4, -1, 0.15],
    [2.7, 3.8, -0.9, 0.2],
  ] as const)
    // prettier-ignore
    bubbles.ball('#e4f8ff', [x, y, z], r);
  // The mat in front of it
  p.band('#ffffff', loop(1.5, 0.42, 2.1), 0.09, 0.05);
  put('reeds', -3.4, 1.2, 0.9);
  put('reeds', 3.5, 0.9, 1);
  put('flowers', 3.1, 2, 0.9);
};

export const TUB_LANDS: Readonly<Record<string, Scene>> = { 'bathtub-harbour': harbour };
