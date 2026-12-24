import type { Plant, WildPlant } from './climates';
import type { Parts } from './parts';
import { addProp, isProp, propHeight } from './props';

const HEIGHT: Readonly<Record<WildPlant, number>> = {
  oak: 1.9,
  palm: 2.2,
  pine: 2.1,
  snowPine: 2.1,
  autumn: 1.9,
  blossom: 1.8,
  mushroom: 0.7,
  glowMushroom: 0.8,
  candy: 1.7,
  crystal: 0.8,
  bush: 0.5,
  rock: 0.35,
  flowers: 0.3,
  cactus: 1,
};

/** How tall it stands, so tall ones never hide a stone or a name behind them. */
export const plantHeight = (plant: Plant): number =>
  isProp(plant) ? propHeight(plant) : HEIGHT[plant];

function tree(p: Parts, x: number, y: number, z: number, s: number, leaves: readonly string[]) {
  p.rod('#8a5a33', [x, y, z], [x, y + 0.95 * s, z], 0.13 * s, 0.1 * s);
  p.ball(leaves[0]!, [x, y + 1.15 * s, z], [0.66 * s, 0.56 * s, 0.62 * s]);
  p.ball(leaves[1]!, [x + 0.3 * s, y + 1.45 * s, z + 0.12 * s], 0.42 * s);
  p.ball(leaves[2]!, [x - 0.26 * s, y + 1.52 * s, z - 0.05 * s], 0.38 * s);
}

function conifer(p: Parts, x: number, y: number, z: number, s: number, green: string, tip: string) {
  p.rod('#7a5230', [x, y, z], [x, y + 0.5 * s, z], 0.11 * s);
  p.cone(green, [x, y + 0.75 * s, z], 0.62 * s, 0.9 * s);
  p.cone(green, [x, y + 1.2 * s, z], 0.48 * s, 0.8 * s);
  p.cone(tip, [x, y + 1.65 * s, z], 0.34 * s, 0.75 * s);
}

