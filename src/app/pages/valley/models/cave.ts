import type { CreatureId, ThingId } from '../../../core/valley/lands';
import { type CreatureModel, type DrawThing, face, smile } from './face';

/** The crystal cave: dark stone, and everything in it glows. */

const STONE = '#6c6390';
const PALE_STONE = '#8d84b4';

export const CAVE_THINGS = {
  glowshroom(p) {
    p.ball('#4f8f86', [0, 0.03, 0], [0.62, 0.1, 0.48]);
    const one = (x: number, z: number, s: number, cap: string, dot: string) => {
      p.rod('#dff8f2', [x, 0, z], [x + 0.05 * s, 0.75 * s, z], 0.1 * s, 0.075 * s);
      p.dome(cap, [x + 0.05 * s, 0.68 * s, z], [0.42 * s, 0.4 * s, 0.42 * s]);
      p.ball('#eafff9', [x + 0.05 * s, 0.68 * s, z], [0.35 * s, 0.05 * s, 0.35 * s]);
      for (const [dx, dy, dz] of [
        [0.18, 0.9, 0.26],
        [-0.14, 0.86, 0.32],
        [0.04, 1.02, 0.14],
      ] as const)
        p.ball(dot, [x + dx * s, dy * s, z + dz * s], 0.06 * s);
    };
    one(-0.05, -0.08, 1.35, '#36d6c3', '#d9fff8');
    one(0.5, 0.14, 0.85, '#b07cf5', '#f1e2ff');
    one(-0.5, 0.22, 0.7, '#58b7ff', '#e0f4ff');
    for (const [x, y] of [
      [-0.55, 1.2],
      [0.62, 1.1],
      [0.36, 1.5],
    ] as const)
      p.ball('#b9fff0', [x, y, 0.1], 0.04);
  },
  moss(p) {
    p.ball(STONE, [0, 0.18, -0.05], [0.72, 0.26, 0.5]);
    p.ball('#5fbf7a', [0, 0.33, 0], [0.64, 0.2, 0.46]);
    p.ball('#83dc8c', [-0.26, 0.45, 0.12], [0.3, 0.16, 0.26]);
    p.ball('#4aa56b', [0.32, 0.4, 0.14], [0.28, 0.15, 0.24]);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      const r = 0.52 * Math.sqrt(i / 12);
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.65];
      const tall = 0.72 + (i % 3) * 0.13;
      p.rod('#a5f0a0', [x, 0.42, z], [x * 1.15, tall, z], 0.014);
      p.ball(i % 2 ? '#fff29c' : '#a5f5e8', [x * 1.15, tall, z], 0.05);
    }
  },
  torch(p) {
    p.ball(STONE, [0, 0.08, 0], [0.42, 0.2, 0.36]).ball(
      PALE_STONE,
      [0.24, 0.08, 0.16],
      [0.2, 0.13, 0.16],
    );
    p.rod('#8a5a33', [0, 0, 0], [0, 1.08, 0], 0.09, 0.11);
    for (const y of [0.45, 0.98]) p.can('#ffcb3d', [0, y, 0], 0.125, 0.06);
    p.can('#5b4a66', [0, 1.12, 0], 0.19, 0.13);
    p.ball('#4a7dff', [0, 1.28, 0], [0.17, 0.15, 0.17]);
    p.ball('#5fc4ff', [0, 1.4, 0], [0.18, 0.24, 0.18]).cone('#5fc4ff', [0, 1.68, 0], 0.12, 0.34);
    p.ball('#dcf6ff', [0, 1.36, 0.1], [0.09, 0.16, 0.09]);
    for (const [x, y] of [
      [-0.25, 1.7],
      [0.27, 1.55],
      [0.12, 1.98],
    ] as const)
      p.ball('#9fe0ff', [x, y, 0], 0.035);
  },
  crystals(p) {
    p.ball(STONE, [0, 0.08, 0], [0.75, 0.18, 0.52]);
    for (const [x, z, h, r, turn, color] of [
      [0, -0.06, 1.35, 0.23, 0.04, '#b488ff'],
      [-0.36, 0.06, 0.95, 0.19, 0.35, '#ff8fd0'],
      [0.36, 0.02, 1.05, 0.18, -0.32, '#6fd2ff'],
      [0.12, 0.28, 0.62, 0.15, -0.12, '#dcc4ff'],
      [-0.6, 0.18, 0.5, 0.12, 0.6, '#b488ff'],
      [0.62, 0.2, 0.55, 0.13, -0.6, '#ffc2e6'],
    ] as const)
      p.gem(
        color,
        [x - Math.sin(turn) * h * 0.45, h * 0.45, z],
        [r, h * 0.58, r],
        [0, x * 4, turn],
      );
    p.star('#ffffff', [0.2, 1.12, 0.26], 0.09);
    p.star('#ffffff', [-0.5, 0.86, 0.26], 0.07);
  },
  spring(p) {
    p.ball(PALE_STONE, [0, 0.02, 0], [1, 0.14, 0.74]);
    p.ball('#3ad0c5', [0, 0.1, 0], [0.8, 0.08, 0.56]);
    p.ball('#a8fff2', [-0.2, 0.165, 0.14], [0.36, 0.03, 0.14]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      p.ball(
        i % 2 ? STONE : PALE_STONE,
        [Math.cos(a) * 0.9, 0.12, Math.sin(a) * 0.65],
        [0.17, 0.14 + (i % 3) * 0.03, 0.15],
      );
    }
    for (const [x, y, z, r] of [
      [0.1, 0.42, 0, 0.13],
      [-0.12, 0.68, -0.05, 0.17],
      [0.12, 0.98, -0.05, 0.21],
      [-0.06, 1.3, -0.05, 0.16],
    ] as const)
      p.ball('#e8f7fb', [x, y, z], [r, r * 0.75, r]);
    p.ball('#ffffff', [0.38, 0.2, 0.2], 0.07).ball('#ffffff', [0.5, 0.19, 0.08], 0.05);
  },
  cart(p) {
    for (const z of [-0.24, 0.24]) p.rod('#a9b0c4', [-0.95, 0.07, z], [0.95, 0.07, z], 0.035);
    for (const x of [-0.75, -0.25, 0.25, 0.75]) p.box('#7a5236', [x, 0.03, 0], [0.13, 0.05, 0.7]);
    for (const x of [-0.34, 0.34])
      for (const z of [-0.27, 0.27]) {
        p.can('#4d4a63', [x, 0.21, z], 0.16, 0.07, [Math.PI / 2, 0, 0]);
        p.can('#ffcb3d', [x, 0.21, z + Math.sign(z) * 0.03], 0.05, 0.06, [Math.PI / 2, 0, 0]);
      }
    p.box('#9c5f35', [0, 0.52, 0], [1.05, 0.46, 0.6]);
    for (const y of [0.33, 0.73]) p.box('#6d6a86', [0, y, 0], [1.1, 0.07, 0.65]);
    for (const x of [-0.5, 0.5]) p.box('#6d6a86', [x, 0.52, 0.3], [0.08, 0.44, 0.06]);
    const heap = ['#ff6f9f', '#6fd2ff', '#ffd24d', '#b488ff', '#7ef0b0'];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const r = 0.42 * Math.sqrt(i / 13);
      p.gem(
        heap[i % heap.length]!,
        [Math.cos(a) * r, 1.02 - r * 0.5, Math.sin(a) * r * 0.5],
        [0.13, 0.16, 0.13],
        [i, i * 2, 0],
      );
    }
    p.gem('#6fd2ff', [0.78, 0.14, 0.42], [0.1, 0.13, 0.1], [0.3, 0, 0.4]);
  },
  gemtree(p) {
    p.ball(STONE, [0, 0.04, 0], [0.6, 0.14, 0.46]);
    p.rod('#7c6fae', [0, 0, 0], [0.04, 0.95, 0], 0.16, 0.1);
    const tips = [
      [-0.55, 1.22, 0.1, '#ff8fd0'],
      [0.58, 1.28, 0.08, '#6fd2ff'],
      [-0.2, 1.62, 0, '#b488ff'],
      [0.28, 1.72, -0.02, '#ffd24d'],
      [-0.72, 0.86, 0.14, '#7ef0b0'],
      [0.76, 0.9, 0.14, '#ff8fd0'],
      [0.05, 1.3, 0.3, '#7ef0b0'],
    ] as const;
    for (const [x, y, z, color] of tips) {
      p.rod('#7c6fae', [0.02, Math.min(0.9, y * 0.6), 0], [x, y, z], 0.05, 0.03);
      p.gem(color, [x, y, z], [0.17, 0.24, 0.17], [0.2, x * 5, x * -0.5]);
      p.gem('#ffffff', [x - 0.04, y + 0.07, z + 0.1], [0.035, 0.06, 0.03]);
    }
    for (const [x, z] of [
      [-0.36, 0.3],
      [0.4, 0.32],
    ] as const)
      p.gem('#b488ff', [x, 0.16, z], [0.08, 0.11, 0.08]);
  },
  geode(p) {
    p.ball(STONE, [0, 0.62, -0.1], [0.82, 0.72, 0.42]);
    p.ball(PALE_STONE, [-0.5, 0.2, 0.1], [0.34, 0.26, 0.28]);
    p.ball(PALE_STONE, [0.56, 0.18, 0.12], [0.3, 0.22, 0.26]);
    p.ball('#f3e8ff', [0, 0.64, 0.14], [0.62, 0.54, 0.24]);
    p.ball('#7a3fd0', [0, 0.64, 0.24], [0.53, 0.45, 0.18]);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 26);
      p.gem(
        ['#c79bff', '#ff9fe0', '#9f6bf5', '#ffd9f4'][i % 4]!,
        [Math.cos(a) * r * 0.45, 0.64 + Math.sin(a) * r * 0.37, 0.34 + (1 - r) * 0.08],
        [0.08, 0.13, 0.12],
        [Math.PI / 2 - Math.sin(a) * r * 0.6, 0, Math.cos(a) * r * -0.6],
      );
    }
    p.star('#ffffff', [-0.22, 0.88, 0.54], 0.1);
    p.star('#ffffff', [0.28, 0.5, 0.54], 0.07);
  },
} satisfies Partial<Record<ThingId, DrawThing>>;

