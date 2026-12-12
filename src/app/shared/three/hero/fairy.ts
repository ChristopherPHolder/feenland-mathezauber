import { DoubleSide, Group, Mesh, Shape, ShapeGeometry } from 'three';
import type { Kit } from '../toy-kit';
import { type CreatureParts, EYE, GOLD, type Look, mixColour, pivot, v } from './parts';

/** A gauzy wing blade from the shoulder outwards. */
function wingShape(length: number, width: number, lift: number) {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.3, width * 0.9 + lift, length * 0.95, width + lift, length, lift);
  shape.bezierCurveTo(length * 0.9, -width * 0.5 + lift, length * 0.35, -width * 0.45, 0, 0);
  return new ShapeGeometry(shape, 18);
}

const SKIN = '#ffd9c2';
const IRIS = '#3a6fd8';

/**
 * The fairy, about 1.45 tall: Lumi's figure (docs/DESIGN.md) in the player's colours. Long hair
 * down her back in the accent colour, blue eyes, a bell-shaped leaf dress in the body colour with
 * a hem of darker leaves, gold slippers and gauzy wings with a tint of the accent.
 */
export function buildFairy(kit: Kit, look: Look): CreatureParts {
  const body = new Group();
  const skin = kit.mat(SKIN, { roughness: 0.7 });
  const hair = kit.mat(look.accent, { roughness: 0.55 });
  body.add(
    kit.bake(`fairy-body|${look.key}`, () => {
      const g = new Group();
      const dress = kit.mat(look.body, { roughness: 0.6 });
      const leaf = kit.mat(look.bodyShade);
      // A bell-shaped dress from the waist to the knees, with a hem of leaves.
      g.add(kit.rod(dress, v(0, 0.42, 0), v(0, 0.82, 0), 0.27, 0.1));
      for (let index = 0; index < 11; index++) {
        const angle = (index / 11) * Math.PI * 2;
        const piece = kit.blob(
          leaf,
          0.075,
          0.032,
          0.05,
          Math.sin(angle) * 0.27,
          0.42,
          Math.cos(angle) * 0.27,
        );
        piece.rotation.y = angle;
        piece.rotation.x = 0.5;
        g.add(piece);
      }
      g.add(
        kit.rod(
          kit.mat(mixColour(look.body, look.bodyShade, 0.5)),
          v(0, 0.78, 0),
          v(0, 1.0, 0),
          0.1,
          0.085,
        ),
        kit.blob(leaf, 0.06, 0.025, 0.03, -0.05, 0.96, 0.08),
        kit.blob(leaf, 0.06, 0.025, 0.03, 0.05, 0.96, 0.08),
        kit.rod(skin, v(0, 0.98, 0), v(0, 1.08, 0), 0.034),
        // Long hair down her back.
        kit.blob(hair, 0.16, 0.26, 0.09, 0, 1.0, -0.1),
      );
      return g;
    }),
  );

  const legs = [-1, 1].map((side) => {
    const hip = pivot(side * 0.065, 0.45, 0);
    hip.add(
      kit.bake('fairy-leg', () => {
        const g = new Group();
        const gold = kit.mat(GOLD, { metalness: 0.4, roughness: 0.35 });
        g.add(
          kit.rod(skin, v(0, -0.39, 0), v(0, 0, 0), 0.03, 0.033),
          kit.blob(gold, 0.05, 0.035, 0.075, 0, -0.415, 0.025),
          kit.blob(gold, 0.018, 0.018, 0.018, 0, -0.38, 0.09),
        );
        return g;
      }),
    );
    body.add(hip);
    return hip;
  });

  const head = pivot(0, 1.2, 0);
  head.add(
    kit.bake(`fairy-head|${look.key}`, () => {
      const g = new Group();
      g.add(
        kit.blob(skin, 0.155, 0.16, 0.15, 0, 0, 0),
        kit.blob(hair, 0.17, 0.16, 0.16, 0, 0.035, -0.035),
        kit.blob(hair, 0.15, 0.06, 0.1, 0, 0.1, 0.07),
        kit.blob(hair, 0.06, 0.13, 0.07, -0.13, -0.06, -0.02),
        kit.blob(hair, 0.06, 0.13, 0.07, 0.13, -0.06, -0.02),
        kit.blob(kit.mat('#c2410c', { roughness: 0.5 }), 0.03, 0.012, 0.01, 0, -0.075, 0.145),
      );
      for (const side of [-1, 1]) {
        g.add(
          kit.blob(kit.mat('white'), 0.03, 0.034, 0.015, side * 0.055, -0.005, 0.135),
          kit.blob(
            kit.mat(IRIS, { roughness: 0.3 }),
            0.022,
            0.026,
            0.012,
            side * 0.055,
            -0.008,
            0.145,
          ),
          kit.blob(
            kit.mat(EYE, { roughness: 0.2 }),
            0.011,
            0.013,
            0.01,
            side * 0.055,
            -0.008,
            0.153,
          ),
          kit.blob(kit.mat('white'), 0.006, 0.006, 0.005, side * 0.055 + 0.008, 0.004, 0.158),
          kit.blob(kit.mat('#ff9fb2'), 0.028, 0.016, 0.01, side * 0.09, -0.05, 0.12),
        );
      }
      return g;
    }),
  );
  body.add(head);

  // Gauzy wings: the old pale sky blue, tinted toward the player's accent.
  const wingMaterial = kit.mat(mixColour('#d9f4ff', look.accent, 0.3), {
    emissive: mixColour('#8fd0ff', look.accent, 0.35),
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.5,
    side: DoubleSide,
    depthWrite: false,
    roughness: 0.2,
  });
  const upper = kit.shape('fairy-wing-upper', () => wingShape(0.46, 0.28, 0.2));
  const lower = kit.shape('fairy-wing-lower', () => wingShape(0.32, 0.15, -0.12));
  const wings: Mesh[] = [];
  for (const side of [-1, 1])
    for (const geometry of [upper, lower]) {
      const wing = new Mesh(geometry, wingMaterial);
      wing.position.set(side * 0.03, 0.92, -0.1);
      wing.scale.x = side;
      wing.rotation.y = side * 0.5;
      wings.push(wing);
      body.add(wing);
    }

  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(side * 0.11, 0.97, 0);
    shoulder.add(
      kit.bake('fairy-arm', () => {
        const g = new Group();
        g.add(
          kit.rod(skin, v(0, 0, 0), v(0, -0.28, 0), 0.03, 0.026),
          kit.blob(skin, 0.036, 0.036, 0.036, 0, -0.3, 0),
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
    tail: null,
    hat: { at: v(0, 0.17, -0.01), scale: 1, tip: 0.15 },
    clip: v(0.12, 0.12, 0.06),
    flies: true,
  };
}
