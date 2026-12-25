import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { clamp01, easeOutBack } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import type { DrawThing } from './models/face';
import { SHIP_SPOT } from './valley-layout';

const WOOD = '#b9763f';
const DARK = '#8a5230';
const GOLD = '#ffcb3d';
const SAIL = '#fff6e6';
const PINK = '#ff7fa8';
const HULL = 1.5;

/** The rim of the deck, as points of an ellipse. */
const rim = (share: number) => {
  const a = share * Math.PI * 2;
  return [Math.cos(a) * HULL, Math.sin(a) * 0.58] as const;
};

/** The ship in the order it is built. Its bow, with the dragon's head, looks to the left. */
const PARTS: readonly DrawThing[] = [
  // The hull, a round wooden bowl.
  (p) => {
    p.dome(WOOD, [0, 0, 0], [HULL, 0.78, 0.58], [Math.PI, 0, 0]);
    for (const y of [-0.2, -0.42]) {
      const wide = Math.sqrt(1 - (y / 0.78) ** 2);
      for (let i = 0; i < 26; i++) {
        const [x, z] = rim(i / 26);
        p.ball(DARK, [x * wide, y, z * wide], [0.17, 0.028, 0.03]);
      }
    }
    p.rod(DARK, [-0.95, -0.52, 0], [0.95, -0.52, 0], 0.09);
  },
  // The deck and its golden rail.
  (p) => {
    p.ball('#e0a868', [0, 0, 0], [HULL * 0.97, 0.05, 0.56]);
    for (let i = 0; i < 30; i++) {
      const [x, z] = rim(i / 30);
      p.ball(GOLD, [x, 0.06, z], [0.17, 0.07, 0.07]);
    }
  },
  // A cabin at the stern.
  (p) => {
    p.box('#d9935a', [0.98, 0.32, 0], [0.62, 0.56, 0.7]);
    p.ball(PINK, [0.98, 0.62, 0], [0.46, 0.2, 0.48]);
    for (const x of [0.83, 1.13]) p.ball('#a5e8ff', [x, 0.36, 0.35], [0.1, 0.12, 0.04]);
    p.ball(GOLD, [0.98, 0.84, 0], 0.07);
  },
  // The dragon's head at the bow.
  (p) => {
    p.rod('#57c99a', [-1.35, -0.05, 0], [-1.72, 0.55, 0], 0.18, 0.13);
    p.ball('#57c99a', [-1.8, 0.72, 0], [0.27, 0.22, 0.2]);
    p.ball('#8be3bd', [-2, 0.66, 0], [0.17, 0.13, 0.15]);
    p.ball('#1e1a2c', [-1.86, 0.8, 0.17], [0.045, 0.06, 0.03]);
    for (const [x, y] of [
      [-1.62, 0.92],
      [-1.5, 0.7],
      [-1.4, 0.45],
    ] as const)
      p.cone(GOLD, [x, y, 0], 0.07, 0.2, [0, 0, -0.9]);
  },
  // The mast with its crow's nest.
  (p) => {
    p.rod(DARK, [0, 0, 0], [0, 2.35, 0], 0.07, 0.05);
    p.can(WOOD, [0, 1.98, 0], 0.17, 0.16).can(GOLD, [0, 2.06, 0], 0.19, 0.04);
  },
  // The big striped sail, full of wind.
  (p) => {
    p.rod(DARK, [-0.72, 1.82, 0.03], [0.72, 1.82, 0.03], 0.04);
    p.rod(DARK, [-0.8, 0.56, 0.03], [0.8, 0.56, 0.03], 0.04);
    [-2, -1, 0, 1, 2].forEach((n) =>
      p.ball(
        n % 2 ? PINK : SAIL,
        [n * 0.285, 1.19, 0.12],
        [0.165, 0.66 - Math.abs(n) * 0.02, 0.2 - Math.abs(n) * 0.035],
      ),
    );
    p.star(GOLD, [0, 1.24, 0.34], 0.17);
  },
  // Wings, one on each side.
  (p) => {
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++)
        p.ball(
          i % 2 ? '#8be3bd' : '#57c99a',
          [0.22 + i * 0.21, 0.02 + i * 0.06, side * (0.66 + i * 0.05)],
          [0.4 - i * 0.05, 0.12, 0.06],
          [0, 0, 0.55 - i * 0.16],
        );
  },
  // The little sail, the flag and lanterns.
  (p) => {
    [0, 1, 2].forEach((n) =>
      p.ball(
        n % 2 ? PINK : SAIL,
        [-0.86 - n * 0.16, 1.12 - n * 0.22, 0.02],
        [0.1, 0.52 - n * 0.14, 0.08],
        [0, 0, -0.5],
      ),
    );
    p.rod(DARK, [-1.4, 0.2, 0], [-0.02, 1.95, 0], 0.018);
    p.ball(PINK, [0.2, 2.42, 0], [0.24, 0.1, 0.03], [0, 0, 0.12]);
    for (const x of [-0.6, 0.45])
      p.ball('#fff2a8', [x, 0.28, 0.52], [0.09, 0.12, 0.09]).can(GOLD, [x, 0.4, 0.52], 0.06, 0.04);
  },
];