/** Adds one plant or prop with its foot at (x, y, z); `random` picks its little differences. */
export function addPlant(
  p: Parts,
  plant: Plant,
  x: number,
  y: number,
  z: number,
  s: number,
  random: () => number,
) {
  if (isProp(plant)) return addProp(p, plant, x, y, z, s, random);
  switch (plant) {
    case 'oak':
      return tree(p, x, y, z, s, ['#3f9f4b', '#55b757', '#6ccb63']);
    case 'autumn':
      return tree(p, x, y, z, s, ['#e07a35', '#f09a3c', '#f6be4b']);
    case 'blossom':
      return tree(p, x, y, z, s, ['#f48fb8', '#fba9c9', '#ffc9de']);
    case 'pine':
      return conifer(p, x, y, z, s, '#2f7f55', '#3f9a66');
    case 'snowPine':
      return conifer(p, x, y, z, s, '#5b9f95', '#f7fbff');
    case 'palm': {
      const lean = (random() - 0.5) * 0.7;
      const top: [number, number, number] = [x + lean, y + 1.7 * s, z];
      p.rod('#a87545', [x, y, z], [x + lean * 0.4, y + 0.9 * s, z], 0.13 * s, 0.11 * s);
      p.rod('#b58150', [x + lean * 0.4, y + 0.9 * s, z], top, 0.11 * s, 0.08 * s);
      for (let leaf = 0; leaf < 7; leaf++) {
        const angle = (leaf / 7) * Math.PI * 2 + random();
        p.ball(
          leaf % 2 ? '#3fae52' : '#58c25c',
          [top[0] + Math.cos(angle) * 0.5 * s, top[1] - 0.06, top[2] + Math.sin(angle) * 0.5 * s],
          [0.56 * s, 0.07 * s, 0.17 * s],
          [0, -angle, -0.38],
        );
      }
      p.ball('#7a4a28', [top[0] + 0.1, top[1] - 0.14, top[2] + 0.1], 0.11 * s);
      return;
    }
    case 'mushroom':
    case 'glowMushroom': {
      const cap = plant === 'mushroom' ? '#e8504a' : '#7df0e4';
      const dots = plant === 'mushroom' ? '#ffffff' : '#fff6b8';
      p.rod('#fff2dc', [x, y, z], [x, y + 0.42 * s, z], 0.12 * s, 0.09 * s);
      p.dome(cap, [x, y + 0.36 * s, z], [0.34 * s, 0.3 * s, 0.34 * s]);
      p.ball(dots, [x + 0.12 * s, y + 0.58 * s, z + 0.16 * s], 0.06 * s);
      p.ball(dots, [x - 0.14 * s, y + 0.55 * s, z + 0.14 * s], 0.05 * s);
      p.dome(cap, [x + 0.34 * s, y + 0.13 * s, z + 0.1], 0.17 * s);
      p.rod('#fff2dc', [x + 0.34 * s, y, z + 0.1], [x + 0.34 * s, y + 0.16 * s, z + 0.1], 0.05 * s);
      return;
    }
    case 'candy': {
      const swirl = random() < 0.5 ? '#ff6f9f' : '#7ac8f5';
      p.rod('#ffffff', [x, y, z], [x, y + 1.1 * s, z], 0.06 * s);
      p.ball(swirl, [x, y + 1.35 * s, z], [0.4 * s, 0.4 * s, 0.14 * s]);
      p.ring('#ffffff', [x, y + 1.35 * s, z + 0.1 * s], 0.22 * s, 0.035 * s);
      p.ball('#ffffff', [x, y + 1.35 * s, z + 0.12 * s], 0.07 * s);
      return;
    }
    case 'crystal': {
      const tint = ['#8fe3ff', '#c6a3ff', '#ff9fd6'][Math.floor(random() * 3)]!;
      p.gem(tint, [x, y + 0.3 * s, z], [0.2 * s, 0.52 * s, 0.2 * s], [0, random(), 0.12]);
      p.gem(tint, [x + 0.24 * s, y + 0.18 * s, z], [0.13 * s, 0.32 * s, 0.13 * s], [0, 0, -0.35]);
      p.gem(
        tint,
        [x - 0.2 * s, y + 0.16 * s, z + 0.05],
        [0.12 * s, 0.28 * s, 0.12 * s],
        [0, 0, 0.4],
      );
      return;
    }
    case 'cactus':
      p.can('#5cb573', [x, y + 0.4 * s, z], 0.15 * s, 0.8 * s);
      p.ball('#5cb573', [x, y + 0.8 * s, z], 0.15 * s);
      p.rod(
        '#5cb573',
        [x + 0.1 * s, y + 0.4 * s, z],
        [x + 0.34 * s, y + 0.62 * s, z],
        0.08 * s,
        0.09 * s,
      );
      p.ball('#ff8fb8', [x, y + 0.95 * s, z], 0.08 * s);
      return;
    case 'bush':
      p.ball('#4aa851', [x, y + 0.2 * s, z], [0.42 * s, 0.32 * s, 0.38 * s]);
      p.ball('#62bf5e', [x + 0.28 * s, y + 0.16 * s, z + 0.08], 0.26 * s);
      p.ball('#57b458', [x - 0.27 * s, y + 0.15 * s, z + 0.08], 0.24 * s);
      return;
    case 'rock':
      p.gem(
        '#a9b2bd',
        [x, y + 0.12 * s, z],
        [0.36 * s, 0.28 * s, 0.32 * s],
        [random(), random() * 3, 0.2],
      );
      p.gem('#bcc4cd', [x + 0.3 * s, y + 0.06 * s, z + 0.1], 0.17 * s, [0.4, 1, 0]);
      return;
    case 'flowers':
      for (let flower = 0; flower < 3; flower++) {
        const fx = x + (random() - 0.5) * 0.7;
        const fz = z + (random() - 0.5) * 0.5;
        const tint = ['#ff8fb8', '#ffd84d', '#ffffff', '#b79bff'][Math.floor(random() * 4)]!;
        p.rod('#4a9b45', [fx, y, fz], [fx, y + 0.17 * s, fz], 0.02);
        p.ball(tint, [fx, y + 0.2 * s, fz], [0.09 * s, 0.05 * s, 0.09 * s]);
        p.ball('#ffc23d', [fx, y + 0.235 * s, fz], 0.035 * s);
      }
      return;
  }
}
