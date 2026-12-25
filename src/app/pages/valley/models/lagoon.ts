import type { CreatureId, ThingId } from '../../../core/valley/lands';
import { type CreatureModel, type DrawThing, face, smile } from './face';

/** The lagoon: sand, shells and the sea. */

const SAND = '#f3d9a0';
const DEEP_SAND = '#dfbd7c';

export const LAGOON_THINGS = {
  shells(p) {
    p.ball(SAND, [0, 0.03, 0], [0.7, 0.1, 0.5]);
    // A big fan shell, a snail shell and a small one.
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.3;
      p.ball(
        i % 2 ? '#ff9db8' : '#ffc3d2',
        [-0.18 + Math.sin(a) * 0.3, 0.2 + Math.cos(a) * 0.32, 0.02],
        [0.085, 0.27, 0.09],
        [0, 0, -a],
      );
    }
    p.ball('#ff86a8', [-0.18, 0.14, 0.05], [0.17, 0.1, 0.12]);
    [0.24, 0.18, 0.12, 0.07].forEach((r, i) =>
      p.ball(
        i % 2 ? '#ffe2b0' : '#f7a65c',
        [0.42 + i * 0.035, 0.2 + i * 0.15, 0.08],
        [r, r * 0.7, r],
      ),
    );
    p.ball('#b9e4f2', [0.12, 0.12, 0.36], [0.14, 0.09, 0.1]);
    p.ball('#fff6e2', [-0.5, 0.11, 0.26], [0.1, 0.07, 0.08]);
  },
  sandcastle(p) {
    p.ball(SAND, [0, 0.02, 0], [0.85, 0.12, 0.6]);
    p.can(SAND, [0, 0.28, 0], 0.46, 0.5);
    p.can(DEEP_SAND, [0, 0.54, 0], 0.49, 0.07);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      p.box(SAND, [Math.cos(a) * 0.43, 0.63, Math.sin(a) * 0.43], [0.13, 0.13, 0.13], [0, -a, 0]);
    }
    for (const [x, z, h] of [
      [-0.52, 0.12, 0.72],
      [0.52, 0.12, 0.72],
      [0, -0.12, 1.02],
    ] as const) {
      p.can(SAND, [x, h / 2, z], 0.19, h);
      p.can(DEEP_SAND, [x, h, z], 0.22, 0.06);
      p.cone('#5cc8f2', [x, h + 0.2, z], 0.22, 0.36);
    }
    p.rod('#ffffff', [0, 1.36, -0.12], [0, 1.68, -0.12], 0.02);
    p.box('#ff5f7f', [0.13, 1.59, -0.12], [0.26, 0.16, 0.02]);
    p.ball('#9b7440', [0, 0.18, 0.44], [0.13, 0.2, 0.06]);
    p.ball('#ff9db8', [-0.3, 0.36, 0.38], 0.05);
    p.ball('#ffffff', [0.3, 0.32, 0.38], 0.045);
    // A bucket.
    p.can('#ff7f50', [0.68, 0.14, 0.42], 0.13, 0.24).can(
      '#ffb38f',
      [0.68, 0.27, 0.42],
      0.145,
      0.04,
    );
  },
  parasol(p) {
    p.ball(SAND, [0, 0.02, 0], [0.8, 0.1, 0.56]);
    p.rod('#f8f2e4', [0.05, 0, -0.1], [-0.12, 1.5, -0.1], 0.045);
    p.dome('#ff5f7f', [-0.12, 1.16, -0.1], [0.86, 0.42, 0.86], [0, 0, 0.11]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      p.ball(
        '#ffffff',
        [-0.14 + Math.cos(a) * 0.44, 1.35, -0.1 + Math.sin(a) * 0.44],
        [0.17, 0.24, 0.17],
      );
    }
    p.ball('#ffc93d', [-0.17, 1.6, -0.1], 0.075);
    // A towel, and a ball.
    p.box('#5cc8f2', [0.1, 0.12, 0.3], [0.95, 0.04, 0.42]);
    for (const x of [-0.25, 0.1, 0.45]) p.box('#ffffff', [x, 0.125, 0.3], [0.11, 0.045, 0.425]);
    p.ball('#ffd84d', [0.66, 0.27, 0.05], 0.2);
    p.ball('#ff5f7f', [0.66, 0.27, 0.05], [0.09, 0.206, 0.206]);
  },
  palm(p) {
    p.ball(SAND, [0, 0.02, 0], [0.62, 0.12, 0.48]);
    let [x, y] = [-0.2, 0];
    for (let i = 0; i < 8; i++) {
      const next = [x + 0.012 * i + 0.012, y + 0.21] as const;
      p.rod(i % 2 ? '#b07b48' : '#c08d57', [x, y, 0], [next[0], next[1], 0], 0.13 - i * 0.006);
      [x, y] = next;
    }
    for (let leaf = 0; leaf < 8; leaf++) {
      const a = (leaf / 8) * Math.PI * 2 + 0.2;
      for (let i = 0; i < 5; i++) {
        const out = 0.12 + i * 0.17;
        const drop = 0.13 - i * i * 0.045;
        p.ball(
          leaf % 2 ? '#3fa95a' : '#5cc466',
          [x + Math.cos(a) * out, y + drop, Math.sin(a) * out],
          [0.16, 0.055, 0.12 - i * 0.012],
          [0, -a, -0.15 - i * 0.16],
        );
      }
    }
    for (const [dx, dz] of [
      [-0.12, 0.12],
      [0.12, 0.13],
      [0, -0.1],
    ] as const)
      p.ball('#8a5a33', [x + dx, y - 0.06, dz], 0.115);
    p.ball('#8a5a33', [0.36, 0.16, 0.26], 0.12);
  },
  coral(p) {
    p.ball('#e6c58c', [0, 0.04, 0], [0.7, 0.13, 0.5]);
    const branch = (x: number, z: number, color: string, tall: number) => {
      p.rod(color, [x, 0, z], [x, tall, z], 0.1, 0.08).ball(color, [x, tall, z], 0.1);
      for (const [side, from] of [
        [-1, 0.35],
        [1, 0.55],
      ] as const) {
        const tip = [x + side * 0.24, tall * from + 0.36, z + 0.04] as const;
        p.rod(color, [x, tall * from, z], [tip[0], tip[1] - 0.12, tip[2]], 0.07);
        p.rod(color, [tip[0], tip[1] - 0.12, tip[2]], tip, 0.065).ball(color, tip, 0.075);
      }
    };
    branch(-0.34, 0, '#ff7f7a', 0.92);
    branch(0.32, -0.12, '#b48cf2', 1.12);
    branch(0.05, 0.22, '#ffb84d', 0.6);
    p.ball('#ff9cc8', [0.55, 0.15, 0.24], [0.2, 0.17, 0.18]);
    for (const [x, y, z] of [
      [-0.6, 0.6, 0.2],
      [0.02, 1.05, 0.18],
      [0.62, 0.8, 0.12],
    ] as const)
      p.ball('#d9f5ff', [x, y, z], 0.05);
  },
  chest(p) {
    p.ball(SAND, [0, 0.02, 0], [0.85, 0.12, 0.6]);
    p.box('#a3683a', [0, 0.3, 0], [1.02, 0.5, 0.62]);
    for (const x of [-0.42, 0.42]) p.box('#ffcb3d', [x, 0.31, 0], [0.11, 0.53, 0.65]);
    p.can('#b97a45', [0, 0.72, -0.26], 0.31, 1.02, [0.5, 0, Math.PI / 2]);
    for (const x of [-0.42, 0.42])
      p.can('#ffcb3d', [x, 0.72, -0.26], 0.33, 0.11, [0.5, 0, Math.PI / 2]);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const r = 0.4 * Math.sqrt(i / 18);
      p.ball(
        i % 5 === 2 ? '#ff5f8f' : i % 5 === 4 ? '#4fc3f0' : '#ffd24d',
        [Math.cos(a) * r, 0.62 - r * 0.2, 0.06 + Math.sin(a) * r * 0.5],
        [0.1, 0.07, 0.1],
      );
    }
    p.box('#ffcb3d', [0, 0.46, 0.33], [0.2, 0.22, 0.05]).ball('#5a3a22', [0, 0.45, 0.37], 0.035);
    p.ball('#ffd24d', [0.66, 0.12, 0.32], [0.1, 0.05, 0.1]);
    p.ball('#ffd24d', [-0.6, 0.12, 0.38], [0.1, 0.05, 0.1]);
  },
  rowboat(p) {
    p.ball('#4db8e8', [0, 0.02, 0], [1, 0.09, 0.7]);
    p.ball('#8fdcf7', [-0.45, 0.075, 0.4], [0.3, 0.03, 0.1]);
    p.dome('#e35d4f', [0, 0.5, 0], [0.86, 0.42, 0.4], [Math.PI, 0, 0]);
    p.can('#8a5a33', [0, 0.485, 0], 0.36, 0.03);
    p.ball('#9b6a3e', [0, 0.46, 0], [0.74, 0.05, 0.31]);
    p.ring('#ffffff', [0, 0.5, 0], 0.39, 0.035, [Math.PI / 2, 0, 0]);
    for (const side of [-1, 1])
      p.box('#ffffff', [side * 0.6, 0.5, 0], [0.42, 0.05, 0.05], [0, side * 0.6, 0]);
    p.box('#c98f56', [-0.2, 0.51, 0], [0.14, 0.05, 0.62]).box(
      '#c98f56',
      [0.25, 0.51, 0],
      [0.14, 0.05, 0.62],
    );
    p.rod('#8a5a33', [0.02, 0.45, 0], [0.02, 1.42, 0], 0.04);
    p.cone('#fffaf0', [0.03, 0.98, 0], 0.4, 0.82, [0, Math.PI / 4, 0]);
    p.box('#ffc93d', [0.16, 1.5, 0], [0.28, 0.15, 0.02]);
    p.rod('#c98f56', [0.3, 0.55, 0.15], [0.62, 0.1, 0.66], 0.03);
    p.ball('#c98f56', [0.65, 0.07, 0.7], [0.1, 0.04, 0.14]);
  },
  lighthouse(p) {
    p.ball('#a9b0bd', [0, 0.06, 0], [0.7, 0.2, 0.55]);
    p.ball('#c1c7d1', [0.4, 0.1, 0.25], [0.25, 0.16, 0.2]);
    const bands = ['#ffffff', '#ee5a50', '#ffffff', '#ee5a50', '#ffffff'];
    bands.forEach((color, i) =>
      p.rod(
        color,
        [0, 0.12 + i * 0.27, 0],
        [0, 0.4 + i * 0.27, 0],
        0.36 - i * 0.03,
        0.33 - i * 0.03,
      ),
    );
    p.can('#5b6480', [0, 1.5, 0], 0.32, 0.07);
    p.can('#ffe27a', [0, 1.67, 0], 0.19, 0.28);
    p.ball('#fff8cf', [0, 1.67, 0.12], [0.12, 0.13, 0.1]);
    p.cone('#ee5a50', [0, 1.94, 0], 0.29, 0.3).ball('#ffcb3d', [0, 2.12, 0], 0.055);
    p.ball('#6b4a30', [0, 0.3, 0.33], [0.12, 0.19, 0.06]);
    p.ball('#8fd6f5', [0, 0.92, 0.27], [0.08, 0.1, 0.05]);
    for (const side of [-1, 1])
      p.cone('#fff3b8', [side * 0.56, 1.67, 0], 0.16, 0.6, [0, 0, side * (Math.PI / 2)]);
  },
} satisfies Partial<Record<ThingId, DrawThing>>;

