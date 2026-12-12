import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  BODY,
  buildFace,
  crestAt,
  DOCK,
  earGeometry,
  hang,
  HEAD_PIVOT,
  HIPS,
  loft,
  NECK,
  NECK_PIVOT,
  type Ring,
  SADDLE,
} from '../horse/anatomy';
import {
  bend,
  blendTo,
  FORELEG,
  fromBends,
  Ground,
  HIND_LEG,
  HorseLeg,
  type LegAngles,
  PADDLE,
  PAW,
  stride,
  toBends,
  TUCK,
} from '../horse/legs';
import { approach } from '../motion';
import type { Kit } from '../toy-kit';
import { type CreatureParts, type Gesture, GOLD, type Look, mixColour, v } from './parts';

/**
 * How big the hero unicorn is against the race pony it is modelled on: a little horse whose
 * back is about as high as a fairy's waist and whose horn reaches about as high as her hat.
 */
export const UNICORN_SCALE = 0.6;

/** The longest step a hoof takes on the ground; faster than that, strides come quicker. */
const MAX_STEP = 0.85;
/**
 * Lying down, as bone slopes (0 straight down, positive leaning back): each foreleg folded with
 * the forearm along the ground and the cannon tucked back under it, each hind leg with the
 * stifle forward and the cannon lying forward under the belly.
 */
const FOLDED_FORE = [-0.785, 0.95, -1.5, 1.45, 1.5, 1.7];
const FOLDED_HIND = [0.53, -1.2, 1.45, -1.5, -1.5, -1.6];
/** How far the body sinks to lie down, in the pony's units: its belly then touches the seat. */
const LIE_DOWN = 0.74;

interface Leg {
  readonly rig: HorseLeg;
  readonly front: boolean;
  /** -1 for the near side (the hero's +x after it turns to face +z), 1 for the far side. */
  readonly side: number;
  /** Where in the trot this hoof lands: diagonal pairs land together. */
  readonly trot: number;
}

/** The body's cross-section at `z`, between the rings it is lofted through. */
function bodyAt(z: number): Ring {
  const index = Math.max(
    1,
    BODY.findIndex((ring) => ring.z <= z),
  );
  const before = BODY[index - 1];
  const after = BODY[index];
  const share = (z - before.z) / (after.z - before.z);
  const mix = (from: number, to: number) => from + (to - from) * share;
  return {
    y: mix(before.y, after.y),
    z,
    rx: mix(before.rx, after.rx),
    ry: mix(before.ry, after.ry),
  };
}

/**
 * A cloth draped over the back from `from` to `to` (z), hanging `reach` radians down each side
 * of the barrel, `lift` times the body's size so it lies just on the coat.
 */
function blanket(from: number, to: number, reach: number, lift: number): BufferGeometry {
  const rows = 10;
  const columns = 16;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const ring = bodyAt(from + ((to - from) * row) / rows);
    for (let column = 0; column <= columns; column++) {
      const angle = -reach + (2 * reach * column) / columns;
      positions.push(
        Math.sin(angle) * ring.rx * lift,
        ring.y + Math.cos(angle) * ring.ry * lift,
        ring.z,
      );
    }
  }
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Scratch poses for the legs, as slopes and as joint bends. */
const POSE: LegAngles = [];
const BENDS: LegAngles = [];
const placed = new Matrix4();

/**
 * Locks of hair that hang from `from` one length after another, each lying flat with its width
 * along `across`: a mane's lock or a strand of the tail. `directions` are the lengths' rest
 * directions, `sizes` each length's [width, length, thickness].
 */
