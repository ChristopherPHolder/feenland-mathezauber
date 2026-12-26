import { CatmullRomCurve3, Group, Mesh, TubeGeometry, Vector3 } from 'three';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { easeOutBack } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import type { PostFrame } from './post-frame';
import { buildGoal, buildSign, fieldX, fieldZ, HALF, TILE } from './post-scenery';
import type { Field, Villager } from './post-village';

/** What some levels put into the village: a rainbow, signs for north, numbers over houses. */

const BANDS = ['#ef4b5f', '#ff9f3d', '#ffdc4a', '#5cc46a', '#4ba3ea', '#9a6be0'] as const;
/** How high the rainbow's top is: over every roof. */
const ARCH = 2.05;

/** A place on the way over the rainbow, for `k` from 0 to 1: how far along and how high. */
export const onRainbow = (k: number) => ({
  along: (1 - Math.cos(Math.PI * k)) / 2,
  up: Math.sin(Math.PI * k) * ARCH,
});

/**
 * A rainbow from one field to another, each end in a little cloud. Its colours lie side by side
 * like the lanes of a slide, so it stays a rainbow from wherever it is seen.
 */
export function buildRainbow(kit: Kit, [from, to]: readonly [Field, Field]): Mesh {
  const [dx, dz] = [(to.x - from.x) * TILE, (to.y - from.y) * TILE];
  const long = Math.hypot(dx, dz);
  const mesh = kit.bake(`rainbow-${long.toFixed(2)}`, () => {
    const p = new SoftParts(kit);
    BANDS.forEach((color, band) => {
      const beside = (band - (BANDS.length - 1) / 2) * 0.115;
      const points = Array.from({ length: 21 }, (_, at) => {
        const { along, up } = onRainbow(at / 20);
        return new Vector3((along - 0.5) * long, up, beside);
      });
      p.group.add(
        new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 40, 0.075, 6), kit.mat(color)),
      );
    });
    for (const side of [-1, 1])
      for (const [x, y, z, size] of [
        [0, 0.08, 0.3, 0.27],
        [0.34, 0.06, 0.16, 0.22],
        [-0.36, 0.06, 0.14, 0.23],
        [0.24, 0.07, -0.26, 0.24],
        [-0.22, 0.07, -0.28, 0.23],
      ] as const)
        p.ball('#ffffff', [(side * long) / 2 + x, y, z], [size, size * 0.7, size]);
    return p.group;
  });
  mesh.position.set((fieldX(from.x) + fieldX(to.x)) / 2, 0.02, (fieldZ(from.y) + fieldZ(to.y)) / 2);
  mesh.rotation.y = -Math.atan2(dz, dx);
  mesh.castShadow = true;
  return mesh;
}

/** Four signs around the village: north may be on any side. */
export class CompassSigns {
  readonly root = new Group();
  private shown = '';

  constructor(private readonly kit: Kit) {}

  show(compass: PostFrame['compass']) {
    this.root.visible = !!compass;
    const key = compass ? `${compass.north}${compass.letters.join('')}` : '';
    if (!compass || key === this.shown) return;
    this.shown = key;
    const { kit, root } = this;
    root.clear();
    // Seen from the child: at the back, on the right, in front and on the left.
    const spots = [
      [0, 1.72, -HALF - 0.5],
      [HALF + 0.55, 0, 0],
      [0, 0, HALF + 0.55],
      [-HALF - 0.55, 0, 0],
    ] as const;
    spots.forEach(([x, y, z], side) => {
      const point = (side - compass.north + 4) % 4;
      const text = compass.letters[point]!;
      const north = point === 0;
      const sign = new Group();
      const face = new Mesh(
        kit.plane,
        kit.label(`compass-${text}`, text, {
          ink: north ? '#ffffff' : '#26315c',
          ...(north ? { fill: '#c9213a' } : {}),
          width: 128,
          height: 128,
        }),
      );
      face.position.set(0, 0.3, 0.056);
      face.rotation.x = -0.5;
      face.scale.setScalar(0.54);
      sign.add(buildSign(kit), face);
      if (y)
        sign.add(
          kit.bake('sign-pole', () => {
            const p = new SoftParts(kit);
            p.block('#8a633c', [0, -0.9, -0.06], [0.12, 1.9, 0.12]);
            return p.group;
          }),
        );
      sign.position.set(x, y, z);
      sign.scale.setScalar(1.5);
      root.add(sign);
    });
  }
}

interface Badge {
  readonly who: Villager;
  readonly nr: Mesh;
  readonly tick: Mesh;
  readonly root: Group;
  readonly goal: Mesh;
  done: boolean;
  doneAt: number;
}
interface Spot {
  readonly x: number;
  readonly z: number;
  /** The top of the roof. */
  readonly roof: number;
}

/** A number over every house of a mail round, and a tick once its letter is there. */
export class StopBadges {
  readonly root = new Group();
  private badges: Badge[] = [];
  private shown = '';

  constructor(private readonly kit: Kit) {}

  /** Tells which house has just got its letter, if one has. */
  show({ stops = [], letter }: PostFrame, spot: (who: Villager) => Spot, t: number): Spot | null {
    const { kit, root } = this;
    const key = stops.length ? `${letter}` : '';
    if (key !== this.shown) {
      this.shown = key;
      root.clear();
      this.badges = stops.map(({ who, nr }) => {
        const badge = new Group();
        const face = (text: string, fill: string, ink: string) => {
          const mesh = new Mesh(
            kit.plane,
            kit.label(`badge-${text}`, text, {
              ink,
              fill,
              border: '#ffffff',
              radius: 0.5,
              width: 128,
              height: 128,
            }),
          );
          badge.add(mesh);
          return mesh;
        };
        const goal = buildGoal(kit);
        goal.receiveShadow = true;
        const { x, z } = spot(who);
        goal.position.set(x, 0.03, z + 0.1);
        root.add(badge, goal);
        return {
          who,
          nr: face(`${nr}`, '#c9213a', '#ffffff'),
          tick: face('✓', '#1f7a35', '#ffffff'),
          root: badge,
          goal,
          done: false,
          doneAt: -100,
        };
      });
    }
    let news: Spot | null = null;
    stops.forEach(({ who, done }, index) => {
      const badge = this.badges[index]!;
      if (badge.done === done) return;
      badge.done = done;
      badge.doneAt = done ? t : -100;
      if (done) news = spot(who);
    });
    return news;
  }

  animate(t: number, calm: boolean, spot: (who: Villager) => Spot) {
    this.badges.forEach(({ who, nr, tick, root, goal, done, doneAt }, index) => {
      const { x, z, roof } = spot(who);
      const bob = calm || done ? 0 : Math.abs(Math.sin(t * 2.6 - index * 0.7)) * 0.16;
      nr.visible = !done;
      tick.visible = done;
      root.position.set(x, roof + 0.5 + bob, z - 0.1);
      root.rotation.x = -0.75;
      const pop = calm || !done ? 1 : easeOutBack((t - doneAt) / 0.4);
      root.scale.setScalar(1.02 * Math.max(0.01, pop) * (done ? 0.75 : 1));
      goal.scale.setScalar(calm || done ? 1 : 1 + Math.sin(t * 3 - index) * 0.02);
      goal.visible = !done;
    });
  }
}
