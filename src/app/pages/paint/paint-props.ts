import { BoxGeometry, CylinderGeometry, Group, Mesh, TorusGeometry, Vector3 } from 'three';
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

/** The end of the way: a chequered flag beside its corner. */
export function buildFlag(kit: Kit): Group {
  const all = new Group();
  const [dark, light] = [kit.mat('#2b2942'), kit.mat('#ffffff')];
  all.add(kit.can(dark, 0.23, 0.02, 0, 0.01, 0), kit.can(light, 0.17, 0.024, 0, 0.012, 0));
  all.add(kit.rod(dark, v(0.2, 0, -0.1), v(0.2, 0.62, -0.1), 0.017));
  all.add(kit.blob(kit.mat(LOOK.shop), 0.032, 0.032, 0.032, 0.2, 0.64, -0.1));
  for (let n = 0; n < 12; n++) {
    const [col, row] = [n % 4, Math.floor(n / 4)];
    const patch = new Mesh(new BoxGeometry(0.085, 0.085, 0.02), (col + row) % 2 ? light : dark);
    patch.position.set(0.26 + col * 0.085, 0.56 - row * 0.085, -0.1 + Math.sin(col * 1.4) * 0.02);
    all.add(patch);
  }
  return all;
}
/** The key to the gate, golden, about a third of a unit long. */
export function buildKey(kit: Kit): Group {
  const all = new Group();
  const gold = kit.mat(LOOK.key, { roughness: 0.35 });
  const bow = new Mesh(new TorusGeometry(0.075, 0.026, 8, 20), gold);
  bow.position.x = -0.13;
  all.add(bow, kit.rod(gold, v(-0.055, 0, 0), v(0.2, 0, 0), 0.024));
  for (const x of [0.11, 0.18]) all.add(kit.rod(gold, v(x, 0, 0), v(x, -0.085, 0), 0.022));
  return all;
}
/** The two posts of the gate; the bar between them is another part, because it goes up. */
export function buildPosts(kit: Kit): Group {
  const all = new Group();
  for (const z of [-0.18, 0.18]) {
    all.add(kit.rod(kit.mat(LOOK.ink), v(0, 0, z), v(0, 0.2, z), 0.032));
    all.add(kit.blob(kit.mat(LOOK.shop), 0.04, 0.04, 0.04, 0, 0.21, z));
  }
  return all;
}
/** A striped bar as long as the gate is wide. It turns around its beginning. */
export function buildBar(kit: Kit): Group {
  const all = new Group();
  for (let n = 0; n < 6; n++) {
    const part = new Mesh(
      new BoxGeometry(0.045, 0.055, 0.06),
      kit.mat(n % 2 ? '#ffffff' : '#d8302a'),
    );
    part.position.z = 0.03 + n * 0.06;
    all.add(part);
  }
  return all;
}
/** One end of the tunnel: a round hole in the ground under an arch of stone. */
export function buildMouth(kit: Kit): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.stone), 0.245, 0.02, 0, 0.01, 0));
  all.add(kit.can(kit.mat(LOOK.tunnel), 0.185, 0.024, 0, 0.012, 0));
  const arch = new Mesh(new TorusGeometry(0.2, 0.05, 8, 18, Math.PI), kit.mat(LOOK.stone));
  arch.position.set(0, 0.02, -0.12);
  all.add(arch);
  return all;
}
