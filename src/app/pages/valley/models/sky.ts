import type { CreatureId, ThingId } from '../../../core/valley/lands';
import type { Parts } from '../../../shared/archipelago/parts';
import { type CreatureModel, type DrawThing, face, smile } from './face';

/** The sky isle: clouds, stars and wings. */

const CLOUD = '#ffffff';
const SOFT = '#e6e8ff';
const GOLD = '#ffcf4a';
const RAINBOW = ['#ff6f7f', '#ffa24d', '#ffdc5c', '#7ed67f', '#64b8f7', '#a98cf2'];

/** A cloud as a foot to stand on. */
function puff(p: Parts, wide = 0.75, deep = 0.5) {
  p.ball(SOFT, [0, 0.06, 0], [wide, 0.15, deep]);
  for (const [x, z, r] of [
    [-0.6, 0.1, 0.24],
    [0.6, 0.12, 0.24],
    [-0.25, 0.45, 0.24],
    [0.28, 0.48, 0.22],
  ] as const)
    p.ball(CLOUD, [x * wide, 0.12, z * deep * 1.6], [r, r * 0.65, r]);
}

function wings(p: Parts, color: string, y: number, size = 1, tip = CLOUD) {
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      p.ball(
        i === 3 ? tip : color,
        [side * (0.34 + i * 0.12 * size), y + i * 0.09 * size, -0.16],
        [0.1 * size, (0.27 - i * 0.035) * size, 0.05],
        [0, 0, side * (-0.45 - i * 0.18)],
      );
}

