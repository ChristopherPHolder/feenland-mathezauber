import { Group, Mesh, TorusGeometry } from 'three';
import type { Kit } from '../toy-kit';
import { type CreatureParts, eyes, GOLD, type Look, pivot, v } from './parts';

/**
 * The unicorn, about 1.5 tall to the horn: a storybook pony standing up like the market's other
 * animals, in the body colour with a pale muzzle, a flowing mane and tail in the accent colour,
 * gold hooves and a golden horn.
 */
export function buildUnicorn(kit: Kit, look: Look): CreatureParts {
  const coat = kit.mat(look.body, { roughness: 0.65 });
  const mane = kit.mat(look.accent, { roughness: 0.5 });
  const gold = kit.mat(GOLD, { metalness: 0.45, roughness: 0.3 });
  const body = new Group();
  body.add(
    kit.bake(`unicorn-body|${look.key}`, () => {
      const g = new Group();
      g.add(
        kit.blob(coat, 0.235, 0.3, 0.21, 0, 0.64, 0),
        kit.blob(kit.mat(look.bodyLight), 0.14, 0.2, 0.08, 0, 0.6, 0.14),
        kit.rod(coat, v(0, 0.84, 0), v(0, 1.04, 0.04), 0.115, 0.105),
        // The mane tumbles down the back and one side of the neck.
        kit.blob(mane, 0.075, 0.14, 0.08, 0.05, 1.0, -0.08),
        kit.blob(mane, 0.065, 0.12, 0.07, 0.08, 0.87, -0.07),
        kit.blob(mane, 0.05, 0.09, 0.06, 0.1, 0.76, -0.04),
        kit.blob(
          kit.mat(look.accentLight, { roughness: 0.5 }),
          0.035,
          0.09,
          0.04,
          0.1,
          0.93,
          -0.01,
        ),
      );
      return g;
    }),
  );

  const legs = [-1, 1].map((side) => {
    const hip = pivot(side * 0.085, 0.44, 0);
    hip.add(
      kit.bake(`unicorn-leg|${look.key}`, () => {
        const g = new Group();
        g.add(
          kit.rod(coat, v(0, -0.36, 0), v(0, 0, 0), 0.058, 0.065),
          kit.can(gold, 0.066, 0.08, 0, -0.4, 0.01),
        );
        return g;
      }),
    );
    body.add(hip);
    return hip;
  });

  const tail = pivot(0, 0.5, -0.17);
  tail.add(
    kit.bake(`unicorn-tail|${look.key}`, () => {
      const g = new Group();
      const light = kit.mat(look.accentLight, { roughness: 0.5 });
      const strands: [number, number, number, number][] = [
        [0, -0.04, -0.06, 0.07],
        [0.02, -0.16, -0.12, 0.065],
        [-0.02, -0.28, -0.14, 0.055],
        [0.01, -0.38, -0.12, 0.045],
      ];
      for (const [x, y, z, r] of strands) {
        g.add(kit.blob(mane, r, r * 1.7, r, x, y, z));
        g.add(kit.blob(light, r * 0.5, r * 1.2, r * 0.6, x + 0.025, y + 0.01, z - 0.03));
      }
      return g;
    }),
  );
  body.add(tail);

  const head = pivot(0, 1.17, 0.05);
  head.add(
    kit.bake(`unicorn-head|${look.key}`, () => {
      const g = new Group();
      const muzzle = kit.mat(look.bodyPale);
      g.add(
        kit.blob(coat, 0.17, 0.165, 0.165, 0, 0.01, 0),
        kit.blob(coat, 0.12, 0.1, 0.12, 0, -0.04, 0.09),
        kit.blob(muzzle, 0.12, 0.095, 0.11, 0, -0.085, 0.15),
      );
      for (const side of [-1, 1]) {
        g.add(kit.blob(kit.mat(look.bodyShade), 0.018, 0.013, 0.01, side * 0.042, -0.07, 0.255));
        const ear = new Mesh(kit.cone, coat);
        ear.scale.set(0.042, 0.1, 0.032);
        ear.position.set(side * 0.095, 0.16, -0.04);
        ear.rotation.z = -side * 0.35;
        const inner = new Mesh(kit.cone, kit.mat(look.accentLight));
        inner.scale.set(0.025, 0.07, 0.02);
        inner.position.set(side * 0.097, 0.155, -0.024);
        inner.rotation.z = -side * 0.35;
        g.add(ear, inner);
      }
      eyes(kit, g, 0.078, 0.035, 0.138, 1.2);
      // The golden horn with two spiral rings, tipped a little forward.
      const horn = new Group();
      const cone = new Mesh(kit.cone, gold);
      cone.scale.set(0.034, 0.21, 0.034);
      horn.add(cone);
      for (const [y, r] of [
        [-0.04, 0.027],
        [0.03, 0.018],
      ]) {
        const ring = new Mesh(new TorusGeometry(r, 0.006, 6, 14), gold);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        horn.add(ring);
      }
      horn.position.set(0, 0.235, 0.05);
      horn.rotation.x = 0.3;
      g.add(
        horn,
        // A forelock and the mane over the top of the head.
        kit.blob(mane, 0.07, 0.05, 0.05, 0.05, 0.14, 0.1),
        kit.blob(mane, 0.08, 0.08, 0.12, 0.02, 0.13, -0.06),
        kit.blob(mane, 0.07, 0.12, 0.08, 0.06, 0.03, -0.13),
        kit.blob(kit.mat('#c2410c', { roughness: 0.5 }), 0.035, 0.01, 0.01, 0, -0.13, 0.235),
      );
      return g;
    }),
  );
  body.add(head);

  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(side * 0.15, 0.95, 0.02);
    shoulder.add(
      kit.bake(`unicorn-arm|${look.key}`, () => {
        const g = new Group();
        g.add(
          kit.rod(coat, v(0, 0, 0), v(0, -0.26, 0), 0.05, 0.044),
          kit.can(gold, 0.05, 0.06, 0, -0.29, 0),
        );
        return g;
      }),
    );
    shoulder.rotation.z = side * 0.25;
    body.add(shoulder);
    return shoulder;
  });

  return {
    body,
    head,
    arms,
    legs,
    wings: [],
    tail,
    hat: { at: v(0, 0.16, -0.06), scale: 1, tip: 0.4 },
    clip: v(-0.12, 0.13, 0.06),
    flies: false,
  };
}