/** How long the ship takes to fly out of the picture, in seconds. */
const AWAY = 2;

/**
 * The flying ship behind the land. It is there from the start as a pale outline; every few new
 * level stars another part of it turns real, so a child sees how far it is without any number.
 */
export class ValleyShip {
  readonly root = new Group();
  private readonly solid = new Group();
  private readonly outline = new Group();
  private readonly hide = new MeshBasicMaterial({ colorWrite: false });
  private readonly pale = new MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#cfe6ff',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  private built = -1;
  private grownAt = -10;
  private leftAt: number | null = null;

  constructor(private readonly kit: Kit) {
    const cloud = kit.bake('ship:cloud', () => {
      const p = new SoftParts(kit);
      for (const [x, y, z, r] of [
        [-1, -0.75, 0.1, 0.42],
        [-0.35, -0.88, 0.3, 0.5],
        [0.4, -0.86, 0.25, 0.54],
        [1.05, -0.74, 0.1, 0.4],
        [0, -0.95, -0.1, 0.6],
      ] as const)
        p.ball('#ffffff', [x, y, z], [r * 1.25, r * 0.6, r]);
      return p.group;
    });
    this.root.add(cloud, this.outline, this.solid);
    this.root.scale.setScalar(0.72);
  }

  /** How much of it is built, 0–1. */
  show(share: number, now: number, fresh: boolean) {
    const built = Math.floor(clamp01(share) * PARTS.length + 1e-6);
    if (fresh) this.leftAt = null;
    if (built === this.built) return;
    this.grownAt = fresh || this.built < 0 ? -10 : now;
    this.built = built;
    this.solid.clear();
    this.outline.clear();
    if (built) {
      const mesh = this.piece(0, built);
      mesh.castShadow = true;
      this.solid.add(mesh);
    }
    if (built < PARTS.length) {
      // Depth first, colour after: the outline shows its outside only, not every part in it.
      const depth = this.piece(built, PARTS.length);
      const pale = depth.clone();
      depth.material = this.hide;
      pale.material = this.pale;
      depth.renderOrder = 1;
      pale.renderOrder = 2;
      this.outline.add(depth, pale);
    }
  }

  private piece(from: number, to: number): Mesh {
    return this.kit.bake(`ship:${from}-${to}`, () => {
      const p = new SoftParts(this.kit);
      for (const draw of PARTS.slice(from, to)) draw(p);
      return p.group;
    });
  }

  sail(now: number) {
    this.leftAt = now;
  }

  update(t: number, calm: boolean) {
    const [x, y, z] = SHIP_SPOT;
    const gone = this.leftAt === null ? 0 : clamp01((t - this.leftAt) / AWAY);
    const far = calm ? 0 : gone * gone;
    const bob = calm ? 0 : Math.sin(t * 1.1) * 0.07;
    this.root.position.set(x - far * 9, y + bob + far * 3.4, z + far * 5);
    this.root.rotation.z = calm ? 0 : Math.sin(t * 0.9) * 0.025 - far * 0.22;
    const pop = clamp01((t - this.grownAt) / 0.6);
    this.solid.scale.setScalar(calm || pop >= 1 ? 1 : 0.8 + easeOutBack(pop) * 0.2);
  }

  dispose() {
    this.hide.dispose();
    this.pale.dispose();
  }
}
