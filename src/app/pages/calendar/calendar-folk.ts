import { Group, type Mesh } from 'three';
import { animal, eye, INK } from '../../shared/archipelago/figures';
import type { Parts, Xyz } from '../../shared/archipelago/parts';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { approach, clamp01, EventCounter, smooth, Spring } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import type { Visitor } from './calendar-tasks';

const FUR = '#b08a63';
const FUR_DARK = '#8a6845';
const CREAM = '#f6e6cf';
const PYJAMA = '#5b86d8';
const PYJAMA_LIGHT = '#8fb0ea';

const baked = (kit: Kit, key: string, build: (p: SoftParts) => void): Mesh => {
  const mesh = kit.bake(key, () => {
    const p = new SoftParts(kit);
    build(p);
    return p.group;
  });
  mesh.castShadow = true;
  return mesh;
};

/** One nod while he fights the sleep, in seconds. */
const NOD = 1.9;

/** How Tilo feels: `doze` closes his eyes, `happy` keeps his arms up. */
export interface TiloMood {
  readonly doze: number;
  readonly happy: boolean;
  /** How hard he fights the sleep, 0 to 1: his head sinks and he starts up again. */
  readonly fight?: number;
}

/**
 * Tilo the dormouse in pyjamas and a nightcap, one unit tall. His lids sink while the child
 * thinks; at the end his head drops to his shoulder and he snores.
 */
export class Tilo {
  readonly root = new Group();
  readonly head = new Group();
  private readonly tail: Mesh;
  private readonly cap: Mesh;
  private readonly lids: Mesh[] = [];
  private readonly arms: Group[] = [];
  private readonly tilt = new Spring(0, { frequency: 1.6, damping: 0.45 });
  private readonly swing = new Spring(0, { frequency: 2.2, damping: 0.3 });
  private lid = 0;
  private lift = 0;
  private shakeAt = -10;
  private hopAt = -10;
  /** He was woken out of his sleep: a much bigger jump. */
  private startled = false;
  private slept = false;
  private slump = 0;
  private readonly shakes = new EventCounter();
  private readonly hops = new EventCounter();