export const SKY_THINGS = {
  cloudflowers(p) {
    puff(p);
    for (const [x, z, y, color] of [
      [-0.42, 0.1, 0.72, '#ffb3d9'],
      [0, -0.1, 0.98, '#bfa8ff'],
      [0.42, 0.08, 0.76, '#a4dcff'],
      [-0.16, 0.34, 0.55, '#fff0a8'],
      [0.24, 0.36, 0.52, '#ffb3d9'],
    ] as const) {
      p.rod('#8ad0b4', [x * 0.8, 0.1, z], [x, y, z], 0.026);
      p.ball(CLOUD, [x, y, z], 0.13);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        p.ball(color, [x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, z], [0.085, 0.085, 0.07]);
      }
      p.ball(GOLD, [x, y, z + 0.11], 0.055);
    }
  },
  pinwheel(p) {
    puff(p, 0.6, 0.45);
    p.rod('#f4f0ff', [0, 0.05, -0.05], [0, 1.25, -0.05], 0.05);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      p.ball(
        RAINBOW[i]!,
        [Math.cos(a) * 0.32, 1.25 + Math.sin(a) * 0.32, 0.02],
        [0.3, 0.12, 0.05],
        [0.4, 0, a + 0.25],
      );
    }
    p.ball(GOLD, [0, 1.25, 0.08], 0.1);
    p.rod('#f4f0ff', [0.5, 0.05, 0.15], [0.5, 0.6, 0.15], 0.03);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      p.ball(
        RAINBOW[(i * 2) % 6]!,
        [0.5 + Math.cos(a) * 0.14, 0.6 + Math.sin(a) * 0.14, 0.18],
        [0.13, 0.055, 0.03],
        [0.4, 0, a + 0.25],
      );
    }
    p.ball(GOLD, [0.5, 0.6, 0.21], 0.045);
  },
  starlamp(p) {
    puff(p, 0.55, 0.42);
    p.rod('#8f86d8', [0, 0.05, 0], [0, 1.08, 0], 0.06, 0.045);
    p.rod('#8f86d8', [0, 1.06, 0], [0.18, 1.26, 0], 0.045);
    p.ball('#fff3bd', [0.02, 1.42, -0.04], [0.42, 0.42, 0.1]);
    p.star(GOLD, [0.02, 1.42, 0.06], 0.38);
    p.ball('#fffbe0', [0.02, 1.42, 0.16], [0.13, 0.13, 0.06]);
    for (const [x, y, r] of [
      [-0.55, 1.1, 0.1],
      [0.6, 1.05, 0.09],
      [-0.42, 0.62, 0.07],
      [0.42, 0.55, 0.08],
    ] as const)
      p.star('#ffe58f', [x, y, 0.12], r);
  },
  cloudfall(p) {
    puff(p, 0.95, 0.68);
    p.ball('#7ccdf7', [0, 0.17, 0.12], [0.62, 0.07, 0.4]);
    for (const [x, y, r] of [
      [0, 1.42, 0.32],
      [-0.36, 1.32, 0.26],
      [0.38, 1.3, 0.27],
      [0.14, 1.6, 0.22],
    ] as const)
      p.ball(CLOUD, [x, y, -0.16], [r, r * 0.75, r * 0.8]);
    for (let i = -2; i <= 2; i++) {
      p.rod(i % 2 ? '#a5e2ff' : '#74c8f5', [i * 0.12, 1.24, -0.05], [i * 0.14, 0.2, 0.1], 0.075);
      p.ball(CLOUD, [i * 0.16, 0.24, 0.16], [0.11, 0.09, 0.1]);
    }
    RAINBOW.slice(0, 4).forEach((color, i) =>
      p.ring(color, [0.32, 0.22, 0.32], 0.4 - i * 0.045, 0.024, undefined, 0.5),
    );
  },
  balloon(p) {
    puff(p, 0.6, 0.45);
    p.ball('#ff7f9f', [0, 1.5, 0], [0.52, 0.56, 0.5]);
    for (const side of [-1, 1]) {
      p.ball('#fff3e0', [side * 0.23, 1.5, 0.05], [0.12, 0.545, 0.475], [0, 0, side * -0.06]);
    }
    p.ball(GOLD, [0, 1.52, 0.14], [0.13, 0.5, 0.38]);
    p.cone('#ff7f9f', [0, 0.98, 0], 0.24, 0.3, [Math.PI, 0, 0]);
    for (const x of [-0.17, 0.17])
      for (const z of [-0.13, 0.13]) p.rod('#a4703f', [x, 0.92, z], [x, 0.56, z], 0.018);
    p.box('#c68a4e', [0, 0.45, 0], [0.42, 0.3, 0.36]).box(
      '#a4703f',
      [0, 0.6, 0],
      [0.47, 0.06, 0.41],
    );
    p.rod('#fff3e0', [0.2, 0.36, 0.1], [0.55, 0.12, 0.3], 0.016);
    for (const side of [-1, 1]) p.ball('#e2b77e', [side * 0.24, 0.42, 0.14], [0.07, 0.11, 0.07]);
  },
  moonswing(p) {
    puff(p, 0.8, 0.5);
    // A crescent as a row of balls on an arc, thick in the middle.
    for (let i = 0; i <= 16; i++) {
      const a = -0.62 * Math.PI + (i / 16) * 1.24 * Math.PI + Math.PI;
      const thick = Math.sin((i / 16) * Math.PI) * 0.15 + 0.045;
      p.ball(
        '#ffe48a',
        [0.1 + Math.cos(a) * 0.62, 1.12 + Math.sin(a) * 0.62, -0.05],
        [thick, thick, thick * 0.75],
      );
    }
    for (const x of [0.02, 0.4]) p.rod('#f4f0ff', [x, 1.6 - x * 0.3, 0], [x, 0.62, 0.05], 0.02);
    p.box('#b48cf2', [0.21, 0.6, 0.06], [0.52, 0.07, 0.24]);
    p.ball('#ffc7e2', [0.21, 0.68, 0.06], [0.18, 0.08, 0.11]);
    p.star(GOLD, [0.45, 1.58, 0.02], 0.13);
    p.star('#ffffff', [-0.1, 1.06, 0.12], 0.08);
  },
  belltower(p) {
    puff(p, 0.7, 0.5);
    for (const x of [-0.32, 0.32]) {
      p.rod('#fff6ea', [x, 0.05, 0], [x, 1.22, 0], 0.09);
      p.can(GOLD, [x, 0.2, 0], 0.13, 0.08).can(GOLD, [x, 1.2, 0], 0.13, 0.08);
      p.ball('#8ad0b4', [x, 0.55, 0.06], [0.11, 0.05, 0.09]).ball(
        '#ffb3d9',
        [x, 0.57, 0.13],
        0.045,
      );
    }
    p.cone('#8fa8ff', [0, 1.55, 0], 0.58, 0.56).ball(GOLD, [0, 1.87, 0], 0.075);
    p.can('#fff6ea', [0, 1.28, 0], 0.46, 0.07);
    p.dome('#ffc93d', [0, 0.82, 0], [0.24, 0.32, 0.24]);
    p.can('#ffdf7a', [0, 0.8, 0], 0.275, 0.07);
    p.ball('#d99a2b', [0, 0.72, 0], 0.075).rod('#d99a2b', [0, 1.12, 0], [0, 1.24, 0], 0.03);
    p.star('#ffffff', [0, 0.95, 0.24], 0.07);
  },
  rainbow(p) {
    for (const side of [-1, 1]) {
      const x = side * 0.62;
      p.ball(CLOUD, [x, 0.17, 0], [0.38, 0.24, 0.3]);
      p.ball(CLOUD, [x + side * 0.22, 0.13, 0.14], [0.22, 0.17, 0.2]);
      p.ball(SOFT, [x - side * 0.2, 0.12, 0.16], [0.24, 0.16, 0.2]);
    }
    RAINBOW.forEach((color, i) =>
      p.ring(color, [0, 0.2, 0], 0.98 - i * 0.085, 0.048, undefined, 0.5),
    );
    for (const [x, y] of [
      [-0.3, 0.42],
      [0.26, 0.5],
      [0, 0.24],
    ] as const)
      p.star(GOLD, [x, y, 0.12], 0.1);
  },
} satisfies Partial<Record<ThingId, DrawThing>>;

