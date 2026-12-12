import type { AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import {
  type BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Raycaster,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../toy-kit';
import { awayFrom, HEAD, headGeometry, onHead, strand } from './shapes';

/** One eye: the ball the iris turns in, and the lid that shuts over it. */
export interface Eye {
  /** Turns round x (up and down) and y (side to side) to look somewhere. */
  readonly gaze: Group;
  /** The upper lid: rotation.x from `open` to `shut`. */
  readonly lid: Group;
  readonly open: number;
  readonly shut: number;
}

/** The face's moving parts. */
export interface Face {
  readonly eyes: readonly Eye[];
  /** The closed smile and the open laugh: one shows at a time. */
  readonly smile: Mesh;
  readonly laugh: Group;
  readonly brows: readonly Mesh[];
}

/** Where the eyes sit (head space, from the head's centre). */
const EYE_X = 0.082;
const EYE_Y = -0.032;
const EYE_SIZE = 0.058;

/** A cap of a unit sphere round +z, `angle` radians wide: an iris or a pupil on the eyeball. */
function cap(angle: number, radius: number, rings: number, colours?: (share: number) => Color) {
  const geometry = new SphereGeometry(radius, 28, rings, 0, Math.PI * 2, 0, angle);
  geometry.rotateX(Math.PI / 2);
  if (colours) {
    const position = geometry.getAttribute('position');
    const tint: number[] = [];
    for (let index = 0; index < position.count; index++) {
      const z = position.getZ(index) / radius;
      const share = Math.acos(Math.min(1, z)) / angle;
      const colour = colours(share);
      tint.push(colour.r, colour.g, colour.b);
    }
    geometry.setAttribute('color', new Float32BufferAttribute(tint, 3));
  }
  return geometry;
}

/**
 * The head with its face: big storybook eyes with a coloured iris, a pupil and two highlights,
 * lids that blink, brows in the hair colour, a small nose, ears, a smile (a laugh for a cheer),
 * rosy cheeks and freckles if the child has them. Head space has its centre at the origin and
 * faces +z.
 */
/** Where the top of the grin sits on the face, in head space. */
const MOUTH_Y = -0.098;
const GRIN = 0.05;

/** The open grin: a wide top edge with the corners turned up and a round bottom. */
function grinShape(): Shape {
  const w = GRIN;
  const shape = new Shape();
  shape.moveTo(-w, 0.01);
  shape.quadraticCurveTo(0, -0.008, w, 0.01);
  shape.bezierCurveTo(w * 0.92, -0.026, w * 0.48, -0.046, 0, -0.046);
  shape.bezierCurveTo(-w * 0.48, -0.046, -w * 0.92, -0.026, -w, 0.01);
  return shape;
}

/** The top teeth: a band just under the grin's top edge. */
function teethShape(): Shape {
  const w = GRIN * 0.8;
  const shape = new Shape();
  shape.moveTo(-w, 0.0035);
  shape.quadraticCurveTo(0, -0.0105, w, 0.0035);
  shape.lineTo(w * 0.94, -0.004);
  shape.quadraticCurveTo(0, -0.019, -w * 0.94, -0.004);
  shape.closePath();
  return shape;
}

/** The tongue, filling the bottom of the grin. */
function tongueShape(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.028, -0.03);
  shape.quadraticCurveTo(0, -0.02, 0.028, -0.03);
  shape.quadraticCurveTo(0.022, -0.043, 0, -0.0435);
  shape.quadraticCurveTo(-0.022, -0.043, -0.028, -0.03);
  return shape;
}

/**
 * A flat outline drawn round (0, MOUTH_Y) on the front of the face, pressed onto the head's
 * surface and `out` in front of it. The geometry's origin is (0, MOUTH_Y, 0).
 */
function onFace(shape: Shape, soft: number, out: number): BufferGeometry {
  const geometry = new ShapeGeometry(shape, 14);
  const face = new Mesh(headGeometry(soft));
  const ray = new Raycaster();
  const from = new Vector3();
  const back = new Vector3(0, 0, -1);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    ray.set(from.set(x, MOUTH_Y + y, 1), back);
    const hit = ray.intersectObject(face)[0];
    position.setZ(index, (hit?.point.z ?? HEAD.rz * 0.8) + out);
  }
  face.geometry.dispose();
  geometry.computeVertexNormals();
  return geometry;
}

