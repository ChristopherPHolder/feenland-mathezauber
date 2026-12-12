import type { AvatarHat } from '@feenland/ui';
import {
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../toy-kit';
import { GOLD } from './parts';

/** A five-pointed star outline. */
function starShape(outer: number, inner: number) {
  const shape = new Shape();
  for (let point = 0; point < 10; point++) {
    const angle = Math.PI / 2 + (point * Math.PI) / 5;
    const r = point % 2 ? inner : outer;
    if (point) shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  shape.closePath();
  return shape;
}

function star(kit: Kit, outer: number, depth: number) {
  const geometry = new ExtrudeGeometry(starShape(outer, outer * 0.45), {
    depth,
    bevelEnabled: true,
    bevelSize: depth * 0.4,
    bevelThickness: depth * 0.4,
    bevelSegments: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  return new Mesh(geometry, kit.mat(GOLD, { metalness: 0.4, roughness: 0.35 }));
}

/** A flower of five petals round a golden middle: Lumi's clip. */
function flower(kit: Kit): Group {
  const g = new Group();
  const petal = kit.mat('#f27aa8');
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2;
    const piece = kit.blob(
      petal,
      0.03,
      0.022,
      0.014,
      Math.cos(angle) * 0.028,
      Math.sin(angle) * 0.028,
      0,
    );
    piece.rotation.z = angle;
    g.add(piece);
  }
  g.add(kit.blob(kit.mat('#ffd34d'), 0.016, 0.016, 0.016, 0, 0, 0.012));
  return g;
}

/** A bow of two loops and a knot. */
function bow(kit: Kit): Group {
  const g = new Group();
  const pink = kit.mat('#ff6f9f');
  for (const side of [-1, 1]) {
    const loop = kit.blob(pink, 0.06, 0.035, 0.025, side * 0.05, 0, 0);
    loop.rotation.z = side * 0.35;
    g.add(loop);
  }
  g.add(kit.blob(kit.mat('#e2457f'), 0.022, 0.024, 0.026, 0, 0, 0.006));
  return g;
}

/**
 * The hats of the avatar builder (`ui-avatar`), in 3D, for a head about 0.16 across: their base
 * at the origin, standing up along +y. A flower and a bow are clipped beside the seat instead
 * (`clipped`), as in the portraits.
 */
export function buildHat(kit: Kit, hat: AvatarHat): Mesh | null {
  if (hat === 'none') return null;
  return kit.bake(`hat|${hat}`, () => {
    const g = new Group();
    switch (hat) {
      case 'flower':
        g.add(flower(kit));
        break;
      case 'bow':
        g.add(bow(kit));
        break;
      case 'crown': {
        const gold = kit.mat(GOLD, { metalness: 0.45, roughness: 0.3 });
        g.add(new Mesh(new CylinderGeometry(0.105, 0.1, 0.06, 20, 1, true), gold));
        g.children[0].position.y = 0.03;
        for (let index = 0; index < 5; index++) {
          const angle = (index / 5) * Math.PI * 2;
          const point = new Mesh(kit.cone, gold);
          point.scale.set(0.025, 0.06, 0.025);
          point.position.set(Math.sin(angle) * 0.1, 0.085, Math.cos(angle) * 0.1);
          const ball = kit.blob(
            gold,
            0.012,
            0.012,
            0.012,
            Math.sin(angle) * 0.1,
            0.12,
            Math.cos(angle) * 0.1,
          );
          g.add(point, ball);
        }
        for (const [angle, color] of [
          [0, '#ff6f9f'],
          [-0.6, '#7cc7ff'],
          [0.6, '#7ddf9b'],
        ] as const)
          g.add(
            kit.blob(
              kit.mat(color, { roughness: 0.2 }),
              0.016,
              0.016,
              0.01,
              Math.sin(angle) * 0.106,
              0.03,
              Math.cos(angle) * 0.106,
            ),
          );
        break;
      }
      case 'wizard': {
        const violet = kit.mat('#7b4fc0');
        g.add(kit.blob(kit.mat('#5b3894'), 0.19, 0.022, 0.19, 0, 0.01, 0));
        const cone = new Mesh(kit.cone, violet);
        cone.scale.set(0.12, 0.34, 0.12);
        cone.position.y = 0.17;
        cone.rotation.z = 0.12;
        const tip = star(kit, 0.04, 0.012);
        tip.position.set(-0.03, 0.34, 0);
        const spot = star(kit, 0.028, 0.01);
        spot.position.set(0.02, 0.12, 0.1);
        spot.rotation.x = -0.35;
        g.add(cone, tip, spot);
        break;
      }
      case 'cap': {
        const sky = kit.mat('#7cc7ff');
        const crown = new Mesh(kit.hemisphere, sky);
        crown.scale.set(0.15, 0.11, 0.15);
        g.add(crown, kit.blob(kit.mat('#3d8fd9'), 0.11, 0.015, 0.1, 0, 0.005, 0.15));
        g.add(kit.blob(kit.mat(GOLD), 0.02, 0.015, 0.02, 0, 0.11, 0));
        break;
      }
      case 'star': {
        // A headband arching over the head, with a smiling star on a little spring.
        const navy = kit.mat('#2a3a7a');
        const band = new Mesh(new TorusGeometry(0.165, 0.012, 6, 24, Math.PI), navy);
        band.position.y = -0.155;
        const top = star(kit, 0.075, 0.025);
        top.position.y = 0.15;
        g.add(band, kit.rod(navy, new Vector3(0, 0, 0), new Vector3(0, 0.1, 0), 0.008), top);
        for (const side of [-1, 1])
          g.add(kit.blob(kit.mat('#5a3a00'), 0.008, 0.011, 0.006, side * 0.022, 0.16, 0.026));
        break;
      }
    }
    return g;
  });
}

/** Hats worn clipped beside the seat rather than on top. */
export function clipped(hat: AvatarHat): boolean {
  return hat === 'flower' || hat === 'bow';
}
