import { RAINBOW, type Scene } from './scene';

const [PAGE, GREY, PENCIL, INK] = ['#fffdf6', '#cfccc3', '#a5a29a', '#2b2140'];
const [SKIN, LIGHT, TRUCK] = ['#4fae3f', '#9bdc72', '#ffc21a'];

/** Wet Paint!: a town that is still a colouring page on one side, and a rainbow road on the other. */
const paint: Scene = (p, move, put) => {
  const house = (x: number, z: number, tall: number, wall?: string, roof?: string) => {
    p.box(wall ?? PAGE!, [x, tall / 2 + 0.1, z], [1.05, tall, 0.95]);
    p.rod(roof ?? GREY!, [x, tall + 0.1, z], [x, tall + 0.75, z], 0.85);
    p.box(wall ? '#7a4a2a' : PENCIL!, [x - 0.2, 0.42, z + 0.49], [0.26, 0.6, 0.06]);
    p.box(wall ? '#fff7b8' : GREY!, [x + 0.22, tall * 0.62, z + 0.49], [0.26, 0.28, 0.06]);
  };
  // Painted already …
  house(-2.75, -1.3, 1.5, '#ff9fb8', '#8a5bb8');
  house(-1.3, -1.9, 2.1, '#ffd98a', '#e5484d');
  // … and not yet
  house(1.5, -1.9, 1.9);
  house(2.85, -1.2, 1.4);
  p.rod(PENCIL!, [0.1, 0, -2], [0.1, 0.9, -2], 0.12);
  p.ball(PAGE!, [0.1, 1.3, -2], [0.62, 0.7, 0.6]);
  p.ball(GREY!, [0.45, 1.1, -1.8], 0.34);

  // The road: a rainbow up to the truck, white paper after it
  const at = (t: number): [number, number, number] => [-3.3 + t * 6.6, 0.12, 0.55 + Math.sin(t * 5) * 0.42]; // prettier-ignore
  for (let n = 0; n < 12; n++) {
    const [from, to] = [at(n / 12), at((n + 1) / 12)];
    p.rod(n < 7 ? RAINBOW[n % 6]! : PAGE!, from, to, 0.42);
  }

  // Kiko on the road roller, big enough to see from the ship
  const kiko = move('bob', 2.2, 0.07);
  const [x, z] = [0.95, 0.45];
  kiko.rod(INK!, [x + 0.95, 0.75, z - 0.6], [x + 0.95, 0.75, z + 0.6], 0.62);
  kiko.rod('#6fc3f5', [x + 0.95, 0.75, z - 0.63], [x + 0.95, 0.75, z + 0.63], 0.4);
  for (const side of [-0.55, 0.55])
    kiko.rod(INK!, [x - 0.75, 0.68, z + side - 0.12], [x - 0.75, 0.68, z + side + 0.12], 0.54);
  kiko.box(TRUCK!, [x - 0.3, 1.15, z], [1.7, 0.6, 0.95]);
  kiko.box('#e08a1c', [x + 0.42, 1.52, z], [0.5, 0.3, 0.8]);
  for (const side of [-0.38, 0.38])
    kiko.rod(INK!, [x - 1.05, 1.4, z + side], [x - 1.05, 2.9, z + side], 0.06);
  kiko.box('#e5484d', [x - 0.6, 2.95, z], [1.4, 0.14, 1.15]);
  // The chameleon: body, head with a crest, turning eyes and a curled tail
  kiko.ball(SKIN!, [x - 0.45, 1.85, z], [0.42, 0.52, 0.36]);
  kiko.ball(LIGHT!, [x - 0.27, 1.78, z + 0.05], [0.32, 0.4, 0.3]);
  kiko.ball(SKIN!, [x - 0.05, 2.35, z + 0.05], [0.46, 0.36, 0.36]);
  kiko.rod(SKIN!, [x - 0.3, 2.4, z], [x - 0.62, 2.72, z], 0.14);
  kiko.ball(LIGHT!, [x + 0.05, 2.48, z + 0.34], 0.19);
  kiko.ball(INK!, [x + 0.1, 2.5, z + 0.5], 0.09);
  kiko.rod('#d8345f', [x + 0.12, 2.22, z + 0.33], [x + 0.36, 2.26, z + 0.24], 0.035);
  kiko.ring(SKIN!, [x - 1.15, 1.75, z + 0.1], 0.3, 0.1);

  // Two open pots of paint at the edge
  [
    ['#e8433f', -2.7, 1.55],
    ['#2f93e0', -1.9, 1.75],
  ].forEach(([color, px, pz]) => {
    const [a, b] = [Number(px), Number(pz)];
    p.rod('#e9ecf2', [a, 0.05, b], [a, 0.65, b], 0.36);
    p.rod(String(color), [a, 0.6, b], [a, 0.72, b], 0.38);
  });
  put('flowers', -3.4, 0.1, 1);
  put('crayon', 3.4, 0.9, 1);
};

export const PAINT_LANDS: Readonly<Record<string, Scene>> = { 'wet-paint': paint };
