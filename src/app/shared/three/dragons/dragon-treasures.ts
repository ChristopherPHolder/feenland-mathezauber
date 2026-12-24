import {
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import type { TreasureId } from '../../../core/dragons/treasures';
import { ball, cone, glow, paint, RAINBOW, star } from './dragon-parts';

/**
 * The things dragons wear. Hats stand on y = 0 with a band of radius 0.2; things for the neck go
 * round a ring of radius 0.2 in the xz plane, with their front along +z. `DragonModel` puts them
 * on the seats each form offers.
 */
const TAU = Math.PI * 2;

const gold = () => paint('#ffd05a', { roughness: 0.28, metalness: 0.45 });

function shaped(geometry: Mesh['geometry'], material: Material, y = 0): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.y = y;
  mesh.castShadow = true;
  return mesh;
}

/** A tube round the head or neck. */
function ring(material: Material, radius: number, tube: number, y = 0): Mesh {
  const mesh = shaped(new TorusGeometry(radius, tube, 10, 36), material, y);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

/** A shape turned round the middle, from its outline as radius and height pairs. */
function turned(material: Material, outline: readonly (readonly [number, number])[]): Mesh {
  return shaped(
    new LatheGeometry(
      outline.map(([radius, y]) => new Vector2(radius, y)),
      36,
    ),
    material,
  );
}

const soft = (color: string) => paint(color, { side: DoubleSide, roughness: 0.75 });

function flower(petal: string, size: number): Group {
  const group = new Group();
  const paintPetal = paint(petal, { roughness: 0.7 });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TAU;
    group.add(
      ball(paintPetal, size, Math.cos(angle) * size, Math.sin(angle) * size, 0, [1, 1, 0.5], 10),
    );
  }
  group.add(ball(paint('#ffd43f'), size * 0.7, 0, 0, size * 0.45, [1, 1, 0.7], 10));
  return group;
}

/** Puts `count` things round a ring, each facing outwards. */
function round(group: Group, count: number, radius: number, y: number, make: (i: number) => Group) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU;
    const item = make(i);
    item.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    item.rotation.y = angle;
    group.add(item);
  }
}

const FLOWERS = ['#ff8cbf', '#fffefc', '#b79bff', '#ff9f6b'];

/**
 * Something that hangs from the front of the ring. `lean` swings it forward over a round tummy.
 */
function pendant(group: Group, lean: number): Group {
  const hang = new Group();
  hang.position.set(0, 0, 0.225);
  hang.rotation.x = -lean;
  group.add(hang);
  return hang;
}

