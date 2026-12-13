import { mixColour } from '@feenland/ui';
import {
  type BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  type Material,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../toy-kit';
import { capsule, puffyStar, strand } from './shapes';

/*
 * The adventure kit from the reference art: petals and leaves for fairies, a rider's vest,
 * capes, belts, a satchel, gloves, scale shoulder pads, knee pads, buckled boots, leaf boots,
 * a star wand and a lantern. Heights are hero units, as in outfit.ts.
 */

export const LEATHER = '#7a4a2b';
export const LEATHER_DARK = '#5a341f';
const SHIRT = '#f1e3c6';
const METAL = '#b9bec9';
const BRASS = '#e2b553';

/** A leaf: pointed at both ends, flat, `1` long along +y from its stalk at the origin. */
export function leafGeometry(): BufferGeometry {
  const geometry = new SphereGeometry(1, 16, 12);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index);
    // A lens rather than an ellipse: the sides meet in points.
    const pinch = Math.sqrt(Math.max(0, 1 - y * y));
    position.setXYZ(
      index,
      position.getX(index) * pinch * 0.42,
      (y + 1) / 2,
      position.getZ(index) * pinch * 0.07,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A petal: rounder than a leaf, 1 long along +y. */
export function petalGeometry(): BufferGeometry {
  const geometry = new SphereGeometry(1, 16, 12);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index);
    const swell = 0.55 + 0.45 * Math.sin(((y + 1) / 2) * Math.PI * 0.85);
    position.setXYZ(
      index,
      position.getX(index) * 0.5 * swell,
      (y + 1) / 2,
      position.getZ(index) * 0.06,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A ring of leaves or petals hanging round the body at height `y`, `radius` out, each `length`
 * long, tipped out by `flare`. `depth` squashes the ring front to back like the body.
 */
export function ring(
  geometry: BufferGeometry,
  materials: readonly Material[],
  count: number,
  y: number,
  radius: number,
  length: number,
  flare: number,
  depth: number,
  offset = 0,
  width = 1,
): Group {
  const group = new Group();
  for (let index = 0; index < count; index++) {
    const angle = ((index + offset) / count) * Math.PI * 2;
    const holder = new Group();
    holder.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius * depth);
    holder.rotation.y = angle;
    const piece = new Mesh(geometry, materials[index % materials.length]!);
    // Hanging down, tipped outward.
    piece.rotation.x = Math.PI - flare;
    piece.scale.set(length * 0.62 * width, length, length);
    holder.add(piece);
    group.add(holder);
  }
  return group;
}

/** A belt round the waist with a buckle in front. */
export function belt(
  kit: Kit,
  y: number,
  radius: number,
  depth: number,
  buckle = METAL,
  strap = LEATHER,
): Group {
  const group = new Group();
  const leather = kit.mat(strap, { roughness: 0.55 });
  group.add(
    new Mesh(
      kit.shape(`belt|${y}|${radius}|${depth}`, () =>
        new TorusGeometry(radius, 0.017, 8, 40)
          .rotateX(Math.PI / 2)
          .scale(1, 1.25, depth)
          .translate(0, y, 0),
      ),
      leather,
    ),
  );
  const metal = kit.mat(buckle, { metalness: 0.75, roughness: 0.3 });
  const frame = new Mesh(
    kit.shape('buckle', () =>
      new TorusGeometry(0.024, 0.006, 6, 4).rotateZ(Math.PI / 4).scale(1.2, 1, 1),
    ),
    metal,
  );
  frame.position.set(0, y, radius * depth + 0.012);
  group.add(frame);
  return group;
}

/** A strap across the chest from the right shoulder to the left hip, front and back. */
export function sash(kit: Kit, material: Material): Mesh {
  return new Mesh(
    kit.shape('sash', () => {
      const points: Vector3[] = [];
      for (let step = 0; step <= 8; step++) {
        const share = step / 8;
        const x = 0.13 - share * 0.27;
        const y = 0.915 - share * 0.27;
        points.push(new Vector3(x, y, 0.112 + Math.sin(share * Math.PI) * 0.012));
      }
      return strand(
        points,
        () => 0.016,
        () => 0.004,
        () => new Vector3(0, 0, 1),
        16,
        6,
      );
    }),
    material,
  );
}

/** A satchel on the left hip, its flap darker, a brass badge on it. */
export function satchel(kit: Kit, badge: string): Group {
  const bag = new Group();
  bag.position.set(-0.165, 0.6, 0.04);
  bag.rotation.y = -0.6;
  const leather = kit.mat(LEATHER, { roughness: 0.55 });
  const dark = kit.mat(LEATHER_DARK, { roughness: 0.55 });
  bag.add(kit.blob(leather, 0.07, 0.06, 0.03, 0, 0, 0));
  const flap = kit.blob(dark, 0.072, 0.035, 0.032, 0, 0.025, 0.004);
  bag.add(flap);
  bag.add(
    kit.blob(
      kit.mat(badge, { metalness: 0.6, roughness: 0.3 }),
      0.018,
      0.018,
      0.006,
      0,
      0.012,
      0.035,
    ),
  );
  return bag;
}

/** A shoulder pad of overlapping scales, for a shoulder pivot (side −1 or 1). */
export function pauldron(kit: Kit, side: number, trim: string): Group {
  const pad = new Group();
  const scale = kit.mat('#9aa7bd', { metalness: 0.55, roughness: 0.35 });
  const edge = kit.mat(trim, { metalness: 0.6, roughness: 0.3 });
  const shell = kit.shape(
    'pauldron',
    () => new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  );
  for (const [y, size] of [
    [0.025, 1],
    [-0.012, 0.86],
  ] as const) {
    const plate = new Mesh(shell, scale);
    plate.scale.set(0.066 * size, 0.04 * size, 0.064 * size);
    plate.position.set(side * 0.012, y, 0);
    plate.rotation.z = -side * 0.35;
    const rim = new Mesh(
      kit.shape('pauldron-rim', () => new TorusGeometry(1, 0.06, 6, 24).rotateX(Math.PI / 2)),
      edge,
    );
    rim.scale.set(0.066 * size, 0.04, 0.064 * size);
    rim.position.copy(plate.position);
    rim.rotation.copy(plate.rotation);
    pad.add(plate, rim);
  }
  return pad;
}

/** A knee pad on the front of a knee pivot. */
export function kneePad(kit: Kit): Group {
  const pad = new Group();
  const plate = kit.blob(
    kit.mat('#9aa7bd', { metalness: 0.55, roughness: 0.35 }),
    0.042,
    0.048,
    0.02,
    0,
    0.0,
    0.048,
  );
  const strap = new Mesh(
    kit.shape('knee-strap', () => new TorusGeometry(0.058, 0.009, 6, 20).rotateX(Math.PI / 2)),
    kit.mat(LEATHER, { roughness: 0.55 }),
  );
  strap.position.y = -0.01;
  pad.add(plate, strap);
  return pad;
}

/** A leather bracer round the wrist end of a forearm. */
export function bracer(kit: Kit, forearm: number): Mesh {
  const mesh = new Mesh(
    kit.shape('bracer', () => capsule(0.07, 0.041, 0.038)),
    kit.mat(LEATHER, { roughness: 0.55 }),
  );
  mesh.position.y = -forearm + 0.08;
  return mesh;
}

/**
 * A cape from the shoulders down the back, billowing out at the hem: a `leaf` cape has a
 * pointed leafy hem. The pivot sits at the shoulders so a world can let it swing.
 */
export function cape(kit: Kit, kind: 'cape' | 'leafCape', colour: string): Group {
  const pivot = new Group();
  pivot.position.set(0, 0.93, -0.03);
  const material = kit.mat(colour, { roughness: 0.85, side: DoubleSide });
  pivot.add(
    new Mesh(
      kit.shape(`cape|${kind}`, () => {
        const geometry = new PlaneGeometry(1, 1, 16, 14);
        const position = geometry.getAttribute('position');
        for (let index = 0; index < position.count; index++) {
          const u = position.getX(index) * 2; // −1 .. 1 across
          const v = 0.5 - position.getY(index); // 0 at the shoulders, 1 at the hem
          const width = 0.13 + v * 0.2;
          let y = -v * 0.56;
          if (kind === 'leafCape' && v > 0.75) {
            // Leaf points along the hem.
            const tooth = 1 - Math.abs((((u + 1) * 3.5) % 1) - 0.5) * 2;
            y -= tooth * 0.06 * ((v - 0.75) / 0.25);
          }
          const wrap = (1 - u * u) * (0.06 + v * 0.03);
          const z = -0.09 - wrap - v * 0.1 - Math.sin(u * 5 + v * 2) * 0.012 * v;
          // Over the shoulders at the top, it curls forward a little.
          const shoulder = v < 0.12 ? (0.12 - v) * 0.6 * Math.abs(u) : 0;
          position.setXYZ(index, u * width, y, z + shoulder);
        }
        geometry.computeVertexNormals();
        return geometry;
      }),
      material,
    ),
  );
  // The collar: a soft roll round the neck, or a ring of leaves.
  if (kind === 'cape') {
    pivot.add(
      new Mesh(
        kit.shape('cape-collar', () =>
          new TorusGeometry(0.075, 0.028, 10, 28)
            .rotateX(Math.PI / 2 - 0.15)
            .scale(1.25, 1, 0.95)
            .translate(0, 0.0, 0.01),
        ),
        kit.mat(colour, { roughness: 0.85 }),
      ),
    );
  } else {
    const leaf = kit.shape('leaf', leafGeometry);
    const shades = [
      kit.mat(colour, { roughness: 0.7 }),
      kit.mat(mixColour(colour, '#fffefb', 0.25), { roughness: 0.7 }),
    ];
    const collar = ring(leaf, shades, 9, -0.005, 0.095, 0.085, 1.0, 0.95);
    collar.position.z = 0.01;
    pivot.add(collar);
  }
  return pivot;
}

/** How far along the wand (+z, from the hand) its star sits. */
export const WAND_STAR = 0.27;

/** A star wand: a twisty stick with a glowing star on top, along +z from the hand. */
export function wand(kit: Kit): Group {
  const group = new Group();
  const stick = new Mesh(
    kit.shape('wand-stick', () => {
      const points: Vector3[] = [];
      for (let step = 0; step <= 10; step++) {
        const z = -0.06 + step * 0.03;
        points.push(new Vector3(Math.sin(step * 1.3) * 0.004, Math.cos(step * 1.3) * 0.004, z));
      }
      return strand(
        points,
        (along) => 0.008 - along * 0.002,
        (along) => 0.008 - along * 0.002,
        () => new Vector3(0, 1, 0),
        20,
        6,
      );
    }),
    kit.mat('#9a6a3a', { roughness: 0.6 }),
  );
  group.add(stick);
  const star = new Mesh(
    kit.shape('puffy-star', puffyStar),
    kit.mat('#ffd84a', { emissive: '#ffc21f', emissiveIntensity: 0.8, roughness: 0.3 }),
  );
  star.position.set(0, 0, WAND_STAR);
  star.rotation.x = -Math.PI / 2;
  star.scale.set(0.075, 0.075, 0.045);
  group.add(star);
  return group;
}

/** A lantern hanging from the hand, a glowing star inside. */
export function lantern(kit: Kit): Group {
  const group = new Group();
  const brass = kit.mat(BRASS, { metalness: 0.65, roughness: 0.3 });
  group.add(
    new Mesh(
      kit.shape('lantern-handle', () =>
        new TorusGeometry(0.025, 0.004, 6, 16, Math.PI).translate(0, -0.03, 0),
      ),
      brass,
    ),
  );
  const cap = kit.shape('lantern-cap', () => new CylinderGeometry(0.02, 0.042, 0.025, 12));
  const top = new Mesh(cap, brass);
  top.position.y = -0.045;
  const bottom = new Mesh(cap, brass);
  bottom.position.y = -0.15;
  bottom.rotation.x = Math.PI;
  const glass = new Mesh(
    kit.shape('lantern-glass', () => new CylinderGeometry(0.036, 0.036, 0.08, 12)),
    kit.mat('#fff3c4', {
      emissive: '#ffd36a',
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.75,
      roughness: 0.1,
    }),
  );
  glass.position.y = -0.098;
  const star = new Mesh(
    kit.shape('puffy-star', puffyStar),
    kit.mat('#ffd84a', { emissive: '#ffb81f', emissiveIntensity: 1 }),
  );
  star.position.y = -0.098;
  star.scale.set(0.026, 0.026, 0.016);
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const bar = kit.can(
      brass,
      0.004,
      0.08,
      Math.sin(angle) * 0.037,
      -0.098,
      Math.cos(angle) * 0.037,
    );
    group.add(bar);
  }
  group.add(top, bottom, glass, star);
  return group;
}

/** A tall boot: shaft to mid-shin with a folded cuff and buckled straps. */
export function tallBoot(kit: Kit, colour: string): Group {
  const boot = new Group();
  const leather = kit.mat(colour, { roughness: 0.5 });
  const dark = kit.mat(mixColour(colour, '#1a0f08', 0.35), { roughness: 0.6 });
  const metal = kit.mat(METAL, { metalness: 0.75, roughness: 0.3 });
  boot.add(
    new Mesh(
      kit.shape('boot-shaft', () => capsule(0.12, 0.052, 0.047).translate(0, 0.14, 0)),
      leather,
    ),
  );
  boot.add(
    new Mesh(
      kit.shape('boot-cuff', () => capsule(0.035, 0.062, 0.06).translate(0, 0.165, 0)),
      dark,
    ),
  );
  boot.add(kit.blob(leather, 0.05, 0.042, 0.082, 0, 0.006, 0.026));
  boot.add(kit.blob(dark, 0.054, 0.016, 0.086, 0, -0.026, 0.026));
  for (const y of [0.03, 0.09]) {
    boot.add(
      new Mesh(
        kit.shape(`boot-strap|${y}`, () =>
          new TorusGeometry(0.052, 0.008, 6, 20).rotateX(Math.PI / 2).translate(0, y, 0.004),
        ),
        dark,
      ),
    );
    const buckle = new Mesh(
      kit.shape('buckle', () =>
        new TorusGeometry(0.024, 0.006, 6, 4).rotateZ(Math.PI / 4).scale(1.2, 1, 1),
      ),
      metal,
    );
    buckle.scale.setScalar(0.55);
    buckle.position.set(0.045, y, 0.03);
    buckle.rotation.y = 0.9;
    boot.add(buckle);
  }
  return boot;
}

/** A fairy's boot: soft, with a cuff of leaves and a flower on the side. */
export function leafBoot(kit: Kit, colour: string, side: number): Group {
  const boot = new Group();
  const soft = kit.mat(colour, { roughness: 0.6 });
  boot.add(
    new Mesh(
      kit.shape('leaf-boot-shaft', () => capsule(0.085, 0.05, 0.047).translate(0, 0.1, 0)),
      soft,
    ),
  );
  boot.add(kit.blob(soft, 0.05, 0.042, 0.08, 0, 0.006, 0.026));
  boot.add(
    kit.blob(
      kit.mat(mixColour(colour, '#2a1a10', 0.3), { roughness: 0.6 }),
      0.053,
      0.015,
      0.083,
      0,
      -0.026,
      0.026,
    ),
  );
  const leaves = ring(
    kit.shape('leaf', leafGeometry),
    [
      kit.mat('#6cc46f', { roughness: 0.7, side: DoubleSide }),
      kit.mat('#8fd67a', { roughness: 0.7, side: DoubleSide }),
    ],
    7,
    0.135,
    0.05,
    0.075,
    2.5,
    1,
  );
  boot.add(leaves);
  const flower = new Group();
  flower.position.set(side * 0.05, 0.08, 0.01);
  flower.rotation.y = (side * Math.PI) / 2;
  const petal = kit.mat('#ffc1dc', { roughness: 0.6 });
  for (let index = 0; index < 5; index++) {
    const a = (index / 5) * Math.PI * 2;
    flower.add(kit.blob(petal, 0.012, 0.012, 0.005, Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0));
  }
  flower.add(kit.blob(kit.mat('#ffd34d'), 0.007, 0.007, 0.005, 0, 0, 0.003));
  boot.add(flower);
  return boot;
}

/** A shirt's colour, for the sleeves under a vest or a leaf tunic. */
export const SHIRT_COLOUR = SHIRT;
