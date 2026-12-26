import {
  CanvasTexture,
  CircleGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  RingGeometry,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';
import type { Side } from './lake-board';
import { PAD } from './lake-layout';

/** The colours of the two sides: suns are gold, moons are blue. Their shapes differ too. */
export const SIDE_COLORS = [
  { paper: '#ffc845', rim: '#f08a24', glow: '#ffb03a', fly: '#ffd23f' },
  { paper: '#a9d4ff', rim: '#5f7fe0', glow: '#7fb2ff', fly: '#9cc8ff' },
] as const;

/** The outline of a lily pad: round, with its notch at the side. */
function padShape(radius: number): Shape {
  const shape = new Shape();
  const gap = 0.3;
  const steps = 40;
  for (let step = 0; step <= steps; step++) {
    const angle = gap / 2 + (step / steps) * (Math.PI * 2 - gap);
    const r = radius * (1 + 0.018 * Math.sin(angle * 7));
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (step) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  shape.lineTo(radius * 0.42, 0);
  shape.closePath();
  return shape;
}

/** A lily pad, lying flat with its top at height 0. */
export function makePad(kit: Kit, tone: number): Mesh {
  return kit.bake(`pad${tone}`, () => {
    const group = new Group();
    const leaf = ['#8fd47a', '#a2dc82', '#83cb7f'][tone % 3]!;
    const body = new Mesh(
      new ExtrudeGeometry(padShape(PAD), {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.02,
        bevelSegments: 2,
      }),
      kit.mat('#4f9a5a'),
    );
    body.rotation.x = -Math.PI / 2;
    body.position.y = -0.085;
    const top = new Mesh(
      new CircleGeometry(PAD * 0.9, 36, 0.17, Math.PI * 2 - 0.34),
      kit.mat(leaf),
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = -0.008;
    group.add(body, top);
    return group;
  });
}

/** A mossy rock in the water, where no pad can float. */
export function makeRock(kit: Kit, look: number): Mesh {
  return kit.bake(`rock${look % 3}`, () => {
    const group = new Group();
    const turn = look * 1.7;
    const lump = (color: string, wide: number, high: number, r: number, at: number, y: number) =>
      group.add(
        kit.blob(
          kit.mat(color),
          wide,
          high,
          wide * 0.86,
          Math.cos(turn + at) * r,
          y,
          Math.sin(turn + at) * r,
        ),
      );
    lump('#c2bfc4', 0.38, 0.34, 0.03, 0, 0.02);
    lump('#a7a3ad', 0.25, 0.22, 0.24, 2.2, -0.02);
    lump('#d6d2d0', 0.19, 0.16, 0.28, 4.4, -0.03);
    lump('#6fae5e', 0.17, 0.08, 0.12, 0.4, 0.3);
    lump('#8cc46f', 0.1, 0.06, 0.22, 1.3, 0.26);
    return group;
  });
}

/** A sun: a round paper lantern in a wreath of rays. */
function makeSun(kit: Kit): Object3D {
  const { paper, rim } = SIDE_COLORS[0];
  const group = new Group();
  for (let ray = 0; ray < 10; ray++) {
    const angle = (ray / 10) * Math.PI * 2;
    const petal = new Mesh(kit.cone, kit.mat(ray % 2 ? '#ffa62b' : rim));
    petal.scale.set(0.085, 0.2, 0.045);
    petal.position.set(Math.cos(angle) * 0.33, 0.06, Math.sin(angle) * 0.33);
    petal.rotation.set(0, -angle, -Math.PI / 2, 'YXZ');
    group.add(petal);
  }
  group.add(kit.blob(kit.mat(paper), 0.27, 0.2, 0.27, 0, 0.17, 0));
  group.add(kit.can(kit.mat('#fff3c9'), 0.215, 0.02, 0, 0.29, 0));
  return group;
}
/** A moon: a slim blue lantern that carries a crescent. */
function makeMoon(kit: Kit): Object3D {
  const { paper, rim } = SIDE_COLORS[1];
  const group = new Group();
  group.add(kit.can(kit.mat(rim), 0.3, 0.06, 0, 0.04, 0));
  group.add(kit.can(kit.mat(paper), 0.255, 0.22, 0, 0.17, 0));
  group.add(kit.can(kit.mat('#eaf4ff'), 0.215, 0.02, 0, 0.29, 0));
  // The crescent hugs the left side of the lantern, clear of the number.
  const crescent = new Mesh(
    new TorusGeometry(0.33, 0.055, 8, 22, Math.PI * 1.05),
    kit.mat('#f4f0c8'),
  );
  crescent.rotation.set(-Math.PI / 2, 0, Math.PI * 0.72);
  crescent.position.y = 0.16;
  group.add(crescent);
  return group;
}

/** Shared by all lanterns of a side: the paper glows from inside. */
export class LanternShop {
  private readonly glowing = SIDE_COLORS.map(
    ({ glow }) =>
      new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.8,
        emissive: glow,
        emissiveIntensity: 0.34,
      }),
  );

  constructor(private readonly kit: Kit) {}

  make(side: Side): Mesh {
    const mesh = this.kit.bake(`lantern${side}`, () =>
      side === 0 ? makeSun(this.kit) : makeMoon(this.kit),
    );
    mesh.material = this.glowing[side];
    return mesh;
  }
  dispose() {
    for (const material of this.glowing) material.dispose();
  }
}

/** A firefly with a shining tail, two wings and a friendly face. */
export class Firefly {
  readonly root = new Group();
  private readonly wings: Mesh[] = [];
  readonly lantern: Mesh;

  constructor(kit: Kit, shop: LanternShop, side: Side) {
    const { fly } = SIDE_COLORS[side];
    const body = new Group();
    const dark = kit.mat('#4a3a5c', { roughness: 0.6 });
    body.add(kit.blob(dark, 0.09, 0.09, 0.13, 0, 0, 0));
    body.add(
      kit.blob(
        kit.mat(fly, { emissive: fly, emissiveIntensity: 0.9 }),
        0.1,
        0.1,
        0.13,
        0,
        -0.01,
        -0.15,
      ),
    );
    body.add(kit.blob(kit.mat('#f7d9b8'), 0.09, 0.085, 0.085, 0, 0.03, 0.14));
    for (const eye of [-1, 1])
      body.add(
        kit.blob(
          kit.mat('#2a1d30', { roughness: 0.2 }),
          0.02,
          0.026,
          0.016,
          eye * 0.038,
          0.05,
          0.215,
        ),
      );
    const veil = kit.mat('#ffffff', { transparent: true, opacity: 0.72 });
    for (const wing of [-1, 1]) {
      const mesh = kit.blob(veil, 0.11, 0.014, 0.075, wing * 0.12, 0.09, 0.01);
      this.wings.push(mesh);
      body.add(mesh);
    }
    // Tilted towards the child, who looks down on it.
    body.rotation.x = -0.5;
    this.root.add(body);
    this.lantern = shop.make(side);
    this.lantern.scale.setScalar(0.62);
    this.lantern.position.set(0, -0.32, 0);
    this.root.add(this.lantern);
  }

  flap(t: number, calm: boolean) {
    const beat = calm ? 0.25 : Math.sin(t * 46) * 0.75;
    this.wings.forEach((wing, n) => (wing.rotation.z = (n ? 1 : -1) * (0.3 + beat)));
  }
}

/** The boards the rival sits on, with two posts. */
export function makeJetty(kit: Kit): Mesh {
  return kit.bake('jetty', () => {
    const group = new Group();
    const boards = ['#a87b52', '#b98a5e', '#9d7049'];
    for (let n = 0; n < 5; n++) {
      const board = new Mesh(kit.cylinder, kit.mat(boards[n % 3]!));
      board.scale.set(0.09, 1.7, 0.09);
      board.rotation.z = Math.PI / 2;
      board.position.set(0, 0.02, -0.34 + n * 0.17);
      group.add(board);
    }
    for (const x of [-0.78, 0.78]) {
      group.add(kit.can(kit.mat('#7d5636'), 0.07, 0.6, x, 0.12, 0.36));
      group.add(kit.blob(kit.mat('#ffe0a0'), 0.085, 0.05, 0.085, x, 0.43, 0.36));
    }
    return group;
  });
}

/** The candle the child plays by, on a raft of its own: the wax burns down, the flame sits on it. */
export class Candle {
  readonly root = new Group();
  readonly flame = new Group();
  private readonly wax: Mesh;

  constructor(kit: Kit) {
    const raft = kit.bake('raft', () => {
      const group = new Group();
      group.add(
        kit.can(kit.mat('#7d5636'), 0.46, 0.1, 0, -0.02, 0),
        kit.can(kit.mat('#b98a5e'), 0.42, 0.04, 0, 0.05, 0),
        kit.can(kit.mat('#d9962a'), 0.3, 0.05, 0, 0.09, 0),
        kit.can(kit.mat('#ffcf5a'), 0.33, 0.03, 0, 0.12, 0),
      );
      return group;
    });
    this.wax = kit.bake('wax', () => {
      const group = new Group();
      group.add(kit.can(kit.mat('#fff0cf'), 0.19, 1, 0, 0.5, 0));
      group.add(kit.can(kit.mat('#ffdca0'), 0.2, 0.05, 0, 0.98, 0));
      for (const [angle, low] of [
        [0.6, 0.72],
        [2.2, 0.6],
        [4.4, 0.78],
      ] as const)
        group.add(
          kit.blob(
            kit.mat('#ffe6b8'),
            0.055,
            0.98 - low,
            0.055,
            Math.cos(angle) * 0.18,
            low + 0.1,
            Math.sin(angle) * 0.18,
          ),
        );
      return group;
    });
    this.wax.position.y = 0.13;
    const fire = (color: string, glow: string, wide: number, high: number, z: number) => {
      const drop = kit.blob(
        kit.mat(color, { emissive: glow, emissiveIntensity: 0.9 }),
        wide,
        high,
        wide,
        0,
        high * 0.9,
        z,
      );
      return drop;
    };
    this.flame.add(
      fire('#ff9b2e', '#ff7a1a', 0.13, 0.24, 0),
      fire('#fff0a0', '#ffd860', 0.08, 0.14, 0.07),
    );
    this.root.add(raft, this.wax, this.flame);
  }

  /** `left` is the share of the wax that has not burned yet. */
  burn(left: number) {
    const tall = 0.14 + 0.78 * left;
    this.wax.scale.y = tall;
    this.flame.position.y = 0.13 + tall;
  }
}

/** A clump of reeds with their brown cigars. */
export function makeReeds(kit: Kit, look: number): Mesh {
  return kit.bake(`reeds${look % 3}`, () => {
    const group = new Group();
    for (let n = 0; n < 7; n++) {
      const angle = n * 2.4 + look;
      const r = 0.1 + (n % 3) * 0.09;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const tall = 0.75 + ((n * 37 + look * 13) % 10) * 0.05;
      const lean = new Vector3(x * 1.6, tall, z * 1.6);
      group.add(
        kit.rod(
          kit.mat(n % 2 ? '#3f8a63' : '#57a377'),
          new Vector3(x, -0.1, z),
          lean,
          0.028,
          0.012,
        ),
      );
      if (n % 2 === 0)
        group.add(kit.blob(kit.mat('#8a5a3c'), 0.045, 0.13, 0.045, lean.x, tall, lean.z));
    }
    return group;
  });
}

/** Round bushes for the dark shore. */
export function makeBush(kit: Kit, look: number): Mesh {
  return kit.bake(`bush${look % 3}`, () => {
    const group = new Group();
    const leaf = ['#2f6a63', '#37776a', '#2a5c66'][look % 3]!;
    group.add(kit.blob(kit.mat(leaf), 0.62, 0.5, 0.45, 0, 0.18, 0));
    group.add(kit.blob(kit.mat(leaf), 0.42, 0.38, 0.38, 0.5, 0.1, 0.1));
    group.add(kit.blob(kit.mat('#4a8f79'), 0.34, 0.26, 0.3, -0.36, 0.32, 0.16));
    return group;
  });
}

/** Ripples that spread on the water and fade. */
export class Ripples {
  readonly root = new Group();
  private readonly rings: { mesh: Mesh; material: MeshBasicMaterial; at: number }[] = [];
  private next = 0;

  constructor(count = 8) {
    const geometry = new RingGeometry(0.93, 1, 48);
    for (let n = 0; n < count; n++) {
      const material = new MeshBasicMaterial({
        color: '#bfe2ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = -0.1;
      mesh.visible = false;
      this.rings.push({ mesh, material, at: -10 });
      this.root.add(mesh);
    }
  }
  drop(x: number, z: number, t: number) {
    for (const delay of [0, 0.18]) {
      const ring = this.rings[this.next++ % this.rings.length]!;
      ring.mesh.position.set(x, -0.1, z);
      ring.at = t + delay;
    }
  }
  update(t: number) {
    for (const { mesh, material, at } of this.rings) {
      const age = (t - at) / 1.3;
      mesh.visible = age > 0 && age < 1;
      if (!mesh.visible) continue;
      mesh.scale.setScalar(0.42 + age * 0.75);
      material.opacity = (1 - age) * 0.75;
    }
  }
}

/** The lake by night: deep blue, lighter where the moon lies on it, with a few stars in it. */
export function nightWater(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext('2d')!;
  const deep = pen.createLinearGradient(0, 0, 0, 512);
  deep.addColorStop(0, '#2c4d8f');
  deep.addColorStop(0.45, '#2a4486');
  deep.addColorStop(1, '#23356f');
  pen.fillStyle = deep;
  pen.fillRect(0, 0, 512, 512);
  const glow = pen.createRadialGradient(330, 150, 0, 330, 150, 230);
  glow.addColorStop(0, '#9cc7ff66');
  glow.addColorStop(1, '#9cc7ff00');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 512, 512);
  for (let n = 0; n < 90; n++) {
    const x = (n * 197.3) % 512;
    const y = (n * 131.7) % 512;
    pen.globalAlpha = 0.25 + (n % 5) * 0.1;
    pen.fillStyle = '#dcebff';
    pen.beginPath();
    pen.ellipse(x, y, 1.6 + (n % 3) * 0.5, 0.9, 0, 0, Math.PI * 2);
    pen.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
