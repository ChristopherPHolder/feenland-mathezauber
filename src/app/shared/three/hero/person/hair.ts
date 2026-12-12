import type { AvatarHair, AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import { BufferGeometry, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kit } from '../../toy-kit';
import { type Cover, HEAD, onHead, scalp, strand, taper, tuckUnder } from './shapes';

/** How the hair sits, so a hat can sit on top of it. */
export interface HairFit {
  /** How high above the head's centre the hair reaches. */
  readonly top: number;
  /** How much bigger than the bare head a hat has to be to sit over it. */
  readonly grow: number;
}

/** A little random walk that is the same every time for the same seed. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Out from the head near it, out from the body's axis lower down: locks lie flat on both. */
function outward(point: Vector3): Vector3 {
  if (point.y > -0.12) return point.clone().normalize();
  const flat = new Vector3(point.x, 0, point.z);
  return flat.lengthSq() < 1e-6 ? new Vector3(0, 0, -1) : flat.normalize();
}

/** A point at `angle` round the head (0 straight ahead, π behind) and height `y`, `out` off. */
function around(angle: number, y: number, out: number): Vector3 {
  const share = Math.max(0, 1 - (y / HEAD.ry) ** 2);
  const r = Math.sqrt(share);
  return new Vector3(
    Math.sin(angle) * (HEAD.rx * r + out),
    y,
    Math.cos(angle) * (HEAD.rz * r + out),
  );
}

type Lock = { points: Vector3[]; width: number; thick?: number; tip?: number };

function lockGeometry({ points, width, thick = 0.012, tip = 0.12 }: Lock) {
  return strand(points, taper(width, tip, 0.4), taper(thick, 0.4, 0.5), outward, 16, 7);
}

/** Bangs falling from the crown over the forehead: `count` locks, swept by `sweep` (−1 to 1). */
function bangs(count: number, length: number, sweep: number, spread = 0.9): Lock[] {
  const locks: Lock[] = [];
  for (let index = 0; index < count; index++) {
    const share = count === 1 ? 0 : index / (count - 1) - 0.5;
    const angle = share * spread + sweep * 0.25;
    const root = onHead(Math.sin(angle * 0.6) * 0.04, HEAD.ry * 0.92, -0.02, 0.012);
    const mid = around(angle * 0.9 + sweep * 0.12, 0.15, 0.024);
    const end = around(angle + sweep * 0.3, 0.15 - length, 0.02);
    locks.push({ points: [root, mid, end], width: 0.04, thick: 0.014, tip: 0.2 });
  }
  return locks;
}

/** Locks hanging from the scalp round the back and sides, down to `bottom`. */
function curtain(
  count: number,
  from: number,
  to: number,
  bottom: number,
  flare: number,
  random: () => number,
  width = 0.055,
): Lock[] {
  const locks: Lock[] = [];
  for (let index = 0; index < count; index++) {
    const angle = from + ((to - from) * index) / Math.max(1, count - 1);
    const jitter = (random() - 0.5) * 0.08;
    const back = Math.abs(angle) > Math.PI * 0.6;
    // Over the shoulders at the sides, down the back behind.
    const shoulder = back ? 0.03 : 0.07;
    const points = [
      around(angle, HEAD.ry * 0.55, 0.012),
      around(angle, -0.02, 0.026 + flare * 0.3),
      around(angle + jitter, -0.16, 0.03 + flare * 0.6),
      around(angle + jitter, -0.3, 0.02 + flare + shoulder * 0.5),
    ];
    if (bottom < -0.3) {
      // Long hair: on down the back, a little wave at the ends.
      const last = points[3]!;
      const outward = new Vector3(last.x, 0, last.z).normalize();
      for (const [y, push] of [
        [bottom * 0.75, 0.01],
        [bottom, 0.025 + random() * 0.015],
      ] as const)
        points.push(
          new Vector3(
            last.x + outward.x * push + Math.sin(angle * 3 + y * 9) * 0.008,
            y,
            last.z + outward.z * push,
          ),
        );
    } else {
      points.length = 2;
      points.push(
        around(angle + jitter, bottom * 0.6, 0.03 + flare),
        around(angle, bottom, 0.02 + flare * 0.6),
      );
    }
    locks.push({ points, width: width * (0.85 + random() * 0.3), thick: 0.016, tip: 0.3 });
  }
  return locks;
}

/** Small round curls packed over a band of the head. */
function curls(
  random: () => number,
  count: number,
  size: number,
  lowest: number,
  out: number,
): { at: Vector3; r: number }[] {
  const spots: { at: Vector3; r: number }[] = [];
  for (let index = 0; index < count; index++) {
    // An even spread over the sphere (golden angle), skipping the face.
    const y = 1 - ((index + 0.5) / count) * (1 - lowest);
    const angle = index * 2.39996;
    const front = Math.cos(angle);
    if (front > 0.25 && y < 0.55) continue;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const at = new Vector3(
      Math.sin(angle) * ring * (HEAD.rx + out),
      y * (HEAD.ry + out),
      Math.cos(angle) * ring * (HEAD.rz + out),
    );
    spots.push({ at, r: size * (0.8 + random() * 0.45) });
  }
  return spots;
}

interface Style {
  /** The scalp shell: lift off the skin, hairline at the front, nape, sides. */
  readonly cap: readonly [number, number, number, number];
  readonly fit: HairFit;
  build(
    kit: Kit,
    add: (geometry: BufferGeometry, shade?: number) => void,
    random: () => number,
  ): void;
}

const STYLES: Readonly<Record<AvatarHair, Style>> = {
  long: {
    cap: [0.014, 0.42, -0.7, -0.3],
    fit: { top: HEAD.ry + 0.03, grow: 0.03 },
    build(kit, add, random) {
      for (const lock of bangs(6, 0.13, 0.7)) add(lockGeometry(lock));
      for (const lock of curtain(16, Math.PI * 0.32, Math.PI * 1.68, -0.62, 0.02, random))
        add(lockGeometry(lock), random() * 0.12);
    },
  },
  ponytail: {
    cap: [0.01, 0.46, -0.55, -0.12],
    fit: { top: HEAD.ry + 0.02, grow: 0.02 },
    build(kit, add, random) {
      for (const lock of bangs(4, 0.1, -0.6, 0.7)) add(lockGeometry(lock));
      // Swept back to a tie high at the back, then a big swinging tail.
      for (let index = 0; index < 8; index++) {
        const angle = Math.PI * (0.35 + index * 0.18);
        add(
          lockGeometry({
            points: [
              around(angle, 0.05, 0.012),
              around((angle + Math.PI) / 2, 0.11, 0.02),
              new Vector3(0, 0.12, -HEAD.rz - 0.02),
            ],
            width: 0.04,
            thick: 0.01,
            tip: 0.6,
          }),
          0.08,
        );
      }
      for (let index = 0; index < 5; index++) {
        const x = (index - 2) * 0.012;
        add(
          lockGeometry({
            points: [
              new Vector3(x, 0.13, -HEAD.rz - 0.03),
              new Vector3(x * 1.5, 0.12, -HEAD.rz - 0.12),
              new Vector3(x * 2, -0.04, -HEAD.rz - 0.16 - random() * 0.02),
              new Vector3(x * 2.5, -0.26, -HEAD.rz - 0.1),
              new Vector3(x * 2, -0.38, -HEAD.rz - 0.06),
            ],
            width: 0.05,
            thick: 0.03,
            tip: 0.1,
          }),
          random() * 0.12,
        );
      }
      add(tie(new Vector3(0, 0.13, -HEAD.rz - 0.03), Math.PI / 2 - 0.3), -1);
    },
  },
  pigtails: {
    cap: [0.012, 0.46, -0.55, -0.1],
    fit: { top: HEAD.ry + 0.02, grow: 0.02 },
    build(kit, add, random) {
      for (const lock of bangs(5, 0.11, 0, 0.8)) add(lockGeometry(lock));
      for (const side of [-1, 1]) {
        const at = new Vector3(side * (HEAD.rx + 0.025), 0.02, -0.06);
        // Hair swept to the tie from the front and back of the head.
        for (const angle of [0.9, 1.4, 1.9, 2.4]) {
          add(
            lockGeometry({
              points: [
                around(side * angle, 0.12, 0.014),
                around((side * (angle + 1.57)) / 2, 0.06, 0.022),
                at,
              ],
              width: 0.045,
              thick: 0.012,
              tip: 0.7,
            }),
            0.08,
          );
        }
        // A full bunch that swings out and falls to the shoulder.
        for (let index = 0; index < 7; index++) {
          const z = (index - 3) * 0.011;
          const fan = (index - 3) * 0.006;
          add(
            lockGeometry({
              points: [
                at.clone().add(new Vector3(0, 0.004, z * 0.6)),
                at.clone().add(new Vector3(side * 0.06, -0.01, z * 1.3)),
                at.clone().add(new Vector3(side * (0.1 + fan), -0.11, z * 2)),
                at.clone().add(new Vector3(side * (0.095 + fan), -0.24 - random() * 0.03, z * 2.2)),
              ],
              width: 0.04,
              thick: 0.024,
              tip: 0.12,
            }),
            index % 2 ? 0.1 : 0,
          );
        }
        add(tie(at, Math.PI / 2, side), -1);
      }
    },
  },
  buns: {
    cap: [0.01, 0.46, -0.5, -0.1],
    fit: { top: HEAD.ry + 0.1, grow: 0.06 },
    build(kit, add) {
      for (const lock of bangs(5, 0.1, 0.3, 0.8)) add(lockGeometry(lock));
      for (const side of [-1, 1]) {
        const at = new Vector3(side * 0.12, 0.17, -0.05);
        // A bun wound round itself: a ball with a spiral of hair on it.
        add(
          kit
            .shape('bun', () => {
              const ball = kit.ball.clone();
              ball.scale(0.075, 0.07, 0.075);
              return ball;
            })
            .clone()
            .translate(at.x, at.y, at.z),
        );
        for (let turn = 0; turn < 3; turn++) {
          const ring = new TorusGeometry(0.06 - turn * 0.016, 0.012, 6, 20);
          ring.rotateX(Math.PI / 2 - 0.4);
          ring.rotateZ(side * -0.5);
          ring.translate(at.x + side * turn * 0.006, at.y + 0.02 + turn * 0.014, at.z);
          add(ring, 0.1);
        }
      }
    },
  },
  braid: {
    cap: [0.012, 0.44, -0.6, -0.15],
    fit: { top: HEAD.ry + 0.02, grow: 0.02 },
    build(kit, add, random) {
      for (const lock of bangs(5, 0.12, 0.5, 0.75)) add(lockGeometry(lock));
      // Gathered at the nape into one long braid down the back.
      for (let index = 0; index < 7; index++) {
        const angle = Math.PI * (0.45 + index * 0.18);
        add(
          lockGeometry({
            points: [
              around(angle, 0.06, 0.012),
              around((angle + Math.PI) / 2, -0.08, 0.02),
              new Vector3(0, -0.15, -HEAD.rz - 0.03),
            ],
            width: 0.045,
            thick: 0.01,
            tip: 0.6,
          }),
          0.08,
        );
      }
      const knots = 8;
      for (let index = 0; index < knots; index++) {
        const y = -0.16 - index * 0.055;
        const z = -HEAD.rz - 0.04 + index * 0.012;
        const size = 0.042 - index * 0.002;
        for (const side of [-1, 1]) {
          const knot = kit.ball.clone();
          knot.scale(size, size * 0.85, size * 0.8);
          knot.rotateZ(side * 0.55);
          knot.translate(side * size * 0.45 * ((index % 2) * 2 - 1) * -1, y, z);
          add(knot, side > 0 ? 0.08 : 0);
        }
      }
      const end = -0.16 - knots * 0.055;
      add(tie(new Vector3(0, end + 0.02, -HEAD.rz + knots * 0.012 - 0.04), Math.PI / 2), -1);
      add(
        lockGeometry({
          points: [
            new Vector3(0, end + 0.01, -HEAD.rz + 0.06),
            new Vector3(0.005, end - 0.04, -HEAD.rz + 0.065),
            new Vector3(0.01 * (random() - 0.5), end - 0.08, -HEAD.rz + 0.07),
          ],
          width: 0.035,
          thick: 0.025,
          tip: 0.2,
        }),
      );
    },
  },
  bob: {
    cap: [0.016, 0.38, -0.62, -0.55],
    fit: { top: HEAD.ry + 0.03, grow: 0.035 },
    build(kit, add, random) {
      // A straight fringe.
      for (let index = 0; index < 9; index++) {
        const angle = (index / 8 - 0.5) * 1.3;
        add(
          lockGeometry({
            points: [
              around(angle * 0.5, HEAD.ry * 0.9, 0.012),
              around(angle * 0.9, 0.12, 0.024),
              around(angle, 0.07, 0.022),
            ],
            width: 0.032,
            thick: 0.012,
            tip: 0.8,
          }),
        );
      }
      // Round and full down to the chin, the ends curling in.
      for (let index = 0; index < 18; index++) {
        const angle = Math.PI * 0.3 + (index / 17) * Math.PI * 1.4;
        add(
          lockGeometry({
            points: [
              around(angle, HEAD.ry * 0.5, 0.014),
              around(angle, -0.04, 0.034),
              around(angle, -0.13, 0.038),
              around(angle, -0.17, 0.012),
            ],
            width: 0.06,
            thick: 0.018,
            tip: 0.7,
          }),
          random() * 0.1,
        );
      }
    },
  },
  curly: {
    cap: [0.016, 0.4, -0.6, -0.25],
    fit: { top: HEAD.ry + 0.06, grow: 0.06 },
    build(kit, add, random) {
      for (const { at, r } of curls(random, 230, 0.029, -0.55, 0.026)) {
        const curl = kit.ball.clone();
        curl.scale(r, r * 0.9, r);
        curl.translate(at.x, at.y, at.z);
        add(curl, random() * 0.16);
      }
      // A few ringlets falling round the face and neck.
      for (let index = 0; index < 10; index++) {
        const angle = Math.PI * 0.35 + (index / 9) * Math.PI * 1.3;
        for (let step = 0; step < 4; step++) {
          const at = around(angle, -0.06 - step * 0.05, 0.035);
          const curl = kit.ball.clone();
          const r = 0.03 - step * 0.003;
          curl.scale(r, r, r);
          curl.translate(at.x + Math.sin(step * 2) * 0.008, at.y, at.z);
          add(curl, random() * 0.16);
        }
      }
    },
  },
  afro: {
    cap: [0.02, 0.42, -0.45, -0.15],
    fit: { top: HEAD.ry + 0.13, grow: 0.12 },
    build(kit, add, random) {
      // A big soft cloud of hair, bumpy all over.
      for (const { at, r } of curls(random, 300, 0.05, -0.38, 0.075)) {
        const puff = kit.ball.clone();
        puff.scale(r, r, r);
        puff.translate(at.x * 1.05, at.y * 1.02 + 0.02, at.z * 1.02 - 0.01);
        add(puff, random() * 0.12);
      }
    },
  },
  short: {
    cap: [0.02, 0.5, -0.45, -0.05],
    fit: { top: HEAD.ry + 0.04, grow: 0.03 },
    build(kit, add) {
      // A soft swoosh: broad locks from the crown brushed forward and over to one side.
      for (let index = 0; index < 9; index++) {
        const share = index / 8 - 0.5;
        const root = onHead(
          share * 0.16 - 0.02,
          HEAD.ry * 0.95,
          -0.06 - Math.abs(share) * 0.06,
          0.018,
        );
        const top = onHead(share * 0.2 + 0.02, HEAD.ry * 0.88, 0.1, 0.04);
        const end = onHead(share * 0.24 + 0.07, HEAD.ry * 0.5, 0.2, 0.016);
        add(
          lockGeometry({ points: [root, top, end], width: 0.05, thick: 0.02, tip: 0.25 }),
          index % 3 ? 0 : 0.1,
        );
      }
      // The back and sides brushed down neatly.
      for (let index = 0; index < 12; index++) {
        const angle = Math.PI * 0.42 + (index / 11) * Math.PI * 1.16;
        add(
          lockGeometry({
            points: [
              around(angle, HEAD.ry * 0.82, 0.02),
              around(angle, HEAD.ry * 0.3, 0.03),
              around(angle, -0.05, 0.018),
            ],
            width: 0.06,
            thick: 0.014,
            tip: 0.5,
          }),
          index % 2 ? 0.1 : 0,
        );
      }
    },
  },
  spiky: {
    cap: [0.012, 0.5, -0.45, -0.05],
    fit: { top: HEAD.ry + 0.08, grow: 0.06 },
    build(kit, add, random) {
      for (let index = 0; index < 16; index++) {
        const angle = index * 2.39996;
        const y = 0.98 - (index / 16) * 0.55;
        const ring = Math.sqrt(1 - y * y);
        const root = onHead(
          Math.sin(angle) * HEAD.rx * ring,
          y * HEAD.ry,
          Math.cos(angle) * HEAD.rz * ring,
          0.01,
        );
        const out = root.clone().normalize();
        const up = out
          .clone()
          .add(new Vector3(0, 0.7, -0.25))
          .normalize();
        const length = 0.09 + random() * 0.04;
        add(
          lockGeometry({
            points: [
              root,
              root.clone().addScaledVector(up, length * 0.5),
              root
                .clone()
                .addScaledVector(up, length)
                .add(new Vector3(0, 0, -0.02)),
            ],
            width: 0.035,
            thick: 0.026,
            tip: 0.02,
          }),
          random() * 0.12,
        );
      }
      for (const lock of bangs(3, 0.05, 0.6, 0.5)) add(lockGeometry({ ...lock, width: 0.035 }));
    },
  },
};

/** A hair tie: a little ring round where the hair gathers; `turn` lays it round the hair. */
function tie(at: Vector3, turn: number, side = 1): BufferGeometry {
  const ring = new TorusGeometry(0.022, 0.009, 8, 16);
  ring.rotateY(turn * side);
  ring.translate(at.x, at.y, at.z);
  return ring;
}

/** Every geometry of one shade, as one geometry (no uvs, so any shapes merge). */
function merged(parts: BufferGeometry[]): BufferGeometry {
  for (const part of parts) {
    part.deleteAttribute('uv');
    if (!part.getAttribute('normal')) part.computeVertexNormals();
  }
  const geometry = mergeGeometries(parts) ?? new BufferGeometry();
  for (const part of parts) part.dispose();
  return geometry;
}

/** The shades hair is drawn in: its colour, a lighter take for strands, and the hair ties. */
const SHADES = ['base', 'light', 'tie'] as const;

/**
 * The hair in its style and colour, in head space. Some locks are a lighter shade so the hair
 * reads as strands, and hair ties are in the top's colour. Each shade is one merged shape, built
 * once per style and shared through the kit. Returns how the hair fits a hat.
 */
export function buildHair(kit: Kit, spec: AvatarSpec, head: Group, cover: Cover | null): HairFit {
  const style = STYLES[spec.hair] ?? STYLES.short;
  const base = spec.hairColour;
  const [lift, brow, nape, sides] = style.cap;
  head.add(
    new Mesh(
      kit.shape(`scalp|${spec.hair}`, () => scalp(Math.min(lift, 0.014), brow, nape, sides)),
      kit.mat(mixColour(base, '#000000', 0.1), { roughness: 0.6 }),
    ),
  );
  const built = new Map<(typeof SHADES)[number], BufferGeometry>();
  const build = () => {
    if (built.size) return built;
    const buckets = new Map<(typeof SHADES)[number], BufferGeometry[]>(SHADES.map((s) => [s, []]));
    const random = seeded(spec.hair.length * 977 + 13);
    style.build(
      kit,
      (geometry, shade = 0) =>
        buckets.get(shade < 0 ? 'tie' : shade > 0.06 ? 'light' : 'base')!.push(geometry),
      random,
    );
    for (const [shade, parts] of buckets)
      if (parts.length) {
        const geometry = merged(parts);
        if (cover) tuckUnder(geometry, cover);
        built.set(shade, geometry);
      }
    return built;
  };
  const curly = spec.hair === 'curly' || spec.hair === 'afro';
  const sheen = curly ? { roughness: 0.75 } : { roughness: 0.4, metalness: 0.04 };
  const materials = {
    base: kit.mat(base, sheen),
    light: kit.mat(mixColour(base, '#fffefb', curly ? 0.07 : 0.12), sheen),
    tie: kit.mat(spec.topColour, { roughness: 0.5 }),
  };
  for (const shade of SHADES) {
    const geometry = kit.shape(
      `hair|${spec.hair}|${shade}|${cover?.join(',') ?? ''}`,
      () => build().get(shade) ?? new BufferGeometry(),
    );
    head.add(new Mesh(geometry, materials[shade]));
  }
  return style.fit;
}
