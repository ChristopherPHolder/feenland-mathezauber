import { Group, Mesh, TorusGeometry } from 'three';
import type { Kit } from '../toy-kit';
import { type CreatureParts, eyes, type Look, mixColour, pivot, v } from './parts';

/**
 * The otter, about 1.4 tall: a long, round otter in the body colour with a pale muzzle, a big
 * dark nose and whiskers, a belly in the light accent, a woolly scarf in the accent and a thick
 * tapering tail. Smaller and rounder than Olli, and never in his apron.
 */
export function buildOtter(kit: Kit, look: Look): CreatureParts {
  const fur = kit.mat(look.body, { roughness: 0.8 });
  const scarf = kit.mat(look.accent, { roughness: 0.9 });
  const pale = kit.mat(look.bodyPale, { roughness: 0.8 });
  const body = new Group();
  body.add(
    kit.bake(`otter-body|${look.key}`, () => {
      const g = new Group();
      g.add(
        kit.blob(fur, 0.23, 0.38, 0.21, 0, 0.6, 0),
        kit.blob(
          kit.mat(mixColour(look.accentLight, look.bodyPale, 0.45)),
          0.15,
          0.28,
          0.08,
          0,
          0.58,
          0.14,
        ),
        kit.rod(fur, v(0, 0.88, 0), v(0, 1.04, 0.02), 0.13, 0.12),
      );
      // The scarf: a woolly ring round the neck and an end that hangs down in front.
      const ring = new Mesh(new TorusGeometry(0.125, 0.05, 8, 20), scarf);
      ring.rotation.x = Math.PI / 2 - 0.15;
      ring.position.set(0, 0.99, 0.01);
      const end = kit.blob(scarf, 0.05, 0.13, 0.03, 0.07, 0.86, 0.15);
      end.rotation.z = 0.15;
      const fringe = kit.blob(kit.mat(look.accentShade), 0.05, 0.02, 0.032, 0.088, 0.74, 0.155);
      g.add(ring, end, fringe);
      return g;
    }),
  );

  const legs = [-1, 1].map((side) => {
    const hip = pivot(side * 0.1, 0.26, 0);
    hip.add(
      kit.bake(`otter-leg|${look.key}`, () => {
        const g = new Group();
        g.add(
          kit.blob(fur, 0.085, 0.13, 0.09, 0, -0.12, 0),
          kit.blob(kit.mat(look.bodyShade), 0.08, 0.035, 0.12, 0, -0.225, 0.05),
        );
        return g;
      }),
    );
    body.add(hip);
    return hip;
  });

  const tail = pivot(0, 0.3, -0.17);
  tail.add(
    kit.bake(`otter-tail|${look.key}`, () => {
      const g = new Group();
      const root = kit.rod(fur, v(0, 0, 0), v(0, -0.14, -0.26), 0.09, 0.065);
      const tip = kit.rod(fur, v(0, -0.14, -0.26), v(0, -0.2, -0.48), 0.065, 0.025);
      root.scale.x = 1.25;
      tip.scale.x = 1.25;
      g.add(root, tip);
      return g;
    }),
  );
  body.add(tail);

  const head = pivot(0, 1.18, 0.03);
  head.add(
    kit.bake(`otter-head|${look.key}`, () => {
      const g = new Group();
      const white = kit.mat('#fffefb');
      g.add(
        kit.blob(fur, 0.21, 0.165, 0.175, 0, 0.01, 0),
        kit.blob(pale, 0.08, 0.065, 0.075, -0.048, -0.06, 0.125),
        kit.blob(pale, 0.08, 0.065, 0.075, 0.048, -0.06, 0.125),
        kit.blob(pale, 0.055, 0.035, 0.05, 0, -0.105, 0.115),
        kit.blob(kit.mat('#2a1a12', { roughness: 0.25 }), 0.045, 0.032, 0.032, 0, -0.025, 0.2),
      );
      for (const side of [-1, 1]) {
        g.add(kit.blob(kit.mat(look.bodyShade), 0.042, 0.036, 0.025, side * 0.17, 0.1, -0.02));
        for (const tilt of [-0.15, 0.1]) {
          const whisker = kit.rod(
            white,
            v(side * 0.1, -0.06, 0.175),
            v(side * 0.22, -0.06 + tilt * 0.4, 0.185),
            0.004,
            0.002,
          );
          g.add(whisker);
        }
      }
      eyes(kit, g, 0.082, 0.035, 0.15, 1.05);
      return g;
    }),
  );
  body.add(head);

  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(side * 0.16, 0.92, 0.02);
    shoulder.add(
      kit.bake(`otter-arm|${look.key}`, () => {
        const g = new Group();
        g.add(
          kit.rod(fur, v(0, 0, 0), v(0, -0.25, 0), 0.045, 0.04),
          kit.blob(kit.mat(look.bodyShade), 0.042, 0.04, 0.042, 0, -0.27, 0),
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
    hat: { at: v(0, 0.14, -0.01), scale: 1.05, tip: 0.1 },
    clip: v(0.12, 0.09, 0.06),
    restArms: { forward: 0.95, out: -0.16 },
    flies: false,
  };
}
