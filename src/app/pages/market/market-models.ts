import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import { Kit } from '../../shared/three/toy-kit';
import { MONEY_LOOK } from './market-frame';
import { packRows } from './market-offers';
import type { GoodId } from './market-levels';
import { Denomination, faceUnit, faceValue, isNote } from './market-money';

/**
 * The Fairy Market's models, shared by the shop and its loading scene: Olli the otter behind
 * his counter, the hero's basket, the customers, the twelve treats, coins and notes, and the
 * price tag. Soft, rounded toy shapes like the other games' characters. The hero is the
 * player's own creature (`shared/three/hero`).
 *
 * Shapes and materials live in a `Kit` (`shared/three/toy-kit.ts`), one per world, so the kit
 * frees everything at once.
 */

export { Kit };

/** A rounded box: a rounded rectangle extruded with a soft bevel, centred on its origin. */
export function roundedBox(width: number, height: number, depth: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  const bevel = Math.min(r * 0.6, depth / 3);
  const w = width / 2 - bevel;
  const h = height / 2 - bevel;
  const c = Math.max(0.001, r - bevel);
  const shape = new Shape();
  shape.moveTo(-w + c, -h);
  shape.lineTo(w - c, -h);
  shape.quadraticCurveTo(w, -h, w, -h + c);
  shape.lineTo(w, h - c);
  shape.quadraticCurveTo(w, h, w - c, h);
  shape.lineTo(-w + c, h);
  shape.quadraticCurveTo(-w, h, -w, h - c);
  shape.lineTo(-w, -h + c);
  shape.quadraticCurveTo(-w, -h, -w + c, -h);
  const geometry = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - 2 * bevel),
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geometry.translate(0, 0, -(depth - 2 * bevel) / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/** A five-pointed star outline, for the wand and the book cover. */
function starShape(outer: number, inner: number) {
  const shape = new Shape();
  for (let point = 0; point < 10; point++) {
    const angle = Math.PI / 2 + (point * Math.PI) / 5;
    const r = point % 2 ? inner : outer;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (point) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  shape.closePath();
  return shape;
}

/** A gauzy wing blade from the shoulder outwards. */
function wingShape(length: number, width: number, lift: number) {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.3, width * 0.9 + lift, length * 0.95, width + lift, length, lift);
  shape.bezierCurveTo(length * 0.9, -width * 0.5 + lift, length * 0.35, -width * 0.45, 0, 0);
  return new ShapeGeometry(shape, 18);
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

// ---------------------------------------------------------------------------------------------
// The treats

/** Builds one treat's parts, about 0.5 tall, standing on y = 0 and facing +z. */
function goodParts(kit: Kit, id: GoodId): Group {
  const g = new Group();
  const m = (color: string) => kit.mat(color);
  switch (id) {
    case 'apple': {
      const red = m('#e0473c');
      g.add(
        kit.blob(red, 0.21, 0.19, 0.2, 0, 0.19, 0),
        kit.blob(red, 0.1, 0.08, 0.1, -0.07, 0.31, 0),
        kit.blob(red, 0.1, 0.08, 0.1, 0.07, 0.31, 0),
        kit.blob(m('#ffd0c8'), 0.05, 0.07, 0.03, -0.09, 0.24, 0.17),
        kit.rod(m('#6b4226'), v(0, 0.32, 0), v(0.03, 0.46, 0), 0.018, 0.014),
      );
      const leaf = kit.blob(m('#4fae55'), 0.08, 0.028, 0.045, 0.09, 0.44, 0);
      leaf.rotation.z = 0.5;
      g.add(leaf);
      break;
    }
    case 'cookie': {
      const dough = kit.can(m('#d9a35f'), 0.22, 0.07, 0, 0.23, 0);
      dough.rotation.x = Math.PI / 2 - 0.12;
      g.add(dough, kit.blob(m('#e9bd7c'), 0.2, 0.2, 0.02, 0, 0.23, 0.032));
      const chips: [number, number][] = [
        [-0.09, 0.3],
        [0.06, 0.33],
        [0.11, 0.2],
        [-0.04, 0.16],
        [-0.12, 0.2],
        [0.02, 0.25],
      ];
      for (const [x, y] of chips) g.add(kit.blob(m('#5a3418'), 0.03, 0.028, 0.02, x, y, 0.05));
      // A little stand, so it shows its face.
      g.add(kit.can(m('#f4e6d0'), 0.12, 0.02, 0, 0.01, 0));
      break;
    }
    case 'flower': {
      g.add(
        kit.rod(m('#c8643c'), v(0, 0, 0), v(0, 0.17, 0), 0.09, 0.12),
        kit.can(m('#b5532e'), 0.13, 0.04, 0, 0.18, 0),
        kit.can(m('#4b2f1c'), 0.11, 0.02, 0, 0.2, 0),
        kit.rod(m('#4f9a4a'), v(0, 0.2, 0), v(0, 0.4, 0), 0.016),
      );
      const leaf = kit.blob(m('#5cb05a'), 0.07, 0.025, 0.035, 0.05, 0.28, 0);
      leaf.rotation.z = 0.6;
      g.add(leaf);
      for (let petal = 0; petal < 5; petal++) {
        const angle = (petal / 5) * Math.PI * 2;
        g.add(
          kit.blob(
            m('#f27aa8'),
            0.06,
            0.06,
            0.03,
            Math.cos(angle) * 0.065,
            0.42 + Math.sin(angle) * 0.065,
            0.02,
          ),
        );
      }
      g.add(kit.blob(m('#ffd34d'), 0.04, 0.04, 0.03, 0, 0.42, 0.04));
      break;
    }
    case 'cupcake': {
      g.add(
        kit.rod(m('#f5a3c0'), v(0, 0, 0), v(0, 0.19, 0), 0.12, 0.17),
        kit.blob(m('#fff4f8'), 0.19, 0.09, 0.19, 0, 0.23, 0),
        kit.blob(m('#ffe3ee'), 0.14, 0.08, 0.14, 0, 0.3, 0),
        kit.blob(m('#fff4f8'), 0.08, 0.07, 0.08, 0, 0.37, 0),
        kit.blob(m('#d92b3a'), 0.05, 0.05, 0.05, 0, 0.45, 0),
        kit.rod(m('#5c8a2e'), v(0, 0.48, 0), v(0.03, 0.54, 0), 0.007),
      );
      const sprinkles: [number, number, number, string][] = [
        [-0.1, 0.27, 0.12, '#3d8fe0'],
        [0.09, 0.29, 0.11, '#ffd34d'],
        [0.02, 0.33, 0.12, '#4fae55'],
        [-0.05, 0.36, 0.06, '#e0457b'],
      ];
      for (const [x, y, z, c] of sprinkles) g.add(kit.blob(m(c), 0.018, 0.01, 0.01, x, y, z));
      break;
    }
    case 'ribbon': {
      const pink = m('#e8457f');
      for (const side of [-1, 1]) {
        const loop = new Mesh(new TorusGeometry(0.09, 0.04, 10, 20), pink);
        loop.scale.set(1.35, 0.95, 0.7);
        loop.position.set(side * 0.13, 0.32, 0);
        loop.rotation.z = side * 0.25;
        g.add(loop);
        g.add(kit.rod(pink, v(side * 0.02, 0.3, 0), v(side * 0.12, 0.04, 0.02), 0.03, 0.022));
      }
      g.add(kit.blob(m('#c9306a'), 0.055, 0.06, 0.05, 0, 0.31, 0.01));
      break;
    }
    case 'honey': {
      const jar = m('#f0a91c');
      g.add(
        kit.can(jar, 0.16, 0.26, 0, 0.13, 0),
        kit.blob(jar, 0.16, 0.05, 0.16, 0, 0.26, 0),
        kit.can(m('#c98a12'), 0.11, 0.05, 0, 0.3, 0),
        kit.blob(m('#e24b4b'), 0.17, 0.045, 0.17, 0, 0.34, 0),
        kit.blob(m('#ffffff'), 0.06, 0.03, 0.06, 0.07, 0.355, 0.07),
        kit.can(m('#8a5a2b'), 0.115, 0.015, 0, 0.32, 0),
      );
      const label = new Mesh(roundedBox(0.18, 0.12, 0.02, 0.03), m('#fff4dc'));
      label.position.set(0, 0.13, 0.16);
      g.add(label);
      // A tiny bee on the label.
      g.add(
        kit.blob(m('#ffd34d'), 0.03, 0.022, 0.015, 0, 0.13, 0.175),
        kit.blob(m('#3b2416'), 0.008, 0.022, 0.016, 0.008, 0.13, 0.178),
      );
      g.scale.setScalar(1.25);
      break;
    }
    case 'ball': {
      g.add(kit.blob(m('#e84a5f'), 0.22, 0.22, 0.22, 0, 0.22, 0));
      const white = new Mesh(new TorusGeometry(0.218, 0.035, 8, 32), m('#ffffff'));
      white.position.y = 0.22;
      white.rotation.y = Math.PI / 2 - 0.35;
      const blue = new Mesh(new TorusGeometry(0.218, 0.035, 8, 32), m('#3d8fe0'));
      blue.position.y = 0.22;
      blue.rotation.y = Math.PI / 2 + 0.35;
      const yellow = new Mesh(new TorusGeometry(0.218, 0.03, 8, 32), m('#ffd34d'));
      yellow.position.y = 0.22;
      yellow.rotation.x = Math.PI / 2;
      g.add(white, blue, yellow);
      break;
    }
    case 'book': {
      const cover = new Mesh(roundedBox(0.34, 0.44, 0.1, 0.03), m('#4a78d8'));
      cover.position.set(0, 0.22, 0);
      const pages = new Mesh(roundedBox(0.31, 0.4, 0.085, 0.01), m('#fff8e6'));
      pages.position.set(0.025, 0.22, 0.001);
      const spine = new Mesh(roundedBox(0.05, 0.44, 0.11, 0.02), m('#2f56a8'));
      spine.position.set(-0.16, 0.22, 0);
      const star = new Mesh(
        new ExtrudeGeometry(starShape(0.08, 0.035), { depth: 0.015, bevelEnabled: false }),
        m('#f6c945'),
      );
      star.position.set(0.01, 0.25, 0.05);
      g.add(cover, pages, spine, star);
      g.rotation.y = -0.25;
      break;
    }
    case 'teddy': {
      const fur = m('#b07845');
      const cream = m('#f0d6ae');
      g.add(
        kit.blob(fur, 0.15, 0.16, 0.13, 0, 0.17, 0),
        kit.blob(cream, 0.09, 0.1, 0.05, 0, 0.16, 0.1),
        kit.blob(fur, 0.13, 0.12, 0.12, 0, 0.38, 0),
        kit.blob(cream, 0.06, 0.045, 0.05, 0, 0.36, 0.1),
        kit.blob(m('#3b2416'), 0.022, 0.017, 0.015, 0, 0.38, 0.145),
      );
      for (const side of [-1, 1]) {
        g.add(
          kit.blob(fur, 0.05, 0.05, 0.03, side * 0.095, 0.48, 0),
          kit.blob(cream, 0.028, 0.028, 0.02, side * 0.095, 0.48, 0.02),
          kit.blob(m('#1e140d'), 0.016, 0.019, 0.01, side * 0.045, 0.41, 0.11),
          kit.blob(fur, 0.05, 0.09, 0.05, side * 0.15, 0.2, 0.03),
          kit.blob(fur, 0.065, 0.05, 0.085, side * 0.08, 0.04, 0.05),
        );
        const bow = kit.blob(m('#e0457b'), 0.04, 0.025, 0.02, side * 0.04, 0.28, 0.11);
        bow.rotation.z = side * 0.4;
        g.add(bow);
      }
      break;
    }
    case 'wand': {
      g.add(kit.rod(m('#b48ad8'), v(0, 0, 0), v(0, 0.33, 0), 0.022, 0.018));
      g.add(kit.can(m('#f6c945'), 0.035, 0.02, 0, 0.02, 0));
      const star = new Mesh(
        new ExtrudeGeometry(starShape(0.14, 0.06), {
          depth: 0.04,
          bevelEnabled: true,
          bevelSize: 0.012,
          bevelThickness: 0.012,
          bevelSegments: 2,
        }),
        m('#f6c945'),
      );
      star.position.set(0, 0.42, -0.02);
      g.add(star);
      for (const [x, y, c] of [
        [-0.14, 0.33, '#f27aa8'],
        [0.15, 0.5, '#7fc4ff'],
        [0.12, 0.3, '#ffe6a0'],
      ] as const) {
        const twinkle = new Mesh(kit.sparkle, m(c));
        twinkle.scale.set(0.03, 0.045, 0.02);
        twinkle.position.set(x, y, 0);
        g.add(twinkle);
      }
      break;
    }
    case 'kite': {
      const colors = ['#e84a5f', '#ffd34d', '#3d8fe0', '#4fae55'];
      const corners: [number, number][] = [
        [0, 0.55],
        [0.19, 0.36],
        [0, 0.12],
        [-0.19, 0.36],
      ];
      const centre: [number, number] = [0, 0.38];
      corners.forEach((corner, index) => {
        const next = corners[(index + 1) % 4];
        const shape = new Shape();
        shape.moveTo(...centre);
        shape.lineTo(...corner);
        shape.lineTo(...next);
        shape.closePath();
        const face = new Mesh(
          new ShapeGeometry(shape),
          kit.mat(colors[index], { side: DoubleSide }),
        );
        g.add(face);
      });
      const stick = m('#8a5a2b');
      g.add(
        kit.rod(stick, v(0, 0.12, 0.01), v(0, 0.55, 0.01), 0.008),
        kit.rod(stick, v(-0.19, 0.36, 0.01), v(0.19, 0.36, 0.01), 0.008),
        kit.rod(m('#6b4226'), v(0, 0.12, 0), v(0.05, 0.0, 0), 0.006),
      );
      for (const [x, y, c] of [
        [0.015, 0.08, '#e0457b'],
        [0.035, 0.035, '#3d8fe0'],
      ] as const) {
        const bow = kit.blob(m(c), 0.028, 0.016, 0.01, x, y, 0.01);
        g.add(bow);
      }
      break;
    }
    case 'dragon': {
      const green = m('#5cbf72');
      const belly = m('#f4e6a0');
      g.add(
        kit.blob(green, 0.15, 0.15, 0.14, 0, 0.15, 0),
        kit.blob(belly, 0.1, 0.11, 0.06, 0, 0.14, 0.1),
        kit.blob(green, 0.13, 0.12, 0.12, 0, 0.36, 0.02),
        kit.blob(green, 0.07, 0.055, 0.06, 0, 0.33, 0.12),
        kit.blob(m('#2f7a45'), 0.012, 0.01, 0.01, -0.03, 0.35, 0.18),
        kit.blob(m('#2f7a45'), 0.012, 0.01, 0.01, 0.03, 0.35, 0.18),
      );
      for (const side of [-1, 1]) {
        g.add(
          kit.blob(m('#1e140d'), 0.022, 0.026, 0.012, side * 0.055, 0.4, 0.11),
          kit.blob(green, 0.055, 0.04, 0.075, side * 0.08, 0.03, 0.05),
        );
        const horn = new Mesh(kit.cone, m('#fff1c8'));
        horn.scale.set(0.025, 0.07, 0.025);
        horn.position.set(side * 0.06, 0.49, -0.01);
        horn.rotation.z = -side * 0.3;
        g.add(horn);
        const wing = new Mesh(wingShape(0.2, 0.12, 0.08), kit.mat('#9fe0a8', { side: DoubleSide }));
        wing.position.set(side * 0.06, 0.22, -0.1);
        wing.scale.x = side;
        wing.rotation.y = side * 0.6;
        g.add(wing);
      }
      for (let spike = 0; spike < 3; spike++) {
        const cone = new Mesh(kit.cone, m('#f2a33a'));
        cone.scale.set(0.025, 0.05, 0.025);
        cone.position.set(0, 0.27 - spike * 0.08, -0.12 - spike * 0.015);
        cone.rotation.x = -0.6;
        g.add(cone);
      }
      g.add(kit.rod(green, v(0.08, 0.06, -0.08), v(0.24, 0.05, 0.02), 0.05, 0.015));
      break;
    }
  }
  return g;
}

/** One treat as a single baked mesh in a group, about 0.5 tall, standing on y = 0. */
/** A pack: so many of one treat in rows on a little stand, so that every one can be counted. */
export function buildPack(kit: Kit, id: GoodId, count: number, width: number): Group {
  const pack = new Group();
  const { cols, rows } = packRows(count);
  // Beside other packs a single one is no bigger than theirs.
  const cell = Math.min(width / cols, width > 0.6 ? 0.42 : 0.26);
  const scale = cell / 0.46;
  // A mat of its own, so that two packs beside each other stay two packs.
  const mat = new Mesh(
    roundedBox(cols * cell + 0.05, 0.02, 0.24 + (rows - 1) * 0.17, 0.01),
    kit.mat('#8fc7e8'),
  );
  mat.position.set(0, 0.01, -(rows - 1) * 0.085);
  pack.add(mat);
  for (let row = rows - 1; row >= 0; row--) {
    const lift = row * scale * 0.42;
    const z = -row * 0.17;
    // The full row stands in front, what is left over behind it.
    const inRow = row === rows - 1 ? count - cols * (rows - 1) : cols;
    if (row) {
      const step = new Mesh(roundedBox(inRow * cell, lift, 0.16, 0.02), kit.mat('#f4e6d0'));
      step.position.set(0, lift / 2, z);
      pack.add(step);
    }
    for (let n = 0; n < inRow; n++) {
      const good = buildGood(kit, id);
      good.scale.setScalar(scale);
      good.position.set((n - (inRow - 1) / 2) * cell, lift + 0.02, z);
      pack.add(good);
    }
  }
  return pack;
}
export function buildGood(kit: Kit, id: GoodId): Group {
  const group = new Group();
  group.add(kit.bake(`good|${id}`, () => goodParts(kit, id)));
  return group;
}

// ---------------------------------------------------------------------------------------------
// Money

/** Coin radius or note half-size, in world units; real money differs in size, so does ours. */
export const COIN_RADIUS: Record<number, number> = {
  1: 0.12,
  2: 0.13,
  5: 0.142,
  10: 0.135,
  20: 0.147,
  50: 0.16,
  100: 0.155,
  200: 0.172,
};
export const NOTE_SIZE: Record<number, readonly [number, number]> = {
  500: [0.56, 0.3],
  1000: [0.6, 0.32],
  2000: [0.64, 0.34],
};

/** How wide a coin or note sits on the tray. */
export function moneyWidth(value: Denomination) {
  return isNote(value) ? NOTE_SIZE[value][0] : COIN_RADIUS[value] * 2;
}

/**
 * A coin or note lying in the x-y plane with its face toward +z: a rim, a raised centre in the
 * other metal (bimetal 1 € and 2 €), and its value printed on top.
 */
export function buildMoney(kit: Kit, value: Denomination): Group {
  const look = MONEY_LOOK[value];
  const group = new Group();
  const text = `${faceValue(value)} ${faceUnit(value)}`;
  if (isNote(value)) {
    const [w, h] = NOTE_SIZE[value];
    const body = new Mesh(roundedBox(w, h, 0.02, 0.03), kit.mat(look.rim, { roughness: 0.9 }));
    const face = new Mesh(
      kit.plane,
      kit.label(`note|${value}`, text, {
        fill: look.fill,
        border: look.rim,
        ink: look.ink,
        width: 256,
        height: Math.round((256 * h) / w),
        radius: 0.12,
      }),
    );
    face.scale.set(w - 0.02, h - 0.02, 1);
    face.position.z = 0.012;
    group.add(body, face);
    return group;
  }
  const r = COIN_RADIUS[value];
  const metal = { metalness: 0.45, roughness: 0.35 };
  const rim = kit.can(kit.mat(look.rim, metal), r, 0.04);
  rim.rotation.x = Math.PI / 2;
  const centre = kit.can(kit.mat(look.fill, metal), r * 0.72, 0.05);
  centre.rotation.x = Math.PI / 2;
  const face = new Mesh(
    kit.plane,
    kit.label(`coin|${value}`, text, { ink: look.ink, width: 256, height: 256 }),
  );
  face.scale.set(r * 1.5, r * 1.5, 1);
  face.position.z = 0.027;
  group.add(rim, centre, face);
  return group;
}

// ---------------------------------------------------------------------------------------------
// The price tag

export interface PriceTag {
  readonly root: Group;
  /** The card that swings on its string. */
  readonly card: Group;
  setText(text: string, big: boolean): void;
}

/**
 * A cream card with a pink border. `hook`: it hangs on a string from a little brass hook that
 * stands on the counter. `edge`: a squarer card clipped to the counter's front edge, for a row
 * of treats that each need their own price.
 */
export function buildPriceTag(kit: Kit, mount: 'hook' | 'edge' = 'hook'): PriceTag {
  const root = new Group();
  const brass = kit.mat('#c99a3a', { metalness: 0.5, roughness: 0.35 });
  const card = new Group();
  const [w, h] = mount === 'hook' ? [0.72, 0.42] : [0.5, 0.38];
  const string = kit.mat('#7a5a3a');
  if (mount === 'hook') {
    root.add(
      kit.can(brass, 0.06, 0.03, 0, 0.015, 0),
      kit.rod(brass, v(0, 0, 0), v(0, 0.86, 0), 0.016),
      kit.rod(brass, v(0, 0.86, 0), v(-0.12, 0.86, 0), 0.014),
    );
    card.position.set(-0.12, 0.86, 0.02);
    card.add(
      kit.rod(string, v(0, 0, 0), v(0, -0.2, 0), 0.006),
      kit.blob(string, 0.02, 0.02, 0.01, 0, -0.23, 0.014),
    );
  } else {
    // A little brass clip over the edge.
    const clip = new Mesh(roundedBox(0.12, 0.09, 0.06, 0.02), brass);
    clip.position.set(0, -0.02, -0.01);
    card.add(clip);
  }
  const top = mount === 'hook' ? -0.2 : -0.04;
  const body = new Mesh(roundedBox(w, h, 0.025, 0.07), kit.mat('#fff6e4'));
  body.position.y = top - h / 2;
  const size = { width: 320, height: Math.round((320 * h) / w), radius: 0.2 };
  const plain = new TextLabel('', { fill: '#fff6e4', border: '#e0457b', ink: '#16264f', ...size });
  const golden = new TextLabel('', { fill: '#ffe08a', border: '#c99a1c', ink: '#4a3200', ...size });
  const face = new MeshBasicMaterial({ map: plain.texture, transparent: true });
  const front = new Mesh(kit.plane, face);
  front.scale.set(w - 0.02, h - 0.02, 1);
  front.position.set(0, top - h / 2, 0.014);
  card.add(body, front);
  root.add(card);
  return {
    root,
    card,
    setText(text: string, big: boolean) {
      const label = big ? golden : plain;
      label.update(text);
      if (face.map !== label.texture) {
        face.map = label.texture;
        face.needsUpdate = true;
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Olli the otter (or Olli the badger)

/**
 * What kind of animal keeps the shop: Olli is an otter, but when the hero is an otter too the
 * shop is kept by Olli the badger, so a child who plays an otter never meets a second one.
 */
export type KeeperKind = 'otter' | 'badger';

export interface Olli {
  readonly kind: KeeperKind;
  readonly root: Group;
  /** Everything above the floor: it bobs and bounces. */
  readonly body: Group;
  readonly head: Group;
  /** Shoulder pivots: [0] on −x (toward the till), [1] on +x (toward the treat). */
  readonly arms: readonly Group[];
}

const KEEPER_LOOKS: Record<
  KeeperKind,
  { readonly fur: string; readonly cream: string; readonly dark: string; readonly paw: string }
> = {
  otter: { fur: '#8b5a36', cream: '#f2e0c2', dark: '#3b2416', paw: '#5c3820' },
  badger: { fur: '#8e8a86', cream: '#d9d4cc', dark: '#24211f', paw: '#33302d' },
};

/**
 * Olli the otter, about 2.5 tall, standing behind his counter and facing +z: a long brown body
 * with a cream chest, a green apron, a wide flat head with a cream muzzle, a big dark nose,
 * whiskers, small round ears and shiny eyes. Olli the badger wears the same apron on a grey
 * body with dark paws, and has a white face with a black stripe over each eye.
 */
export function buildOlli(kit: Kit, kind: KeeperKind = 'otter'): Olli {
  const { fur, cream, dark, paw } = KEEPER_LOOKS[kind];
  const root = new Group();
  const body = new Group();
  root.add(body);
  body.add(
    kit.bake(`olli-body|${kind}`, () => {
      const g = new Group();
      const furM = kit.mat(fur);
      const creamM = kit.mat(cream);
      const apron = kit.mat('#4f9a62');
      g.add(
        kit.blob(furM, 0.4, 0.62, 0.33, 0, 1.05, 0),
        kit.blob(furM, 0.33, 0.38, 0.29, 0, 1.55, 0),
        kit.blob(creamM, 0.24, 0.3, 0.12, 0, 1.62, 0.2),
        kit.blob(furM, 0.2, 0.22, 0.2, 0, 1.86, 0.02),
      );
      const bib = new Mesh(roundedBox(0.5, 0.66, 0.04, 0.1), apron);
      bib.position.set(0, 1.25, 0.32);
      bib.rotation.x = -0.12;
      const pocket = new Mesh(roundedBox(0.26, 0.15, 0.03, 0.05), kit.mat('#6fbf7f'));
      pocket.position.set(0, 1.12, 0.35);
      pocket.rotation.x = -0.12;
      g.add(bib, pocket);
      for (const side of [-1, 1])
        g.add(kit.rod(apron, v(side * 0.2, 1.56, 0.3), v(side * 0.12, 1.84, 0.18), 0.022));
      // A little leaf badge on the strap.
      g.add(kit.blob(kit.mat('#f6c945'), 0.035, 0.035, 0.015, 0.16, 1.62, 0.31));
      return g;
    }),
  );
  const head = new Group();
  head.position.set(0, 2.08, 0.04);
  head.add(
    kit.bake(`olli-head|${kind}`, () => {
      if (kind === 'badger') return badgerHead(kit, fur, dark);
      const g = new Group();
      const furM = kit.mat(fur);
      const creamM = kit.mat(cream);
      const darkM = kit.mat(dark, { roughness: 0.3 });
      const white = kit.mat('#ffffff');
      g.add(
        kit.blob(furM, 0.34, 0.24, 0.28, 0, 0, 0),
        kit.blob(creamM, 0.22, 0.13, 0.15, 0, -0.08, 0.2),
        kit.blob(creamM, 0.1, 0.07, 0.08, -0.1, -0.06, 0.26),
        kit.blob(creamM, 0.1, 0.07, 0.08, 0.1, -0.06, 0.26),
        kit.blob(darkM, 0.075, 0.05, 0.045, 0, -0.01, 0.34),
        kit.blob(white, 0.022, 0.012, 0.01, -0.02, 0.01, 0.38),
        kit.blob(kit.mat('#6b3a28'), 0.04, 0.02, 0.02, 0, -0.14, 0.31),
        kit.blob(furM, 0.12, 0.06, 0.1, 0, 0.24, -0.02),
      );
      for (const side of [-1, 1]) {
        g.add(
          kit.blob(darkM, 0.042, 0.048, 0.03, side * 0.12, 0.08, 0.23),
          kit.blob(white, 0.013, 0.013, 0.01, side * 0.12 + 0.012, 0.096, 0.258),
          kit.blob(furM, 0.055, 0.05, 0.035, side * 0.3, 0.1, -0.04),
          kit.blob(kit.mat('#5c3820'), 0.03, 0.028, 0.02, side * 0.3, 0.1, -0.015),
          kit.blob(kit.mat('#f5a3a8'), 0.05, 0.03, 0.02, side * 0.2, -0.04, 0.22),
        );
        for (let whisker = 0; whisker < 3; whisker++)
          g.add(
            kit.rod(
              kit.mat('#fbf6ec'),
              v(side * 0.15, -0.06 + whisker * 0.03, 0.29),
              v(side * 0.4, -0.02 + whisker * 0.06, 0.24),
              0.006,
              0.003,
            ),
          );
      }
      return g;
    }),
  );
  body.add(head);
  const arms: Group[] = [];
  const arm = () =>
    kit.bake(`olli-arm|${kind}`, () => {
      const g = new Group();
      g.add(
        kit.rod(kit.mat(kind === 'badger' ? paw : fur), v(0, 0, 0), v(0, -0.44, 0.04), 0.09, 0.075),
        kit.blob(kit.mat(paw), 0.085, 0.075, 0.085, 0, -0.48, 0.05),
      );
      return g;
    });
  for (const side of [-1, 1]) {
    const shoulder = new Group();
    shoulder.position.set(side * 0.34, 1.7, 0.06);
    shoulder.add(arm());
    shoulder.rotation.z = side * 0.22;
    arms.push(shoulder);
    body.add(shoulder);
  }
  return { kind, root, body, head, arms };
}

/**
 * A badger's head: broad and white, a black stripe from the nose back over each eye and ear,
 * grey cheeks, small round ears with white rims and a big black nose.
 */
function badgerHead(kit: Kit, fur: string, dark: string): Group {
  const g = new Group();
  const white = kit.mat('#fbf8f2');
  const black = kit.mat(dark, { roughness: 0.45 });
  const furM = kit.mat(fur);
  g.add(
    kit.blob(white, 0.33, 0.25, 0.29, 0, 0, 0),
    kit.blob(white, 0.17, 0.12, 0.16, 0, -0.06, 0.22),
    kit.blob(kit.mat(dark, { roughness: 0.3 }), 0.07, 0.05, 0.045, 0, -0.03, 0.37),
    kit.blob(kit.mat('white'), 0.02, 0.011, 0.01, -0.02, -0.01, 0.41),
    kit.blob(kit.mat('#6b3a28'), 0.04, 0.02, 0.02, 0, -0.15, 0.3),
  );
  for (const side of [-1, 1]) {
    // The stripe runs from beside the nose up over the eye and back over the top of the head,
    // a white stripe left down the middle: dabs laid close together on the head's surface.
    const inset = Math.sqrt(1 - (0.13 / 0.33) ** 2);
    for (let dab = 0; dab <= 14; dab++) {
      const angle = -0.2 + (dab / 14) * 2.3;
      g.add(
        kit.blob(
          black,
          0.07,
          0.07,
          0.035,
          side * 0.13,
          Math.sin(angle) * 0.25 * inset,
          Math.cos(angle) * 0.29 * inset,
        ),
      );
    }
    g.add(
      // Grey cheeks below the stripe.
      kit.blob(furM, 0.1, 0.1, 0.14, side * 0.24, -0.06, 0.02),
      // A shiny eye in a pale ring, so it shows inside the stripe.
      kit.blob(kit.mat('#f1e9dc'), 0.042, 0.047, 0.02, side * 0.13, 0.07, 0.282),
      kit.blob(kit.mat('#120d0b', { roughness: 0.2 }), 0.03, 0.036, 0.02, side * 0.13, 0.07, 0.29),
      kit.blob(kit.mat('white'), 0.011, 0.011, 0.008, side * 0.13 + 0.01, 0.085, 0.305),
      kit.blob(kit.mat('#f5a3a8'), 0.045, 0.028, 0.02, side * 0.2, -0.07, 0.22),
      // A small round ear, black with a white rim.
      kit.blob(white, 0.06, 0.055, 0.035, side * 0.29, 0.13, -0.06),
      kit.blob(black, 0.042, 0.04, 0.03, side * 0.29, 0.13, -0.045),
    );
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// The hero's basket

/** The wicker basket: an open woven bowl with a rim and a handle. */
export function buildBasket(kit: Kit): { root: Group; items: Group } {
  const root = new Group();
  root.add(
    kit.bake('basket', () => {
      const g = new Group();
      const wicker = kit.mat('#c48a4a', { side: DoubleSide });
      g.add(
        new Mesh(new CylinderGeometry(0.2, 0.15, 0.17, 18, 1, true), wicker),
        kit.can(kit.mat('#a8713a'), 0.15, 0.015, 0, -0.08, 0),
      );
      const rim = new Mesh(new TorusGeometry(0.2, 0.022, 8, 24), kit.mat('#9c6534'));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.085;
      const handle = new Mesh(new TorusGeometry(0.19, 0.016, 8, 22, Math.PI), kit.mat('#9c6534'));
      handle.position.y = 0.085;
      g.add(rim, handle);
      // Two woven bands round the bowl.
      for (const y of [-0.04, 0.02]) {
        const band = new Mesh(
          new TorusGeometry(0.167 + (y + 0.04) * 0.55, 0.01, 6, 24),
          kit.mat('#a8713a'),
        );
        band.rotation.x = Math.PI / 2;
        band.position.y = y;
        g.add(band);
      }
      return g;
    }),
  );
  const items = new Group();
  items.position.y = 0.03;
  root.add(items);
  return { root, items };
}

// ---------------------------------------------------------------------------------------------
// Customers

export type CustomerKind = 'fox' | 'rabbit' | 'hedgehog' | 'squirrel';

export interface CustomerModel {
  readonly kind: CustomerKind;
  /** Feet at the origin, facing +z. */
  readonly root: Group;
  /** Everything above the feet: it hops and bobs. */
  readonly body: Group;
  readonly head: Group;
  /** Shoulder pivots, left (−x) then right (+x); both reach forward to hold the basket. */
  readonly arms: readonly Group[];
  /** The tail's pivot, for a happy wag (an empty group for the hedgehog). */
  readonly tail: Group;
  readonly basket: Group;
  readonly basketItems: Group;
}

export const CUSTOMER_LOOKS: Record<
  CustomerKind,
  { readonly fur: string; readonly light: string; readonly paw: string; readonly nose: string }
> = {
  fox: { fur: '#e8823a', light: '#fff4e6', paw: '#4a2c1c', nose: '#2a1a12' },
  rabbit: { fur: '#a89584', light: '#f3ebe0', paw: '#8f7c6c', nose: '#e58fa0' },
  hedgehog: { fur: '#9a6a42', light: '#f2dfc4', paw: '#7a5234', nose: '#2a1a12' },
  squirrel: { fur: '#b8562e', light: '#f6e2c4', paw: '#8a3e20', nose: '#3b2416' },
};

/**
 * A customer of the market, about 1.2 tall to the top of the head: a round toy animal in the
 * same soft style as Olli, holding a wicker basket in both paws. A fox with a white chest and a
 * bushy white-tipped tail, a grey-brown rabbit with long ears, a hedgehog with brown spines and
 * a cream face, or a red-brown squirrel with a big fluffy tail.
 */
export function buildCustomer(kit: Kit, kind: CustomerKind): CustomerModel {
  const look = CUSTOMER_LOOKS[kind];
  const root = new Group();
  const body = new Group();
  root.add(body);
  body.add(
    kit.bake(`customer-body|${kind}`, () => {
      const g = new Group();
      const fur = kit.mat(look.fur);
      const light = kit.mat(look.light);
      const paw = kit.mat(look.paw);
      g.add(
        kit.blob(fur, 0.27, 0.33, 0.24, 0, 0.44, 0),
        kit.blob(light, 0.17, 0.23, 0.09, 0, 0.43, 0.17),
      );
      for (const side of [-1, 1])
        g.add(
          kit.blob(fur, 0.1, 0.13, 0.11, side * 0.13, 0.16, 0),
          kit.blob(paw, 0.085, 0.055, 0.13, side * 0.13, 0.05, 0.06),
        );
      if (kind === 'hedgehog') {
        // Spines all over the back and round the sides, pointing out, so the spiky outline
        // shows from the front too.
        const spine = kit.mat('#5c3a22');
        g.add(kit.blob(kit.mat('#6b4426'), 0.29, 0.34, 0.22, 0, 0.46, -0.06));
        for (let index = 0; index < 13; index++) {
          const angle = -2.2 + (index / 12) * 4.4;
          const cone = new Mesh(kit.cone, spine);
          cone.scale.set(0.055, 0.16, 0.055);
          cone.position.set(Math.sin(angle) * 0.27, 0.46 + Math.cos(angle) * 0.32, -0.08);
          cone.rotation.set(-0.35, 0, -angle);
          g.add(cone);
        }
        for (let index = 0; index < 8; index++) {
          const angle = -1.2 + (index / 7) * 2.4;
          const cone = new Mesh(kit.cone, spine);
          cone.scale.set(0.05, 0.16, 0.05);
          cone.position.set(Math.sin(angle) * 0.2, 0.5 + Math.cos(angle) * 0.12, -0.24);
          cone.rotation.set(-1.4, angle * 0.5, 0);
          g.add(cone);
        }
      }
      return g;
    }),
  );

  const head = new Group();
  head.position.set(0, 0.92, 0.02);
  head.add(
    kit.bake(`customer-head|${kind}`, () => {
      const g = new Group();
      const fur = kit.mat(kind === 'hedgehog' ? look.light : look.fur);
      const light = kit.mat(look.light);
      const dark = kit.mat('#1e140d', { roughness: 0.25 });
      const white = kit.mat('#ffffff');
      const pink = kit.mat('#f5a3a8');
      g.add(kit.blob(fur, 0.25, 0.23, 0.23, 0, 0, 0));
      for (const side of [-1, 1])
        g.add(
          kit.blob(dark, 0.036, 0.044, 0.025, side * 0.09, 0.04, 0.2),
          kit.blob(white, 0.012, 0.012, 0.008, side * 0.09 + 0.01, 0.058, 0.222),
          kit.blob(pink, 0.04, 0.025, 0.015, side * 0.15, -0.05, 0.17),
        );
      if (kind === 'fox') {
        g.add(
          kit.blob(light, 0.16, 0.1, 0.13, 0, -0.08, 0.15),
          kit.blob(light, 0.09, 0.07, 0.12, 0, -0.06, 0.24),
          kit.blob(kit.mat(look.nose), 0.04, 0.032, 0.03, 0, -0.03, 0.36),
        );
        for (const side of [-1, 1]) {
          const ear = new Mesh(kit.cone, fur);
          ear.scale.set(0.09, 0.22, 0.06);
          ear.position.set(side * 0.14, 0.25, -0.02);
          ear.rotation.z = -side * 0.35;
          const tip = new Mesh(kit.cone, kit.mat(look.paw));
          tip.scale.set(0.04, 0.08, 0.03);
          tip.position.set(side * 0.18, 0.34, -0.02);
          tip.rotation.z = -side * 0.35;
          const inner = new Mesh(kit.cone, light);
          inner.scale.set(0.05, 0.13, 0.02);
          inner.position.set(side * 0.135, 0.23, 0.02);
          inner.rotation.z = -side * 0.35;
          g.add(ear, tip, inner);
        }
      } else if (kind === 'rabbit') {
        g.add(
          kit.blob(light, 0.1, 0.075, 0.08, 0, -0.08, 0.17),
          kit.blob(kit.mat(look.nose), 0.03, 0.022, 0.02, 0, -0.04, 0.24),
        );
        for (const side of [-1, 1]) {
          const ear = kit.blob(fur, 0.06, 0.24, 0.04, side * 0.09, 0.36, -0.03);
          ear.rotation.z = -side * 0.15;
          const inner = kit.blob(pink, 0.03, 0.18, 0.02, side * 0.09, 0.36, 0.0);
          inner.rotation.z = -side * 0.15;
          g.add(ear, inner);
        }
      } else if (kind === 'hedgehog') {
        g.add(
          kit.blob(light, 0.09, 0.08, 0.16, 0, -0.06, 0.2),
          kit.blob(kit.mat(look.nose), 0.035, 0.03, 0.03, 0, -0.04, 0.36),
          // The spiny cap over the back of the head.
          kit.blob(kit.mat('#6b4426'), 0.26, 0.22, 0.2, 0, 0.05, -0.08),
        );
        // A halo of spines round the cream face.
        const spine = kit.mat('#5c3a22');
        for (let index = 0; index < 11; index++) {
          const angle = -2.0 + (index / 10) * 4.0;
          const cone = new Mesh(kit.cone, spine);
          cone.scale.set(0.05, 0.15, 0.05);
          cone.position.set(Math.sin(angle) * 0.25, 0.02 + Math.cos(angle) * 0.23, -0.07);
          cone.rotation.set(-0.3, 0, -angle);
          g.add(cone);
        }
        for (const side of [-1, 1])
          g.add(kit.blob(light, 0.05, 0.05, 0.03, side * 0.17, 0.15, 0.02));
      } else {
        g.add(
          kit.blob(light, 0.12, 0.09, 0.1, 0, -0.08, 0.16),
          kit.blob(kit.mat(look.nose), 0.03, 0.025, 0.02, 0, -0.04, 0.25),
        );
        for (const side of [-1, 1]) {
          const ear = new Mesh(kit.cone, fur);
          ear.scale.set(0.07, 0.16, 0.05);
          ear.position.set(side * 0.13, 0.24, -0.02);
          ear.rotation.z = -side * 0.2;
          g.add(ear, kit.blob(fur, 0.03, 0.05, 0.03, side * 0.145, 0.34, -0.02));
        }
      }
      return g;
    }),
  );
  body.add(head);

  // The tail: a pivot at the back that can wag.
  const tail = new Group();
  tail.position.set(0, 0.3, -0.2);
  if (kind !== 'hedgehog')
    tail.add(
      kit.bake(`customer-tail|${kind}`, () => {
        const g = new Group();
        const fur = kit.mat(look.fur);
        const light = kit.mat(look.light);
        if (kind === 'rabbit') g.add(kit.blob(kit.mat('#ffffff'), 0.09, 0.09, 0.08, 0, 0, -0.02));
        else if (kind === 'fox') {
          const puffs: [number, number, number, number][] = [
            [0.1, 0.0, -0.1, 0.12],
            [0.24, 0.05, -0.22, 0.15],
            [0.38, 0.13, -0.28, 0.14],
          ];
          for (const [x, y, z, r] of puffs) g.add(kit.blob(fur, r, r * 0.9, r, x, y, z));
          g.add(kit.blob(light, 0.1, 0.09, 0.1, 0.5, 0.2, -0.3));
        } else {
          // The squirrel's big curl rises up behind the back.
          // It curls up beside the back, so it shows past the body from the front.
          const puffs: [number, number, number, number][] = [
            [0.08, 0.0, -0.12, 0.13],
            [0.2, 0.28, -0.24, 0.17],
            [0.3, 0.56, -0.27, 0.19],
            [0.34, 0.82, -0.2, 0.18],
            [0.28, 0.98, -0.06, 0.14],
          ];
          const tip = kit.mat('#d27a4a');
          puffs.forEach(([x, y, z, r], index) =>
            g.add(kit.blob(index === puffs.length - 1 ? tip : fur, r, r, r * 0.9, x, y, z)),
          );
        }
        return g;
      }),
    );
  body.add(tail);

  const arms: Group[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new Group();
    shoulder.position.set(side * 0.24, 0.66, 0.05);
    shoulder.add(
      kit.bake(`customer-arm|${kind}`, () => {
        const g = new Group();
        g.add(
          kit.rod(kit.mat(look.fur), v(0, 0, 0), v(0, -0.26, 0.02), 0.065, 0.055),
          kit.blob(kit.mat(look.paw), 0.06, 0.055, 0.06, 0, -0.29, 0.03),
        );
        return g;
      }),
    );
    shoulder.rotation.set(-0.95, 0, side * 0.35);
    arms.push(shoulder);
    body.add(shoulder);
  }
  const basket = buildBasket(kit);
  basket.root.scale.setScalar(0.95);
  basket.root.position.set(0, 0.42, 0.36);
  body.add(basket.root);
  return {
    kind,
    root,
    body,
    head,
    arms,
    tail,
    basket: basket.root,
    basketItems: basket.items,
  };
}