  constructor(kit: Kit) {
    const body = baked(kit, 'tilo-body', (p) => {
      p.ball(PYJAMA, [0, 0.27, 0], [0.215, 0.255, 0.19]);
      p.ball(PYJAMA_LIGHT, [0, 0.245, 0.075], [0.135, 0.185, 0.135]);
      for (const y of [0.36, 0.24]) p.ball('#ffffff', [0, y, 0.205], 0.019);
      for (const side of [-1, 1]) {
        p.ball(PYJAMA, [side * 0.12, 0.08, 0.05], [0.09, 0.08, 0.11]);
        p.ball(FUR, [side * 0.13, 0.035, 0.13], [0.075, 0.04, 0.115]);
      }
      p.ring(PYJAMA_LIGHT, [0, 0.475, 0.01], 0.115, 0.032, [Math.PI / 2, 0, 0]);
    });
    this.tail = baked(kit, 'tilo-tail', (p) => {
      p.rod(FUR_DARK, [0, 0, 0], [0.17, 0.05, -0.05], 0.03, 0.05);
      p.ball(FUR_DARK, [0.25, 0.14, -0.05], [0.085, 0.13, 0.08], [0, 0, -0.5]);
      p.ball(FUR, [0.31, 0.29, -0.05], [0.085, 0.13, 0.08], [0, 0, 0.25]);
      p.ball(CREAM, [0.285, 0.4, -0.05], [0.06, 0.07, 0.055]);
    });
    this.tail.position.set(0.1, 0.12, -0.13);

    const face = baked(kit, 'tilo-head', (p) => {
      p.ball(FUR, [0, 0.16, 0], [0.255, 0.215, 0.215]);
      p.ball(CREAM, [0, 0.085, 0.13], [0.14, 0.1, 0.11]);
      // The dark mask of a garden dormouse, so nobody takes him for a mouse.
      for (const side of [-1, 1]) {
        p.ball(FUR_DARK, [side * 0.125, 0.185, 0.135], [0.09, 0.075, 0.07], [0, side * 0.4, 0]);
        p.ball(FUR_DARK, [side * 0.235, 0.3, -0.02], [0.095, 0.095, 0.045]);
        p.ball('#f0b9a8', [side * 0.235, 0.3, 0.018], [0.062, 0.062, 0.025]);
        p.ball('#f2a5a0', [side * 0.165, 0.09, 0.16], [0.036, 0.024, 0.02]);
        p.ball('#ffffff', [side * 0.112, 0.19, 0.165], [0.068, 0.076, 0.055]);
        p.ball(INK, [side * 0.104, 0.187, 0.207], [0.04, 0.047, 0.026]);
        p.ball('#ffffff', [side * 0.104 + 0.016, 0.208, 0.231], 0.013);
        for (const up of [-1, 1])
          p.rod(
            '#6b5236',
            [side * 0.1, 0.075 + up * 0.012, 0.21],
            [side * 0.25, 0.08 + up * 0.03, 0.17],
            0.0045,
          );
      }
      p.ball('#e2768a', [0, 0.122, 0.238], [0.034, 0.026, 0.022]);
      p.ball('#8a4a4a', [0, 0.068, 0.228], [0.036, 0.013, 0.012]);
    });
    for (const side of [-1, 1]) {
      const lid = baked(kit, 'tilo-lid', (p) => {
        p.dome(FUR, [0, 0, 0], [0.079, 0.088, 0.07]);
        p.rod('#5f4830', [-0.06, 0.004, 0.036], [0.06, 0.004, 0.036], 0.0075);
      });
      lid.castShadow = false;
      lid.position.set(side * 0.112, 0.19, 0.162);
      this.lids.push(lid);
      const arm = new Group();
      const sleeve = baked(kit, 'tilo-arm', (p) => {
        p.rod(PYJAMA, [0, 0, 0], [0, -0.15, 0.03], 0.062, 0.055);
        p.ball(PYJAMA, [0, 0, 0], 0.062);
        p.ball(PYJAMA_LIGHT, [0, -0.145, 0.03], [0.062, 0.022, 0.062]);
        p.ball(FUR, [0, -0.185, 0.04], 0.05);
      });
      arm.add(sleeve);
      arm.position.set(side * 0.185, 0.41, 0.04);
      this.arms.push(arm);
    }
    this.cap = baked(kit, 'tilo-cap', (p) => {
      p.ring('#ffffff', [0, 0.025, 0], 0.17, 0.036, [Math.PI / 2, 0, 0]);
      p.dome(PYJAMA, [0, 0.03, 0], [0.172, 0.15, 0.165]);
      p.ball(PYJAMA, [0.05, 0.165, 0], [0.105, 0.078, 0.09], [0, 0, -0.5]);
      p.ball(PYJAMA, [0.14, 0.17, 0.01], [0.09, 0.055, 0.06], [0, 0, -0.75]);
      p.ball(PYJAMA, [0.215, 0.105, 0.02], [0.065, 0.04, 0.044], [0, 0, -1.1]);
      p.ball('#ffffff', [0.25, 0.04, 0.03], 0.043);
      for (const [x, y, z] of [
        [-0.09, 0.115, 0.115],
        [0.04, 0.12, 0.13],
        [-0.02, 0.185, 0.07],
      ] as const)
        p.ball('#ffe27a', [x, y, z], [0.018, 0.018, 0.01]);
    });
    this.cap.position.set(0, 0.29, -0.01);
    this.cap.rotation.set(-0.08, 0, -0.1);
    this.head.add(face, this.cap, ...this.lids);
    this.head.position.set(0, 0.49, 0.02);
    this.root.add(body, this.tail, this.head, ...this.arms);
  }

