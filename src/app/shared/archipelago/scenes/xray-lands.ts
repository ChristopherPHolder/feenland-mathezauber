import type { Parts, Xyz } from '../parts';
import type { Scene } from './scene';

const [INK, NIGHT, BONE, FUR, DARK] = ['#2b2140', '#0f2c57', '#f2fbff', '#c98a4b', '#8a5427'];

/** A bone with its knobs. */
function bone(p: Parts, from: Xyz, to: Xyz, r = 0.09) {
  p.rod(BONE!, from, to, r);
  p.ball(BONE!, from, r * 1.7);
  p.ball(BONE!, to, r * 1.7);
}

const xray: Scene = (p, move, put) => {
  // A light green clinic floor with a podium on it.
  p.can('#dff3f1', [0, 0.12, 0.2], 3.5, 0.2);
  p.can('#6fc0bd', [0.2, 0.32, 0.5], 2.5, 0.24);
  p.can('#f6fffe', [0.2, 0.46, 0.5], 2.3, 0.08);
  // The big light box: the front half of the dog stands before it, and it shows its bones.
  p.box('#f6fffe', [0.1, 2.35, -1.2], [5.7, 3.9, 0.3]);
  p.box('#58a9a6', [0.1, 2.35, -1.1], [5.4, 3.6, 0.24]);
  p.box(NIGHT!, [0.1, 2.35, -0.98], [5.1, 3.3, 0.1]);
  for (const x of [-2.3, 2.5]) p.box('#cfe5e4', [x, 0.5, -1.2], [0.3, 0.9, 0.5]);
  const z = -0.86;
  for (let n = 0; n < 7; n++) p.ball(BONE!, [-1.35 + n * 0.36, 2.55, z], [0.14, 0.13, 0.1]);
  for (let n = 0; n < 4; n++)
    p.rod(BONE!, [0.05 + n * 0.28, 2.5, z], [-0.02 + n * 0.28, 1.85, z], 0.05);
  for (const x of [-1.25, -0.85, 0.75, 1.15]) {
    bone(p, [x, 2.1, z], [x + 0.08, 1.6, z]);
    bone(p, [x + 0.08, 1.6, z], [x - 0.04, 1.05, z], 0.07);
  }
  bone(p, [1.05, 2.6, z], [1.45, 3.05, z], 0.08);
  p.ball(BONE!, [1.65, 3.25, z], [0.42, 0.38, 0.14]);
  p.ball(BONE!, [2.05, 3.13, z], [0.3, 0.2, 0.13]);
  p.ball(NIGHT!, [1.74, 3.3, z + 0.12], 0.1);
  for (let n = 0; n < 4; n++) p.ball(BONE!, [-1.6 - n * 0.16, 2.7 + n * 0.26, z], 0.08);
  // The dog itself, very proud.
  const dog = move('bob', 1.1, 0.06);
  dog.ball(FUR!, [-0.1, 1.45, 0.9], [1.05, 0.6, 0.55]);
  for (const x of [-0.75, 0.5])
    for (const side of [0.62, 1.18]) dog.rod(FUR!, [x, 1.2, side], [x, 0.6, side], 0.2);
  dog.ball(FUR!, [0.95, 2.1, 0.95], [0.55, 0.5, 0.48]);
  dog.ball(FUR!, [1.42, 1.98, 0.98], [0.34, 0.25, 0.27]);
  dog.ball(INK!, [1.72, 2.08, 0.98], 0.11);
  for (const side of [0.62, 1.3]) dog.ball(INK!, [1.25, 2.26, side], 0.08);
  for (const side of [0.46, 1.44]) dog.ball(DARK!, [0.75, 2, side], [0.22, 0.42, 0.14]);
  dog.rod(FUR!, [-1.05, 1.65, 0.9], [-1.55, 2.25, 0.9], 0.14, 0.09);
  dog.ring('#e2574c', [0.68, 1.75, 0.94], 0.42, 0.09, [0, 1.2, 0]);
  // Doctor Glim with the light, and a yellow glow below.
  const glim = move('sway', 1.6, 0.12);
  glim.ball('#ffe36b', [2.75, 3.55, 0.9], [0.42, 0.34, 0.34]);
  glim.ball('#5b4a86', [3.1, 3.85, 0.9], [0.36, 0.3, 0.3]);
  glim.ball('#7a68ad', [3.42, 4.1, 0.95], 0.3);
  for (const side of [0.76, 1.14]) glim.ball('#ffffff', [3.6, 4.18, side + 0.05], 0.1);
  for (const side of [0.4, 1.4])
    glim.ball('#dff6ff', [2.95, 4.2, side], [0.4, 0.16, 0.26], [0, 0, 0.5]);
  glim.can('#f6fffe', [3.4, 4.42, 0.95], 0.22, 0.12);
  glim.ring('#58a9a6', [2.35, 2.6, 1.2], 0.62, 0.09);
  glim.rod('#58a9a6', [2.65, 3.15, 1.1], [2.85, 3.5, 1], 0.07);
  // Who is next? A bench with a small patient.
  p.box('#ffd98a', [-3, 0.62, 1.5], [1.7, 0.16, 0.6]);
  for (const x of [-3.6, -2.4]) p.box('#d9a24a', [x, 0.38, 1.5], [0.14, 0.4, 0.5]);
  p.ball('#63bf5a', [-3, 0.98, 1.5], [0.42, 0.32, 0.36]);
  for (const x of [-3.18, -2.82]) {
    p.ball('#63bf5a', [x, 1.32, 1.6], 0.15);
    p.ball(INK!, [x, 1.34, 1.73], 0.07);
  }
  put('flowers', 3.4, 1.7, 0.8);
};

export const XRAY_LANDS: Readonly<Record<string, Scene>> = { 'xray-clinic': xray };