export const LAGOON_CREATURES = {
  crab: {
    fur: '#f0563f',
    light: '#ffb199',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.42, 0], [0.5, 0.33, 0.36]);
      p.ball(light, [0, 0.33, 0.16], [0.34, 0.2, 0.22]);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          p.rod(
            fur,
            [side * 0.34, 0.3, 0.16 - i * 0.16],
            [side * (0.62 + i * 0.03), 0.03, 0.26 - i * 0.24],
            0.05,
          );
        // Claws up in the air.
        p.rod(fur, [side * 0.42, 0.45, 0.1], [side * 0.68, 0.72, 0.16], 0.07);
        p.ball(fur, [side * 0.72, 0.92, 0.16], [0.2, 0.22, 0.13], [0, 0, side * -0.4]);
        p.ball(light, [side * 0.67, 1.04, 0.2], [0.07, 0.14, 0.1], [0, 0, side * 0.3]);
        p.rod(fur, [side * 0.15, 0.65, 0.12], [side * 0.16, 0.9, 0.16], 0.045);
        p.ball('#ffffff', [side * 0.16, 0.97, 0.17], 0.115);
      }
      face(p, 0.97, 0.26, { spread: 0.155, size: 0.062, cheeks: false });
      for (const side of [-1, 1]) p.ball('#ff9d8c', [side * 0.27, 0.45, 0.29], [0.07, 0.05, 0.04]);
      smile(p, 0.44, 0.37, 0.1);
    },
  },
  starfish: {
    fur: '#ff9a4d',
    light: '#ffd9a8',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.62, 0], [0.36, 0.36, 0.2]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const tip = [Math.sin(a), Math.cos(a)] as const;
        p.ball(fur, [tip[0] * 0.38, 0.62 + tip[1] * 0.38, 0], [0.19, 0.34, 0.16], [0, 0, -a]);
        p.ball(fur, [tip[0] * 0.6, 0.62 + tip[1] * 0.6, 0], 0.125);
        for (const r of [0.34, 0.5])
          p.ball(light, [tip[0] * r, 0.62 + tip[1] * r, 0.155], [0.05, 0.05, 0.03]);
      }
      face(p, 0.68, 0.2, { spread: 0.12, size: 0.062 });
      smile(p, 0.54, 0.205, 0.07);
    },
  },
  parrot: {
    fur: '#e8413f',
    light: '#fff0d8',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.52, 0], [0.32, 0.42, 0.3]);
      p.ball(light, [0, 0.46, 0.14], [0.21, 0.28, 0.19]);
      p.ball(fur, [0, 1.06, 0.02], [0.29, 0.28, 0.27]);
      for (const side of [-1, 1]) {
        p.ball('#2f8fe0', [side * 0.32, 0.55, -0.03], [0.1, 0.33, 0.19], [0, 0, side * 0.22]);
        p.ball('#ffc93d', [side * 0.36, 0.36, -0.05], [0.07, 0.2, 0.13], [0, 0, side * 0.22]);
        p.ball('#fffaf2', [side * 0.13, 1.07, 0.2], [0.1, 0.12, 0.08]);
        p.ball('#8d8a94', [side * 0.13, 0.06, 0.12], [0.1, 0.05, 0.14]);
      }
      p.ball('#2f3040', [0, 0.98, 0.32], [0.09, 0.13, 0.11], [0.5, 0, 0]);
      p.ball('#4b4c60', [0, 1.02, 0.28], [0.1, 0.07, 0.09]);
      face(p, 1.09, 0.27, { spread: 0.13, size: 0.05, cheeks: false });
      p.ball('#ffc93d', [0, 1.36, -0.02], [0.05, 0.16, 0.06], [-0.4, 0, 0]);
      p.ball('#2f8fe0', [0.08, 1.33, -0.05], [0.045, 0.14, 0.05], [-0.5, 0, -0.5]);
      p.ball(fur, [-0.08, 1.33, -0.05], [0.045, 0.14, 0.05], [-0.5, 0, 0.5]);
      p.ball('#2f8fe0', [0, 0.22, -0.36], [0.12, 0.08, 0.34], [0.6, 0, 0]);
    },
  },
  turtle: {
    fur: '#7cc86a',
    light: '#c7ecaa',
    draw(p, fur, light) {
      p.ball('#b98148', [0, 0.38, -0.08], [0.52, 0.42, 0.46]);
      p.ball('#e9c98c', [0, 0.24, -0.04], [0.5, 0.16, 0.47]);
      for (const [x, y, z] of [
        [0, 0.8, -0.06],
        [-0.3, 0.66, 0.06],
        [0.3, 0.66, 0.06],
        [0, 0.7, -0.36],
        [-0.36, 0.56, -0.26],
        [0.36, 0.56, -0.26],
      ] as const)
        p.ball('#8f5f33', [x, y - 0.02, z], [0.13, 0.05, 0.12], [z * -1.3, 0, x * -1.9]);
      for (const side of [-1, 1]) {
        p.ball(fur, [side * 0.42, 0.12, 0.28], [0.18, 0.11, 0.2]);
        p.ball(fur, [side * 0.42, 0.12, -0.38], [0.16, 0.1, 0.17]);
      }
      p.rod(fur, [0, 0.3, 0.28], [0, 0.62, 0.46], 0.14, 0.13);
      p.ball(fur, [0, 0.78, 0.5], [0.28, 0.26, 0.26]);
      p.ball(light, [0, 0.69, 0.62], [0.17, 0.11, 0.15]);
      face(p, 0.84, 0.71, { spread: 0.13, size: 0.06 });
      smile(p, 0.68, 0.77, 0.07);
    },
  },
  flamingo: {
    fur: '#ff8fb4',
    light: '#ffd3e0',
    draw(p, fur, light) {
      p.rod('#f0688f', [0.05, 0, 0.02], [0.05, 0.5, 0], 0.035);
      p.rod('#f0688f', [-0.08, 0.5, 0], [-0.2, 0.32, 0.12], 0.033);
      p.rod('#f0688f', [-0.2, 0.32, 0.12], [0, 0.26, 0.1], 0.033);
      p.ball('#f0688f', [0.06, 0.03, 0.08], [0.1, 0.03, 0.13]);
      p.ball(fur, [0, 0.66, -0.06], [0.33, 0.26, 0.4]);
      p.ball(light, [0, 0.6, 0.12], [0.2, 0.16, 0.2]);
      for (const side of [-1, 1])
        p.ball('#f0688f', [side * 0.3, 0.7, -0.14], [0.08, 0.17, 0.3], [0.2, 0, 0]);
      p.rod(fur, [0, 0.74, 0.24], [0, 1, 0.38], 0.09, 0.08);
      p.rod(fur, [0, 1, 0.38], [0, 1.28, 0.26], 0.08, 0.08);
      p.ball(fur, [0, 1, 0.38], 0.085);
      p.ball(fur, [0, 1.38, 0.28], [0.21, 0.2, 0.21]);
      p.ball(light, [0, 1.29, 0.47], [0.09, 0.08, 0.13]);
      p.ball('#2f2a3a', [0, 1.23, 0.58], [0.07, 0.09, 0.07]);
      face(p, 1.42, 0.45, { spread: 0.1, size: 0.05 });
    },
  },
  octopus: {
    fur: '#9d7bea',
    light: '#ddcdff',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.82, 0], [0.42, 0.44, 0.38]);
      p.ball(fur, [0, 0.42, 0], [0.32, 0.22, 0.3]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        p.rod(fur, [c * 0.2, 0.36, s * 0.18], [c * 0.44, 0.1, s * 0.4], 0.1, 0.09);
        p.ball(fur, [c * 0.44, 0.1, s * 0.4], 0.095);
        p.rod(fur, [c * 0.44, 0.1, s * 0.4], [c * 0.62, 0.16, s * 0.54], 0.09, 0.06);
        p.ball(light, [c * 0.62, 0.19, s * 0.54], 0.07);
      }
      p.ball(light, [-0.16, 1.14, 0.16], [0.09, 0.06, 0.05]);
      p.ball(light, [0.04, 1.2, 0.1], [0.06, 0.04, 0.05]);
      face(p, 0.8, 0.36, { spread: 0.15, size: 0.078 });
      smile(p, 0.63, 0.35, 0.08);
    },
  },
  seal: {
    fur: '#8fa3bd',
    light: '#dde7f2',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.42, -0.02], [0.4, 0.44, 0.42]);
      p.ball(fur, [0, 0.2, -0.36], [0.3, 0.18, 0.36]);
      for (const side of [-1, 1]) {
        p.ball(fur, [side * 0.17, 0.13, -0.72], [0.15, 0.05, 0.18], [0, side * 0.5, 0]);
        p.ball(fur, [side * 0.44, 0.12, 0.14], [0.22, 0.06, 0.14], [0, side * -0.4, side * -0.2]);
      }
      p.ball(light, [0, 0.4, 0.2], [0.27, 0.32, 0.24]);
      p.ball(fur, [0, 0.98, 0.1], [0.32, 0.29, 0.3]);
      for (const side of [-1, 1]) {
        p.ball(light, [side * 0.08, 0.88, 0.37], [0.1, 0.08, 0.08]);
        for (const lift of [-0.03, 0.03])
          p.rod('#5c6a80', [side * 0.14, 0.88, 0.4], [side * 0.32, 0.88 + lift, 0.38], 0.008);
      }
      p.ball('#2a2535', [0, 0.95, 0.43], [0.06, 0.045, 0.04]);
      face(p, 1.05, 0.36, { spread: 0.14, size: 0.066 });
      // A beach ball on its nose would be too much; it wears a little cap of sea foam instead.
      p.ball('#ffffff', [0, 1.27, 0.06], [0.14, 0.06, 0.13]).ball(
        '#ffffff',
        [0.08, 1.31, 0.05],
        0.06,
      );
    },
  },
} satisfies Partial<Record<CreatureId, CreatureModel>>;