  /**
   * `cheers` and `slips` count up: he jumps for the one, returned as his height,
   * and shakes his head for the other.
   */
  animate(dt: number, t: number, mood: TiloMood, cheers: number, slips: number, calm: boolean) {
    if (this.hops.take(cheers)) {
      this.hopAt = t;
      this.startled = this.slept;
    }
    if (this.shakes.take(slips)) this.shakeAt = t;
    const { doze, happy, fight = 0 } = mood;
    const asleep = doze >= 0.97 && !happy;
    this.slept = asleep;
    this.slump = calm
      ? asleep
        ? 1
        : 0
      : approach(this.slump, asleep ? 1 : 0, asleep ? 5 : 12, dt);
    // Fighting the sleep: down it goes, slowly, and up with a jerk.
    const turn = (t % NOD) / NOD;
    const sinking = calm || asleep || happy ? 0 : fight;
    const sunk = turn < 0.74 ? smooth(turn / 0.74) : 0;
    const jerk = turn >= 0.74 ? Math.sin(((turn - 0.74) / 0.26) * Math.PI) : 0;
    // Every few seconds a blink; the sleepier, the longer it takes.
    const into = (t * 0.31 + 0.2) % 1;
    const blink =
      !calm && into < 0.045 + doze * 0.09 ? Math.sin((into / (0.045 + doze * 0.09)) * Math.PI) : 0;
    const heavy = clamp01((doze - 0.25) / 0.75) * 0.62;
    const awake = heavy + ((jerk ? 0 : sunk) - heavy) * sinking;
    const shut = asleep ? 1 : happy ? 0 : Math.max(awake, blink * (1 - sinking));
    this.lid = calm ? shut : approach(this.lid, shut, 14, dt);
    // The lid is half a ball: turned up it hides behind the eye, turned down it covers it.
    for (const lid of this.lids) lid.rotation.x = -1.25 + this.lid * 2.45;
    const breath = calm ? 0 : Math.sin(t * (asleep ? 1.7 : 2.6));
    const nod =
      (asleep ? 0.3 + breath * 0.07 : clamp01(doze - 0.4) * 0.16) +
      sinking * (0.5 * sunk - 0.26 * jerk);
    this.tilt.step(dt, asleep ? 0.46 : 0);
    const shaking = t - this.shakeAt;
    const no = !calm && shaking < 0.9 ? Math.sin(shaking * 19) * 0.36 * (1 - shaking / 0.9) : 0;
    this.head.rotation.set(nod, no, calm ? (asleep ? 0.46 : 0) : this.tilt.value);
    this.head.position.set(
      0.05 * this.slump,
      0.49 + breath * 0.006 - 0.055 * this.slump + sinking * (0.035 * jerk - 0.03 * sunk),
      0.02 + 0.03 * this.slump,
    );
    const hop = t - this.hopAt;
    const jump =
      !calm && hop < 1.1
        ? Math.abs(Math.sin((hop / 1.1) * Math.PI * 2)) * (this.startled ? 0.42 : 0.2)
        : 0;
    const body = this.root.children[0]!;
    body.scale.y = 1 + breath * (asleep ? 0.03 : 0.012) + jump * 0.25 - 0.07 * this.slump;
    body.rotation.z = -0.07 * this.slump;
    this.lift = calm ? (happy ? 1 : 0) : approach(this.lift, happy ? 1 : 0, 10, dt);
    const wave = calm || !happy ? 0 : Math.sin(t * 9) * 0.2;
    this.arms.forEach((arm, index) => {
      const side = index ? 1 : -1;
      arm.rotation.z =
        side * (0.28 + this.lift * 2.15 + wave + sinking * jerk * 0.9 - 0.2 * this.slump);
      arm.rotation.x = -0.15 - this.lift * 0.2 + 0.2 * this.slump;
    });
    this.swing.step(dt, happy ? 0.35 : asleep ? -0.35 : 0);
    this.tail.rotation.z = calm ? 0 : this.swing.value + Math.sin(t * 1.5) * 0.08;
    return jump;
  }
}

// ---- The visitors ----------------------------------------------------------------------------------

const at =
  (s: number) =>
  (x: number, y: number, z: number): Xyz => [x * s, y * s, z * s];

