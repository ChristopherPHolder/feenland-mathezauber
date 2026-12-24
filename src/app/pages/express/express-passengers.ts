import { Mesh, SphereGeometry } from 'three';
import { animal, type Coat, eye, INK } from '../../shared/archipelago/figures';
import type { Xyz } from '../../shared/archipelago/parts';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';
import type { Animal, Luggage } from './express-things';
import { shaded } from './express-train';

const LEVEL: Xyz = [Math.PI / 2, 0, 0];

const COATS: Readonly<Partial<Record<Animal, Coat>>> = {
  fox: { coat: '#f08a3c', belly: '#fff5e8', ears: 'pointed', nose: '#2a1b14' },
  bear: { coat: '#9a6238', belly: '#f0d2ae', ears: 'round', nose: '#2a1b14' },
  mouse: { coat: '#c3bccd', belly: '#efeaf3', nose: '#ef6f93' },
  rabbit: { coat: '#fbf6ee', belly: '#ffffff', ears: 'long', nose: '#f0789a' },
  pig: { coat: '#f7a8bd', belly: '#fbc3d2', nose: '#e77d9b' },
};

/**
 * A passenger, facing the child, about 1.6 tall with its feet at 0: the same animal with the same
 * hat, scarf or bow as on the clue cards (`express-face.ts`).
 */
export function buildPassenger(kit: Kit, who: Animal): Mesh {
  return shaded(
    kit.bake(`passenger-${who}`, () => {
      const p = new SoftParts(kit);
      const coat = COATS[who];
      if (coat) animal(p, 0, 0, 0, 1, coat);
      DRESS[who](p);
      return p.group;
    }),
  );
}

