import { Group } from 'three';
import { animal, eye } from '../../shared/archipelago/figures';
import type { Kit } from '../../shared/three/toy-kit';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Villager } from './post-village';

/** How big a villager is: about as high as a door, with room for ears. */
const SIZE = 0.44;

/** The eight villagers, facing the child, with their feet on the ground. */
const FIGURES: Readonly<Record<Villager, (p: SoftParts, s: number) => void>> = {
  bear: (p, s) => {
    animal(p, 0, 0, 0, s * 1.1, { coat: '#9a6238', belly: '#e8c39c', ears: 'round' });
    p.block('#d8433b', [0, 0.86 * s, 0.1 * s], [0.74 * s, 0.14 * s, 0.72 * s], undefined, 0.03);
  },
  rabbit: (p, s) =>
    animal(p, 0, 0, 0, s, {
      coat: '#f7f1e8',
      belly: '#ffffff',
      ears: 'long',
      nose: '#f0789a',
    }),
  fox: (p, s) => {
    animal(p, 0, 0, 0, s, { coat: '#ee7a2e', belly: '#fff5e8', ears: 'pointed' });
    p.ball('#ee7a2e', [0.5 * s, 0.42 * s, -0.3 * s], [0.2 * s, 0.42 * s, 0.2 * s], [0, 0, -0.6]);
    p.ball('#fff5e8', [0.72 * s, 0.72 * s, -0.3 * s], [0.13 * s, 0.17 * s, 0.13 * s]);
  },
  mouse: (p, s) => {
    const small = s * 0.88;
    animal(p, 0, 0, 0, small, { coat: '#c3bccb', belly: '#f3edf6', nose: '#ef6f93' });
    for (const side of [-1, 1]) {
      p.ball(
        '#c3bccb',
        [side * 0.42 * small, 1.56 * small, 0],
        [0.3 * small, 0.3 * small, 0.08 * small],
      );
      p.ball(
        '#ffc3d2',
        [side * 0.42 * small, 1.56 * small, 0.06 * small],
        [0.2 * small, 0.2 * small, 0.05 * small],
      );
    }
  },
  owl: (p, s) => {
    p.ball('#9a77c9', [0, 0.62 * s, 0], [0.5 * s, 0.62 * s, 0.44 * s]);
    p.ball('#e7dbf7', [0, 0.46 * s, 0.18 * s], [0.34 * s, 0.4 * s, 0.3 * s]);
    p.ball('#9a77c9', [0, 1.2 * s, 0.04 * s], [0.5 * s, 0.4 * s, 0.4 * s]);
    for (const side of [-1, 1]) {
      p.ball('#fff8e4', [side * 0.2 * s, 1.24 * s, 0.32 * s], [0.21 * s, 0.21 * s, 0.1 * s]);
      eye(p, side * 0.19 * s, 1.24 * s, 0.38 * s, 0.13 * s);
      p.cone('#9a77c9', [side * 0.34 * s, 1.56 * s, 0], 0.13 * s, 0.32 * s, [0, 0, -side * 0.4]);
      p.ball(
        '#7c59ad',
        [side * 0.5 * s, 0.66 * s, 0],
        [0.13 * s, 0.42 * s, 0.28 * s],
        [0, 0, side * 0.2],
      );
      p.ball('#ffb52e', [side * 0.17 * s, 0.05 * s, 0.26 * s], [0.13 * s, 0.07 * s, 0.17 * s]);
    }
    p.cone('#ffb52e', [0, 1.1 * s, 0.46 * s], 0.08 * s, 0.2 * s, [2.3, 0, 0]);
  },
  frog: (p, s) => {
    p.ball('#6cc04a', [0, 0.46 * s, 0], [0.46 * s, 0.48 * s, 0.42 * s]);
    p.ball('#dff2b4', [0, 0.42 * s, 0.18 * s], [0.34 * s, 0.38 * s, 0.28 * s]);
    p.ball('#6cc04a', [0, 1.06 * s, 0.05 * s], [0.52 * s, 0.34 * s, 0.4 * s]);
    p.ball('#dff2b4', [0, 0.94 * s, 0.2 * s], [0.4 * s, 0.17 * s, 0.26 * s]);
    p.ball('#3a6b28', [0, 1.02 * s, 0.4 * s], [0.26 * s, 0.025 * s, 0.05 * s]);
    for (const side of [-1, 1]) {
      p.ball('#6cc04a', [side * 0.27 * s, 1.36 * s, 0.08 * s], 0.19 * s);
      eye(p, side * 0.27 * s, 1.39 * s, 0.18 * s, 0.14 * s);
      p.ball('#6cc04a', [side * 0.42 * s, 0.14 * s, 0.14 * s], [0.2 * s, 0.16 * s, 0.3 * s]);
      p.ball('#f7a0b4', [side * 0.4 * s, 1.02 * s, 0.32 * s], [0.07 * s, 0.05 * s, 0.03 * s]);
    }
  },
  hedgehog: (p, s) => {
    for (let ring = 0; ring < 4; ring++)
      for (let spike = 0; spike < 9; spike++) {
        const turn = -Math.PI / 2 + ((spike + (ring % 2) / 2) / 8.5) * Math.PI;
        const up = 0.35 + ring * 0.34;
        const [x, z] = [Math.sin(turn) * 0.46 * s, -Math.cos(turn) * 0.36 * s];
        p.cone('#7a4f33', [x, up * s, z], 0.11 * s, 0.34 * s, [
          -1.1 * Math.cos(turn),
          0,
          -1.2 * Math.sin(turn),
        ]);
      }
    p.ball('#7a4f33', [0, 1.28 * s, -0.1 * s], [0.46 * s, 0.36 * s, 0.36 * s]);
    animal(p, 0, 0, 0, s, { coat: '#f0cfa4', belly: '#fff0d6', nose: '#43302b' });
    for (let spike = 0; spike < 7; spike++)
      p.cone(
        '#7a4f33',
        [(-0.36 + spike * 0.12) * s, (1.52 - Math.abs(spike - 3) * 0.045) * s, 0.12 * s],
        0.09 * s,
        0.26 * s,
        [0.3, 0, (3 - spike) * 0.18],
      );
  },
  squirrel: (p, s) => {
    animal(p, 0, 0, 0, s, { coat: '#b8552b', belly: '#fbe2c6', ears: 'pointed' });
    p.ball(
      '#c9683a',
      [0.44 * s, 0.62 * s, -0.28 * s],
      [0.24 * s, 0.62 * s, 0.24 * s],
      [0, 0, -0.25],
    );
    p.ball('#e08a58', [0.66 * s, 1.18 * s, -0.24 * s], [0.24 * s, 0.24 * s, 0.2 * s]);
  },
};

export function buildVillager(kit: Kit, who: Villager): Group {
  const root = new Group();
  const mesh = kit.bake(`villager-${who}`, () => {
    const p = new SoftParts(kit);
    FIGURES[who](p, SIZE);
    return p.group;
  });
  mesh.castShadow = true;
  root.add(mesh);
  return root;
}