export const SKY_CREATURES = {
  butterfly: {
    fur: '#7a5ad0',
    light: '#ffa8dc',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.5, 0], [0.17, 0.38, 0.17]);
      p.ball(fur, [0, 1, 0.04], [0.28, 0.27, 0.25]);
      for (const side of [-1, 1]) {
        p.ball(
          light,
          [side * 0.48, 0.92, -0.1],
          [0.36, 0.42, 0.045],
          [0, side * -0.25, side * -0.45],
        );
        p.ball(
          '#ffe27a',
          [side * 0.52, 0.96, -0.05],
          [0.19, 0.24, 0.04],
          [0, side * -0.25, side * -0.45],
        );
        p.ball(
          '#8fdcf7',
          [side * 0.4, 0.4, -0.1],
          [0.27, 0.3, 0.045],
          [0, side * -0.25, side * 0.4],
        );
        p.ball('#ffffff', [side * 0.42, 0.38, -0.05], [0.12, 0.14, 0.04], [0, side * -0.25, 0]);
        p.rod(fur, [side * 0.09, 1.22, 0.04], [side * 0.23, 1.46, 0.08], 0.024);
        p.ball('#ffe27a', [side * 0.23, 1.48, 0.08], 0.055);
      }
      p.ball('#ffd6b8', [0, 0.98, 0.16], [0.22, 0.2, 0.15]);
      face(p, 1.02, 0.29, { spread: 0.105, size: 0.058 });
      smile(p, 0.89, 0.3, 0.06);
    },
  },
  starling: {
    fur: '#ff9ccf',
    light: '#ffe6f3',
    draw(p, fur, light) {
      // A little star child with stubby arms and legs.
      const y = 0.76;
      p.ball(fur, [0, y, 0], [0.36, 0.35, 0.24]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        for (const [r, size] of [
          [0.28, 0.22],
          [0.42, 0.15],
          [0.54, 0.09],
        ] as const)
          p.ball(fur, [Math.sin(a) * r, y + Math.cos(a) * r, 0], [size, size, size * 0.8]);
      }
      p.ball(light, [0, y - 0.02, 0.13], [0.25, 0.23, 0.14]);
      face(p, y + 0.05, 0.27, { spread: 0.115, size: 0.066 });
      smile(p, y - 0.1, 0.28, 0.08);
      for (const side of [-1, 1]) p.ball('#ff9f5c', [side * 0.33, 0.22, 0.08], [0.12, 0.07, 0.15]);
      for (const [x, height, r] of [
        [-0.6, 0.45, 0.055],
        [0.62, 0.5, 0.045],
        [0.5, 1.3, 0.05],
      ] as const)
        p.star('#ffffff', [x, height, 0], r);
    },
  },
  wingcat: {
    fur: '#f5a86c',
    light: '#fff0df',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.42, 0], [0.34, 0.4, 0.32]);
      p.ball(light, [0, 0.38, 0.16], [0.22, 0.29, 0.18]);
      p.ball(fur, [0, 0.98, 0.04], [0.36, 0.31, 0.31]);
      wings(p, SOFT, 0.56, 1.05);
      for (const side of [-1, 1]) {
        p.cone(fur, [side * 0.22, 1.3, 0.02], 0.12, 0.25, [0, 0, side * -0.2]);
        p.cone('#ffb9c8', [side * 0.22, 1.28, 0.07], 0.065, 0.16, [0, 0, side * -0.2]);
        p.ball(light, [side * 0.07, 0.88, 0.32], [0.09, 0.075, 0.08]);
        p.ball(light, [side * 0.18, 0.08, 0.26], [0.12, 0.08, 0.17]);
        for (const lift of [-0.025, 0.035])
          p.rod('#c8743c', [side * 0.16, 0.9, 0.34], [side * 0.38, 0.9 + lift, 0.3], 0.008);
      }
      p.ball('#ff7f95', [0, 0.93, 0.4], [0.04, 0.03, 0.03]);
      face(p, 1.04, 0.31, { spread: 0.14, size: 0.06 });
      for (const x of [-0.08, 0, 0.08]) p.ball('#d9803f', [x, 1.27, 0.12], [0.022, 0.07, 0.05]);
      p.rod(fur, [0.2, 0.2, -0.26], [0.46, 0.42, -0.34], 0.07);
      p.rod(fur, [0.46, 0.42, -0.34], [0.46, 0.7, -0.34], 0.065).ball(
        light,
        [0.46, 0.74, -0.34],
        0.08,
      );
    },
  },
  phoenix: {
    fur: '#ff6b3d',
    light: '#ffd35c',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.52, 0], [0.33, 0.4, 0.31]);
      p.ball(light, [0, 0.46, 0.14], [0.22, 0.28, 0.2]);
      p.ball(fur, [0, 1.02, 0.04], [0.3, 0.28, 0.28]);
      wings(p, fur, 0.52, 1.1, light);
      for (const [x, turn, color] of [
        [-0.13, 0.5, '#ff9a3d'],
        [0, 0, light],
        [0.13, -0.5, '#ff9a3d'],
      ] as const)
        p.ball(color, [x, 1.38, 0], [0.06, 0.19, 0.06], [0, 0, turn]);
      p.cone('#f2a52c', [0, 0.97, 0.37], 0.07, 0.17, [Math.PI / 2, 0, 0]);
      face(p, 1.07, 0.29, { spread: 0.125, size: 0.06 });
      for (const [x, color] of [
        [-0.2, '#ff9a3d'],
        [0, light],
        [0.2, '#ff4f5e'],
      ] as const) {
        p.ball(color, [x, 0.3, -0.42], [0.09, 0.1, 0.34], [0.5, x * -1.2, 0]);
        p.ball('#fff2b0', [x * 1.8, 0.48, -0.68], 0.08);
      }
      for (const side of [-1, 1]) p.ball('#f2a52c', [side * 0.13, 0.06, 0.12], [0.1, 0.05, 0.14]);
    },
  },
  griffin: {
    fur: '#d9a14e',
    light: '#fffaf0',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.42, -0.02], [0.38, 0.42, 0.36]);
      for (const [x, y] of [
        [-0.14, 0.62],
        [0.14, 0.62],
        [0, 0.56],
        [-0.1, 0.44],
        [0.1, 0.44],
      ] as const)
        p.ball(light, [x, y, 0.27], [0.13, 0.13, 0.09]);
      p.ball(light, [0, 1, 0.04], [0.32, 0.31, 0.29]);
      wings(p, '#b87a35', 0.54, 1.15, light);
      p.ball('#ffb52e', [0, 0.95, 0.35], [0.1, 0.09, 0.13]).ball(
        '#e8942a',
        [0, 0.88, 0.44],
        [0.05, 0.08, 0.05],
      );
      for (const side of [-1, 1]) {
        p.cone(light, [side * 0.21, 1.33, -0.02], 0.09, 0.27, [0, 0, side * -0.35]);
        p.ball('#ffb52e', [side * 0.19, 0.07, 0.26], [0.13, 0.07, 0.17]);
        for (let i = -1; i <= 1; i++)
          p.ball('#6b4a30', [side * 0.19 + i * 0.07, 0.06, 0.42], 0.028);
      }
      face(p, 1.05, 0.29, { spread: 0.145, size: 0.06 });
      p.rod(fur, [-0.15, 0.2, -0.3], [-0.5, 0.52, -0.38], 0.05).ball(
        '#8a5a33',
        [-0.53, 0.58, -0.38],
        [0.1, 0.13, 0.1],
      );
    },
  },
  moonbunny: {
    fur: '#c9bdf7',
    light: '#f6f1ff',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.4, 0], [0.36, 0.4, 0.33]);
      p.ball(light, [0, 0.36, 0.16], [0.24, 0.29, 0.19]);
      p.ball(fur, [0, 0.95, 0.04], [0.33, 0.3, 0.29]);
      for (const side of [-1, 1]) {
        p.ball(fur, [side * 0.15, 1.42, -0.02], [0.095, 0.33, 0.07], [0, 0, side * -0.12]);
        p.ball('#ffc4e4', [side * 0.15, 1.42, 0.04], [0.05, 0.24, 0.035], [0, 0, side * -0.12]);
        p.ball(light, [side * 0.18, 0.08, 0.26], [0.13, 0.08, 0.2]);
        p.ball(fur, [side * 0.32, 0.5, 0.14], [0.08, 0.17, 0.08], [-0.6, 0, side * 0.3]);
        p.ball(light, [side * 0.055, 0.85, 0.32], [0.07, 0.055, 0.06]);
      }
      p.ball('#ff8fb8', [0, 0.9, 0.35], [0.035, 0.028, 0.03]);
      face(p, 0.99, 0.3, { spread: 0.13, size: 0.06 });
      p.star(GOLD, [0, 1.17, 0.25], 0.1);
      p.ball(CLOUD, [0, 0.3, -0.34], 0.13);
    },
  },
  unicorn: {
    fur: '#fffaff',
    light: '#ffd9ec',
    draw(p, fur, light) {
      p.ball(fur, [0, 0.44, 0], [0.36, 0.42, 0.34]);
      p.ball(fur, [0, 1, 0.04], [0.3, 0.32, 0.28]);
      p.ball(light, [0, 0.88, 0.27], [0.19, 0.15, 0.17]);
      for (const side of [-1, 1]) {
        p.ball('#e79ac0', [side * 0.07, 0.88, 0.43], 0.022);
        p.cone(fur, [side * 0.2, 1.34, 0], 0.075, 0.2, [0, 0, side * -0.25]);
        p.ball('#ffc7e2', [side * 0.17, 0.08, 0.24], [0.12, 0.09, 0.16]);
        p.ball(fur, [side * 0.32, 0.5, 0.14], [0.085, 0.19, 0.09], [-0.5, 0, side * 0.3]);
      }
      p.cone(GOLD, [0, 1.5, 0.12], 0.075, 0.42, [0.22, 0, 0]);
      for (const y of [1.42, 1.54])
        p.ring('#fff0b5', [0, y, 0.105 + (y - 1.42) * 0.2], 0.055 - (y - 1.42) * 0.12, 0.012, [
          Math.PI / 2,
          0,
          0,
        ]);
      RAINBOW.forEach((color, i) => {
        p.ball(
          color,
          [-0.12 - i * 0.035, 1.3 - i * 0.15, -0.12 - (i % 2) * 0.05],
          [0.12, 0.13, 0.11],
        );
        p.ball(
          color,
          [0.3 + (i % 3) * 0.08, 0.5 - Math.floor(i / 3) * 0.2, -0.38],
          [0.1, 0.14, 0.09],
        );
      });
      p.ball('#ff9fd0', [0.09, 1.28, 0.2], [0.13, 0.08, 0.08], [0, 0, -0.4]);
      face(p, 1.06, 0.28, { spread: 0.135, size: 0.06 });
      wings(p, '#e8e4ff', 0.5, 0.85, '#ffc7e2');
    },
  },
} satisfies Partial<Record<CreatureId, CreatureModel>>;