function addLock(
  group: Group,
  kit: Kit,
  material: Mesh['material'],
  from: Vector3,
  directions: readonly Vector3[],
  sizes: readonly (readonly [number, number, number])[],
  across: Vector3,
) {
  const lock = kit.shape('horse-lock', () => new SphereGeometry(1, 10, 8).translate(0, -1, 0));
  const at = from.clone();
  const x = new Vector3();
  const y = new Vector3();
  const z = new Vector3();
  directions.forEach((direction, index) => {
    const [width, length, thick] = sizes[index];
    y.copy(direction).normalize().negate();
    x.copy(across).addScaledVector(y, -across.dot(y)).normalize();
    z.crossVectors(x, y);
    const mesh = new Mesh(lock, material);
    mesh.matrix.makeBasis(x, y, z);
    mesh.quaternion.setFromRotationMatrix(mesh.matrix);
    mesh.scale.set(width, length * 0.62, thick);
    mesh.position.copy(at);
    group.add(mesh);
    at.addScaledVector(direction, length * 0.8);
  });
}

/**
 * The unicorn: a real little horse with a horn, the race pony's shape (`shared/three/horse`)
 * in the player's colours: the coat in the body colour with a pale muzzle, a flowing mane and
 * tail in three tones of the accent colour, a golden horn and golden hooves, and a saddle
 * blanket in the accent colour where it carries the market basket. It stands, trots, paws the
 * air with a forehoof to wave, rears for a cheer and lies down with its legs folded to ride.
 * Its own space is the pony's, scaled by `UNICORN_SCALE` and turned to face +z.
 */