const BUILD: Record<TreasureId, (group: Group, lean: number) => void> = {
  party(group) {
    const hat = shaped(new CylinderGeometry(0.004, 0.19, 0.46, 28), paint('#4bb4e6'), 0.22);
    group.add(hat);
    for (const [y, color] of [
      [0.08, '#ffd43f'],
      [0.2, '#ff6f91'],
      [0.32, '#fffefc'],
    ] as const)
      group.add(ring(paint(color), 0.19 * (1 - (y + 0.01) / 0.46), 0.016, y));
    group.add(ball(paint('#ff6f91', { roughness: 0.9 }), 0.065, 0, 0.47, 0, [1, 1, 1], 14));
  },
  crown(group) {
    const metal = gold();
    metal.side = DoubleSide;
    group.add(shaped(new CylinderGeometry(0.225, 0.2, 0.13, 36, 1, true), metal, 0.05));
    group.add(ring(metal, 0.202, 0.02, -0.01), ring(metal, 0.226, 0.014, 0.11));
    const gems = ['#ff4f6d', '#38b6e8', '#53c46f'];
    round(group, 6, 0.225, 0.11, (i) => {
      const point = new Group();
      const spike = cone(metal, 0.06, 0.15, 4);
      spike.position.y = 0.06;
      spike.scale.z = 0.4;
      point.add(spike, ball(metal, 0.026, 0, 0.145, 0, [1, 1, 1], 10));
      point.add(ball(paint(gems[i % 3]!, { roughness: 0.15 }), 0.028, 0, -0.055, 0.0, [1, 1, 0.7]));
      return point;
    });
  },
  flowers(group) {
    group.add(ring(paint('#4f9a52', { roughness: 0.8 }), 0.225, 0.025, 0.015));
    round(group, 9, 0.24, 0.03, (i) => {
      const bloom = new Group();
      const head = flower(FLOWERS[i % FLOWERS.length]!, i % 2 ? 0.036 : 0.046);
      head.rotation.x = -0.5;
      bloom.add(head);
      return bloom;
    });
  },
  tophat(group) {
    const felt = soft('#3b2f63');
    group.add(
      turned(felt, [
        [0.34, 0.03],
        [0.32, 0.005],
        [0.2, 0],
        [0.185, 0.16],
        [0.215, 0.35],
        [0.2, 0.365],
        [0, 0.365],
      ]),
    );
    group.add(shaped(new CylinderGeometry(0.197, 0.205, 0.07, 36), paint('#ff6f91'), 0.05));
  },
  wizard(group) {
    const cloth = soft('#4b3fa3');
    group.add(
      turned(cloth, [
        [0.36, 0.02],
        [0.34, 0],
        [0.2, 0.01],
        [0.15, 0.17],
        [0.09, 0.33],
      ]),
    );
    // The tip flops over to one side.
    const tip = cone(cloth, 0.092, 0.26, 24);
    tip.position.set(0.045, 0.43, 0);
    tip.rotation.z = -0.45;
    group.add(tip, ring(paint('#ffd43f'), 0.198, 0.022, 0.035));
    const shine = glow('#ffd43f', '#ffc21a', 0.35);
    for (const [angle, y, size] of [
      [0.1, 0.15, 0.055],
      [1.2, 0.2, 0.04],
      [-0.9, 0.24, 0.036],
    ] as const) {
      const spark = star(shine, size);
      const radius = 0.205 - y * 0.32;
      spark.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      spark.rotation.set(-0.3, angle, 0, 'YXZ');
      group.add(spark);
    }
  },
  bobble(group) {
    const wool = paint('#3da5df', { roughness: 1 });
    const cuff = paint('#fffefc', { roughness: 1 });
    group.add(
      shaped(new SphereGeometry(0.225, 32, 16, 0, TAU, 0, Math.PI / 2), wool, 0.05),
      shaped(new CylinderGeometry(0.222, 0.222, 0.05, 32), wool, 0.03),
    );
    for (let i = 0; i < 10; i++) {
      const rib = shaped(new TorusGeometry(0.226, 0.008, 6, 18, Math.PI), cuff, 0.05);
      rib.rotation.y = (i / 10) * Math.PI;
      group.add(rib);
    }
    group.add(ring(cuff, 0.222, 0.042, 0.02), ball(cuff, 0.09, 0, 0.32, 0, [1, 1, 1], 14));
  },
  sunhat(group) {
    const straw = soft('#f3d489');
    group.add(
      turned(straw, [
        [0.42, -0.015],
        [0.4, 0.012],
        [0.3, 0.03],
        [0.205, 0.02],
        [0.2, 0.12],
        [0.15, 0.19],
        [0, 0.21],
      ]),
    );
    group.add(ring(paint('#ff8cbf'), 0.203, 0.026, 0.045));
    const bloom = flower('#fffefc', 0.045);
    bloom.position.set(0.12, 0.06, 0.18);
    bloom.rotation.set(-0.2, 0.6, 0, 'YXZ');
    group.add(bloom);
  },
  chef(group) {
    const linen = paint('#fffefc', { roughness: 0.85 });
    group.add(shaped(new CylinderGeometry(0.205, 0.195, 0.17, 32), linen, 0.075));
    group.add(ball(linen, 0.18, 0, 0.25, 0, [1, 0.8, 1]));
    round(group, 6, 0.15, 0.22, () => {
      const puff = new Group();
      puff.add(ball(linen, 0.12, 0, 0, 0, [1, 0.95, 1], 16));
      return puff;
    });
    group.add(ring(paint('#e8e1f2', { roughness: 0.9 }), 0.2, 0.012, 0.01));
  },
  pirate(group) {
    const felt = soft('#2f2a45');
    group.add(ball(felt, 0.21, 0, 0.05, 0, [1, 0.85, 1]));
    // The brim is folded up at the front and back, and comes to a point at each side.
    for (const side of [1, -1]) {
      const flap = shaped(
        new SphereGeometry(0.33, 28, 14, 0, Math.PI, 0, Math.PI / 2),
        felt,
        -0.02,
      );
      flap.scale.set(1.12, 0.78, 0.34 * side);
      flap.position.z = 0.1 * side;
      group.add(flap);
    }
    const trim = gold();
    const edge = shaped(new TorusGeometry(0.33, 0.014, 8, 32, Math.PI), trim, -0.02);
    edge.scale.set(1.12, 0.78, 1);
    edge.position.z = 0.1;
    group.add(edge);
    // A gold star instead of a skull.
    const badge = star(trim, 0.075);
    badge.position.set(0, 0.1, 0.215);
    badge.rotation.x = -0.25;
    group.add(badge);
  },
  stars(group) {
    const shine = glow('#ffe27a', '#ffc21a', 0.55);
    group.add(ring(gold(), 0.215, 0.012, 0.01));
    round(group, 7, 0.23, 0.1, (i) => {
      const point = new Group();
      const spark = star(shine, i % 2 ? 0.05 : 0.075);
      spark.position.y = i % 2 ? -0.02 : 0.02;
      const stem = shaped(new CylinderGeometry(0.006, 0.006, 0.1, 6), gold(), -0.05);
      point.add(spark, stem);
      return point;
    });
  },
  propeller(group) {
    // A cap in slices of colour, with a propeller on top.
    for (let i = 0; i < 6; i++) {
      const slice = shaped(
        new SphereGeometry(0.222, 8, 12, (i / 6) * TAU, TAU / 6, 0, Math.PI / 2),
        paint(RAINBOW[i]!, { roughness: 0.7 }),
        -0.01,
      );
      group.add(slice);
    }
    const peak = shaped(new CylinderGeometry(0.17, 0.17, 0.022, 28), paint('#ff6f91'), 0.005);
    peak.position.z = 0.14;
    group.add(peak, shaped(new CylinderGeometry(0.012, 0.012, 0.12, 8), paint('#6b5b95'), 0.26));
    for (const side of [-1, 1]) {
      const blade = ball(
        paint(side < 0 ? '#ffd43f' : '#4bb4e6'),
        0.1,
        side * 0.1,
        0.32,
        0,
        [1.05, 0.14, 0.34],
      );
      blade.rotation.x = side * 0.35;
      group.add(blade);
    }
    group.add(ball(paint('#ff6f91'), 0.028, 0, 0.32, 0, [1, 1, 1], 10));
  },
  scarf(group, lean) {
    const wool = paint('#e8485f', { roughness: 0.95 });
    const stripe = paint('#fffefc', { roughness: 0.95 });
    group.add(ring(wool, 0.2, 0.058), ring(wool, 0.2, 0.05, 0.055));
    // The end hangs down at the front.
    const tail = new Group();
    tail.position.set(0.09, -0.03, 0.22);
    tail.rotation.set(-0.12 - lean, 0.2, 0.12);
    for (let i = 0; i < 5; i++)
      tail.add(
        ball(i % 2 ? stripe : wool, 0.06, 0, -0.03 - i * 0.055, i * 0.004, [1, 0.62, 0.5], 14),
      );
    group.add(tail, ball(wool, 0.062, 0.09, 0.0, 0.215, [1, 1, 0.8], 14));
  },
  bowtie(group) {
    const silk = paint('#7a51b0', { roughness: 0.4 });
    const dot = paint('#ffd43f');
    group.add(ring(silk, 0.2, 0.016));
    for (const side of [-1, 1]) {
      const loop = cone(silk, 0.085, 0.16, 20);
      loop.position.set(side * 0.085, 0, 0.225);
      loop.rotation.z = (side * Math.PI) / 2;
      loop.scale.z = 0.5;
      group.add(loop);
      group.add(ball(dot, 0.017, side * 0.1, 0.025, 0.252, [1, 1, 0.6], 8));
      group.add(ball(dot, 0.017, side * 0.125, -0.025, 0.254, [1, 1, 0.6], 8));
    }
    group.add(ball(silk, 0.036, 0, 0, 0.235, [0.9, 1.1, 0.9], 14));
  },
  medal(group, lean) {
    const ribbon = paint('#3a78d6', { roughness: 0.7 });
    group.add(ring(ribbon, 0.2, 0.018));
    const hang = pendant(group, lean);
    for (const side of [-1, 1]) {
      const strap = shaped(new CylinderGeometry(0.018, 0.018, 0.15, 10), ribbon, -0.055);
      strap.position.set(side * 0.035, -0.055, 0);
      strap.rotation.z = side * -0.45;
      hang.add(strap);
    }
    const disc = shaped(new CylinderGeometry(0.075, 0.075, 0.022, 32), gold(), -0.16);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = 0.015;
    const mark = star(paint('#fff6d8', { roughness: 0.3 }), 0.042);
    mark.position.set(0, -0.16, 0.03);
    hang.add(disc, mark);
  },
  bell(group, lean) {
    const metal = gold();
    group.add(ring(paint('#d8375a', { roughness: 0.6 }), 0.2, 0.03));
    const bell = new Group();
    bell.position.set(0, -0.085, 0.025);
    bell.add(ball(metal, 0.075, 0, 0, 0));
    const band = ring(metal, 0.076, 0.009);
    const slot = ball(paint('#5a3d12'), 0.02, 0, -0.045, 0.058, [1, 1, 0.6], 10);
    bell.add(band, slot, ball(paint('#5a3d12'), 0.012, 0, -0.02, 0.07, [0.6, 2, 0.6], 8));
    pendant(group, lean).add(bell);
  },
  pearls(group) {
    const pearl = paint('#fff3f7', { roughness: 0.12 });
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * TAU;
      const front = Math.max(0, Math.cos(angle));
      group.add(
        ball(
          pearl,
          0.03 + front * 0.012,
          Math.sin(angle) * 0.215,
          -front * front * 0.075,
          Math.cos(angle) * (0.21 + front * 0.03),
          [1, 1, 1],
          14,
        ),
      );
    }
  },
  garland(group) {
    round(group, 11, 0.225, 0, (i) => {
      const bloom = new Group();
      const head = flower(['#ff6f91', '#ffb347', '#ffe066', '#ff8cbf'][i % 4]!, 0.042);
      bloom.add(head);
      return bloom;
    });
    group.add(ring(paint('#4f9a52', { roughness: 0.8 }), 0.2, 0.026));
  },
  cape(group, lean) {
    const cloth = soft('#e2364f');
    // A hatchling is wide and low, so it gets a short one that stays off the ground.
    const length = lean > 0.3 ? 0.33 : 0.62;
    // A sheet from the shoulders down the back, wider at the hem and a little wavy.
    const sheet = shaped(
      new CylinderGeometry(
        0.2,
        0.2 + length * 0.32,
        length,
        28,
        6,
        true,
        Math.PI * 0.62,
        Math.PI * 0.76,
      ),
      cloth,
      0.02 - length / 2,
    );
    const at = sheet.geometry.attributes['position']!;
    for (let i = 0; i < at.count; i++) {
      const down = length / 2 - at.getY(i);
      const angle = Math.atan2(at.getX(i), at.getZ(i));
      const wave = 1 + Math.sin(angle * 9) * 0.07 * down * 2;
      at.setX(i, at.getX(i) * wave);
      at.setZ(i, at.getZ(i) * wave - down * 0.16);
    }
    sheet.geometry.computeVertexNormals();
    group.add(sheet, ring(cloth, 0.2, 0.034));
    const clasp = star(gold(), 0.06);
    clasp.position.set(0, -0.01, 0.25);
    group.add(clasp);
  },
  gem(group, lean) {
    const chain = gold();
    group.add(ring(chain, 0.2, 0.013));
    const stone = shaped(
      new OctahedronGeometry(0.085),
      paint('#35d0c0', {
        roughness: 0.08,
        flatShading: true,
        emissive: '#0f8f8a',
        emissiveIntensity: 0.35,
      }),
      -0.11,
    );
    stone.scale.set(0.8, 1.15, 0.55);
    stone.position.z = 0.015;
    pendant(group, lean).add(stone, ball(chain, 0.022, 0, -0.01, 0, [1, 1, 1], 10));
  },
  ruff(group) {
    // A clown's collar: two rows of round folds.
    const colors = ['#ffd43f', '#4bb4e6'];
    for (const [row, count] of [
      [0, 14],
      [1, 12],
    ] as const) {
      const fold: MeshStandardMaterial = paint(colors[row]!, { roughness: 0.8 });
      round(group, count, 0.25 - row * 0.035, row * 0.045, () => {
        const pleat = new Group();
        pleat.add(ball(fold, 0.062, 0, 0, 0, [0.72, 0.5, 1.5], 12));
        return pleat;
      });
    }
  },
};

/** `lean` swings what hangs at the front forward, over a hatchling's round tummy. */
export function buildTreasure(id: TreasureId, lean = 0): Group {
  const group = new Group();
  BUILD[id](group, lean);
  return group;
}