/** Six visitors, facing the child, their feet on the ground, about one unit tall. */
const VISITORS_3D: Readonly<Record<Visitor, (p: SoftParts) => void>> = {
  mole: (p) => {
    const s = 0.6;
    const q = at(s);
    animal(p, 0, 0, 0, s, { coat: '#5a5570', belly: '#8a849f', nose: '#ef7f99' });
    p.ball('#ef8fa4', q(0, 1.1, 0.5), [0.13 * s, 0.1 * s, 0.13 * s]);
    for (const side of [-1, 1]) {
      p.ring('#f2c94c', q(side * 0.19, 1.29, 0.44), 0.125 * s, 0.024 * s);
      p.ball('#f2a5b6', q(side * 0.47, 0.6, 0.18), [0.15 * s, 0.12 * s, 0.08 * s]);
      for (const finger of [-1, 0, 1])
        p.ball('#ffe3e8', q(side * (0.55 + finger * 0.03), 0.6 + finger * 0.09, 0.22), 0.035 * s);
    }
    p.rod('#f2c94c', q(-0.07, 1.31, 0.46), q(0.07, 1.31, 0.46), 0.022 * s);
  },
  badger: (p) => {
    const s = 0.6;
    const q = at(s);
    animal(p, 0, 0, 0, s, { coat: '#8a8fa3', belly: '#eceef4', ears: 'round', nose: '#26283a' });
    p.ball('#ffffff', q(0, 1.2, 0.12), [0.35 * s, 0.37 * s, 0.34 * s]);
    for (const side of [-1, 1]) {
      p.ball(
        '#3a3d4d',
        q(side * 0.2, 1.27, 0.2),
        [0.12 * s, 0.33 * s, 0.27 * s],
        [0, 0, side * 0.16],
      );
      eye(p, side * 0.2 * s, 1.28 * s, 0.43 * s, 0.085 * s);
    }
    p.ball('#ffffff', q(0, 1.05, 0.42), [0.17 * s, 0.13 * s, 0.13 * s]);
    p.ball('#26283a', q(0, 1.12, 0.55), [0.085 * s, 0.065 * s, 0.06 * s]);
    p.ring('#3f8fd8', q(0, 0.86, 0.03), 0.31 * s, 0.085 * s, [Math.PI / 2, 0, 0]);
    p.block('#3f8fd8', q(0.2, 0.62, 0.36), [0.17 * s, 0.42 * s, 0.08 * s], [0.15, 0, 0.1], 0.02);
  },
  robin: (p) => {
    p.ball('#8a5f3f', [0, 0.46, -0.02], [0.29, 0.33, 0.27]);
    p.ball('#8a5f3f', [0, 0.72, 0], [0.235, 0.21, 0.215]);
    p.ball('#ea642c', [0, 0.52, 0.09], [0.225, 0.235, 0.2]);
    p.ball('#ea642c', [0, 0.7, 0.075], [0.18, 0.16, 0.155]);
    p.ball('#fff3e0', [0, 0.31, 0.12], [0.19, 0.15, 0.155]);
    for (const side of [-1, 1]) {
      eye(p, side * 0.1, 0.765, 0.175, 0.045);
      p.ball('#6f4a30', [side * 0.275, 0.45, -0.02], [0.075, 0.2, 0.17], [0, 0, side * 0.18]);
      p.rod('#b57a3e', [side * 0.09, 0.17, 0.04], [side * 0.1, 0.02, 0.06], 0.016);
      p.ball('#b57a3e', [side * 0.1, 0.02, 0.1], [0.045, 0.018, 0.075]);
    }
    p.cone('#ffbf2e', [0, 0.7, 0.265], 0.045, 0.12, [Math.PI / 2, 0, 0]);
    p.block('#6f4a30', [0, 0.36, -0.32], [0.14, 0.05, 0.28], [0.5, 0, 0], 0.02);
  },
  snail: (p) => {
    p.ball('#f2cf8f', [0.06, 0.08, 0.05], [0.44, 0.085, 0.17]);
    p.ball('#f2cf8f', [0.3, 0.27, 0.08], [0.115, 0.26, 0.115], [0, 0, -0.12]);
    p.ball('#f2cf8f', [0.33, 0.49, 0.1], [0.145, 0.135, 0.135]);
    p.ball('#c8589a', [-0.11, 0.39, 0], [0.31, 0.32, 0.17]);
    p.ring('#ffd2ea', [-0.11, 0.39, 0.155], 0.2, 0.035);
    p.ring('#ffd2ea', [-0.08, 0.37, 0.172], 0.105, 0.03);
    p.ball('#ffd2ea', [-0.07, 0.37, 0.18], 0.04);
    for (const side of [-1, 1]) {
      p.rod(
        '#e6bd78',
        [0.33 + side * 0.06, 0.58, 0.1],
        [0.33 + side * 0.1, 0.8, 0.12],
        0.02,
        0.016,
      );
      eye(p, 0.33 + side * 0.1, 0.83, 0.12, 0.06);
      p.ball('#f7a0a0', [0.33 + side * 0.085, 0.475, 0.215], [0.026, 0.018, 0.012]);
    }
    p.ball('#8a4a4a', [0.33, 0.46, 0.235], [0.04, 0.012, 0.012]);
  },
  bee: (p) => {
    p.ball('#ffc72e', [0, 0.36, 0], [0.245, 0.29, 0.22]);
    for (const [y, r] of [
      [0.45, 0.236],
      [0.28, 0.242],
    ] as const)
      p.ring('#4a3326', [0, y, 0], r - 0.02, 0.042, [Math.PI / 2, 0, 0]);
    p.cone('#4a3326', [0, 0.05, -0.05], 0.045, 0.12, [Math.PI - 0.3, 0, 0]);
    p.ball('#ffd75c', [0, 0.75, 0.03], [0.23, 0.2, 0.19]);
    for (const side of [-1, 1]) {
      eye(p, side * 0.09, 0.775, 0.185, 0.05);
      p.ball('#f79a9a', [side * 0.155, 0.7, 0.165], [0.034, 0.022, 0.02]);
      p.rod('#4a3326', [side * 0.07, 0.92, 0.03], [side * 0.15, 1.05, 0.06], 0.012);
      p.ball('#4a3326', [side * 0.155, 1.06, 0.06], 0.032);
      p.ball('#e4f3ff', [side * 0.32, 0.6, -0.1], [0.2, 0.13, 0.025], [0, side * 0.35, side * 0.5]);
      p.ball(
        '#cfe8ff',
        [side * 0.29, 0.42, -0.1],
        [0.14, 0.09, 0.022],
        [0, side * 0.35, -side * 0.35],
      );
    }
    p.ball('#8a4a2a', [0, 0.685, 0.212], [0.04, 0.012, 0.012]);
  },
  toad: (p) => {
    p.ball('#7d9a4a', [0, 0.3, 0], [0.32, 0.3, 0.27]);
    p.ball('#e6e8b0', [0, 0.27, 0.11], [0.235, 0.235, 0.18]);
    p.ball('#7d9a4a', [0, 0.65, 0.04], [0.34, 0.215, 0.26]);
    p.ball('#e6e8b0', [0, 0.575, 0.12], [0.265, 0.1, 0.185]);
    p.ball('#4c6328', [0, 0.625, 0.275], [0.175, 0.014, 0.03]);
    for (const side of [-1, 1]) {
      p.ball('#7d9a4a', [side * 0.175, 0.85, 0.05], 0.115);
      eye(p, side * 0.175, 0.865, 0.115, 0.082);
      p.ball('#7d9a4a', [side * 0.29, 0.1, 0.09], [0.14, 0.1, 0.2]);
      p.ball('#6b8740', [side * 0.2, 0.03, 0.27], [0.11, 0.03, 0.09]);
      p.ball('#5f7a34', [side * 0.26, 0.74, 0.17], 0.032);
      p.ball('#5f7a34', [side * 0.29, 0.4, 0.13], 0.036);
      p.ball('#5f7a34', [side * 0.22, 0.5, 0.17], 0.024);
    }
  },
};

