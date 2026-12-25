import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Xyz } from '../../shared/archipelago/parts';
import { Kit } from '../../shared/three/toy-kit';
import type { SpriteId } from './duel';
import { DUEL_PLACES } from './duel-places';

/** Something in a place that moves: the sails, a lantern, the snow. */
type Mover = (t: number) => void;
type Build = (parts: SoftParts) => void;

/** A steady scatter: the same number for the same index, so a place never jumps about. */
const scatter = (index: number, salt = 0) => {
  const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * The world round the two fighters: the sprite's own home, with its ground, its sky and one or
 * two things that never stand still. Everything that keeps its place is baked into one mesh, and
 * what glows into a second one, so a whole place costs a handful of draws.
 */
export class DuelScenery {
  readonly root = new Group();
  private readonly kit = new Kit();
  private readonly glow = new MeshBasicMaterial({ vertexColors: true });
  private readonly dome: Mesh;
  private readonly movers: Mover[] = [];

  constructor(readonly id: SpriteId) {
    const place = DUEL_PLACES[id];
    this.dome = sky(place.sky);
    this.root.add(this.dome);
    this.still('floor', (p) => {
      p.patch(place.ground, [0, 0, 0], 40);
      // The fighting floor lies a little uneven, like trodden earth.
      p.patch(place.floor, [0, 0.006, 0.1], 2.75, 1.15);
      p.patch(place.floor, [-1.6, 0.006, 0.3], 1.3, 0.95);
      p.patch(place.floor, [1.7, 0.006, 0.05], 1.35, 0.95);
      p.patch(place.ring, [-1.25, 0.012, 0.15], 0.66);
      p.patch(place.ring, [1.3, 0.012, 0], 0.66);
    });
    this[id]();
  }

  /** The sky turns darker for the storm. */
  storm(on: boolean) {
    (this.dome.material as MeshBasicMaterial).color.set(on ? '#8f8aa8' : '#ffffff');
  }

  /** Moves what moves; under calm motion a place holds its first pose. */
  update(t: number, calm: boolean) {
    if (calm) t = 0;
    for (const move of this.movers) move(t);
  }

  dispose() {
    this.kit.dispose();
    this.glow.dispose();
    this.dome.geometry.dispose();
    (this.dome.material as MeshBasicMaterial).dispose();
  }

  private baked(key: string, build: Build) {
    return this.kit.bake(key, () => {
      const parts = new SoftParts(this.kit);
      build(parts);
      return parts.group;
    });
  }

  private still(key: string, build: Build) {
    const mesh = this.baked(key, build);
    mesh.receiveShadow = true;
    mesh.castShadow = key !== 'floor';
    this.root.add(mesh);
    return mesh;
  }

  /** Parts that shine by themselves: lava, lanterns, stars. */
  private shine(key: string, build: Build) {
    const mesh = this.baked(key, build);
    mesh.material = this.glow;
    this.root.add(mesh);
    return mesh;
  }

  /** A part that moves on its own round `at`. */
  private live(key: string, at: Xyz, build: Build, move: (part: Mesh, t: number) => void) {
    const mesh = this.still(key, build);
    mesh.position.set(...at);
    // They hang in the air or stand far back: their shadows would cost more than they show.
    mesh.castShadow = false;
    this.movers.push((t) => move(mesh, t));
    return mesh;
  }

  /** Many small things in the air (snow, petals, fireflies): one draw for all of them. */
  private swarm(
    color: string,
    size: number,
    count: number,
    place: (index: number, t: number) => Xyz,
  ) {
    const many = new InstancedMesh(
      this.kit.shape('duel-fleck', () => new SphereGeometry(1, 6, 5)),
      new MeshBasicMaterial({ color }),
      count,
    );
    many.frustumCulled = false;
    const matrix = new Matrix4();
    this.movers.push((t) => {
      for (let index = 0; index < count; index++) {
        const [x, y, z] = place(index, t);
        matrix.makeScale(size, size, size).setPosition(x, y, z);
        many.setMatrixAt(index, matrix);
      }
      many.instanceMatrix.needsUpdate = true;
    });
    this.root.add(many);
  }

  /** Clouds that drift slowly from side to side. */
  private clouds(color: string, shade: string, spots: readonly Xyz[]) {
    spots.forEach((at, index) =>
      this.live(
        `cloud-${index % 2}`,
        at,
        (p) => {
          p.ball(shade, [0, -0.12, 0], [1.7, 0.36, 0.5]);
          p.ball(color, [-0.8, 0.06, 0.1], [0.72, 0.46, 0.5]);
          p.ball(color, [0.05, 0.26, 0.1], [0.92, 0.66, 0.55]);
          p.ball(color, [0.9, 0.04, 0.1], [0.66, 0.42, 0.48]);
        },
        (cloud, t) => (cloud.position.x = at[0] + Math.sin(t * 0.12 + index * 2) * 0.9),
      ),
    );
  }

  /** Pebble's quarry: steps of sandstone, a wagon full of rocks and a crane swinging a block. */
  private pebble() {
    const rock = ['#d8a96c', '#c99559', '#e5bd84', '#b98450'];
    this.clouds('#ffffff', '#dcebf6', [
      [-5.5, 5.4, -13],
      [4.8, 6.6, -14],
    ]);
    this.still('quarry', (p) => {
      // Three steps of rock, each one further back and higher.
      for (let step = 0; step < 3; step++)
        for (let index = 0; index < 11; index++) {
          const wide = 1.5 + scatter(index, step) * 0.7;
          const tall = 1.1 + step * 1.5 + scatter(index, step + 9) * 0.55;
          // The middle stays low: the sky shows there, between two shoulders of rock.
          const dip = Math.max(0, 1 - Math.abs(index - 5.2) / 2.6) * step * 1.1;
          p.block(
            rock[(index + step) % 4],
            [-7.6 + index * 1.5, (tall - dip) / 2, -4.6 - step * 1.7],
            [wide, tall - dip, 1.8],
            [0, (scatter(index, step + 3) - 0.5) * 0.24, 0],
            0.16,
          );
        }
      for (let index = 0; index < 9; index++)
        p.ball(
          '#7fae58',
          [-6.6 + index * 1.7, 1.25 + scatter(index, 5) * 0.4, -4.1],
          [0.42, 0.14, 0.3],
        );
      // The wagon on its rails.
      p.rod('#7c6a5c', [-5.2, 0.05, -2.02], [-1.9, 0.05, -2.02], 0.035);
      p.rod('#7c6a5c', [-5.2, 0.05, -2.5], [-1.9, 0.05, -2.5], 0.035);
      for (let index = 0; index < 7; index++)
        p.box('#8a5f3c', [-5 + index * 0.5, 0.03, -2.26], [0.12, 0.05, 0.75]);
      p.block('#a0693c', [-3.1, 0.52, -2.26], [1.05, 0.5, 0.62], undefined, 0.06);
      p.block('#6d4527', [-3.1, 0.78, -2.26], [1.15, 0.08, 0.72], undefined, 0.03);
      for (const x of [-3.42, -2.78])
        p.can('#4c4452', [x, 0.2, -1.94], 0.17, 0.08, [Math.PI / 2, 0, 0]);
      for (const [x, y, r] of [
        [-3.36, 0.9, 0.22],
        [-3.02, 0.98, 0.26],
        [-2.76, 0.88, 0.18],
      ])
        p.gem('#a7a3ad', [x, y, -2.26], r, [0.4, 0.5, 0.2]);
      // The crane.
      p.rod('#8a5f3c', [2.9, 0, -3], [2.9, 3.3, -3], 0.12);
      p.rod('#a0693c', [3.7, 2.96, -3], [1.05, 3.24, -3], 0.09);
      p.rod('#8a5f3c', [2.9, 2.2, -3], [2.1, 3.1, -3], 0.06);
      p.block('#6d4527', [2.9, 0.16, -3], [1.1, 0.3, 0.9]);
      // Loose rocks round the floor.
      for (const [x, z, r] of [
        [-3.6, 0.6, 0.3],
        [-3.1, 1.2, 0.18],
        [3.4, 0.5, 0.34],
        [3.9, 1.1, 0.24],
        [2.9, 1.5, 0.15],
        [-4.3, 1.5, 0.26],
        [4.4, -1.5, 0.5],
      ])
        p.block(
          rock[Math.round(r * 10) % 4],
          [x, r * 0.5, z],
          [r * 1.7, r * 1.2, r * 1.4],
          [0.1, x, 0.1],
          0.1,
        );
    });
    this.live(
      'load',
      [1.25, 3.2, -3],
      (p) => {
        p.rod('#5c4a3c', [0, 0, 0], [0, -0.85, 0], 0.025);
        p.block('#e5bd84', [0, -1.15, 0], [0.72, 0.6, 0.6], undefined, 0.08);
        p.box('#6d4527', [0, -1.15, 0], [0.1, 0.63, 0.63]);
      },
      (load, t) => (load.rotation.z = Math.sin(t * 1.1) * 0.13),
    );
  }

  /** Puddle's pond: open water with lilies, reeds, a jetty and a willow. */
  private puddle() {
    this.still('pond', (p) => {
      p.patch('#5bb6de', [0.4, 0.014, -6.2], 9, 4.2);
      p.patch('#86d3ec', [0.8, 0.02, -6.2], 7.6, 3.4);
      p.patch('#a9e4f3', [2, 0.026, -5.4], 2.6, 0.7);
      p.patch('#a9e4f3', [-2.6, 0.026, -7], 2.8, 0.6);
      // Hills on the far side.
      for (const [x, z, r, h, color] of [
        [-7, -12, 4, 2.6, '#7cc6a0'],
        [-1.5, -13.5, 4.6, 2.1, '#94d4a8'],
        [5.5, -12.5, 4.4, 3, '#7cc6a0'],
      ] as const)
        p.ball(color, [x, 0, z], [r, h, 1.6]);
      // Reeds with brown heads on both sides.
      for (let index = 0; index < 18; index++) {
        const side = index % 2 ? 1 : -1;
        const x = side * (2.7 + scatter(index) * 1.9);
        const z = -2.2 - scatter(index, 2) * 0.9;
        const tall = 1 + scatter(index, 4) * 0.9;
        const lean = (scatter(index, 6) - 0.5) * 0.3;
        p.rod('#4f9a56', [x, 0, z], [x + lean, tall, z], 0.03);
        p.ball('#8a5a34', [x + lean, tall, z], [0.07, 0.2, 0.07]);
        p.ball(
          '#69b765',
          [x + lean * 0.4 + 0.1, tall * 0.4, z],
          [0.05, tall * 0.42, 0.03],
          [0, 0, -0.25],
        );
      }
      // A jetty runs out over the water.
      for (let index = 0; index < 7; index++)
        p.block('#b98555', [-0.1 + index * 0.03, 0.2, -2.6 - index * 0.42], [1.15, 0.09, 0.36]);
      for (const z of [-3, -5])
        for (const x of [-0.72, 0.62]) p.rod('#8a5f3c', [x, 0, z], [x, 0.62, z], 0.07);
      // Stones and flowers in front.
      for (const [x, z, r] of [
        [-3.5, 0.9, 0.28],
        [3.6, 0.8, 0.3],
        [4.2, 1.4, 0.2],
        [-4.1, 1.5, 0.2],
      ])
        p.ball('#a9b4b8', [x, r * 0.35, z], [r * 1.3, r * 0.7, r]);
    });
    this.live(
      'willow',
      [-4.6, 0, -3.4],
      (p) => {
        p.rod('#8a6a48', [0, 0, 0], [0.25, 2.7, 0], 0.26, 0.16);
        p.ball('#8fcf62', [0.3, 3.2, 0], [1.5, 0.75, 1]);
        for (let index = 0; index < 13; index++) {
          const angle = (index / 13) * Math.PI * 2;
          const x = 0.3 + Math.cos(angle) * 1.3;
          const z = Math.sin(angle) * 0.85;
          const long = 0.8 + scatter(index, 7) * 0.6;
          p.ball(index % 2 ? '#7cc255' : '#a2da70', [x, 3.05 - long, z], [0.15, long, 0.13]);
        }
      },
      (willow, t) => (willow.rotation.z = Math.sin(t * 0.7) * 0.02),
    );
    const lilies: readonly Xyz[] = [
      [2.3, 0.06, -3.1],
      [3.6, 0.06, -4.4],
      [1.5, 0.06, -4.9],
      [-1.9, 0.06, -4.2],
      [-3, 0.06, -5.6],
      [4.9, 0.06, -6],
      [0.9, 0.06, -7.2],
    ];
    lilies.forEach((at, index) =>
      this.live(
        index % 2 ? 'lily' : 'lotus',
        at,
        (p) => {
          p.can('#3f9a5c', [0, 0, 0], 0.55, 0.05);
          p.can('#5bb86c', [0.02, 0.03, 0.02], 0.44, 0.03);
          if (index % 2) return;
          for (let leaf = 0; leaf < 6; leaf++) {
            const angle = (leaf / 6) * Math.PI * 2;
            p.ball(
              leaf % 2 ? '#ff9fc4' : '#ffc4dc',
              [Math.cos(angle) * 0.14, 0.18, Math.sin(angle) * 0.14],
              [0.1, 0.18, 0.1],
            );
          }
          p.ball('#ffd43f', [0, 0.24, 0], 0.09);
        },
        (lily, t) => {
          lily.position.y = at[1] + Math.sin(t * 1.3 + index * 1.9) * 0.025;
          lily.rotation.y = index + Math.sin(t * 0.3 + index) * 0.4;
        },
      ),
    );
    this.live(
      'dragonfly',
      [0, 1.8, -2.6],
      (p) => {
        p.ball('#2f8fc4', [0, 0, 0], [0.22, 0.04, 0.04]);
        p.ball('#1f6a9c', [0.22, 0, 0], 0.06);
        for (const z of [-1, 1])
          for (const x of [0.02, 0.12])
            p.ball('#e4f8ff', [x, 0.03, z * 0.14], [0.045, 0.012, 0.15]);
      },
      (fly, t) => {
        fly.position.set(Math.sin(t * 0.8) * 2.6, 1.9 + Math.sin(t * 2.1) * 0.2, -2.7);
        fly.rotation.y = Math.cos(t * 0.8) > 0 ? 0 : Math.PI;
      },
    );
  }

  /** Bramble's thorn garden: a high hedge with an arch, thorny vines and roses as big as heads. */
  private bramble() {
    this.still('thorns', (p) => {
      const hedge = ['#3f7f45', '#4b8f4c', '#367040'];
      for (let index = 0; index < 13; index++) {
        const x = -7.8 + index * 1.3;
        // A gap in the middle for the arch.
        if (Math.abs(x) < 1) continue;
        const tall = 2.3 + scatter(index, 1) * 0.7 + Math.abs(x) * 0.12;
        p.block(hedge[index % 3], [x, tall / 2, -4.4], [1.5, tall, 1.3], undefined, 0.35);
        p.ball(hedge[(index + 1) % 3], [x + 0.2, tall, -4.3], [0.7, 0.42, 0.6]);
      }
      // The arch and the path that leads through it.
      p.ring('#4b8f4c', [0, 1.75, -4.3], 1.15, 0.34, undefined, 0.5);
      for (const side of [-1, 1])
        p.rod('#4b8f4c', [side * 1.15, 0, -4.3], [side * 1.15, 1.8, -4.3], 0.34);
      p.band(
        '#e6c9a2',
        [
          [0, -1],
          [0.1, -3],
          [-0.2, -6],
          [0.4, -10],
        ],
        1.3,
        0.01,
      );
      p.ball('#79b06a', [-5, 0, -11], [5, 3.2, 2]).ball('#8cbf78', [4.5, 0, -12], [6, 2.7, 2]);
      // Thorny vines loop out of the ground on both sides.
      for (const [x, z, r, turn] of [
        [-3.4, -2.5, 1.15, 0.3],
        [-4.7, -2.9, 1.6, -0.2],
        [3.5, -2.4, 1.25, -0.3],
        [4.9, -2.9, 1.7, 0.2],
      ]) {
        p.ring('#5a7a35', [x, 0, z], r, 0.1, [0, turn, 0], 0.5);
        for (let thorn = 1; thorn < 7; thorn++) {
          const angle = (thorn / 7) * Math.PI;
          const out = r + 0.14;
          p.cone(
            '#f0dcb0',
            [x + Math.cos(angle) * out * Math.cos(turn), Math.sin(angle) * out, z],
            0.06,
            0.24,
            [0, 0, angle - Math.PI / 2],
          );
        }
      }
      for (let index = 0; index < 12; index++) {
        const side = index % 2 ? 1 : -1;
        p.ball(
          index % 3 ? '#ffb3c8' : '#ff7f9f',
          [side * (2.7 + scatter(index) * 2), 0.03, 0.4 + scatter(index, 3) * 1.4],
          [0.1, 0.02, 0.07],
          [0, index, 0],
        );
      }
    });
    const roses: readonly (readonly [number, number, number, number])[] = [
      [-3.4, 1.25, -2.4, 0.34],
      [-4.8, 1.8, -2.8, 0.42],
      [3.5, 1.35, -2.3, 0.36],
      [4.9, 1.85, -2.8, 0.42],
      [-1.15, 2.1, -3.95, 0.3],
      [1.15, 2.1, -3.95, 0.3],
      [0, 3, -3.95, 0.36],
      [-2.6, 2.3, -3.8, 0.28],
      [2.7, 2.2, -3.8, 0.3],
    ];
    roses.forEach(([x, y, z, r], index) => {
      const rose = this.live(
        index % 2 ? 'rose-red' : 'rose-pink',
        [x, y, z],
        (p) => {
          const petal = index % 2 ? ['#e0415e', '#f0607a'] : ['#ff8fb0', '#ffb3c8'];
          for (let leaf = 0; leaf < 6; leaf++) {
            const angle = (leaf / 6) * Math.PI * 2;
            p.ball(
              petal[leaf % 2],
              [Math.cos(angle) * 0.52, Math.sin(angle) * 0.52, 0],
              [0.5, 0.5, 0.36],
            );
          }
          p.ball(petal[1], [0, 0, 0.24], 0.5);
          p.ring(petal[0], [0, 0, 0.62], 0.24, 0.07);
          p.ball(petal[0], [0, 0, 0.6], 0.14);
        },
        (part, t) => (part.rotation.z = Math.sin(t * 1.2 + index) * 0.12),
      );
      rose.scale.setScalar(r);
    });
    this.swarm('#ff9fb8', 0.045, 16, (index, t) => {
      const fall = (scatter(index) * 4.2 + t * 0.35) % 4.2;
      return [
        -4.4 + scatter(index, 2) * 8.8 + Math.sin(t + index) * 0.3,
        4.2 - fall,
        -3 + scatter(index, 3) * 2,
      ];
    });
  }

  /** Gusty's hilltop above the clouds: a windmill, pinwheels and a kite in the wind. */
  private gusty() {
    this.clouds('#ffffff', '#c9dcf2', [
      [-5.6, 0.6, -9],
      [-1.2, 0.1, -10.5],
      [5.4, 0.5, -9.5],
      [-3.5, 5.2, -14],
      [5.8, 6.4, -15],
    ]);
    this.still('hill', (p) => {
      p.ball('#b9da78', [-4.5, -0.6, -4.6], [3.2, 1.5, 1.6]);
      p.ball('#9cc65f', [3.6, -0.7, -5], [3.8, 1.9, 1.7]);
      // The windmill.
      p.cone('#fff4e0', [3.1, 1.95, -4.3], 0.95, 4.2);
      p.can('#fff4e0', [3.1, 2.35, -4.3], 0.52, 1.3);
      p.dome('#e06a5c', [3.1, 2.95, -4.3], [0.62, 0.62, 0.62]);
      p.slab(
        '#a0693c',
        [
          [-0.18, 0],
          [0.18, 0],
          [0.18, 0.5],
          [0, 0.66],
          [-0.18, 0.5],
        ],
        0.1,
        [3.1, 1.2, -3.55],
      );
      p.ball('#6fa8dc', [3.1, 2.35, -3.72], [0.14, 0.14, 0.06]);
      // Two trees that the wind has bent.
      for (const [x, z, s] of [
        [-4.2, -3.4, 1],
        [-5.4, -4.2, 1.25],
      ]) {
        p.rod('#8a6a48', [x, 0.3, z], [x + 0.35 * s, 1.5 * s, z], 0.12);
        p.ball('#6fb24f', [x + 0.75 * s, 1.9 * s, z], [0.95 * s, 0.5 * s, 0.6], [0, 0, -0.16]);
        p.ball('#86c65c', [x + 1.1 * s, 2.1 * s, z + 0.15], [0.6 * s, 0.34 * s, 0.5]);
      }
      // Long grass leans along with them.
      for (let index = 0; index < 22; index++) {
        const side = index % 2 ? 1 : -1;
        const x = side * (2.6 + scatter(index) * 2.4);
        const z = -1.9 + scatter(index, 2) * 3.6;
        p.cone('#8fbf52', [x, 0.16, z], 0.06, 0.42, [0, 0, -0.5]);
      }
      for (const [x, z] of PINWHEELS) p.rod('#ffffff', [x, 0, z], [x, 1.15, z], 0.035);
      p.rod('#e8e2d6', [-1.4, 0, -3.2], [-3.1, 3.5, -4.4], 0.012);
    });
    this.live(
      'sails',
      [3.1, 2.6, -3.6],
      (p) => {
        for (let sail = 0; sail < 4; sail++) {
          const angle = (sail / 4) * Math.PI * 2;
          const x = Math.cos(angle);
          const y = Math.sin(angle);
          p.rod('#8a5f3c', [0, 0, 0], [x * 1.6, y * 1.6, 0], 0.045);
          p.box(
            '#fffefc',
            [x * 0.98 - y * 0.18, y * 0.98 + x * 0.18, 0.02],
            [1.15, 0.34, 0.03],
            [0, 0, angle],
          );
        }
        p.ball('#e06a5c', [0, 0, 0.08], 0.14);
      },
      (sails, t) => (sails.rotation.z = 0.4 - t * 0.9),
    );
    PINWHEELS.forEach(([x, z], index) =>
      this.live(
        `pinwheel-${index % 2}`,
        [x, 1.15, z + 0.06],
        (p) => {
          const colors = index % 2 ? ['#ff8cbf', '#ffd43f'] : ['#6fa8dc', '#7ddf9b'];
          for (let blade = 0; blade < 4; blade++) {
            const angle = (blade / 4) * Math.PI * 2;
            p.ball(
              colors[blade % 2],
              [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0],
              [0.2, 0.1, 0.04],
              [0, 0, angle + 0.5],
            );
          }
          p.ball('#ffffff', [0, 0, 0.04], 0.06);
        },
        (wheel, t) => (wheel.rotation.z = -t * (3 + index * 0.7)),
      ),
    );
    this.live(
      'kite',
      [-3.1, 3.6, -4.4],
      (p) => {
        p.slab(
          '#ff6f91',
          [
            [0, -0.8],
            [0.5, 0.12],
            [0, 0.55],
            [-0.5, 0.12],
          ],
          0.06,
          [0, 0, 0],
        );
        p.rod('#fff4e0', [0, -0.8, 0.05], [0, 0.55, 0.05], 0.025);
        p.rod('#fff4e0', [-0.5, 0.12, 0.05], [0.5, 0.12, 0.05], 0.025);
        for (let bow = 0; bow < 4; bow++)
          p.ball(
            bow % 2 ? '#ffd43f' : '#6fa8dc',
            [-0.12 * bow, -1 - bow * 0.26, 0],
            [0.12, 0.06, 0.04],
            [0, 0, bow],
          );
      },
      (kite, t) => {
        kite.position.x = -3.1 + Math.sin(t * 0.7) * 0.25;
        kite.position.y = 3.6 + Math.sin(t * 1.1) * 0.16;
        kite.rotation.z = -0.25 + Math.sin(t * 1.4) * 0.14;
      },
    );
  }

  /** Cinder's forge: a volcano with running lava, black rocks and smoke that never stops. */
  private cinder() {
    this.still('lava-land', (p) => {
      p.cone('#4e2f3c', [-1.6, 2.3, -11], 5.4, 5.2);
      p.cone('#5c3844', [5.4, 1.2, -12], 3.4, 2.9);
      p.cone('#432836', [-7.4, 1.2, -10], 3, 3);
      // Black rocks with sharp tops frame the floor.
      for (let index = 0; index < 14; index++) {
        const side = index % 2 ? 1 : -1;
        const x = side * (2.7 + scatter(index) * 3);
        const z = -3.2 - scatter(index, 2) * 1.6;
        const tall = 0.9 + scatter(index, 3) * 1.7;
        p.cone(index % 3 ? '#4a303c' : '#5e3d48', [x, tall / 2, z], 0.36 + tall * 0.12, tall, [
          0,
          index,
          (scatter(index, 4) - 0.5) * 0.3,
        ]);
      }
      for (const [x, z, r] of [
        [-3.5, 0.8, 0.3],
        [3.5, 0.6, 0.34],
        [4.2, 1.3, 0.22],
        [-4.2, 1.4, 0.22],
      ])
        p.gem('#4a303c', [x, r * 0.5, z], [r * 1.2, r, r], [0.3, x, 0.2]);
      // An anvil and its block: the forge itself.
      p.can('#7a4a2c', [-3.3, 0.24, -1.7], 0.34, 0.48);
      p.block('#4c4a5c', [-3.3, 0.6, -1.7], [0.44, 0.24, 0.34]);
      p.block('#62607a', [-3.24, 0.8, -1.7], [0.95, 0.2, 0.42]);
      p.cone('#62607a', [-3.9, 0.8, -1.7], 0.13, 0.46, [0, 0, Math.PI / 2]);
    });
    this.shine('lava', (p) => {
      const river: readonly (readonly [number, number])[] = [
        [-20, -4],
        [-9, -3],
        [-5, -2.6],
        [-1.5, -3.1],
        [1.5, -2.6],
        [5, -3],
        [9, -2.4],
        [20, -4],
      ];
      p.band('#ff6a1f', river, 0.95, 0.016);
      p.band('#ffc54a', river, 0.42, 0.024);
      // Two streams run down the volcano, over a crater full of light.
      p.ball('#ffb347', [-1.6, 4.72, -10.8], [0.62, 0.2, 0.5]);
      // Down the cone's own side, so they lie on the rock.
      for (const [turn, wide] of [
        [0.28, 0.24],
        [-0.5, 0.17],
      ]) {
        const at = (share: number): Xyz => [
          -1.6 + Math.sin(turn) * 5.3 * share,
          4.86 - 5.2 * share,
          -11 + Math.cos(turn) * 5.3 * share,
        ];
        p.rod('#ff6a1f', at(0.02), at(0.92), wide * 0.6, wide * 1.5);
        p.rod('#ffc54a', at(0.02), at(0.97), wide * 0.4, wide * 1.3);
      }
    });
    for (let index = 0; index < 5; index++) {
      this.live(
        'smoke',
        [-1.6, 5, -11],
        (p) => p.ball('#8a5a68', [0, 0, 0], 0.5).ball('#a87480', [0.3, 0.16, 0.14], 0.36),
        (part, t) => {
          const share = (t * 0.09 + index / 5) % 1;
          part.position.set(-1.6 + share * 2.4 + Math.sin(share * 9) * 0.2, 4.9 + share * 4, -11);
          part.scale.setScalar(0.5 + share * 2);
        },
      );
    }
    this.swarm('#ffb347', 0.028, 26, (index, t) => {
      const rise = (scatter(index) * 3.6 + t * (0.4 + scatter(index, 4) * 0.5)) % 3.6;
      return [
        -4.6 + scatter(index, 2) * 9.2 + Math.sin(t * 1.4 + index) * 0.2,
        rise,
        -2.8 + scatter(index, 3) * 1.4,
      ];
    });
  }

  /** Moth's lantern wood: mushrooms as high as trees, paper lanterns, fireflies and a moon. */
  private moth() {
    const caps = ['#c86adf', '#5fc4d8', '#ff8cbf', '#8a7cf0'];
    const mushrooms: readonly (readonly [number, number, number, number])[] = [
      [-3.5, -2.9, 1.7, 0.95],
      [-5.2, -4.4, 3, 1.5],
      [3.6, -3, 2, 1.05],
      [5.4, -4.6, 3.3, 1.6],
      [-1.5, -5, 2.4, 1.1],
      [1.7, -5.4, 2, 0.95],
      [-2.7, -2.1, 0.7, 0.42],
      [2.9, -2.1, 0.8, 0.46],
    ];
    this.still('wood', (p) => {
      p.ball('#3d4a7c', [-6, 0, -11], [5, 3, 2]).ball('#445389', [4, 0, -12], [6, 2.5, 2]);
      for (const [x, z, tall, wide] of mushrooms) {
        p.rod('#e9dff2', [x, 0, z], [x, tall, z], wide * 0.24, wide * 0.17);
        p.can('#d9c8ea', [x, tall * 0.97, z], wide * 0.8, 0.06);
      }
      for (let index = 0; index < 16; index++) {
        const side = index % 2 ? 1 : -1;
        p.ball(
          '#5f78ab',
          [side * (2.5 + scatter(index) * 2.6), 0.06, -1.4 + scatter(index, 2) * 3],
          [0.12, 0.16, 0.08],
          [0, 0, 0.3],
        );
      }
    });
    this.shine('caps', (p) => {
      mushrooms.forEach(([x, z, tall, wide], index) => {
        p.dome(caps[index % 4], [x, tall, z], [wide, wide * 0.68, wide]);
        for (let spot = 0; spot < 4; spot++)
          p.ball(
            '#fff3d6',
            [
              x + (scatter(index, spot) - 0.5) * wide,
              tall + wide * (0.42 + scatter(spot, index) * 0.16),
              z + wide * 0.62,
            ],
            wide * 0.09,
          );
      });
      p.crescent('#fff0c4', [2.4, 6, -14], 0.95);
      for (let index = 0; index < 34; index++)
        p.ball(
          '#f4ecff',
          [-10 + scatter(index) * 20, 3.4 + scatter(index, 2) * 6, -16],
          0.03 + scatter(index, 3) * 0.05,
        );
    });
    // Paper lanterns on a string between the two big mushrooms.
    for (let index = 0; index < 5; index++) {
      const x = -2.8 + index * 1.4;
      const y = 3.05 - Math.cos((x / 2.8) * 1.2) * 0.5;
      const lantern = this.live(
        `lantern-${index % 2}`,
        [x, y, -3.4],
        (p) => {
          p.rod('#3a2d6b', [0, 0.5, 0], [0, 0.2, 0], 0.015);
          p.ball(index % 2 ? '#ffb86b' : '#ffe08a', [0, 0, 0], [0.24, 0.28, 0.24]);
          p.can('#7a4fb0', [0, 0.26, 0], 0.12, 0.05).can('#7a4fb0', [0, -0.26, 0], 0.12, 0.05);
        },
        (part, t) => (part.rotation.z = Math.sin(t * 1.3 + index * 0.9) * 0.14),
      );
      lantern.material = this.glow;
    }
    this.still('string', (p) => {
      for (let index = 0; index < 8; index++) {
        const at = (step: number): Xyz => {
          const x = -3.9 + step * 0.975;
          return [x, 3.55 - Math.cos((x / 2.8) * 1.2) * 0.5, -3.4];
        };
        p.rod('#3a2d6b', at(index), at(index + 1), 0.014);
      }
    });
    this.swarm('#fff3a0', 0.032, 22, (index, t) => [
      -4.4 + scatter(index) * 8.8 + Math.sin(t * 0.6 + index * 2) * 0.5,
      0.5 + scatter(index, 2) * 2.4 + Math.sin(t * 0.9 + index) * 0.25,
      -2.8 + scatter(index, 3) * 1.8,
    ]);
  }

  /** Frost's ice field: towers of ice, snowy firs, northern lights and falling snow. */
  private frost() {
    this.still('ice', (p) => {
      p.ball('#cfe8f6', [-6, 0, -11], [5, 2.7, 2]).ball('#dcf0fa', [4.6, 0, -12], [6, 3.3, 2]);
      const ice = ['#9fdcf2', '#c4eefa', '#7cc4e6'];
      for (let index = 0; index < 16; index++) {
        const side = index % 2 ? 1 : -1;
        const x = side * (2.7 + scatter(index) * 2.8);
        const z = -2.9 - scatter(index, 2) * 2;
        const tall = 0.8 + scatter(index, 3) * 1.6;
        p.gem(
          ice[index % 3],
          [x, tall * 0.55, z],
          [tall * 0.24, tall, tall * 0.24],
          [0.05, index, side * -0.16],
        );
      }
      for (const [x, z, s] of [
        [-2.2, -5.6, 1.1],
        [2.3, -6, 1.3],
        [-5.6, -6.4, 1.6],
        [5.9, -6.6, 1.6],
      ]) {
        p.rod('#7a5a44', [x, 0, z], [x, 0.5 * s, z], 0.12);
        for (let tier = 0; tier < 3; tier++) {
          const y = (0.75 + tier * 0.55) * s;
          p.cone('#4f8f8a', [x, y, z], (0.85 - tier * 0.22) * s, 0.8 * s);
          p.cone('#ffffff', [x, y + 0.14 * s, z], (0.62 - tier * 0.17) * s, 0.58 * s);
        }
      }
      // A round snow house with its door.
      p.dome('#ffffff', [0.1, 0, -5.2], [1.15, 1, 1]);
      p.dome('#d3e8f5', [0.1, 0, -4.35], [0.5, 0.62, 0.5]);
      p.ball('#3f78b8', [0.1, 0.16, -3.95], [0.3, 0.36, 0.14]);
      for (const [x, z, r] of [
        [-3.6, 0.8, 0.4],
        [3.7, 0.6, 0.44],
        [4.4, 1.4, 0.3],
        [-4.3, 1.5, 0.3],
      ])
        p.ball('#ffffff', [x, r * 0.2, z], [r * 1.4, r * 0.6, r]);
    });
    // Northern lights: three soft curtains that wave.
    const curtains = [
      ['#7df0c0', 5.4, 0.2],
      ['#8fd0ff', 6.6, 1.4],
      ['#c8a0ff', 7.6, 2.6],
    ] as const;
    for (const [color, y, phase] of curtains) {
      const light = new Mesh(
        this.kit.shape(`aurora-${phase}`, () => ribbon()),
        new MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          fog: false,
        }),
      );
      light.position.set(0, y, -17);
      this.root.add(light);
      this.movers.push((t) => {
        light.position.x = Math.sin(t * 0.18 + phase) * 1.6;
        light.scale.y = 1 + Math.sin(t * 0.5 + phase) * 0.18;
      });
    }
    this.swarm('#ffffff', 0.032, 60, (index, t) => {
      const fall = (scatter(index) * 5 + t * (0.45 + scatter(index, 4) * 0.35)) % 5;
      return [
        -5 + scatter(index, 2) * 10 + Math.sin(t * 0.7 + index) * 0.25,
        5 - fall,
        -4 + scatter(index, 3) * 5,
      ];
    });
  }

  /** Grumble's castle in the storm: broken pillars, purple banners and dark clouds. */
  private grumble() {
    const stone = ['#6f6c96', '#7f7ca6', '#605d86'];
    this.still('ruin', (p) => {
      // The back wall with its battlements, a gate and two towers.
      for (let index = 0; index < 9; index++) {
        const x = -5.2 + index * 1.3;
        if (index === 4) continue;
        const tall = 2.1 + scatter(index, 2) * 0.5;
        p.block(stone[index % 3], [x, tall / 2, -5.4], [1.34, tall, 0.9], undefined, 0.08);
        p.block(stone[(index + 1) % 3], [x - 0.32, tall + 0.18, -5.4], [0.42, 0.42, 0.9]);
        if (index % 3)
          p.block(stone[(index + 1) % 3], [x + 0.34, tall + 0.18, -5.4], [0.42, 0.42, 0.9]);
      }
      p.ring('#8d8ab2', [0, 1.5, -5.3], 0.86, 0.2, undefined, 0.5);
      p.block('#2b2850', [0, 1, -5.7], [1.5, 2.2, 0.3]);
      for (const side of [-1, 1]) {
        p.can('#69668f', [side * 3.9, 2.3, -5.6], 0.95, 4.6);
        p.can('#7f7ca6', [side * 3.9, 4.6, -5.6], 1.12, 0.36);
        p.cone('#4a3a86', [side * 3.9, 5.6, -5.6], 1.2, 1.7);
      }
      // Broken pillars of different heights beside the floor.
      for (const [x, z, tall] of [
        [-3.1, -2.5, 2.1],
        [-4.4, -2.9, 1.2],
        [3.2, -2.5, 1.5],
        [4.5, -2.9, 2.5],
      ]) {
        p.block('#605d86', [x, 0.12, z], [0.86, 0.24, 0.86]);
        p.can('#8d8ab2', [x, tall / 2 + 0.2, z], 0.3, tall);
        p.gem('#a3a0c4', [x, tall + 0.2, z], [0.33, 0.14, 0.33], [0.1, x, 0.1]);
      }
      p.can('#8d8ab2', [-3.7, 0.24, 0.9], 0.24, 0.9, [0, 0.5, Math.PI / 2]);
      for (const [x, z, r] of [
        [3.6, 0.8, 0.3],
        [4.3, 1.4, 0.2],
        [-4.5, 1.6, 0.2],
      ])
        p.block('#7f7ca6', [x, r * 0.5, z], [r * 1.6, r, r * 1.3], [0.1, x, 0.1]);
    });
    this.shine('storm-lights', (p) => {
      for (const side of [-1, 1]) {
        p.ball('#ffd97a', [side * 3.9, 3.3, -4.66], [0.16, 0.3, 0.05]);
        p.ball('#ffe27a', [side * 3.9, 6.6, -5.6], 0.16);
      }
    });
    for (const [index, x] of [-1.9, 1.9].entries())
      this.live(
        'banner',
        [x, 2.5, -4.88],
        (p) => {
          p.rod('#3a2d6b', [-0.5, 0, 0], [0.5, 0, 0], 0.04);
          p.slab(
            '#8a4fc0',
            [
              [-0.4, 0],
              [0.4, 0],
              [0.4, -1.3],
              [0, -1.02],
              [-0.4, -1.3],
            ],
            0.05,
            [0, 0, 0],
          );
          p.star('#ffd43f', [0, -0.5, 0.06], 0.22);
        },
        (banner, t) => {
          banner.rotation.x = 0.06 + Math.sin(t * 1.6 + index) * 0.07;
          banner.rotation.z = Math.sin(t * 1.1 + index * 2) * 0.03;
        },
      );
    this.clouds('#7d79a8', '#524e80', [
      [-4.2, 5.7, -9],
      [0.4, 6.8, -10],
      [4.8, 5.9, -9.4],
      [-6.8, 0.2, -8],
      [6.6, 0.1, -8.4],
    ]);
    this.swarm('#cfd6ff', 0.02, 40, (index, t) => {
      const fall = (scatter(index) * 5 + t * 4.4) % 5;
      return [-5 + scatter(index, 2) * 10 - fall * 0.16, 5 - fall, -4 + scatter(index, 3) * 3];
    });
  }
}