export const CAVE_CREATURES = {
  snail: {
    fur: '#8fe0c4',
    light: '#d9fff2',
    draw(p, fur, light) {
      // Seen from the side, its head turned to the child.
      p.ball(fur, [0.05, 0.13, 0.05], [0.78, 0.14, 0.28]);
      p.ball(fur, [0.72, 0.1, 0.02], [0.26, 0.09, 0.16]);
      p.rod(fur, [-0.45, 0.16, 0.08], [-0.52, 0.66, 0.14], 0.18, 0.15);
      p.ball(fur, [-0.52, 0.76, 0.16], [0.28, 0.26, 0.24]);
      for (const side of [-1, 1]) {
        p.rod(fur, [side * 0.12 - 0.52, 0.94, 0.14], [side * 0.2 - 0.52, 1.24, 0.16], 0.034);
        p.ball(light, [side * 0.2 - 0.52, 1.27, 0.16], 0.07);
      }
      face(p, 0.8, 0.375, { spread: 0.12, size: 0.062, x: -0.52 });
      smile(p, 0.65, 0.39, 0.06, undefined, -0.52);
      // The shell glows, wound into a spiral.
      p.ball('#a77bf0', [0.22, 0.6, -0.02], [0.5, 0.48, 0.32]);
      for (let i = 0; i < 17; i++) {
        const a = i * 0.62 + 2.6;
        const r = 0.4 - i * 0.022;
        p.ball(
          i % 2 ? '#ffd9f7' : '#ff9fe0',
          [0.22 + Math.cos(a) * r, 0.6 + Math.sin(a) * r, 0.17 + (0.4 - r) * 0.36],
          0.07,
        );
      }
    },
  },
  mole: {
    fur: '#6f5d78',
    light: '#f7b7c4',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.48, 0], [0.42, 0.48, 0.38]);
      p.ball('#9684a0', [0, 0.42, 0.2], [0.27, 0.32, 0.2]);
      p.ball(fur, [0, 0.98, 0.06], [0.33, 0.29, 0.31]);
      p.ball(light, [0, 0.93, 0.42], [0.1, 0.09, 0.12]);
      p.ball('#ff7f9a', [0, 0.95, 0.53], 0.055);
      for (const side of [-1, 1]) {
        p.ball(light, [side * 0.44, 0.5, 0.26], [0.15, 0.17, 0.08], [0, 0, side * -0.3]);
        for (let claw = -1; claw <= 1; claw++)
          p.ball('#fff4e4', [side * 0.46 + claw * 0.075, 0.69, 0.28], [0.03, 0.07, 0.03]);
        p.ball(light, [side * 0.2, 0.06, 0.26], [0.13, 0.06, 0.18]);
      }
      face(p, 1.04, 0.33, { spread: 0.13, size: 0.044 });
      // A miner's helmet with its lamp.
      p.dome('#ffc93d', [0, 1.13, 0.03], [0.33, 0.26, 0.32]).can(
        '#f0a92c',
        [0, 1.13, 0.05],
        0.36,
        0.045,
      );
      p.can('#8d93a8', [0, 1.26, 0.3], 0.1, 0.08, [Math.PI / 2, 0, 0]);
      p.ball('#fffbd6', [0, 1.26, 0.35], [0.08, 0.08, 0.04]);
    },
  },
  beetle: {
    fur: '#36c98f',
    light: '#a8ffd9',
    draw(p, fur, light) {
      p.ball('#33405e', [0, 0.36, 0], [0.42, 0.3, 0.44]);
      for (const side of [-1, 1]) {
        p.ball(fur, [side * 0.17, 0.52, -0.1], [0.3, 0.36, 0.44], [0, side * 0.12, side * -0.2]);
        p.ball(light, [side * 0.27, 0.72, 0.02], [0.08, 0.05, 0.12]);
        p.ball('#ffd24d', [side * 0.24, 0.62, -0.28], 0.075);
        for (let i = 0; i < 3; i++)
          p.rod(
            '#33405e',
            [side * 0.3, 0.26, 0.22 - i * 0.2],
            [side * 0.56, 0.03, 0.32 - i * 0.28],
            0.04,
          );
        p.rod('#33405e', [side * 0.1, 0.86, 0.36], [side * 0.27, 1.16, 0.42], 0.022);
        p.ball('#ffd24d', [side * 0.27, 1.18, 0.42], 0.055);
      }
      p.ball('#4d5f8a', [0, 0.62, 0.36], [0.29, 0.27, 0.24]);
      face(p, 0.68, 0.56, { spread: 0.13, size: 0.066 });
      smile(p, 0.53, 0.595, 0.07, '#dfe8ff');
    },
  },
  gecko: {
    fur: '#ff9a4f',
    light: '#ffe0a8',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.42, 0], [0.28, 0.4, 0.27]);
      p.ball(light, [0, 0.4, 0.13], [0.19, 0.31, 0.17]);
      p.ball(fur, [0, 0.93, 0.08], [0.37, 0.25, 0.31]);
      p.ball(light, [0, 0.83, 0.18], [0.3, 0.12, 0.23]);
      for (const side of [-1, 1]) {
        p.ball(fur, [side * 0.23, 1.12, 0.12], 0.14);
        p.ball('#fff6d0', [side * 0.23, 1.13, 0.2], [0.11, 0.11, 0.07]);
        p.rod(fur, [side * 0.22, 0.55, 0.08], [side * 0.46, 0.42, 0.24], 0.065);
        for (let toe = -1; toe <= 1; toe++) {
          p.ball(light, [side * 0.48 + toe * 0.07, 0.42 + Math.abs(toe) * -0.03, 0.3], 0.048);
          p.ball(light, [side * 0.2 + toe * 0.07, 0.04, 0.34 - Math.abs(toe) * 0.03], 0.05);
        }
        p.ball(fur, [side * 0.2, 0.1, 0.16], [0.12, 0.09, 0.18]);
      }
      face(p, 1.13, 0.26, { spread: 0.23, size: 0.056, cheeks: false });
      smile(p, 0.86, 0.4, 0.15);
      for (const [x, y, z] of [
        [0, 1.16, 0],
        [-0.12, 1.06, -0.14],
        [0.14, 1.04, -0.14],
      ] as const)
        p.ball('#4fd6e0', [x, y, z], [0.065, 0.04, 0.065]);
      let [x, y, z] = [0, 0.2, -0.2];
      for (let i = 0; i < 9; i++) {
        p.ball(i % 3 === 2 ? '#4fd6e0' : fur, [x, y, z], 0.13 - i * 0.01);
        x += Math.sin(i * 0.5) * 0.09;
        z -= 0.05;
        y += i * 0.022;
      }
    },
  },
  bat: {
    fur: '#7a68c8',
    light: '#e3d9ff',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.52, 0], [0.3, 0.36, 0.27]);
      p.ball(light, [0, 0.48, 0.13], [0.19, 0.25, 0.17]);
      p.ball(fur, [0, 0.98, 0.04], [0.33, 0.29, 0.29]);
      for (const side of [-1, 1]) {
        p.cone(fur, [side * 0.21, 1.31, 0], 0.13, 0.36, [0, 0, side * -0.25]);
        p.cone('#ffb3d0', [side * 0.21, 1.29, 0.06], 0.075, 0.25, [0, 0, side * -0.25]);
        // Wings of three stretched panels.
        for (let i = 0; i < 3; i++)
          p.ball(
            i % 2 ? '#5d4ca8' : '#6a58b8',
            [side * (0.38 + i * 0.17), 0.68 + i * 0.05, -0.06],
            [0.13, 0.32 - i * 0.055, 0.035],
            [0, 0, side * (-0.12 - i * 0.12)],
          );
        p.rod(fur, [side * 0.24, 0.78, -0.03], [side * 0.84, 1.08, -0.05], 0.035);
        p.ball('#ffb3d0', [side * 0.12, 0.13, 0.1], [0.08, 0.06, 0.12]);
        p.cone('#ffffff', [side * 0.055, 0.83, 0.33], 0.025, 0.08, [Math.PI, 0, 0]);
      }
      face(p, 1.02, 0.29, { spread: 0.13, size: 0.068 });
      smile(p, 0.88, 0.32, 0.08);
    },
  },
  spider: {
    fur: '#5a86e8',
    light: '#c9dcff',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.62, -0.14], [0.42, 0.4, 0.4]);
      p.ball(light, [0, 0.98, -0.14], [0.13, 0.07, 0.13]);
      for (const side of [-1, 1]) p.ball(light, [side * 0.23, 0.9, -0.08], [0.07, 0.05, 0.08]);
      p.ball(fur, [0, 0.52, 0.26], [0.32, 0.29, 0.26]);
      for (const side of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const z = 0.32 - i * 0.2;
          const knee = [side * 0.66, 0.72 + (i % 2) * 0.05, z * 1.4] as const;
          p.rod('#3c5cb5', [side * 0.26, 0.5, z * 0.6], knee, 0.036);
          p.rod('#3c5cb5', knee, [side * 0.82, 0.06, z * 1.7], 0.034);
          p.ball('#ffb347', [side * 0.82, 0.06, z * 1.7], [0.075, 0.055, 0.095]);
        }
      face(p, 0.56, 0.47, { spread: 0.12, size: 0.074 });
      p.ball('#1e1a2c', [-0.08, 0.74, 0.44], 0.035).ball('#1e1a2c', [0.08, 0.74, 0.44], 0.035);
      smile(p, 0.4, 0.49, 0.07);
      // A little bow.
      for (const side of [-1, 1])
        p.ball('#ff7fb0', [side * 0.09, 0.87, 0.34], [0.085, 0.06, 0.04], [0, 0, side * 0.4]);
      p.ball('#ffd24d', [0, 0.87, 0.36], 0.035);
    },
  },
  glowworm: {
    fur: '#c9ee6a',
    light: '#fbffd0',
    draw(p, fur, light) {
      const links = [
        [0.42, 0.2, -0.4, 0.2],
        [0.2, 0.22, -0.28, 0.23],
        [-0.04, 0.24, -0.1, 0.25],
        [-0.1, 0.36, 0.12, 0.26],
        [0, 0.62, 0.22, 0.24],
      ] as const;
      links.forEach(([x, y, z, r], i) => {
        p.ball(i % 2 ? '#a5d94c' : fur, [x, y, z], r);
        p.ball('#6fa33a', [x - 0.1, y - r * 0.85, z + 0.12], [0.05, 0.05, 0.06]);
      });
      p.ball('#fff27a', [0.6, 0.3, -0.5], [0.2, 0.19, 0.2]);
      p.ball(light, [0.63, 0.34, -0.38], 0.1);
      p.ball(fur, [0, 0.98, 0.26], [0.32, 0.3, 0.28]);
      for (const side of [-1, 1]) {
        p.rod('#6fa33a', [side * 0.12, 1.22, 0.24], [side * 0.2, 1.42, 0.26], 0.024);
        p.ball('#fff27a', [side * 0.2, 1.45, 0.26], 0.07);
      }
      face(p, 1.03, 0.5, { spread: 0.13, size: 0.068 });
      smile(p, 0.88, 0.535, 0.08);
      p.ball(light, [0, 0.62, 0.41], [0.13, 0.14, 0.07]);
    },
  },
  golem: {
    fur: '#8b83ad',
    light: '#c3bbdf',
    draw(p, fur, light) {
      p.gem(fur, [0, 0.62, 0], [0.54, 0.52, 0.42], [0, 0.4, 0]);
      p.ball(fur, [0, 0.6, 0], [0.45, 0.42, 0.36]);
      p.ball(light, [0, 0.52, 0.24], [0.26, 0.24, 0.16]);
      p.gem('#6ff0ff', [0, 0.54, 0.4], [0.12, 0.16, 0.08]);
      p.ball(fur, [0, 1.13, 0.04], [0.35, 0.27, 0.3]);
      p.ball(light, [0, 1.3, 0.1], [0.32, 0.07, 0.24]);
      for (const side of [-1, 1]) {
        p.ball(light, [side * 0.52, 0.86, 0.02], [0.2, 0.18, 0.19]);
        p.ball(fur, [side * 0.62, 0.52, 0.08], [0.17, 0.22, 0.18]);
        p.ball(light, [side * 0.62, 0.28, 0.14], [0.19, 0.16, 0.19]);
        p.ball(fur, [side * 0.24, 0.12, 0.1], [0.21, 0.15, 0.25]);
      }
      for (const [x, y, z, turn] of [
        [-0.2, 1.42, -0.06, 0.3],
        [0.02, 1.5, -0.1, 0],
        [0.24, 1.4, -0.06, -0.3],
      ] as const)
        p.gem('#ff9fe0', [x, y, z], [0.08, 0.2, 0.08], [0, 0, turn]);
      p.ball('#6cc36f', [-0.52, 1.03, 0.06], [0.18, 0.06, 0.16]);
      face(p, 1.13, 0.31, { spread: 0.14, size: 0.066 });
      smile(p, 0.99, 0.31, 0.09);
    },
  },
} satisfies Partial<Record<CreatureId, CreatureModel>>;