const DRESS: Readonly<Record<Animal, (p: SoftParts) => void>> = {
  fox(p) {
    p.dome('#2f6fc4', [0, 1.4, 0.03], [0.4, 0.24, 0.38]);
    p.ball('#1d4a8c', [0, 1.41, 0.36], [0.3, 0.035, 0.18]);
    p.ball('#ffcb3d', [0, 1.5, 0.37], 0.05);
    for (const x of [-0.26, 0.26]) p.cone('#4a2a1c', [x * 1.1, 1.72, 0.01], 0.07, 0.16, [0, 0, -x]);
    p.rod('#f08a3c', [0.24, 0.24, -0.26], [0.62, 0.5, -0.22], 0.11, 0.17);
    p.ball('#fff5e8', [0.7, 0.6, -0.22], [0.16, 0.18, 0.15]);
  },
  bear(p) {
    p.ring('#d3283a', [0, 0.86, 0.04], 0.34, 0.095, LEVEL);
    p.block('#d3283a', [0.17, 0.66, 0.4], [0.17, 0.4, 0.07], [-0.12, 0, 0.12], 0.03);
    p.block('#fff0e0', [0.15, 0.51, 0.43], [0.18, 0.05, 0.07], [-0.12, 0, 0.12], 0.02);
  },
  owl(p) {
    p.ball('#9a77c9', [0, 0.72, 0], [0.5, 0.7, 0.44]);
    p.ball('#e7dbf7', [0, 0.5, 0.2], [0.34, 0.4, 0.28]);
    for (const row of [0, 1, 2])
      for (let at = -1; at <= 1; at++)
        if (row < 2 || at === 0)
          p.ball(
            '#b698dd',
            [at * 0.14, 0.66 - row * 0.15, 0.45 - row * 0.015],
            [0.05, 0.035, 0.03],
          );
    for (const x of [-1, 1]) {
      p.cone('#7c59ad', [x * 0.3, 1.42, 0], 0.13, 0.34, [0, 0, -x * 0.45]);
      p.ball('#7c59ad', [x * 0.5, 0.66, 0.02], [0.1, 0.4, 0.28], [0, 0, x * 0.16]);
      p.ball('#fffbea', [x * 0.2, 1.08, 0.36], [0.18, 0.18, 0.08]);
      p.ring('#e0a000', [x * 0.2, 1.08, 0.42], 0.175, 0.034);
      p.ball(INK, [x * 0.18, 1.08, 0.43], [0.085, 0.085, 0.04]);
      p.ball('#ffffff', [x * 0.18 + 0.03, 1.12, 0.47], 0.024);
      p.ball('#ff9d2e', [x * 0.17, 0.05, 0.24], [0.13, 0.07, 0.17]);
    }
    p.cone('#ff9d2e', [0, 0.95, 0.47], 0.075, 0.18, [2.5, 0, 0]);
  },
  mouse(p) {
    for (const x of [-1, 1]) {
      p.ball('#b0a7bb', [x * 0.4, 1.55, -0.02], [0.27, 0.27, 0.08]);
      p.ball('#ffc3d2', [x * 0.4, 1.54, 0.05], [0.18, 0.18, 0.05]);
      for (const y of [1.05, 1.12])
        p.rod('#6d6475', [x * 0.16, y, 0.44], [x * 0.46, y + (y - 1.08) * 0.9, 0.36], 0.009);
      p.cone('#e0368a', [x * 0.13, 1.6, 0.2], 0.12, 0.24, [0, 0, x * Math.PI * 0.5]);
    }
    p.ball('#a81a60', [0, 1.6, 0.21], 0.06);
    p.rod('#e9a0b4', [0.2, 0.12, -0.3], [0.6, 0.2, -0.3], 0.03);
    p.rod('#e9a0b4', [0.6, 0.2, -0.3], [0.72, 0.48, -0.26], 0.025);
  },
  frog(p) {
    const green = '#6cc04a';
    p.ball(green, [0, 0.44, 0], [0.46, 0.46, 0.4]);
    p.ball('#dff2b4', [0, 0.4, 0.2], [0.32, 0.34, 0.26]);
    p.ball(green, [0, 1.06, 0.06], [0.52, 0.34, 0.42]);
    p.ball('#dff2b4', [0, 0.96, 0.14], [0.44, 0.2, 0.36]);
    p.ring('#3f7f28', [0, 1.2, 0.42], 0.27, 0.02, [0.35, 0, Math.PI * 1.17], 0.33);
    for (const x of [-1, 1]) {
      p.ball('#5cae3c', [x * 0.25, 1.38, 0.1], 0.18);
      eye(p, x * 0.25, 1.4, 0.2, 0.13);
      p.ball(green, [x * 0.4, 0.14, 0.12], [0.2, 0.14, 0.32]);
      p.ball('#5cae3c', [x * 0.42, 0.05, 0.4], [0.17, 0.05, 0.15]);
      p.cone('#ff8a1f', [x * 0.13, 0.76, 0.43], 0.13, 0.25, [0, 0, x * Math.PI * 0.5]);
    }
    p.ball('#b75500', [0, 0.76, 0.45], 0.06);
  },
  rabbit(p) {
    p.ring('#12a08e', [0, 1.4, 0.04], 0.375, 0.055, [Math.PI / 2 - 0.12, 0, 0]);
    p.ball('#0c7a6c', [0.33, 1.46, 0.2], [0.09, 0.09, 0.06]);
    p.ball('#ffffff', [0, 0.32, -0.4], 0.14);
    for (const x of [-0.045, 0.045]) p.block('#ffffff', [x, 0.98, 0.46], [0.07, 0.1, 0.03]);
  },
  penguin(p) {
    const navy = '#2c3a5e';
    p.ball(navy, [0, 0.62, 0], [0.46, 0.62, 0.42]);
    p.ball('#ffffff', [0, 0.52, 0.16], [0.34, 0.46, 0.3]);
    p.ball(navy, [0, 1.16, 0.04], [0.4, 0.36, 0.37]);
    for (const x of [-1, 1]) {
      p.ball('#ffffff', [x * 0.14, 1.12, 0.26], [0.18, 0.2, 0.15]);
      p.ball(INK, [x * 0.15, 1.16, 0.4], [0.055, 0.06, 0.03]);
      p.ball('#ffffff', [x * 0.15 + 0.02, 1.185, 0.43], 0.018);
      p.ball(navy, [x * 0.5, 0.62, 0.04], [0.08, 0.34, 0.18], [0, 0, x * 0.35]);
      p.ball('#ff9d2e', [x * 0.18, 0.05, 0.26], [0.15, 0.06, 0.2]);
    }
    p.cone('#ff9d2e', [0, 1.02, 0.5], 0.08, 0.22, [Math.PI / 2, 0, 0]);
    p.dome('#d3283a', [0, 1.36, 0.03], [0.4, 0.3, 0.38]);
    p.ring('#fff0e0', [0, 1.37, 0.03], 0.37, 0.07, LEVEL);
    p.ball('#fff0e0', [0, 1.7, 0.03], 0.11);
  },
  pig(p) {
    p.can('#e77d9b', [0, 1.1, 0.47], 0.16, 0.12, LEVEL);
    for (const x of [-1, 1]) {
      p.ball('#7a2f45', [x * 0.055, 1.1, 0.535], [0.028, 0.045, 0.012]);
      p.cone('#e77d9b', [x * 0.34, 1.42, 0.12], 0.14, 0.26, [0.7, 0, -x * 1.1]);
    }
    p.can('#2c6b38', [0, 1.5, 0.02], 0.42, 0.045, [0.08, 0, 0.05]);
    p.dome('#3c8a4a', [0, 1.51, 0.02], [0.28, 0.26, 0.27], [0.08, 0, 0.05]);
    p.ring('#ffd84a', [0, 1.55, 0.02], 0.275, 0.026, [Math.PI / 2 + 0.08, 0.05, 0]);
    p.ball('#ffd84a', [0.32, 1.72, 0.06], [0.055, 0.24, 0.03], [0, 0, -0.45]);
  },
};

