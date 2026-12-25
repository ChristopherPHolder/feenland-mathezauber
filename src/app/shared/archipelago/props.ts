import { GOLD, INK } from './figures';
import type { Parts, Xyz } from './parts';

/** What stands about on one game's island only, in place of trees and bushes. */
export type Prop = keyof typeof PROPS;

type Draw = (p: Parts, at: (x: number, y: number, z: number) => Xyz, s: number, pick: Pick) => void;
/** One of these, chosen by the island's own dice. */
type Pick = <T>(options: readonly T[]) => T;

const WOOD = '#a86f3f';
const DARK_WOOD = '#7d4f2b';
const BRIGHT = ['#ff6f91', '#ffc73d', '#5cc8f2', '#8fd46b', '#b58cf0', '#ff9f5c'] as const;

/** Every prop with its height, so tall ones never hide a stone or a name behind them. */
const PROPS = {
  /** A round, dark green wood tree with its trunk showing. */
  roundTree: prop(2, (p, at, s) => {
    p.rod('#8a5a33', at(0, 0, 0), at(0, 0.9, 0), 0.15 * s, 0.11 * s);
    p.ball('#3f9152', at(0, 1.38, 0), [0.72 * s, 0.66 * s, 0.68 * s]);
    p.ball('#57ab5f', at(-0.2, 1.62, 0.2), 0.42 * s);
  }),
  appleTree: prop(1.9, (p, at, s) => {
    p.rod('#8a5a33', at(0, 0, 0), at(0, 0.85, 0), 0.14 * s, 0.1 * s);
    p.ball('#5fb84f', at(0, 1.3, 0), [0.72 * s, 0.6 * s, 0.66 * s]);
    p.ball('#7acb62', at(0.2, 1.56, 0.1), 0.42 * s);
    for (const [x, y, z] of [
      [-0.42, 1.2, 0.46],
      [0.12, 1.05, 0.62],
      [0.5, 1.32, 0.42],
      [-0.12, 1.6, 0.52],
    ] as const)
      p.ball('#f0483e', at(x, y, z), 0.12 * s);
  }),
  /** A slim toadstool in the colours of a drum kit, glowing at the rim. */
  drumStool: prop(1.5, (p, at, s, pick) => {
    const cap = pick(['#ff5f8f', '#f0a23a', '#7a6be0', '#38b6c8']);
    p.rod('#fff0d9', at(0, 0, 0), at(0, 0.95, 0), 0.15 * s, 0.11 * s);
    p.dome(cap, at(0, 0.85, 0), [0.52 * s, 0.4 * s, 0.52 * s]);
    p.can('#fff6e6', at(0, 1.22, 0), 0.32 * s, 0.07 * s);
    for (const [x, z] of [
      [-0.3, 0.32],
      [0.08, 0.44],
      [0.38, 0.22],
    ] as const)
      p.ball('#fff9c9', at(x, 0.98, z), 0.07 * s);
  }),
  note: prop(1.1, (p, at, s, pick) => {
    const c = pick(['#ffe066', '#ff9cc4', '#8ff0e0']);
    p.ball(c, at(-0.18, 0.4, 0), [0.17 * s, 0.13 * s, 0.1 * s], [0, 0, 0.4]);
    p.ball(c, at(0.24, 0.3, 0), [0.17 * s, 0.13 * s, 0.1 * s], [0, 0, 0.4]);
    p.rod(c, at(-0.03, 0.44, 0), at(-0.03, 1.05, 0), 0.035 * s);
    p.rod(c, at(0.39, 0.34, 0), at(0.39, 0.95, 0), 0.035 * s);
    p.rod(c, at(-0.05, 1.03, 0), at(0.41, 0.93, 0), 0.06 * s);
  }),
  rocket: prop(1.4, (p, at, s, pick) => {
    const c = pick(BRIGHT);
    p.rod('#e9d7b4', at(0.05, 0, 0), at(0, 0.7, 0), 0.04 * s);
    p.can(c, at(0, 0.85, 0), 0.17 * s, 0.55 * s).cone(
      '#ffffff',
      at(0, 1.27, 0),
      0.23 * s,
      0.32 * s,
    );
    p.can('#ffffff', at(0, 0.8, 0), 0.18 * s, 0.09 * s);
  }),
  lantern: prop(1.3, (p, at, s, pick) => {
    const c = pick(['#ffe489', '#ffb86b', '#ff9cc4']);
    p.rod('#54488f', at(0, 0, 0), at(0, 1, 0), 0.05 * s);
    p.ball(c, at(0, 1.12, 0), [0.21 * s, 0.25 * s, 0.21 * s]);
    p.can('#54488f', at(0, 1.38, 0), 0.12 * s, 0.05 * s);
  }),
  /** A fallen star on its little post. */
  starPost: prop(1, (p, at, s) => {
    p.rod('#cfd8ff', at(0, 0, 0), at(0, 0.5, 0), 0.045 * s);
    p.star('#ffe27a', at(0, 0.8, 0), 0.28 * s);
  }),
  cloud: prop(0.6, (p, at, s) => {
    p.ball('#ffffff', at(0, 0.24, 0), [0.5 * s, 0.32 * s, 0.4 * s]);
    p.ball('#f3efff', at(0.42, 0.17, 0.05), [0.34 * s, 0.23 * s, 0.3 * s]);
    p.ball('#f3efff', at(-0.42, 0.18, 0.06), [0.34 * s, 0.25 * s, 0.3 * s]);
  }),
  pennant: prop(1.6, (p, at, s, pick) => {
    p.rod('#fff1d8', at(0, 0, 0), at(0, 1.55, 0), 0.05 * s);
    p.cone(pick(BRIGHT), at(0.3, 1.3, 0), 0.24 * s, 0.6 * s, [0, 0, -Math.PI / 2]);
    p.ball(GOLD, at(0, 1.58, 0), 0.08 * s);
  }),
  tulip: prop(0.75, (p, at, s, pick) => {
    for (const [x, z, h] of [
      [-0.25, 0.05, 0.42],
      [0.05, -0.1, 0.6],
      [0.3, 0.1, 0.45],
    ] as const) {
      p.rod('#4a9b45', at(x, 0, z), at(x, h, z), 0.035 * s);
      const c = pick(['#ff6f91', '#ffd23f', '#ff9f5c', '#ffffff', '#b58cf0']);
      p.ball(c, at(x, h + 0.06, z), [0.13 * s, 0.15 * s, 0.13 * s]);
    }
  }),
  /** Bricks left over from the wall, neatly piled. */
  bricks: prop(0.65, (p, at, s, pick) => {
    const tints = ['#f2795c', '#f59b5e', '#f9c265', '#e8669a', '#7fc4f2'];
    for (const [x, y, z] of [
      [-0.3, 0.13, 0],
      [0.3, 0.13, 0.05],
      [0, 0.39, 0.02],
    ] as const)
      p.box(pick(tints), at(x, y, z), [0.54 * s, 0.25 * s, 0.34 * s]);
  }),
  roadCone: prop(0.6, (p, at, s) => {
    p.box('#ff8a3d', at(0, 0.04, 0), [0.42 * s, 0.07 * s, 0.42 * s]);
    p.cone('#ff8a3d', at(0, 0.33, 0), 0.17 * s, 0.55 * s).can(
      '#ffffff',
      at(0, 0.3, 0),
      0.11 * s,
      0.1 * s,
    );
  }),
  bottle: prop(0.95, (p, at, s, pick) => {
    const c = pick(['#ff5fa8', '#4fb8ff', '#8fe36a', '#ffb13d', '#b06bff']);
    p.ball(c, at(0, 0.32, 0), [0.32 * s, 0.33 * s, 0.32 * s]);
    p.can('#e8f6ff', at(0, 0.67, 0), 0.11 * s, 0.24 * s);
    p.can(WOOD, at(0, 0.83, 0), 0.13 * s, 0.13 * s);
    p.ball('#ffffff', at(-0.13, 0.42, 0.25), 0.07 * s);
  }),
  reeds: prop(1.3, (p, at, s) => {
    for (const [x, z, h] of [
      [-0.22, 0, 0.95],
      [0.02, -0.08, 1.25],
      [0.24, 0.06, 0.8],
    ] as const) {
      p.rod('#58a54a', at(x, 0, z), at(x * 1.25, h, z), 0.04 * s);
      p.ball('#8a5630', at(x * 1.25, h, z), [0.08 * s, 0.19 * s, 0.08 * s]);
    }
    p.ball('#74c257', at(0.1, 0.12, 0.12), [0.3 * s, 0.14 * s, 0.2 * s]);
  }),
  /** A tree the beaver has felled: only the gnawed point is left. */
  stump: prop(0.65, (p, at, s) => {
    p.can('#8a5a33', at(0, 0.16, 0), 0.24 * s, 0.32 * s);
    p.cone('#eec58c', at(0, 0.45, 0), 0.23 * s, 0.34 * s);
    p.ball('#f3d9a8', at(0.36, 0.05, 0.16), [0.15 * s, 0.05 * s, 0.08 * s]);
    p.ball('#f3d9a8', at(-0.28, 0.05, 0.24), [0.12 * s, 0.05 * s, 0.07 * s]);
  }),
  logs: prop(0.6, (p, at, s) => {
    for (const [x, y] of [
      [-0.2, 0.15],
      [0.2, 0.15],
      [0, 0.42],
    ] as const) {
      p.can('#a86f3f', at(x, y, 0), 0.17 * s, 0.9 * s, [Math.PI / 2, 0, 0]);
      p.can('#f0cf9c', at(x, y, 0.46), 0.13 * s, 0.03 * s, [Math.PI / 2, 0, 0]);
    }
  }),
  cupcake: prop(0.95, (p, at, s, pick) => {
    const icing = pick(['#ff9cc4', '#a7e3ff', '#fff3b0', '#d7b6ff']);
    p.cone('#e09a55', at(0, 0.22, 0), 0.38 * s, 0.75 * s, [Math.PI, 0, 0]);
    p.ball(icing, at(0, 0.48, 0), [0.4 * s, 0.22 * s, 0.4 * s]);
    p.ball(icing, at(0, 0.68, 0), [0.26 * s, 0.18 * s, 0.26 * s]);
    p.ball('#e83e5f', at(0, 0.9, 0), 0.11 * s);
  }),
  candyCane: prop(1.4, (p, at, s) => {
    for (let band = 0; band < 5; band++)
      p.can(band % 2 ? '#ffffff' : '#f0435f', at(0, 0.1 + band * 0.2, 0), 0.1 * s, 0.21 * s);
    p.ring('#f0435f', at(0.2, 1, 0), 0.2 * s, 0.1 * s, [0, 0, 0], 0.5);
    p.ball('#ffffff', at(0.4, 0.98, 0), 0.11 * s);
  }),
  donut: prop(0.9, (p, at, s, pick) => {
    p.ring('#e0a05a', at(0, 0.42, 0), 0.27 * s, 0.16 * s);
    p.ring(pick(['#ff86b8', '#8a5636', '#a7e3ff']), at(0, 0.42, 0.06), 0.27 * s, 0.135 * s);
    for (let dot = 0; dot < 6; dot++) {
      const a = dot * 1.05 + 0.3;
      p.ball(BRIGHT[dot]!, at(Math.cos(a) * 0.27, 0.42 + Math.sin(a) * 0.27, 0.2), 0.045 * s);
    }
  }),
  basket: prop(0.75, (p, at, s) => {
    p.can('#c98d4d', at(0, 0.2, 0), 0.32 * s, 0.38 * s);
    p.ring(WOOD, at(0, 0.4, 0), 0.3 * s, 0.045 * s, [0, 0, 0], 0.5);
    p.ball('#ff5f5f', at(-0.13, 0.42, 0.06), 0.13 * s).ball(
      '#8fd46b',
      at(0.13, 0.42, 0.1),
      0.12 * s,
    );
  }),
  pumpkin: prop(0.6, (p, at, s) => {
    for (const x of [-0.2, 0, 0.2])
      p.ball(x ? '#f08a2c' : '#ff9d3d', at(x, 0.24, 0), [0.2 * s, 0.25 * s, 0.28 * s]);
    p.rod('#4a8a3c', at(0, 0.45, 0), at(0.07, 0.62, 0), 0.05 * s);
    p.ball('#5cb551', at(0.32, 0.1, 0.2), [0.18 * s, 0.05 * s, 0.13 * s]);
  }),
  cabbage: prop(0.45, (p, at, s) => {
    p.ball('#7fc95c', at(0, 0.18, 0), [0.32 * s, 0.24 * s, 0.32 * s]);
    p.ball('#b7e88c', at(0, 0.26, 0.05), [0.21 * s, 0.2 * s, 0.21 * s]);
  }),
  melon: prop(0.55, (p, at, s) => {
    p.ball('#3f9b4d', at(0, 0.25, 0), [0.36 * s, 0.27 * s, 0.28 * s]);
    for (const x of [-0.18, 0, 0.18])
      p.ball('#8fdc74', at(x, 0.26, 0.01), [0.035 * s, 0.27 * s, 0.285 * s]);
  }),
  crate: prop(0.7, (p, at, s, pick) => {
    p.box('#c98d56', at(0, 0.24, 0), [0.62 * s, 0.46 * s, 0.5 * s]);
    p.box(DARK_WOOD, at(0, 0.24, 0.26), [0.64 * s, 0.08 * s, 0.02]);
    const c = pick(['#ff5f5f', '#ffb84a', '#8fd46b', '#b06bff']);
    for (const [x, z] of [
      [-0.18, 0.08],
      [0.02, -0.08],
      [0.2, 0.1],
    ] as const)
      p.ball(c, at(x, 0.52, z), 0.14 * s);
  }),
  house: prop(1.5, (p, at, s, pick) => {
    const wall = pick(['#ffe7c4', '#f7d3c1', '#dfe8f5']);
    p.box(wall, at(0, 0.38, 0), [0.86 * s, 0.76 * s, 0.7 * s]);
    p.box('#e2654f', at(-0.24, 0.93, 0), [0.68 * s, 0.1 * s, 0.86 * s], [0, 0, 0.75]);
    p.box('#d0523d', at(0.24, 0.93, 0), [0.68 * s, 0.1 * s, 0.86 * s], [0, 0, -0.75]);
    p.box('#ffd36b', at(-0.22, 0.46, 0.36), [0.2 * s, 0.24 * s, 0.03]);
    p.box(DARK_WOOD, at(0.18, 0.24, 0.36), [0.22 * s, 0.46 * s, 0.03]);
  }),
  lamp: prop(1.4, (p, at, s) => {
    p.rod('#3a4066', at(0, 0, 0), at(0, 1.05, 0), 0.055 * s);
    p.ball('#ffe48a', at(0, 1.2, 0), 0.17 * s).cone('#3a4066', at(0, 1.4, 0), 0.19 * s, 0.16 * s);
  }),
  gems: prop(1, (p, at, s, pick) => {
    const c = pick(['#ff6fa8', '#5fd6ff', '#8fe07c', '#ffd23f', '#c08cff']);
    p.gem(c, at(0, 0.42, 0), [0.22 * s, 0.6 * s, 0.22 * s], [0, 0.4, 0.05]);
    p.gem(c, at(0.27, 0.25, 0.08), [0.15 * s, 0.4 * s, 0.15 * s], [0, 0, -0.45]);
    p.gem(c, at(-0.25, 0.22, 0.1), [0.14 * s, 0.36 * s, 0.14 * s], [0, 0, 0.5]);
    p.gem('#7d7668', at(0.05, 0.05, 0.18), [0.32 * s, 0.13 * s, 0.22 * s]);
  }),
  /** A tree of coloured panes, as cut by the glass fairy. */
  glassTree: prop(1.7, (p, at, s, pick) => {
    p.rod('#5a4a6a', at(0, 0, 0), at(0, 0.9, 0), 0.07 * s);
    for (const [x, y, r] of [
      [0, 1.35, 0.4],
      [-0.33, 1.05, 0.3],
      [0.33, 1.08, 0.3],
    ] as const)
      p.gem(pick(BRIGHT), at(x, y, 0), [r * s, r * 1.15 * s, 0.1 * s]);
  }),
  crayon: prop(1.5, (p, at, s, pick) => {
    const c = pick(['#f0483e', '#3f8df0', '#46b04f', '#ffb020', '#8a5fd6']);
    p.can(c, at(0, 0.55, 0), 0.17 * s, 1.1 * s).can('#ffffff', at(0, 0.32, 0), 0.178 * s, 0.1 * s);
    p.cone('#f3d9a8', at(0, 1.24, 0), 0.17 * s, 0.28 * s).cone(
      c,
      at(0, 1.34, 0),
      0.07 * s,
      0.13 * s,
    );
  }),
  /** Two building blocks with a shape on each. */
  blocks: prop(0.85, (p, at, s, pick) => {
    p.box(pick(BRIGHT), at(0, 0.22, 0), [0.44 * s, 0.44 * s, 0.44 * s], [0, 0.25, 0]);
    p.box(pick(BRIGHT), at(0.03, 0.61, 0), [0.34 * s, 0.34 * s, 0.34 * s], [0, -0.3, 0]);
    p.ball('#ffffff', at(0.06, 0.24, 0.23), [0.12 * s, 0.12 * s, 0.03]);
  }),
  apple: prop(0.55, (p, at, s) => {
    p.ball('#f0483e', at(-0.07, 0.24, 0), [0.21 * s, 0.24 * s, 0.24 * s]);
    p.ball('#f0483e', at(0.07, 0.24, 0), [0.21 * s, 0.24 * s, 0.24 * s]);
    p.rod(DARK_WOOD, at(0, 0.42, 0), at(0.05, 0.6, 0), 0.03 * s);
    p.ball('#6cc456', at(0.17, 0.55, 0), [0.13 * s, 0.05 * s, 0.07 * s], [0, 0, 0.4]);
  }),
  /** The lilac rocks round the dragons' nest, a crystal growing out. */
  lilacRock: prop(0.95, (p, at, s) => {
    p.ball('#a98cc9', at(0, 0.3, 0), [0.52 * s, 0.42 * s, 0.44 * s]);
    p.ball('#bda3d8', at(0.4, 0.18, 0.14), [0.3 * s, 0.25 * s, 0.28 * s]);
    p.gem('#ffc2e4', at(-0.14, 0.7, 0.1), [0.13 * s, 0.32 * s, 0.13 * s], [0, 0, 0.25]);
    p.gem('#ffe0f2', at(0.12, 0.64, 0.12), [0.1 * s, 0.24 * s, 0.1 * s], [0, 0, -0.3]);
  }),
  egg: prop(0.75, (p, at, s, pick) => {
    const [shell, dot] = pick([
      ['#ffe0b8', '#f08a4a'],
      ['#cfeaff', '#4a9be0'],
      ['#e4f7c8', '#6cb84f'],
      ['#ffd3e4', '#e8669a'],
    ] as const);
    p.ball(shell, at(0, 0.32, 0), [0.26 * s, 0.35 * s, 0.26 * s]);
    p.ball(dot, at(-0.1, 0.42, 0.21), 0.06 * s).ball(dot, at(0.1, 0.28, 0.23), 0.07 * s);
  }),
  luggage: prop(0.8, (p, at, s, pick) => {
    const c = pick(['#e8503a', '#3f8df0', '#46a86a', '#f0a030']);
    p.box(c, at(0, 0.3, 0), [0.76 * s, 0.54 * s, 0.3 * s]);
    for (const x of [-0.22, 0.22]) p.box('#6b3520', at(x, 0.3, 0.155), [0.08 * s, 0.55 * s, 0.02]);
    p.ring(DARK_WOOD, at(0, 0.57, 0), 0.13 * s, 0.035 * s, [0, 0, 0], 0.5);
    p.ball('#fff4c2', at(0.02, 0.33, 0.16), [0.09 * s, 0.09 * s, 0.02]);
  }),
  signpost: prop(1.5, (p, at, s) => {
    p.rod(DARK_WOOD, at(0, 0, 0), at(0, 1.45, 0), 0.07 * s);
    p.box('#ffd45e', at(0.2, 1.22, 0.05), [0.66 * s, 0.24 * s, 0.07 * s], [0, 0, 0.08]);
    p.box('#6cb8f0', at(-0.16, 0.88, 0.05), [0.6 * s, 0.22 * s, 0.07 * s], [0, 0, -0.08]);
  }),
  parasol: prop(1.5, (p, at, s, pick) => {
    const c = pick(['#ff7f9f', '#5cc8f2', '#ffc73d']);
    p.rod('#ffffff', at(0, 0, 0), at(0.1, 1.3, 0), 0.05 * s);
    p.dome(c, at(0.1, 1.1, 0), [0.68 * s, 0.34 * s, 0.6 * s], [0, 0, -0.12]);
    p.dome('#ffffff', at(0.12, 1.24, 0), [0.4 * s, 0.24 * s, 0.36 * s], [0, 0, -0.12]);
  }),
  yarn: prop(0.6, (p, at, s, pick) => {
    const c = pick(['#ff5f8f', '#ffc62e', '#3da5c4', '#7a5fd0', '#f08a35']);
    p.ball(c, at(0, 0.27, 0), 0.29 * s);
    p.ring('#fff3dc', at(0, 0.27, 0), 0.285 * s, 0.025 * s, [0.5, 0.4, 0]);
    p.ring('#fff3dc', at(0, 0.27, 0), 0.285 * s, 0.025 * s, [-0.5, 0.9, 0]);
    p.rod(c, at(0.24, 0.05, 0.12), at(0.62, 0.04, 0.26), 0.035 * s);
  }),
  tent: prop(1.5, (p, at, s, pick) => {
    const c = pick(['#ff6f91', '#3da5c4', '#ffb020']);
    p.can('#fff6e2', at(0, 0.3, 0), 0.46 * s, 0.6 * s);
    p.cone(c, at(0, 0.92, 0), 0.62 * s, 0.7 * s);
    p.ball(GOLD, at(0, 1.3, 0), 0.08 * s);
    p.dome(INK, at(0, 0, 0.44), [0.15 * s, 0.4 * s, 0.05]);
  }),
  /** A bunch of balloons tied to a peg. */
  balloons: prop(1.6, (p, at, s, pick) => {
    const first = pick([0, 1, 2]);
    const colors = ['#ff6d7a', '#ffca2e', '#4fb3ff', '#5fd08a'];
    p.can('#a86f3f', at(0, 0.08, 0), 0.09 * s, 0.16 * s);
    for (const [n, x, y, z] of [
      [0, -0.3, 1.1, 0],
      [1, 0.28, 1.18, 0.04],
      [2, 0, 1.42, -0.1],
    ] as const) {
      const c = colors[(first + n) % 4]!;
      p.rod('#fff1d8', at(0, 0.14, 0), at(x, y - 0.24, z), 0.016 * s);
      p.ball(c, at(x, y, z), [0.22 * s, 0.27 * s, 0.22 * s]);
      p.ball('#ffffff', at(x - 0.08, y + 0.1, z + 0.17), 0.045 * s);
    }
  }),
  /** The big wooden cone that stands outside an ice-cream stall. */
  iceCone: prop(1.4, (p, at, s, pick) => {
    const [low, high] = pick([
      ['#ff9cc4', '#fff3d6'],
      ['#8fe0b8', '#7a4a34'],
      ['#ffd95e', '#ff8fa3'],
    ] as const);
    p.can('#54407f', at(0, 0.05, 0), 0.24 * s, 0.1 * s);
    p.cone('#e8a552', at(0, 0.5, 0), 0.26 * s, 0.85 * s, [Math.PI, 0, 0]);
    p.ring('#c9822f', at(0, 0.86, 0), 0.25 * s, 0.045 * s, [Math.PI / 2, 0, 0]);
    p.ball(low, at(0, 1, 0), 0.28 * s).ball(high, at(0.03, 1.27, 0), 0.22 * s);
    p.ball('#e2404e', at(0.05, 1.48, 0.02), 0.07 * s);
  }),
  /** A small round tent in stripes. */
  ticketTent: prop(1.5, (p, at, s, pick) => {
    const c = pick(['#f2699f', '#4fa6ee', '#f0a23a']);
    p.can('#fff3dc', at(0, 0.32, 0), 0.42 * s, 0.64 * s);
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2;
      p.box(
        c,
        at(Math.sin(a) * 0.4, 0.32, Math.cos(a) * 0.4),
        [0.17 * s, 0.62 * s, 0.05 * s],
        [0, a, 0],
      );
    }
    p.cone(c, at(0, 0.96, 0), 0.58 * s, 0.66 * s).ball('#fff3b0', at(0, 1.32, 0), 0.08 * s);
  }),
  /** Grass tiles in a pile, ready to be laid. */
  sodStack: prop(0.7, (p, at, s, pick) => {
    const lean = pick([-0.06, 0.05, 0.08]);
    for (let n = 0; n < 3; n++) {
      p.box('#7a4f2c', at(lean * n, 0.08 + n * 0.21, 0), [0.62 * s, 0.13 * s, 0.6 * s]);
      p.box(n % 2 ? '#74cc5a' : '#4fae45', at(lean * n, 0.17 + n * 0.21, 0), [
        0.64 * s,
        0.08 * s,
        0.62 * s,
      ]);
    }
    p.ball('#ffffff', at(0.14 + lean, 0.65, 0.12), 0.06 * s);
    p.ball('#ff9cc0', at(-0.14 + lean, 0.65, -0.06), 0.06 * s);
  }),
  /** A length of picket fence. */
  picket: prop(0.75, (p, at, s) => {
    for (const y of [0.24, 0.46]) p.box('#d9a765', at(0, y, -0.03), [1.05 * s, 0.07 * s, 0.05 * s]);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) {
      p.box('#fbe3b4', at(x, 0.32, 0), [0.15 * s, 0.6 * s, 0.07 * s]);
      p.gem('#fbe3b4', at(x, 0.63, 0), [0.1 * s, 0.12 * s, 0.05 * s]);
    }
  }),
  /** Hay for the nests, heaped round a pole. */
  haystack: prop(1.2, (p, at, s) => {
    p.rod(DARK_WOOD, at(0, 0, 0), at(0, 1.2, 0), 0.05 * s);
    p.dome('#e0b04a', at(0, 0, 0), [0.62 * s, 0.7 * s, 0.56 * s]);
    p.cone('#f0c863', at(0, 0.72, 0), 0.46 * s, 0.75 * s);
    for (const [x, y, z] of [
      [-0.3, 0.42, 0.42],
      [0.16, 0.3, 0.52],
      [0.36, 0.52, 0.28],
    ] as const)
      p.rod('#fbe08a', at(x - 0.12, y, z), at(x + 0.12, y + 0.14, z), 0.025 * s);
  }),
  /** A string of festival beads on a pole. */
  /** A smiling theatre mask on a gilded stand. */
  mask: prop(1.2, (p, at, s, pick) => {
    const c = pick(['#fff6e4', '#ffcf5c', '#ff9fb5']);
    p.rod(GOLD, at(0, 0, 0), at(0, 0.55, 0), 0.05 * s).can(GOLD, at(0, 0.05, 0), 0.22 * s, 0.1 * s);
    p.ball(c, at(0, 0.85, 0), [0.36 * s, 0.42 * s, 0.14 * s]);
    for (const x of [-0.13, 0.13]) p.ball(INK, at(x, 0.94, 0.13), [0.07 * s, 0.05 * s, 0.03 * s]);
    for (const [x, y] of [
      [-0.16, 0.74],
      [-0.08, 0.67],
      [0, 0.65],
      [0.08, 0.67],
      [0.16, 0.74],
    ] as const)
      p.ball('#c93a55', at(x, y, 0.13), 0.045 * s);
  }),
  /** A yellow letterbox on its post, with a letter sticking out. */
  mailbox: prop(1.2, (p, at, s) => {
    p.rod(DARK_WOOD, at(0, 0, 0), at(0, 0.5, 0), 0.07 * s);
    p.box('#ffcb3d', at(0, 0.76, 0), [0.5 * s, 0.52 * s, 0.38 * s]);
    p.box('#d3283a', at(0, 1.05, 0), [0.6 * s, 0.1 * s, 0.48 * s]);
    p.box('#ffffff', at(0.05, 0.92, 0.2), [0.3 * s, 0.17 * s, 0.05 * s], [0, 0, 0.12]);
    p.box('#7a4b00', at(0, 0.82, 0.2), [0.34 * s, 0.05 * s, 0.03 * s]);
  }),
  /** An envelope with a red seal, stuck in the grass like a signpost. */
  envelope: prop(0.9, (p, at, s, pick) => {
    const paper = pick(['#ffffff', '#ffe9a8', '#ffd9e4']);
    p.rod(WOOD, at(0, 0, 0), at(0, 0.35, 0), 0.04 * s);
    p.box(paper, at(0, 0.6, 0), [0.78 * s, 0.5 * s, 0.08 * s], [-0.2, 0, 0.06]);
    p.cone('#d9ccb4', at(0, 0.67, 0.05), 0.3 * s, 0.26 * s, [Math.PI - 0.2, 0, 0.06]);
    p.ball('#d3283a', at(0, 0.58, 0.1), 0.09 * s);
  }),
  /** The same round tree in spring, summer, autumn or under snow. */
  seasonTree: prop(1.9, (p, at, s, pick) => {
    const [low, high, dots] = pick([
      ['#f48fb8', '#ffc3d9', '#ffffff'],
      ['#55b757', '#7acb62', '#f0483e'],
      ['#e07a35', '#f6be4b', '#c9432c'],
      ['#cfe3f2', '#ffffff', '#9fc6e6'],
    ] as const);
    p.rod('#8a5a33', at(0, 0, 0), at(0, 0.9, 0), 0.13 * s, 0.1 * s);
    p.ball(low, at(0, 1.2, 0), [0.68 * s, 0.56 * s, 0.62 * s]);
    p.ball(high, at(0.1, 1.5, 0.05), [0.46 * s, 0.36 * s, 0.44 * s]);
    for (const [x, y, z] of [
      [-0.36, 1.16, 0.5],
      [0.1, 1.02, 0.6],
      [0.44, 1.26, 0.42],
    ] as const)
      p.ball(dots, at(x, y, z), 0.09 * s);
  }),
  /** One small door standing in the grass, ajar, with light behind it. */
  tinyDoor: prop(1, (p, at, s, pick) => {
    const c = pick(['#8fc3ea', '#f3a273', '#a3d592', '#f7a3bd', '#b58cf0']);
    p.box('#b5733f', at(0, 0.44, 0), [0.66 * s, 0.88 * s, 0.12 * s]);
    p.box('#ffe489', at(0, 0.42, 0.05), [0.5 * s, 0.74 * s, 0.06 * s]);
    p.box(c, at(-0.13, 0.42, 0.24), [0.5 * s, 0.74 * s, 0.05 * s], [0, -0.95, 0]);
    p.ball(GOLD, at(0.02, 0.42, 0.42), 0.05 * s);
    p.star('#ffffff', at(0.1, 0.46, 0.1), 0.13 * s);
  }),
  /** A leaf torn off a calendar, on a stick. */
  leafPage: prop(1.1, (p, at, s, pick) => {
    const c = pick(['#d8433b', '#4f86d9', '#3f9d62', '#8a63c9']);
    p.rod(WOOD, at(0, 0, 0), at(0, 0.4, 0), 0.045 * s);
    p.box('#fffaf0', at(0, 0.7, 0), [0.7 * s, 0.68 * s, 0.07 * s], [-0.12, 0, 0.05]);
    p.box(c, at(-0.01, 0.95, 0.01), [0.72 * s, 0.17 * s, 0.1 * s], [-0.12, 0, 0.05]);
    for (let day = 0; day < 6; day++)
      p.box(
        day === 4 ? GOLD : '#9fb4cc',
        at(-0.2 + (day % 3) * 0.2, 0.74 - Math.floor(day / 3) * 0.2, 0.05),
        [0.12 * s, 0.12 * s, 0.04 * s],
        [-0.12, 0, 0.05],
      );
  }),
  /** A tiny house with a bright roof, far off. */
  cottage: prop(1.1, (p, at, s, pick) => {
    const roof = pick(['#d8433b', '#3f7fd0', '#8a5fc4', '#f08a2c']);
    p.box('#fff4dc', at(0, 0.3, 0), [0.66 * s, 0.6 * s, 0.56 * s]);
    for (const side of [-1, 1])
      p.box(roof, at(side * 0.22, 0.76, 0), [0.64 * s, 0.1 * s, 0.76 * s], [0, 0, -side * 0.72]);
    p.dome('#7a4a26', at(0, 0, 0.28), [0.12 * s, 0.34 * s, 0.04 * s]);
    p.ball('#ffe9a0', at(0.2, 0.42, 0.28), 0.07 * s);
  }),
  /** A railway signal with its arm down: the line is clear. */
  signal: prop(1.6, (p, at, s) => {
    p.rod('#ffffff', at(0, 0, 0), at(0, 1.5, 0), 0.055 * s);
    p.ball(GOLD, at(0, 1.56, 0), 0.09 * s);
    p.box('#d3283a', at(-0.26, 1.18, 0.06), [0.56 * s, 0.16 * s, 0.05 * s], [0, 0, 0.6]);
    p.box('#ffffff', at(-0.38, 1.1, 0.07), [0.08 * s, 0.165 * s, 0.05 * s], [0, 0, 0.6]);
    p.box('#3b2b28', at(0.12, 1.2, 0.02), [0.18 * s, 0.4 * s, 0.12 * s]);
    p.ball('#37d67a', at(0.12, 1.11, 0.09), 0.07 * s).ball(
      '#7a2a2a',
      at(0.12, 1.29, 0.09),
      0.06 * s,
    );
  }),
  /** Where the engine drinks: a wooden tank on legs with its spout. */
  waterTower: prop(1.7, (p, at, s) => {
    for (const x of [-0.26, 0.26])
      for (const z of [-0.2, 0.2]) p.rod(DARK_WOOD, at(x, 0, z), at(x * 0.86, 0.8, z), 0.05 * s);
    p.can('#b97d47', at(0, 1.08, 0), 0.42 * s, 0.56 * s);
    for (const y of [0.92, 1.24]) p.can('#5a4a46', at(0, y, 0), 0.435 * s, 0.05 * s);
    p.cone('#c8372d', at(0, 1.52, 0), 0.5 * s, 0.34 * s);
    p.rod('#5a4a46', at(0.34, 0.98, 0.1), at(0.72, 0.72, 0.16), 0.06 * s);
  }),
  /** Spare sleepers, stacked beside the line. */
  sleepers: prop(0.7, (p, at, s) => {
    for (const [x, y] of [
      [-0.24, 0.1],
      [0, 0.1],
      [0.24, 0.1],
      [-0.12, 0.29],
      [0.12, 0.29],
    ] as const)
      p.box(y > 0.2 ? '#a07048' : DARK_WOOD, at(x, y, 0), [0.2 * s, 0.17 * s, 0.9 * s]);
  }),
  /** A paper lantern on the ground: a sun, or a moon. */
  paperLantern: prop(0.75, (p, at, s, pick) => {
    const sun = pick([true, false]);
    if (sun)
      for (let ray = 0; ray < 8; ray++) {
        const angle = (ray / 8) * Math.PI * 2;
        p.cone(
          '#f08a24',
          at(Math.cos(angle) * 0.36, 0.34 + Math.sin(angle) * 0.36, 0),
          0.1 * s,
          0.22 * s,
          [0, 0, angle - Math.PI / 2],
        );
      }
    p.ball(sun ? '#ffd23f' : '#a9d4ff', at(0, 0.34, 0), 0.3 * s);
    p.can(sun ? '#b4600a' : '#5f7fe0', at(0, 0.04, 0), 0.2 * s, 0.08 * s);
  }),
  /** A small igloo with a light in its door. */
  igloo: prop(0.9, (p, at, s) => {
    p.dome('#f9fdff', at(0, 0, 0), [0.62 * s, 0.6 * s, 0.6 * s]);
    p.dome('#cfe6f4', at(0.05, 0, 0.44), [0.28 * s, 0.34 * s, 0.26 * s]);
    p.dome('#ffcf5a', at(0.05, 0, 0.6), [0.17 * s, 0.23 * s, 0.13 * s]);
  }),
  /** Blocks of clear ice, cut for the next igloo. */
  iceBlocks: prop(0.75, (p, at, s) => {
    for (const [x, y, z, turn] of [
      [-0.28, 0.17, 0, 0.15],
      [0.3, 0.17, 0.06, -0.2],
      [0.02, 0.5, 0.02, 0.4],
    ] as const)
      p.box('#8fd3f2', at(x, y, z), [0.48 * s, 0.33 * s, 0.38 * s], [0, turn, 0]);
  }),
  /** A buoy that marks the way for the ferries. */
  buoy: prop(1.1, (p, at, s) => {
    p.can('#e2574c', at(0, 0.16, 0), 0.3 * s, 0.3 * s).can(
      '#ffffff',
      at(0, 0.36, 0),
      0.24 * s,
      0.14 * s,
    );
    p.cone('#e2574c', at(0, 0.66, 0), 0.2 * s, 0.5 * s).ball('#ffcf5a', at(0, 0.98, 0), 0.12 * s);
  }),
  /** Lily pads on a puddle, one of them in bloom. */
  lilyPads: prop(0.35, (p, at, s) => {
    p.patch('#4a78c8', at(0, 0.03, 0), 0.62 * s, 0.46 * s);
    for (const [x, z, r] of [
      [-0.24, 0.06, 0.25],
      [0.26, -0.1, 0.22],
      [0.16, 0.24, 0.15],
    ] as const)
      p.can('#8fd47a', at(x, 0.07, z), r * s, 0.05 * s);
    p.gem('#ffb3d0', at(-0.24, 0.19, 0.06), 0.13 * s);
  }),
  /** A branching coral, pink, orange or violet. */
  coral: prop(1.1, (p, at, s, pick) => {
    const color = pick(['#ff6f8f', '#ff9a4d', '#b07cf0']);
    for (const [x, y, r, dx, dy] of [
      [0, 0, 0.13, 0, 0.6],
      [0, 0.45, 0.1, -0.32, 0.4],
      [0, 0.5, 0.1, 0.3, 0.5],
      [0, 0.25, 0.09, 0.42, 0.22],
    ] as const) {
      p.rod(color, at(x, y, 0), at(x + dx, y + dy, 0), r * s, r * 0.8 * s);
      p.ball(color, at(x + dx, y + dy, 0), r * 1.25 * s);
    }
  }),
  /** Long leaves of sea grass. */
  seaGrass: prop(1, (p, at, s) => {
    for (const [x, z, h, lean] of [
      [-0.2, 0.05, 0.7, -0.14],
      [0, -0.05, 1, 0.1],
      [0.2, 0.08, 0.8, 0.18],
      [0.08, 0.2, 0.5, -0.08],
    ] as const)
      p.rod(x < 0.1 ? '#2fa88a' : '#57c78f', at(x, 0, z), at(x + lean, h, z), 0.08 * s, 0.03 * s);
  }),
  /** An open shell with its pearl. */
  seaShell: prop(0.6, (p, at, s) => {
    p.ball('#ffd3e4', at(0, 0.1, 0.08), [0.36 * s, 0.1 * s, 0.28 * s]);
    p.ball('#ffb3cf', at(0, 0.34, -0.18), [0.38 * s, 0.32 * s, 0.09 * s], [-0.35, 0, 0]);
    p.ball('#ffffff', at(0, 0.24, 0.08), 0.12 * s);
  }),
  beads: prop(1.3, (p, at, s) => {
    p.rod(WOOD, at(0, 0, 0), at(0, 1.25, 0), 0.05 * s);
    for (let bead = 0; bead < 5; bead++)
      p.ball(bead % 2 ? '#ffc62e' : '#ea4b50', at(0, 0.28 + bead * 0.22, 0), 0.13 * s);
  }),
  coins: prop(0.4, (p, at, s) => {
    for (const [x, z, h] of [
      [-0.2, 0, 3],
      [0.12, -0.08, 5],
      [0.1, 0.24, 2],
    ] as const)
      for (let coin = 0; coin < h; coin++)
        p.can(coin % 2 ? '#ffe07a' : '#f5b82e', at(x, 0.04 + coin * 0.07, z), 0.15 * s, 0.065 * s);
  }),
  /** Dark cave rock, lit purple. */
  caveRock: prop(1.1, (p, at, s) => {
    p.gem('#5b4a78', at(0, 0.36, 0), [0.5 * s, 0.75 * s, 0.42 * s], [0.1, 0.5, 0.1]);
    p.gem('#75619a', at(0.38, 0.2, 0.12), [0.32 * s, 0.42 * s, 0.3 * s], [0, 0.9, -0.2]);
  }),
  torch: prop(1.3, (p, at, s) => {
    p.rod(DARK_WOOD, at(0, 0, 0), at(0, 0.85, 0), 0.07 * s, 0.07 * s);
    p.cone('#ff8a3d', at(0, 1.05, 0), 0.17 * s, 0.45 * s).cone(
      '#ffe066',
      at(0, 0.99, 0.08),
      0.1 * s,
      0.28 * s,
    );
  }),
} as const;

function prop(height: number, draw: Draw) {
  return { height, draw };
}

export const isProp = (name: string): name is Prop => name in PROPS;
export const propHeight = (name: Prop): number => PROPS[name].height;

/** Stands one prop with its foot at (x, y, z). */
export function addProp(
  p: Parts,
  name: Prop,
  x: number,
  y: number,
  z: number,
  s: number,
  random: () => number,
) {
  const pick: Pick = (options) => options[Math.floor(random() * options.length)]!;
  PROPS[name].draw(p, (dx, dy, dz) => [x + dx * s, y + dy * s, z + dz * s], s, pick);
}