export function buildVisitor(kit: Kit, who: Visitor): Mesh {
  return baked(kit, `visitor-${who}`, VISITORS_3D[who]);
}
/** The bee never quite lands. */
export const floats = (who: Visitor) => who === 'bee';

/** A tree in its season, about two units tall, and a bush. */
export type TreeKind = 'blossom' | 'green' | 'gold' | 'snow';
const CROWNS: Readonly<Record<TreeKind, readonly [string, string, string]>> = {
  blossom: ['#f7b3cd', '#fbd0e0', '#ef95b8'],
  green: ['#5fae4c', '#7cc45c', '#4b9640'],
  gold: ['#e08a34', '#f0b04a', '#c9622c'],
  snow: ['#e8f1fa', '#ffffff', '#d3e2f0'],
};
export function buildTree(kit: Kit, kind: TreeKind): Mesh {
  return baked(kit, `tree-${kind}`, (p: Parts) => {
    const [main, light, deep] = CROWNS[kind];
    p.rod('#8a5a38', [0, 0, 0], [0.03, 0.95, 0], 0.13, 0.08);
    p.rod('#8a5a38', [0.02, 0.6, 0], [0.4, 1.1, 0.05], 0.06, 0.035);
    p.rod('#8a5a38', [0.02, 0.55, 0], [-0.36, 1.05, 0.05], 0.06, 0.035);
    p.ball(deep, [0.05, 1.3, -0.15], [0.62, 0.5, 0.45]);
    p.ball(main, [-0.38, 1.25, 0.1], [0.42, 0.36, 0.36]);
    p.ball(main, [0.42, 1.28, 0.1], [0.42, 0.37, 0.36]);
    p.ball(light, [0, 1.6, 0.05], [0.46, 0.38, 0.4]);
    p.ball(light, [-0.12, 1.2, 0.32], [0.3, 0.24, 0.24]);
    const dot = { blossom: '#ffffff', green: '#e2333f', gold: '#f7d06a', snow: '#bcd3ea' }[kind];
    for (let nr = 0; nr < 11; nr++) {
      const turn = nr * 2.4;
      const far = 0.24 + (nr % 4) * 0.13;
      p.ball(
        dot,
        [Math.sin(turn) * far * 1.5, 1.38 + Math.cos(turn) * far * 0.8, 0.44 - far * 0.32],
        kind === 'snow' ? 0.05 : 0.042,
      );
    }
  });
}