export function buildUnicorn(kit: Kit, look: Look): CreatureParts {
  const coat = kit.mat(look.body, { roughness: 0.62 });
  const hoof = kit.mat(GOLD, { metalness: 0.45, roughness: 0.3 });
  const hair = [look.accent, look.accentLight, look.accentShade].map((colour) =>
    kit.mat(colour, { roughness: 0.48 }),
  );

  const body = new Group();
  // The horse, turned round to face +z and centred over the origin, front to back.
  const horse = new Group();
  horse.rotation.y = Math.PI;
  horse.scale.setScalar(UNICORN_SCALE);
  horse.position.z = -0.12 * UNICORN_SCALE;
  body.add(horse);
  // It rocks round its hips (to rear) inside the frame.
  const frame = new Group();
  frame.position.copy(HIPS);
  const torso = new Group();
  torso.position.copy(HIPS).negate();
  frame.add(torso);
  horse.add(frame);
  torso.add(
    new Mesh(
      kit.shape('horse-body', () => loft(BODY, 18)),
      coat,
    ),
  );

  const legs: Leg[] = [];
  for (const front of [true, false])
    for (const side of [-1, 1]) {
      const rig = new HorseLeg(
        front ? FORELEG : HIND_LEG,
        side,
        torso,
        { coat, sock: coat, hoof },
        (build) => kit.shape(`horse-leg|${front}|${side}`, build),
      );
      legs.push({ rig, front, side, trot: front === side < 0 ? 0 : 0.5 });
    }

  const neck = new Group();
  neck.position.copy(NECK_PIVOT);
  neck.add(
    kit.bake(`unicorn-neck|${look.key}`, () => {
      const g = new Group();
      g.add(new Mesh(loft(NECK), coat));
      // The roots of the mane: a low ridge along the crest.
      const ridge: Ring[] = Array.from({ length: 19 }, (_, index) => {
        const point = crestAt(index / 18);
        return { y: point.y - 0.012, z: point.z - 0.008, rx: 0.05, ry: 0.045 };
      });
      g.add(new Mesh(loft(ridge, 8), hair[0]));
      // Locks along the crest from the poll to the withers, falling to both sides of the neck
      // and longer toward the withers, like the race pony's flowing mane.
      const locks = 23;
      for (let index = 0; index < locks; index++) {
        const share = index / (locks - 1);
        const side = index % 2 ? 1 : -1;
        const along = crestAt(Math.min(1, share + 0.03)).sub(crestAt(Math.max(0, share - 0.03)));
        const length = 0.16 + share * 0.1;
        addLock(
          g,
          kit,
          hair[index % 3],
          crestAt(share),
          [hang(-0.3, side * 0.85), hang(-0.12, side * 0.35), hang(-0.05, side * 0.12)],
          [
            [0.062, length, 0.024],
            [0.054, length * 0.9, 0.02],
            [0.04, length * 0.75, 0.016],
          ],
          along.normalize(),
        );
      }
      return g;
    }),
  );
  torso.add(neck);

  const head = new Group();
  head.position.copy(HEAD_PIVOT);
  head.add(
    kit.bake(`unicorn-head|${look.key}`, () => {
      const g = new Group();
      buildFace(
        g,
        {
          coat,
          shade: kit.mat(look.bodyPale, { roughness: 0.62 }),
          ink: kit.mat('#26224a', { roughness: 0.3 }),
          iris: null,
          glint: kit.mat('white', { roughness: 0.2 }),
          horn: [
            kit.mat(GOLD, { metalness: 0.45, roughness: 0.3 }),
            kit.mat(mixColour(GOLD, '#b7791f', 0.6), { metalness: 0.4, roughness: 0.35 }),
          ],
        },
        { ball: kit.ball, ear: kit.shape('horse-ear', earGeometry) },
      );
      // The forelock falls between the ears and down the forehead, beside the horn.
      for (const [index, side] of [-1, 0, 1].entries())
        addLock(
          g,
          kit,
          hair[index],
          v(side * 0.05, 0.13, -0.05),
          [hang(0.95, side * 0.35), hang(1.25, side * 0.2)],
          [
            [0.045, 0.1, 0.016],
            [0.035, 0.08, 0.014],
          ],
          v(1, 0, 0),
        );
      return g;
    }),
  );
  neck.add(head);

  // The tail: three strands carried up off the croup and falling in a full sweep.
  const tail = new Group();
  tail.position.copy(DOCK);
  tail.add(
    kit.bake(`unicorn-tail|${look.key}`, () => {
      const g = new Group();
      const lengths = 9;
      const points = [v(0, 0, 0)];
      for (let index = 0; index < lengths; index++)
        points.push(
          points[index].clone().addScaledVector(hang(Math.min(0, -0.8 + index * 0.16), 0), 0.11),
        );
      // Each strand is a smooth tube down the chain, thin at the dock, full, then a soft tip.
      for (const [strand, [x, out, fullness]] of (
        [
          [-0.03, -0.012, 1],
          [0.03, 0.012, 1],
          [0, 0, 0.85],
        ] as const
      ).entries()) {
        const rings: Ring[] = points.map((point, index) => {
          const along = index / lengths;
          const full = Math.sin(Math.min(1, along * 1.25 + 0.12) * Math.PI) * fullness;
          return {
            y: point.y,
            z: point.z + along * 0.02,
            rx: 0.024 + 0.062 * full,
            ry: 0.022 + 0.05 * full,
          };
        });
        const mesh = new Mesh(loft(rings, 10), hair[strand]);
        mesh.position.x = x + out;
        g.add(mesh);
      }
      return g;
    }),
  );
  torso.add(tail);

  // The saddle blanket on the back, draped over the barrel, where a basket is strapped on.
  torso.add(
    kit.bake(`unicorn-blanket|${look.key}`, () => {
      const g = new Group();
      g.add(
        new Mesh(blanket(-0.4, 0.12, 1.05, 1.04), kit.mat(look.accentShade)),
        new Mesh(blanket(-0.43, 0.15, 1.15, 1.03), kit.mat(look.accentLight)),
      );
      return g;
    }),
  );
  const hold = new Group();
  hold.position.copy(SADDLE).add(v(0, 0.02, -0.02));
  hold.scale.setScalar(0.85 / UNICORN_SCALE);
  torso.add(hold);

  // The legs' skins are bound to their bones as built, before anything moves them.
  horse.updateMatrixWorld(true);
  for (const leg of legs) leg.rig.bind();

  const ground = new Ground();
  let last = 0;
  let phase = 0;
  let walk = 0;
  let rear = 0;
  let pitch = 0;
  let lying = 0;
  const motion = {
    pose(gesture: Gesture, t: number, calm: boolean, lively: number, riding: boolean) {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      const { reach, wave, cheer, shrug } = gesture;
      // A trot while it travels, standing square otherwise.
      const run = riding ? 0 : gesture.speed / UNICORN_SCALE;
      walk = approach(walk, run > 0.15 ? 1 : 0, 6, dt);
      const duty = 0.5;
      const rate = Math.max(Math.min(2.6, 1.3 + run * 0.2), (run * duty) / MAX_STEP);
      phase = (phase + dt * rate) % 1;
      const step = (walk * run * duty) / rate;
      const size = walk * Math.min(1, 0.25 + step / 0.45) * 0.8;
      // A cheer is a rear: up on the hind legs with the forelegs tucked and paddling.
      rear = approach(rear, riding ? 0 : cheer, 6, dt);
      lying = riding ? 1 : 0;
      pitch = approach(pitch, 0.62 * rear, 8, dt);
      frame.rotation.x = pitch;
      const breathe = calm ? 0 : Math.sin(t * 1.6) * 0.004;
      frame.position.y = HIPS.y + 0.05 * rear - LIE_DOWN * lying + breathe;
      frame.updateMatrix();
      torso.updateMatrix();
      ground.set(placed.multiplyMatrices(frame.matrix, torso.matrix));
      const move = { duty, step, size, effort: 0.2 * walk, floor: 0 };
      const beat = calm ? 0.8 : 0.8 + 0.2 * Math.sin(t * 9);
      for (const leg of legs) {
        stride(leg.rig, (phase - leg.trot + 2) % 1, move, ground, POSE);
        toBends(POSE, BENDS);
        if (lying) {
          leg.rig.apply(leg.front ? FOLDED_FORE : FOLDED_HIND);
          continue;
        }
        if (leg.front) {
          // The near forehoof waves; the far one reaches for whatever is in front.
          bend(BENDS, PAW, leg.side < 0 ? wave * beat : reach * 0.55);
          if (rear) {
            blendTo(BENDS, TUCK, rear);
            bend(BENDS, PADDLE, rear * (calm ? 0 : Math.sin(t * 9 + (leg.side < 0 ? 0 : 1.6))));
          }
        }
        leg.rig.apply(fromBends(BENDS, POSE));
      }
      // The neck lowers to reach or sigh, lifts proudly to wave or cheer, and nods as it goes.
      const nodding = calm ? 0 : Math.sin(t * (1.3 + 3 * lively)) * (0.04 + 0.08 * lively);
      const toss = riding && cheer && !calm ? Math.max(0, Math.sin(t * 6)) * 0.35 * cheer : 0;
      neck.rotation.x = approach(
        neck.rotation.x,
        -0.4 * reach - 0.15 * shrug + 0.12 * wave - 0.3 * rear - 0.1 * walk + toss * 0.4,
        10,
        dt,
      );
      head.rotation.x = 0.1 * reach + nodding + 0.2 * rear + toss;
      // Lying down, the tail lies out behind on the saddle; rearing, it sweeps the ground.
      tail.rotation.x = -0.8 * lying + 0.5 * rear;
    },
    sit() {
      // Lying on the saddle: the seat is where the belly rests, at the feet's height.
      return 0;
    },
  };

  return {
    body,
    head,
    arms: [],
    legs: [],
    wings: [],
    tail,
    // In head space, which faces −z: the hat sits on the poll behind the horn, between the ears.
    hat: { at: v(0, 0.12, 0.03), scale: 1.35, tip: -0.35, turn: Math.PI },
    clip: v(0.1, 0.11, 0.02),
    clipTurn: [0.2, Math.PI - 0.5, 0.3],
    flies: false,
    hold,
    cloudLength: 1.9,
    motion,
  };
}
