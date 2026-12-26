import type { Scene } from './scene';

const [BOX, BOX2, GOLD, VELVET] = ['#8a3f2f', '#6d2c22', '#f2b63c', '#5e2350'];
const [YELLOW, AMBER, SKY, NAVY] = ['#ffc93c', '#c98412', '#5ab8e8', '#1f6c99'];
const [FUR, CREAM, PINK, INK] = ['#e8a35a', '#fff1d8', '#ff8fbc', '#2b2140'];

/** The Music Box: a great open box, a hamster on the big cog, and a bear that dances on the small one. */
const cogs: Scene = (p, move, put) => {
  // The box with its lid open
  p.box(BOX!, [0, 0.45, -0.2], [6, 0.9, 3.5]);
  p.box(GOLD!, [0, 0.9, -0.2], [6.2, 0.14, 3.7]);
  p.box(VELVET!, [0, 0.96, -0.2], [5.6, 0.08, 3.1]);
  p.box(BOX2!, [0, 2.25, -2.15], [6, 2.7, 0.3], [-0.16, 0, 0]);
  p.box(GOLD!, [0, 2.25, -1.98], [5.3, 2.1, 0.06], [-0.16, 0, 0]);
  p.box(VELVET!, [0, 2.25, -1.95], [5, 1.8, 0.08], [-0.16, 0, 0]);
  p.star(GOLD!, [-1.65, 2.5, -1.8], 0.5);
  p.star(GOLD!, [1.7, 2.75, -1.75], 0.4);
  // The key at its side
  const key = move('sway', 1.4, 0.12);
  key.rod(GOLD!, [3, 0.55, 0.2], [3.45, 0.55, 0.2], 0.12);
  key.ring(GOLD!, [3.6, 0.85, 0.2], 0.24, 0.09, [0, Math.PI / 2, 0]);
  key.ring(GOLD!, [3.6, 0.28, 0.2], 0.24, 0.09, [0, Math.PI / 2, 0]);

  /** A cog that turns, lying on the velvet. */
  const cog = (
    x: number,
    z: number,
    r: number,
    teeth: number,
    way: 1 | -1,
    color: string,
    dark: string,
  ) => {
    // prettier-ignore
    const wheel = move('spin', (way * 1.2) / r, 0);
    wheel.group.position.set(x, 1.02, z);
    wheel.can(color, [0, 0.1, 0], r * 0.86, 0.24);
    for (let n = 0; n < teeth; n++) {
      const turn = (n / teeth) * Math.PI * 2;
      wheel.box(color, [Math.cos(turn) * r * 0.9, 0.1, Math.sin(turn) * r * 0.9], [0.34, 0.24, 0.24], [0, -turn, 0]); // prettier-ignore
    }
    wheel.can(dark, [0, 0.24, 0], r * 0.28, 0.1);
    for (let n = 0; n < 4; n++) {
      const turn = (n / 4) * Math.PI * 2 + 0.4;
      wheel.can(
        dark,
        [Math.cos(turn) * r * 0.56, 0.225, Math.sin(turn) * r * 0.56],
        r * 0.15,
        0.03,
      );
    }
    return wheel;
  };
  cog(-1.25, 0.1, 1.35, 12, -1, YELLOW!, AMBER!);
  const small = cog(1.05, 0.25, 0.9, 8, 1, SKY!, NAVY!);

  // The hamster runs and stays where it is
  const pet = move('bob', 7, 0.07);
  pet.ball(FUR!, [-1.25, 1.8, 0.55], [0.72, 0.52, 0.5]);
  pet.ball(CREAM!, [-1.15, 1.68, 0.72], [0.52, 0.36, 0.38]);
  pet.ball(FUR!, [-0.62, 2.08, 0.6], 0.44);
  pet.ball(CREAM!, [-0.4, 1.97, 0.72], [0.28, 0.24, 0.26]);
  pet.ball(PINK!, [-0.16, 2.04, 0.76], 0.08);
  for (const z of [0.35, 0.85]) pet.ball(PINK!, [-0.78, 2.5, z], [0.16, 0.18, 0.1]);
  pet.ball(INK!, [-0.38, 2.2, 0.95], 0.09);
  for (const x of [-1.6, -1, -0.8]) pet.ball(PINK!, [x, 1.36, 0.75], [0.17, 0.1, 0.12]);

  // The dancer turns with its cog
  small.cone(PINK!, [0, 0.75, 0], 0.72, 0.6);
  small.ball('#a8703c', [0, 1.05, 0], [0.36, 0.42, 0.34]);
  small.ball('#a8703c', [0, 1.68, 0], [0.44, 0.4, 0.4]);
  small.ball(CREAM!, [0, 1.58, 0.32], [0.2, 0.16, 0.14]);
  small.ball(INK!, [0, 1.64, 0.45], 0.06);
  for (const side of [-1, 1]) {
    small.ball('#a8703c', [side * 0.34, 2.02, 0], 0.16);
    small.ball(INK!, [side * 0.17, 1.76, 0.36], 0.06);
    small.rod('#a8703c', [side * 0.3, 1.25, 0], [side * 0.72, 1.5, 0], 0.11);
  }

  // Notes fly out of it
  const notes = move('bob', 2, 0.18);
  for (const [x, y, color] of [
    [-2.7, 3.7, SKY],
    [2.5, 3.6, YELLOW],
  ] as const) {
    // prettier-ignore
    notes.ball(color!, [x, y, -0.6], [0.26, 0.2, 0.16]);
    notes.rod(color!, [x + 0.22, y, -0.6], [x + 0.22, y + 0.75, -0.6], 0.09);
    notes.rod(color!, [x + 0.22, y + 0.75, -0.6], [x + 0.5, y + 0.5, -0.6], 0.09);
  }
  put('flowers', -3.1, 1.9, 1);
  put('flowers', 2.9, 1.8, 1);
  put('bush', -3.5, -1.6, 0.8);
  put('bush', 3.5, -1.5, 0.8);
};

export const COG_LANDS: Readonly<Record<string, Scene>> = { 'music-box': cogs };