/** A piece of luggage, about 0.7 tall, standing on 0. */
export function buildLuggage(kit: Kit, what: Luggage): Mesh {
  return shaded(
    kit.bake(`luggage-${what}`, () => {
      const p = new SoftParts(kit);
      BAGS[what](p, kit);
      return p.group;
    }),
  );
}

const BAGS: Readonly<Record<Luggage, (p: SoftParts, kit: Kit) => void>> = {
  ball(p, kit) {
    // A beach ball in six sectors, leaning so the child sees them all.
    ['#e0394a', '#ffffff', '#ffd84a', '#e0394a', '#ffffff', '#2f7fc0'].forEach((color, sector) => {
      const wide = (Math.PI * 2) / 6;
      const slice = new Mesh(
        new SphereGeometry(0.33, 5, 14, sector * wide, wide),
        kit.mat(color, { roughness: 0.5 }),
      );
      slice.position.y = 0.33;
      slice.rotation.set(0.75, 0.3, -0.35, 'ZXY');
      p.group.add(slice);
    });
    p.ball('#ffffff', [0.09, 0.56, 0.21], [0.06, 0.05, 0.05]);
  },
  umbrella(p) {
    p.rod('#6b3d1e', [0, 0.1, 0], [0, 0.6, 0], 0.024);
    p.ring('#6b3d1e', [0.07, 0.1, 0], 0.07, 0.024, [0, 0, Math.PI], 0.5);
    p.dome('#2f7fc0', [0, 0.38, 0], [0.42, 0.3, 0.42]);
    for (let rib = 0; rib < 8; rib++) {
      const turn = (rib / 8) * Math.PI * 2;
      const [x, z] = [Math.cos(turn), Math.sin(turn)];
      if (rib % 2) p.ball('#8fd0f5', [x * 0.27, 0.5, z * 0.27], [0.13, 0.13, 0.13]);
      p.ball('#174a78', [x * 0.42, 0.38, z * 0.42], 0.028);
    }
    p.ball('#174a78', [0, 0.7, 0], [0.03, 0.06, 0.03]);
  },
  cake(p) {
    p.can('#ffffff', [0, 0.02, 0], 0.38, 0.04);
    p.can('#c98448', [0, 0.17, 0], 0.32, 0.26);
    p.can('#ffd0e0', [0, 0.32, 0], 0.335, 0.07);
    for (let drip = 0; drip < 12; drip++) {
      const turn = (drip / 12) * Math.PI * 2;
      p.ball(
        '#ffd0e0',
        [Math.cos(turn) * 0.32, 0.27 - (drip % 3) * 0.03, Math.sin(turn) * 0.32],
        [0.055, 0.08, 0.04],
      );
    }
    for (const x of [-0.17, 0, 0.17]) {
      p.rod('#5a7fd0', [x, 0.34, 0.1], [x, 0.54, 0.1], 0.028);
      p.ball('#ff9d2e', [x, 0.59, 0.1], [0.026, 0.05, 0.026]);
    }
  },
  drum(p) {
    p.can('#7a4fc4', [0, 0.22, 0], 0.33, 0.36);
    p.can('#fff6e0', [0, 0.41, 0], 0.32, 0.03);
    p.ring('#ffd84a', [0, 0.4, 0], 0.335, 0.026, LEVEL);
    p.ring('#ffd84a', [0, 0.05, 0], 0.335, 0.026, LEVEL);
    for (let lace = 0; lace < 10; lace++) {
      const a = (lace / 10) * Math.PI * 2;
      const b = ((lace + 0.5) / 10) * Math.PI * 2;
      const c = ((lace + 1) / 10) * Math.PI * 2;
      const at = (turn: number, y: number): Xyz => [
        Math.cos(turn) * 0.34,
        y,
        Math.sin(turn) * 0.34,
      ];
      p.rod('#ffd84a', at(a, 0.38), at(b, 0.07), 0.012).rod(
        '#ffd84a',
        at(b, 0.07),
        at(c, 0.38),
        0.012,
      );
    }
    for (const x of [-1, 1]) {
      p.rod('#8a5530', [x * 0.04, 0.46, 0.06], [x * 0.32, 0.66, -0.08], 0.022);
      p.ball('#8a5530', [x * 0.04, 0.46, 0.06], 0.04);
    }
  },
  guitar(p) {
    const lean = 0.35;
    const up = (long: number, side = 0): Xyz => [
      Math.sin(lean) * long + Math.cos(lean) * side,
      0.02 + Math.cos(lean) * long - Math.sin(lean) * side,
      0.02,
    ];
    for (const z of [-0.06, 0.02]) {
      const color = z < 0 ? '#8a5210' : '#e0952e';
      const low = up(0.2);
      const top = up(0.44);
      p.ball(color, [low[0] - 0.12, low[1], z], [0.24, 0.23, 0.07]);
      p.ball(color, [top[0] - 0.12, top[1], z], [0.18, 0.17, 0.07]);
    }
    const [hx, hy] = up(0.32);
    p.can('#4a2a10', [hx - 0.12, hy, 0.09], 0.075, 0.02, LEVEL);
    const from = up(0.4);
    const to = up(0.86);
    p.rod('#6b3d1e', [from[0] - 0.12, from[1], 0.07], [to[0] - 0.12, to[1], 0.05], 0.036);
    p.block('#2a1b14', [to[0] - 0.12, to[1], 0.05], [0.12, 0.14, 0.05], [0, 0, -lean], 0.02);
    const bridge = up(0.12);
    for (const side of [-0.02, 0.02])
      p.rod(
        '#fff6e0',
        [bridge[0] - 0.12 + side, bridge[1], 0.1],
        [to[0] - 0.12 + side, to[1], 0.09],
        0.005,
      );
  },
};
