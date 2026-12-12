import type { AvatarWings } from '@feenland/ui';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
} from 'three';
import type { Kit } from '../../toy-kit';

/** A wing blade from the root (0, 0) outwards along +x. */
type Outline = (shape: Shape) => void;

/** Each style: its upper and lower blades, and how far each is tilted up from level. */
const STYLES: Readonly<
  Record<AvatarWings, { upper: Outline; lower: Outline; tilt: readonly [number, number] }>
> = {
  // Big round upper wings, smaller round lower ones.
  butterfly: {
    upper: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.08, 0.3, 0.42, 0.5, 0.52, 0.34);
      s.bezierCurveTo(0.6, 0.2, 0.46, 0.04, 0.3, -0.02);
      s.bezierCurveTo(0.18, -0.05, 0.06, -0.03, 0, 0);
    },
    lower: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.12, -0.02, 0.36, -0.06, 0.36, -0.2);
      s.bezierCurveTo(0.36, -0.32, 0.2, -0.32, 0.12, -0.22);
      s.bezierCurveTo(0.06, -0.14, 0.02, -0.06, 0, 0);
    },
    tilt: [0.15, -0.1],
  },
  // Four long slim blades.
  dragonfly: {
    upper: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.12, 0.08, 0.5, 0.1, 0.62, 0.05);
      s.bezierCurveTo(0.66, 0.02, 0.6, -0.03, 0.5, -0.03);
      s.bezierCurveTo(0.3, -0.03, 0.1, -0.03, 0, 0);
    },
    lower: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.12, 0.04, 0.46, 0.04, 0.56, -0.01);
      s.bezierCurveTo(0.6, -0.04, 0.54, -0.08, 0.44, -0.07);
      s.bezierCurveTo(0.26, -0.06, 0.1, -0.04, 0, 0);
    },
    tilt: [0.32, -0.12],
  },
  // Pointed leaves.
  leaf: {
    upper: (s) => {
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.2, 0.28, 0.56, 0.3);
      s.quadraticCurveTo(0.34, 0.02, 0, 0);
    },
    lower: (s) => {
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.18, -0.02, 0.38, -0.22);
      s.quadraticCurveTo(0.1, -0.2, 0, 0);
    },
    tilt: [0.05, -0.05],
  },
  // Soft round petals, like a flower's.
  petal: {
    upper: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.05, 0.22, 0.3, 0.42, 0.44, 0.36);
      s.bezierCurveTo(0.56, 0.3, 0.5, 0.12, 0.36, 0.06);
      s.bezierCurveTo(0.22, 0, 0.08, -0.02, 0, 0);
    },
    lower: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.08, 0, 0.3, 0, 0.38, -0.1);
      s.bezierCurveTo(0.44, -0.2, 0.3, -0.28, 0.2, -0.22);
      s.bezierCurveTo(0.1, -0.16, 0.03, -0.06, 0, 0);
    },
    tilt: [0.25, -0.15],
  },
};

/**
 * A blade's geometry with colours and see-through in its vertices: deep and clear at the root,
 * paler and more see-through across the middle, with a bright edge, so it reads as gauze.
 */
function blade(outline: Outline, colour: string): BufferGeometry {
  const shape = new Shape();
  outline(shape);
  const geometry = new ShapeGeometry(shape, 24);
  const position = geometry.getAttribute('position');
  const deep = new Color(colour);
  const pale = deep.clone().lerp(new Color('#fffefb'), 0.65);
  // How far each point is from the root, against the farthest.
  let reach = 0;
  for (let index = 0; index < position.count; index++)
    reach = Math.max(reach, Math.hypot(position.getX(index), position.getY(index)));
  const colours: number[] = [];
  const edge = new Set<number>();
  // ShapeGeometry puts the outline's points first.
  const outlineCount = shape.getPoints(24).length;
  for (let index = 0; index < outlineCount; index++) edge.add(index);
  for (let index = 0; index < position.count; index++) {
    const share = Math.hypot(position.getX(index), position.getY(index)) / reach;
    const tint = deep.clone().lerp(pale, Math.min(1, share * 1.3));
    const rim = edge.has(index) ? 0.9 : 0.32 + (1 - share) * 0.35;
    colours.push(tint.r, tint.g, tint.b, rim);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 4));
  return geometry;
}

/**
 * Fairy wings: four gauzy blades in the wing style and colour, hinged at the shoulder blades
 * (body space, `at` y). Index < 2 are on the −x side; worlds flutter them round y.
 */
export function buildWings(
  kit: Kit,
  style: AvatarWings,
  colour: string,
  body: Group,
  y: number,
): Mesh[] {
  const look = STYLES[style] ?? STYLES.butterfly;
  const material = kit.mat('#fffefb', {
    vertexColors: true,
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
    roughness: 0.25,
    metalness: 0.1,
    emissive: new Color(colour).lerp(new Color('#fffefb'), 0.5).getStyle(),
    emissiveIntensity: 0.22,
  } as ConstructorParameters<typeof MeshStandardMaterial>[0] & object);
  const wings: Mesh[] = [];
  for (const side of [-1, 1])
    for (const [part, tilt] of [
      ['upper', look.tilt[0]],
      ['lower', look.tilt[1]],
    ] as const) {
      const geometry = kit.shape(`wing|${style}|${part}|${colour}`, () =>
        blade(look[part], colour),
      );
      const hinge = new Mesh(geometry, material);
      hinge.position.set(side * 0.025, y, -0.085);
      hinge.scale.set(side, 1, 1);
      hinge.rotation.z = side * tilt;
      hinge.rotation.y = side * 0.5;
      hinge.renderOrder = 2;
      body.add(hinge);
      wings.push(hinge);
    }
  return wings;
}
