import { DoubleSide, Group, Mesh, Shape, ShapeGeometry } from 'three';
import type { Kit } from '../toy-kit';
import { type CreatureParts, eyes, type Look, pivot, v } from './parts';

/** A bat-like wing: a finger along the top and a scalloped edge, from the shoulder outwards. */
function dragonWing() {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.16, 0.22);
  shape.lineTo(0.48, 0.3);
  shape.quadraticCurveTo(0.42, 0.14, 0.44, 0.04);
  shape.quadraticCurveTo(0.34, 0.08, 0.28, -0.02);
  shape.quadraticCurveTo(0.2, 0.04, 0.12, -0.06);
  shape.quadraticCurveTo(0.08, 0, 0, 0);
  return new ShapeGeometry(shape, 8);
}

/**
 * The dragon, about 1.45 tall: a chubby young dragon in the body colour with a ridged belly,
 * horns, back spikes and wings in the accent colour, a soft snout and a long tail with a spade.
 */
export function buildDragon(kit: Kit, look: Look): CreatureParts {
  const scales = kit.mat(look.body, { roughness: 0.6 });
  const accent = kit.mat(look.accent, { roughness: 0.55 });
  const body = new Group();
  body.add(
    kit.bake(`dragon-body|${look.key}`, () => {
      const g = new Group();
      g.add(
        kit.blob(scales, 0.25, 0.32, 0.22, 0, 0.6, 0),
        kit.blob(accent, 0.16, 0.25, 0.08, 0, 0.56, 0.15),
        kit.rod(scales, v(0, 0.82, 0), v(0, 1.08, 0.03), 0.11, 0.095),
      );
      // Ridges across the belly.
      for (const y of [0.42, 0.54, 0.66]) {
        const ridge = kit.blob(kit.mat(look.accentShade), 0.13, 0.012, 0.03, 0, y, 0.2);
        ridge.rotation.x = -0.2;
        g.add(ridge);
      }
      // Spikes down the back, smaller toward the tail.
      for (const [y, z, size] of [
        [1.04, -0.12, 0.07],
        [0.88, -0.2, 0.065],
        [0.7, -0.23, 0.06],
        [0.52, -0.22, 0.05],
      ]) {
        const spike = new Mesh(kit.cone, accent);
        spike.scale.set(size * 0.6, size * 1.4, size * 0.6);
        spike.position.set(0, y, z);
        spike.rotation.x = -1.1;
        g.add(spike);
      }
      return g;
    }),
  );

  const legs = [-1, 1].map((side) => {
    const hip = pivot(side * 0.11, 0.3, 0);
    hip.add(
      kit.bake(`dragon-leg|${look.key}`, () => {
        const g = new Group();
        const claw = kit.mat('#fff7e6');
        g.add(
          kit.blob(scales, 0.095, 0.16, 0.1, 0, -0.13, 0),
          kit.blob(kit.mat(look.bodyShade), 0.085, 0.045, 0.12, 0, -0.26, 0.05),
        );
        for (const x of [-0.04, 0, 0.04])
          g.add(kit.blob(claw, 0.016, 0.014, 0.02, x, -0.27, 0.165));
        return g;
      }),
    );
    body.add(hip);
    return hip;
  });

  const tail = pivot(0, 0.38, -0.17);
  tail.add(
    kit.bake(`dragon-tail|${look.key}`, () => {
      const g = new Group();
      g.add(
        kit.rod(scales, v(0, 0, 0), v(0.06, -0.2, -0.28), 0.1, 0.065),
        kit.rod(scales, v(0.06, -0.2, -0.28), v(0.16, -0.24, -0.5), 0.065, 0.03),
      );
      const spade = new Mesh(kit.cone, accent);
      spade.scale.set(0.07, 0.11, 0.025);
      spade.position.set(0.19, -0.24, -0.56);
      spade.rotation.set(-Math.PI / 2, 0, 0.4);
      g.add(spade);
      return g;
    }),
  );
  body.add(tail);

  const head = pivot(0, 1.2, 0.03);
  head.add(
    kit.bake(`dragon-head|${look.key}`, () => {
      const g = new Group();
      g.add(
        kit.blob(scales, 0.17, 0.155, 0.16, 0, 0.01, 0),
        kit.blob(kit.mat(look.bodyLight), 0.115, 0.08, 0.1, 0, -0.06, 0.12),
        kit.blob(kit.mat('#c2410c', { roughness: 0.5 }), 0.035, 0.01, 0.01, 0, -0.1, 0.2),
      );
      for (const side of [-1, 1]) {
        g.add(kit.blob(kit.mat(look.line), 0.014, 0.01, 0.01, side * 0.035, -0.04, 0.215));
        const horn = new Mesh(kit.cone, accent);
        horn.scale.set(0.035, 0.13, 0.035);
        horn.position.set(side * 0.08, 0.16, -0.05);
        horn.rotation.set(-0.45, 0, -side * 0.25);
        const fin = new Mesh(kit.cone, kit.mat(look.accentShade));
        fin.scale.set(0.04, 0.09, 0.015);
        fin.position.set(side * 0.17, 0.03, -0.03);
        fin.rotation.z = -side * 1.2;
        g.add(horn, fin);
      }
      eyes(kit, g, 0.068, 0.025, 0.13, 1.15);
      return g;
    }),
  );
  body.add(head);

  const wingMaterial = kit.mat(look.accent, { side: DoubleSide, roughness: 0.5 });
  const blade = kit.shape('dragon-wing', dragonWing);
  const wings = [-1, 1].map((side) => {
    const wing = new Mesh(blade, wingMaterial);
    wing.position.set(side * 0.05, 0.86, -0.16);
    wing.scale.x = side;
    wing.rotation.y = side * 0.4;
    body.add(wing);
    return wing;
  });

  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(side * 0.17, 0.92, 0.03);
    shoulder.add(
      kit.bake(`dragon-arm|${look.key}`, () => {
        const g = new Group();
        g.add(
          kit.rod(scales, v(0, 0, 0), v(0, -0.25, 0), 0.05, 0.042),
          kit.blob(kit.mat(look.bodyLight), 0.045, 0.045, 0.045, 0, -0.27, 0),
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
    wings,
    tail,
    hat: { at: v(0, 0.15, -0.01), scale: 1, tip: 0.1 },
    clip: v(0.12, 0.1, 0.07),
    restArms: { forward: 0.55, out: 0.05 },
    flies: true,
  };
}