const PINWHEELS: readonly (readonly [number, number])[] = [
  [-3.1, -1.8],
  [2.7, -1.9],
  [4.1, -0.6],
  [-4.4, -0.4],
];

/** A dome round the whole arena, shaded from the horizon up. */
function sky([top, middle, low]: readonly [string, string, string]): Mesh {
  const shape = new SphereGeometry(70, 24, 60, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const at = shape.getAttribute('position');
  const colors: number[] = [];
  const high = new Color(top);
  const mid = new Color(middle);
  const horizon = new Color(low);
  const color = new Color();
  for (let index = 0; index < at.count; index++) {
    // The camera sees only the lowest quarter of the sky, so the whole shading happens there.
    const up = Math.max(0, Math.asin(at.getY(index) / 70) / (Math.PI / 2));
    if (up < 0.1) color.lerpColors(horizon, mid, up / 0.1);
    else color.lerpColors(mid, high, Math.min(1, (up - 0.1) / 0.16));
    colors.push(color.r, color.g, color.b);
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false }));
}

/** A curtain of light: a long band that bends in and out, fading at its upper edge. */
function ribbon() {
  const shape = new SphereGeometry(1, 40, 8);
  shape.scale(9, 0.75, 0.3);
  const at = shape.getAttribute('position');
  for (let index = 0; index < at.count; index++)
    at.setY(index, at.getY(index) + Math.sin(at.getX(index) * 0.8) * 0.5);
  return shape;
}
