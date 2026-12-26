import { BoxGeometry, CylinderGeometry, Group, Mesh, Vector3 } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import type { Plot } from './paint-layout';
import { HOUSES, LOOK } from './paint-look';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const [PAGE, GREY, LINE] = ['#fbfaf5', '#cfccc3', '#a5a29a'];

/** A house, a tree or a bush, about half a unit wide: as in the colouring book, or with its colours. */
export function buildPlot(kit: Kit, { kind, look }: Plot, bright: boolean): Group {
  const all = new Group();
  const tone = (color: string, plain: string) => kit.mat(bright ? color : plain);
  if (kind === 'house') {
    const [wall, roof] = HOUSES[look % HOUSES.length]!;
    const tall = 0.24 + (look % 3) * 0.05;
    const body = new Mesh(new BoxGeometry(0.36, tall, 0.32), tone(wall, PAGE!));
    body.position.y = tall / 2;
    const top = new Mesh(new CylinderGeometry(look % 2 ? 0.02 : 0.12, 0.31, 0.2, 4, 1, false, Math.PI / 4), tone(roof, GREY!)); // prettier-ignore
    top.position.y = tall + 0.1;
    all.add(body, top);
    all.add(kit.blob(tone('#7a4a2a', LINE!), 0.045, 0.085, 0.02, 0, 0.08, 0.16));
    for (const x of [-0.11, 0.11])
      all.add(kit.blob(tone('#fff7b8', '#ffffff'), 0.035, 0.04, 0.02, x, tall * 0.68, 0.16));
    all.add(kit.rod(tone('#a8442f', LINE!), v(0.12, tall, -0.02), v(0.12, tall + 0.2, -0.02), 0.03)); // prettier-ignore
    all.rotation.y = ((look % 5) - 2) * 0.12;
  } else if (kind === 'tree') {
    all.add(kit.rod(tone('#8a5a34', LINE!), v(0, 0, 0), v(0, 0.16, 0), 0.028));
    const leaves = tone(look % 2 ? '#4fae58' : '#74c047', look % 2 ? GREY! : '#dcd9d0');
    if (look % 3 === 0) {
      all.add(kit.rod(leaves, v(0, 0.12, 0), v(0, 0.32, 0), 0.13, 0.03));
      all.add(kit.rod(leaves, v(0, 0.24, 0), v(0, 0.44, 0), 0.1, 0.01));
    } else {
      all.add(kit.blob(leaves, 0.12, 0.12, 0.12, 0, 0.24, 0));
      all.add(kit.blob(leaves, 0.08, 0.08, 0.08, 0.07, 0.31, 0.02));
      if (look % 3 === 1)
        for (const [x, y] of [
          [-0.05, 0.27],
          [0.04, 0.21],
          [0.08, 0.33],
        ] as const)
          // prettier-ignore
          all.add(kit.blob(tone('#e5484d', LINE!), 0.022, 0.022, 0.022, x, y, 0.11));
    }
  } else {
    const leaves = tone('#5cb85c', '#d6d3ca');
    all.add(kit.blob(leaves, 0.08, 0.065, 0.07, 0, 0.05, 0));
    all.add(kit.blob(leaves, 0.055, 0.05, 0.05, 0.075, 0.035, 0.02));
    const flower = tone(['#ff7fae', '#ffd23e', '#ffffff', '#b58cf0'][look % 4]!, '#f3f1ea');
    for (const [x, y, z] of [
      [-0.03, 0.1, 0.03],
      [0.04, 0.08, 0.055],
      [0.09, 0.07, 0.04],
    ] as const)
      // prettier-ignore
      all.add(kit.blob(flower, 0.02, 0.02, 0.02, x, y, z));
  }
  return all;
}

/** The paint shop: three big pots behind the corner, and a golden ring on the ground. */
export function buildShop(kit: Kit): Group {
  const all = new Group();
  const ring = kit.can(kit.mat(LOOK.shop), 0.23, 0.02, 0, 0.01, 0);
  all.add(ring, kit.can(kit.mat(LOOK.plaza), 0.17, 0.024, 0, 0.012, 0));
  [
    ['#e8433f', -0.2, -0.2],
    ['#2f93e0', 0.2, -0.2],
    ['#ffc21a', 0, -0.27],
  ].forEach(([color, x, z]) => {
    const [px, pz] = [Number(x), Number(z)];
    all.add(kit.can(kit.mat('#e9ecf2'), 0.09, 0.15, px, 0.075, pz));
    all.add(kit.can(kit.mat(String(color)), 0.094, 0.045, px, 0.15, pz));
    all.add(kit.blob(kit.mat(String(color)), 0.02, 0.05, 0.02, px + 0.05, 0.115, pz + 0.078));
  });
  return all;
}

/** A cone of the road works: this street could be closed. */
export function buildCone(kit: Kit): Group {
  const all = new Group();
  const orange = kit.mat(LOOK.works);
  all.add(kit.can(orange, 0.075, 0.02, 0, 0.01, 0));
  all.add(kit.rod(orange, v(0, 0.02, 0), v(0, 0.08, 0), 0.058, 0.044));
  all.add(kit.rod(kit.mat('#ffffff'), v(0, 0.08, 0), v(0, 0.13, 0), 0.044, 0.03));
  all.add(kit.rod(orange, v(0, 0.13, 0), v(0, 0.2, 0), 0.03, 0.012));
  return all;
}