export function buildFace(kit: Kit, spec: AvatarSpec, head: Group): Face {
  const girl = spec.figure === 'girl';
  const skin = kit.mat(spec.skin, { roughness: 0.62 });
  const skinShade = mixColour(spec.skin, '#7a3b2a', 0.18);
  head.add(
    new Mesh(
      kit.shape(`head|${spec.figure}`, () => headGeometry(girl ? 1 : 0)),
      skin,
    ),
  );

  // Ears, tucked into the sides; a fairy's sweep up and back to a point.
  const fairy = spec.kind === 'fairy';
  for (const side of [-1, 1]) {
    if (fairy) {
      const tip = new Mesh(
        kit.shape(`elf-ear|${side}`, () =>
          strand(
            [
              new Vector3(side * (HEAD.rx - 0.01), -0.05, -0.005),
              new Vector3(side * (HEAD.rx + 0.025), 0.0, -0.02),
              new Vector3(side * (HEAD.rx + 0.06), 0.07, -0.05),
            ],
            (along) => 0.03 * (1 - along * 0.88),
            (along) => 0.012 * (1 - along * 0.6),
            () => new Vector3(side, 0, 0.3).normalize(),
            12,
            8,
          ),
        ),
        skin,
      );
      head.add(tip);
    }
    const ear = kit.blob(skin, 0.032, 0.05, 0.026, side * (HEAD.rx - 0.004), -0.03, -0.005);
    ear.rotation.y = side * 0.35;
    const inner = kit.blob(
      kit.mat(skinShade, { roughness: 0.7 }),
      0.018,
      0.032,
      0.012,
      side * (HEAD.rx + 0.012),
      -0.03,
      0.005,
    );
    inner.rotation.y = side * 0.35;
    head.add(ear, inner);
  }

  // The nose: a small soft button.
  const nose = onHead(0, -0.075, 0.2, -0.008);
  head.add(kit.blob(skin, 0.026, 0.02, 0.022, nose.x, nose.y, nose.z));

  // Cheeks: soft pink glows.
  const blush = new MeshBasicMaterial({
    color: '#ff8a9a',
    transparent: true,
    opacity: spec.skin > '#c' ? 0.32 : 0.22,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const at = onHead(side * 0.115, -0.085, 0.13, 0.002);
    const glow = new Mesh(
      kit.shape('blush', () => new CircleGeometry(0.034, 24)),
      blush,
    );
    glow.position.copy(at);
    glow.lookAt(at.clone().multiplyScalar(2));
    glow.scale.y = 0.75;
    head.add(glow);
  }

  if (spec.freckles) {
    const dot = kit.mat(mixColour(spec.skin, '#6b3418', 0.45), { roughness: 0.8 });
    const spots = [
      [-0.12, -0.06],
      [-0.1, -0.075],
      [-0.135, -0.08],
      [-0.115, -0.095],
      [-0.09, -0.055],
      [-0.03, -0.06],
    ];
    for (const [x, y] of spots)
      for (const side of [-1, 1]) {
        const at = onHead(side * x, y, 0.15, 0.0005);
        head.add(kit.blob(dot, 0.0055, 0.0055, 0.002, at.x, at.y, at.z));
      }
  }

  const eyes = [-1, 1].map((side) => buildEye(kit, spec, head, side));

  // Brows: soft arches in a darker take on the hair.
  const browColour = mixColour(spec.hairColour, '#2a1a12', 0.45);
  const browMaterial = kit.mat(browColour, { roughness: 0.7 });
  const brows = [-1, 1].map((side) => {
    const points = [
      onHead(side * 0.035, EYE_Y + 0.072, 0.2, 0.004),
      onHead(side * 0.075, EYE_Y + 0.085, 0.2, 0.004),
      onHead(side * 0.115, EYE_Y + 0.072, 0.2, 0.004),
    ];
    const brow = new Mesh(
      kit.shape(`brow|${side}|${spec.figure}`, () =>
        strand(
          points,
          (along) => (girl ? 0.006 : 0.008) * (1 - Math.abs(along - 0.35) * 0.9),
          () => 0.003,
          awayFrom(new Vector3()),
          10,
          6,
        ),
      ),
      browMaterial,
    );
    head.add(brow);
    return brow;
  });

  // The smile, and an open laugh for a cheer.
  const lip = kit.mat('#b8475c', { roughness: 0.5 });
  const smile = new Mesh(
    kit.shape('smile', () =>
      strand(
        [
          onHead(-0.045, -0.118, 0.2, 0.001),
          onHead(-0.02, -0.134, 0.2, 0.001),
          onHead(0.02, -0.134, 0.2, 0.001),
          onHead(0.045, -0.118, 0.2, 0.001),
        ],
        (along) => 0.0045 * (0.6 + Math.sin(along * Math.PI) * 0.4),
        () => 0.003,
        awayFrom(new Vector3()),
        14,
        6,
      ),
    ),
    lip,
  );
  head.add(smile);
  // The grin: flat shapes pressed onto the face, so they sit on the skin whatever its curve.
  const soft = girl ? 1 : 0;
  const laugh = new Group();
  laugh.position.set(0, MOUTH_Y, 0);
  const mouth = new Mesh(
    kit.shape(`grin|${soft}`, () => onFace(grinShape(), soft, 0.0012)),
    kit.mat('#7a2236', { roughness: 0.6 }),
  );
  const tongue = new Mesh(
    kit.shape(`tongue|${soft}`, () => onFace(tongueShape(), soft, 0.0022)),
    kit.mat('#ff7f8e', { roughness: 0.55 }),
  );
  const teeth = new Mesh(
    kit.shape(`teeth|${soft}`, () => onFace(teethShape(), soft, 0.0024)),
    kit.mat('#fffdf8', { roughness: 0.4 }),
  );
  laugh.add(mouth, tongue, teeth);
  head.add(laugh);

  return { eyes, smile, laugh, brows };
}

function buildEye(kit: Kit, spec: AvatarSpec, head: Group, side: number): Eye {
  const girl = spec.figure === 'girl';
  const centre = onHead(side * EYE_X, EYE_Y, 0.2, -0.033);
  const ball = new Group();
  ball.position.copy(centre);
  // Turned a little outward, as eyes on a round face are.
  ball.rotation.y = side * 0.18;
  ball.scale.set(EYE_SIZE, EYE_SIZE * 1.16, EYE_SIZE * 0.72);
  head.add(ball);

  const white = kit.mat('#fbfcff', { roughness: 0.25 });
  ball.add(new Mesh(kit.ball, white));

  const gaze = new Group();
  ball.add(gaze);
  const iris = new Color(spec.eyes);
  const rim = iris.clone().lerp(new Color('#120c0a'), 0.55);
  const light = iris.clone().lerp(new Color('#fffefb'), 0.35);
  const irisMaterial = kit.mat('#fffefb', { vertexColors: true, roughness: 0.25 });
  gaze.add(
    new Mesh(
      kit.shape(`iris|${spec.eyes}`, () =>
        cap(0.74, 1.012, 10, (share) =>
          share > 0.86 ? rim : light.clone().lerp(iris, Math.min(1, share * 1.3)),
        ),
      ),
      irisMaterial,
    ),
    new Mesh(
      kit.shape('pupil', () => cap(0.34, 1.016, 6)),
      kit.mat('#0f0a0c', { roughness: 0.2 }),
    ),
  );

  // Two highlights that stay put while the eye looks round, so the eye always sparkles.
  const shine = kit.mat('#fffefb', { emissive: '#fffefb', emissiveIntensity: 0.6 });
  const big = new Vector3(0.3 - side * 0.17, 0.38, 0.9).normalize().multiplyScalar(1.03);
  const small = new Vector3(-0.28 - side * 0.17, -0.3, 0.92).normalize().multiplyScalar(1.03);
  ball.add(
    kit.blob(shine, 0.2, 0.2, 0.08, big.x, big.y, big.z),
    kit.blob(shine, 0.09, 0.09, 0.05, small.x, small.y, small.z),
  );

  // The upper lid: a skin-coloured shell over the top of the eye, with a dark lash line.
  const lid = new Group();
  ball.add(lid);
  const lidShell = new Mesh(
    kit.shape('lid', () => new SphereGeometry(1.08, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    kit.mat(spec.skin, { roughness: 0.62 }),
  );
  lid.add(lidShell);
  const lash = new Mesh(
    kit.shape(`lash|${spec.figure}`, () => {
      const ring = new TorusGeometry(1.08, girl ? 0.085 : 0.05, 6, 32, Math.PI);
      ring.rotateX(Math.PI / 2);
      ring.rotateZ(Math.PI);
      return ring;
    }),
    kit.mat('#24161a', { roughness: 0.6 }),
  );
  lid.add(lash);
  if (girl) {
    // Three little lashes flick up and out at the outer corner.
    const lashes = kit.mat('#24161a', { roughness: 0.6 });
    for (const [angle, length] of [
      [0.25, 0.38],
      [0.5, 0.42],
      [0.78, 0.34],
    ] as const) {
      const a = Math.PI / 2 - angle;
      const flick = kit.blob(lashes, 0.05, length * 0.5, 0.05);
      const base = new Vector3(side * Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08);
      flick.position.copy(base).add(new Vector3(side * 0.18, 0.12, 0));
      flick.rotation.z = -side * (0.9 + angle * 0.5);
      lid.add(flick);
    }
  }
  // The lid hangs a little over the top of the eye; a blink swings it right down.
  const open = -0.42;
  const shut = 1.45;
  lid.rotation.x = open;

  // A soft lower lid line.
  const lower = new Mesh(
    kit.shape('lower-lid', () => {
      const ring = new TorusGeometry(1.04, 0.035, 5, 24, Math.PI * 0.7);
      ring.rotateZ(Math.PI + Math.PI * 0.15);
      ring.rotateX(0.6);
      return ring;
    }),
    kit.mat(mixColour(spec.skin, '#8a3b2a', 0.25), { roughness: 0.7 }),
  );
  ball.add(lower);
  return { gaze, lid, open, shut };
}

/** True for a material made by `buildFace` that should not cast a shadow (the blush). */
export const isGlow = (material: unknown) =>
  material instanceof MeshBasicMaterial || (material as MeshStandardMaterial)?.transparent;
