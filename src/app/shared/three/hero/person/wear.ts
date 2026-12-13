import type { AvatarGlasses, AvatarHat, AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Kit } from '../../toy-kit';
import { leafGeometry } from './gear';
import { capsule, type Cover, HEAD, onHead, puffyStar, scalp, strand } from './shapes';

const GOLD = { color: '#f2c14e', metalness: 0.65, roughness: 0.28 } as const;

/** A five-pointed star outline, `outer` and `inner` radius. */
function starShape(outer: number, inner: number): Shape {
  const shape = new Shape();
  for (let point = 0; point < 10; point++) {
    const a = (point / 10) * Math.PI * 2 + Math.PI / 2;
    const r = point % 2 ? inner : outer;
    if (point) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return shape;
}

/** A little five-petal flower facing +z, `size` across. */
function flower(kit: Kit, petal: string, size: number): Group {
  const g = new Group();
  const material = kit.mat(petal, { roughness: 0.6 });
  for (let index = 0; index < 5; index++) {
    const a = (index / 5) * Math.PI * 2;
    const leaf = kit.blob(
      material,
      size * 0.32,
      size * 0.22,
      size * 0.1,
      Math.cos(a) * size * 0.3,
      Math.sin(a) * size * 0.3,
      0,
    );
    leaf.rotation.z = a;
    g.add(leaf);
  }
  g.add(
    kit.blob(
      kit.mat('#ffd34d', { roughness: 0.5 }),
      size * 0.17,
      size * 0.17,
      size * 0.12,
      0,
      0,
      size * 0.06,
    ),
  );
  return g;
}

/** How high round the head the goggle strap runs, as a share of its height, and its tip. */
const STRAP_Y = 0.36;
const STRAP_TIP = 0.3;

/**
 * Flying goggles pushed up on the forehead: a flat strap round the head `lift` out from the
 * skull, higher at the front, and two brass-rimmed lenses on the forehead.
 */
function goggles(kit: Kit, lift: number): Group {
  const g = new Group();
  const ring = Math.sqrt(1 - STRAP_Y ** 2);
  const band = new Mesh(
    kit.shape('goggle-strap', () => new TorusGeometry(1, 0.013, 6, 56).rotateX(Math.PI / 2)),
    kit.mat('#3d2a20', { roughness: 0.6 }),
  );
  band.scale.set(HEAD.rx * ring + lift, 1, HEAD.rz * ring + lift);
  band.position.y = HEAD.ry * STRAP_Y;
  band.rotation.x = -STRAP_TIP;
  g.add(band);
  const brass = kit.mat('#c9a14a', { metalness: 0.7, roughness: 0.3 });
  const lens = kit.mat('#8fd3ff', {
    metalness: 0.4,
    roughness: 0.05,
    emissive: '#2f7fbf',
    emissiveIntensity: 0.2,
  });
  // The front of the strap, where it crosses the forehead.
  const frontY = HEAD.ry * STRAP_Y + Math.sin(STRAP_TIP) * HEAD.rz * ring;
  for (const side of [-1, 1]) {
    const at = onHead(side * 0.064, frontY, HEAD.rz * 0.8, lift + 0.014);
    const facing = at
      .clone()
      .multiplyScalar(2)
      .setY(at.y + 0.12);
    const rim = new Mesh(
      kit.shape('goggle-rim', () => new TorusGeometry(0.036, 0.011, 10, 24)),
      brass,
    );
    const cup = new Mesh(
      kit.shape('goggle-cup', () =>
        new CylinderGeometry(0.036, 0.04, 0.022, 20, 1, true).rotateX(Math.PI / 2),
      ),
      brass,
    );
    const glass = new Mesh(
      kit.shape('goggle-glass', () =>
        new SphereGeometry(0.034, 18, 8, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(Math.PI / 2),
      ),
      lens,
    );
    rim.position.z = 0.006;
    glass.position.z = -0.008;
    cup.position.z = -0.005;
    const eye = new Group();
    eye.add(rim, cup, glass);
    eye.position.copy(at);
    eye.lookAt(facing);
    g.add(eye);
  }
  const bridge = kit.blob(brass, 0.014, 0.007, 0.007, 0, 0, 0);
  bridge.position.copy(onHead(0, frontY, HEAD.rz * 0.8, lift + 0.02));
  g.add(bridge);
  return g;
}

/** Hats that cover the top of the head, and where: the hair under them is tucked in. */
export const HAT_COVER: Partial<Record<AvatarHat, Cover>> = {
  helmet: [0.4, -0.5, -0.5],
  cap: [0.48, -0.1, 0.05],
  beanie: [0.4, 0.0, 0.12],
  wizard: [0.46, 0.3, 0.38],
};

/** How the hair sits, so a hat can sit on top of it. */
export interface HairFit {
  /** How high above the head's centre the hair reaches. */
  readonly top: number;
  /** How much bigger than the bare head a hat has to be to sit over it. */
  readonly grow: number;
}

/**
 * The hat, in head space, sitting on the hair (`fit` says how high and how much the hair
 * puffs it out; a hat that covers the head gets the bare head, as the hair is tucked under it).
 * Soft hats take the top's colour; crowns and tiaras are gold.
 */
export function buildHat(kit: Kit, spec: AvatarSpec, fit: HairFit): Group | null {
  const hat = new Group();
  const colour = kit.mat(spec.topColour, { roughness: 0.8 });
  const deep = kit.mat(mixColour(spec.topColour, '#1b1030', 0.3), { roughness: 0.8 });
  const light = kit.mat(mixColour(spec.topColour, '#fffefb', 0.55), { roughness: 0.85 });
  const gold = kit.mat(GOLD.color, GOLD);
  const grow = fit.grow;
  switch (spec.hat) {
    case 'none':
      return null;
    case 'flower': {
      // A ring of flowers round the head, in four colours, with leaves between.
      const petals = ['#ff8fc0', '#fffefb', '#b99bff', '#ffb36b'];
      const y = HEAD.ry * 0.6;
      const ring = Math.sqrt(1 - 0.6 ** 2);
      for (let index = 0; index < 9; index++) {
        const angle = (index / 9) * Math.PI * 2;
        const at = new Vector3(
          Math.sin(angle) * (HEAD.rx * ring + grow + 0.012),
          y + Math.cos(angle) * 0.025,
          Math.cos(angle) * (HEAD.rz * ring + grow + 0.012),
        );
        const bloom = flower(kit, petals[index % petals.length]!, 0.062);
        bloom.position.copy(at);
        bloom.lookAt(
          at
            .clone()
            .multiplyScalar(2)
            .setY(at.y + 0.12),
        );
        hat.add(bloom);
        const leaf = kit.blob(kit.mat('#5fbf6a', { roughness: 0.6 }), 0.022, 0.008, 0.012);
        const between = angle + Math.PI / 9;
        leaf.position.set(
          Math.sin(between) * (HEAD.rx * ring + grow + 0.006),
          y + Math.cos(between) * 0.025,
          Math.cos(between) * (HEAD.rz * ring + grow + 0.006),
        );
        leaf.rotation.y = between + Math.PI / 2;
        hat.add(leaf);
      }
      return hat;
    }
    case 'tiara': {
      // A thin band over the head from ear to ear, a jewelled crest at the front.
      const tilt = 0.6;
      // Only the top of the arc shows: its ends hide in the hair above the ears.
      const band = new Mesh(
        kit.shape('tiara-band', () =>
          new TorusGeometry(1, 0.05, 6, 32, Math.PI * 0.62).rotateZ(Math.PI * 0.19),
        ),
        gold,
      );
      band.scale.set(HEAD.rx + grow + 0.008, HEAD.ry + grow + 0.008, 0.25);
      band.rotation.x = tilt;
      hat.add(band);
      const crest = new Group();
      const r = HEAD.ry + grow + 0.012;
      crest.position.set(0, Math.cos(tilt) * r, Math.sin(tilt) * r);
      crest.rotation.x = tilt - 0.15;
      const peak = new Mesh(
        kit.shape('tiara-peak', () => new ConeGeometry(0.022, 0.075, 4)),
        gold,
      );
      peak.position.set(0, 0.032, 0);
      peak.rotation.y = Math.PI / 4;
      crest.add(peak);
      for (const side of [-1, 1]) {
        const small = new Mesh(
          kit.shape('tiara-small', () => new ConeGeometry(0.014, 0.045, 4)),
          gold,
        );
        small.position.set(side * 0.034, 0.016, -0.003);
        small.rotation.set(0, Math.PI / 4, -side * 0.35);
        crest.add(small);
      }
      const gem = kit.blob(
        kit.mat('#ff5fa2', {
          metalness: 0.2,
          roughness: 0.1,
          emissive: '#ff3f8f',
          emissiveIntensity: 0.3,
        }),
        0.017,
        0.021,
        0.011,
        0,
        0.008,
        0.012,
      );
      crest.add(gem);
      hat.add(crest);
      return hat;
    }
    case 'crown': {
      const crown = new Mesh(
        kit.shape('crown', () => {
          const points: Vector2[] = [
            new Vector2(0.8, 0),
            new Vector2(0.86, 0.02),
            new Vector2(0.88, 0.5),
            new Vector2(0.86, 0.5),
            new Vector2(0.78, 0.04),
          ];
          const lathe = new LatheGeometry(points, 40);
          // Points round the top rim.
          const position = lathe.getAttribute('position');
          for (let index = 0; index < position.count; index++) {
            const y = position.getY(index);
            if (y < 0.3) continue;
            const a = Math.atan2(position.getX(index), position.getZ(index));
            const peak = Math.abs(Math.cos(a * 3.5));
            position.setY(index, 0.22 + peak ** 3 * 0.4);
          }
          lathe.computeVertexNormals();
          return lathe;
        }),
        kit.mat(GOLD.color, { ...GOLD, side: DoubleSide }),
      );
      crown.scale.set(HEAD.rx * 0.85, 0.28, HEAD.rz * 0.85);
      hat.add(crown);
      for (let index = 0; index < 7; index++) {
        const a = (index / 7) * Math.PI * 2;
        hat.add(
          kit.blob(
            kit.mat(['#e5484d', '#3e63dd', '#46a758'][index % 3]!, {
              roughness: 0.15,
              metalness: 0.2,
            }),
            0.014,
            0.014,
            0.008,
            Math.sin(a) * HEAD.rx * 0.78,
            0.035,
            Math.cos(a) * HEAD.rz * 0.78,
          ),
        );
      }
      hat.position.y = fit.top - 0.05;
      hat.rotation.x = -0.12;
      return hat;
    }
    case 'wizard': {
      // A tall pointed hat whose tip flops over, a wide brim, a gold band and stars.
      const base = Math.sqrt(1 - 0.46 ** 2);
      hat.add(kit.can(colour, HEAD.rx * 1.3, 0.014, 0, 0, 0));
      const cone = new Mesh(
        kit.shape('wizard-cone', () => {
          const geometry = new ConeGeometry(1, 1, 32, 16, true);
          geometry.translate(0, 0.5, 0);
          const position = geometry.getAttribute('position');
          for (let index = 0; index < position.count; index++) {
            const y = position.getY(index);
            position.setZ(index, position.getZ(index) - y ** 2.2 * 1.2);
            position.setY(index, y - y ** 3 * 0.25);
          }
          geometry.computeVertexNormals();
          return geometry;
        }),
        kit.mat(spec.topColour, { roughness: 0.8, side: DoubleSide }),
      );
      cone.scale.set(HEAD.rx * base + 0.01, 0.4, HEAD.rz * base + 0.01);
      hat.add(cone);
      const band = new Mesh(
        kit.shape('wizard-band', () => new CylinderGeometry(1, 1.02, 1, 32, 1, true)),
        kit.mat(GOLD.color, { ...GOLD, side: DoubleSide }),
      );
      band.scale.set(HEAD.rx * base + 0.012, 0.03, HEAD.rz * base + 0.012);
      band.position.y = 0.022;
      hat.add(band);
      const starMaterial = kit.mat('#ffe27a', { emissive: '#ffcf3a', emissiveIntensity: 0.45 });
      for (const [y, a, size] of [
        [0.12, 0.5, 1],
        [0.2, -0.45, 0.8],
        [0.08, -1.4, 0.75],
      ] as const) {
        const star = new Mesh(kit.shape('puffy-star', puffyStar), starMaterial);
        const r = (HEAD.rx * base + 0.012) * (1 - y / 0.4);
        star.position.set(Math.sin(a) * r, y, Math.cos(a) * r - (y / 0.4) ** 2.2 * 0.2);
        star.lookAt(
          star.position
            .clone()
            .multiplyScalar(2)
            .setY(y + 0.06),
        );
        star.scale.set(0.026 * size, 0.026 * size, 0.012);
        hat.add(star);
      }
      hat.position.y = HEAD.ry * 0.46;
      hat.rotation.x = -0.1;
      return hat;
    }
    case 'helmet': {
      // A leather flying helmet with ear flaps and goggles up on the forehead.
      const leather = kit.mat(
        spec.top === 'jacket' && spec.topColour !== '#8a5a3b' ? '#8a5a3b' : '#6e4529',
        { roughness: 0.55 },
      );
      hat.add(
        new Mesh(
          kit.shape('helmet', () => scalp(0.026, 0.4, -0.5, -0.5)),
          leather,
        ),
      );
      const seam = kit.mat('#4a2d1a', { roughness: 0.6 });
      hat.add(
        new Mesh(
          kit.shape('helmet-seam', () =>
            new TorusGeometry(1, 0.03, 6, 40, Math.PI)
              .rotateY(Math.PI / 2)
              .scale(0.001, HEAD.ry + 0.03, HEAD.rz + 0.03)
              .translate(0, 0, 0),
          ),
          seam,
        ),
      );
      for (const side of [-1, 1]) {
        const flap = kit.blob(leather, 0.022, 0.075, 0.06, side * (HEAD.rx + 0.018), -0.1, -0.01);
        flap.rotation.z = side * 0.08;
        hat.add(flap);
        hat.add(kit.blob(seam, 0.008, 0.06, 0.008, side * (HEAD.rx + 0.03), -0.16, 0.02));
      }
      hat.add(goggles(kit, 0.03));
      return hat;
    }
    case 'goggles':
      // Flying goggles pushed up on the forehead, the strap round the hair.
      hat.add(goggles(kit, Math.min(grow, 0.03) + 0.012));
      return hat;
    case 'leaf': {
      // A clip of three leaves and a berry, tucked in the hair above one ear.
      const clip = new Group();
      clip.position.copy(onHead(0.12, HEAD.ry * 0.62, 0.06, grow + 0.004));
      clip.lookAt(clip.position.clone().multiplyScalar(2));
      const shapes = kit.shape('hair-leaf', leafGeometry);
      const greens = ['#4f9e45', '#6dbb4f', '#3f8a3a'];
      [-0.75, 0.05, 0.85].forEach((turn, index) => {
        const leaf = new Mesh(shapes, kit.mat(greens[index]!, { roughness: 0.55 }));
        leaf.scale.setScalar(index === 1 ? 0.13 : 0.1);
        leaf.rotation.z = turn - 0.5;
        leaf.rotation.x = -0.25;
        clip.add(leaf);
      });
      clip.add(kit.blob(kit.mat('#e2533f', { roughness: 0.35 }), 0.016, 0.016, 0.016, 0, 0, 0.01));
      hat.add(clip);
      return hat;
    }
    case 'cap': {
      hat.add(
        new Mesh(
          kit.shape('cap', () => scalp(0.026, 0.48, -0.1, 0.05)),
          colour,
        ),
      );
      const brim = new Mesh(
        kit.shape(
          'cap-brim',
          () => new CylinderGeometry(1, 1, 1, 28, 1, false, -Math.PI / 2, Math.PI),
        ),
        deep,
      );
      brim.scale.set(0.15, 0.012, 0.13);
      brim.position.set(0, HEAD.ry * 0.5, HEAD.rz * 0.78);
      brim.rotation.x = 0.28;
      hat.add(brim, kit.blob(deep, 0.016, 0.01, 0.016, 0, HEAD.ry + 0.035, 0));
      return hat;
    }
    case 'beanie': {
      hat.add(
        new Mesh(
          kit.shape('beanie', () => scalp(0.034, 0.4, 0.0, 0.12)),
          colour,
        ),
      );
      const cuff = new Mesh(
        kit.shape('beanie-cuff', () => new TorusGeometry(1, 0.1, 10, 48)),
        light,
      );
      const at = HEAD.ry * 0.42;
      const ring = Math.sqrt(1 - 0.42 ** 2);
      cuff.scale.set(HEAD.rx * ring + 0.03, HEAD.rz * ring + 0.03, 0.3);
      cuff.rotation.x = Math.PI / 2 - 0.25;
      cuff.position.set(0, at, -0.01);
      hat.add(cuff);
      hat.add(kit.blob(light, 0.05, 0.05, 0.05, 0, HEAD.ry + 0.07, -0.015));
      return hat;
    }
    case 'bow': {
      const bow = new Group();
      const ribbon = kit.mat(spec.topColour === '#f6f4fb' ? '#ff6fae' : spec.topColour, {
        roughness: 0.5,
      });
      for (const side of [-1, 1]) {
        const loop = kit.blob(ribbon, 0.055, 0.04, 0.022, side * 0.05, 0, 0);
        loop.rotation.z = side * 0.25;
        bow.add(loop);
        const tail = kit.blob(ribbon, 0.018, 0.04, 0.01, side * 0.02, -0.045, 0.004);
        tail.rotation.z = side * 0.4;
        bow.add(tail);
      }
      bow.add(kit.blob(ribbon, 0.02, 0.024, 0.02));
      const at = onHead(0.1, HEAD.ry * 0.8, 0.02, grow + 0.02);
      bow.position.copy(at);
      bow.lookAt(at.clone().multiplyScalar(2));
      bow.rotateZ(0.3);
      hat.add(bow);
      return hat;
    }
    case 'star': {
      const star = new Mesh(
        kit.shape('puffy-star', puffyStar),
        kit.mat('#ffd24d', {
          emissive: '#ffbf1f',
          emissiveIntensity: 0.35,
          metalness: 0.4,
          roughness: 0.3,
        }),
      );
      const at = onHead(-0.12, HEAD.ry * 0.62, 0.08, grow + 0.014);
      star.position.copy(at);
      star.lookAt(at.clone().multiplyScalar(2));
      star.rotateZ(0.25);
      star.scale.set(0.05, 0.05, 0.03);
      hat.add(star);
      return hat;
    }
  }
  return null;
}

/** Glasses on the face, in head space: round, square or star frames. */
export function buildGlasses(kit: Kit, kind: AvatarGlasses, frame: string): Group | null {
  if (kind === 'none') return null;
  const glasses = new Group();
  const material = kit.mat(frame, { roughness: 0.35, metalness: 0.2 });
  const lens = kit.mat('#dff3ff', {
    transparent: true,
    opacity: 0.18,
    roughness: 0.05,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const at = onHead(side * 0.074, -0.03, 0.2, 0.024);
    const rim = new Mesh(
      kit.shape(`glasses|${kind}`, () => {
        if (kind === 'round') return new TorusGeometry(0.05, 0.0065, 8, 32);
        if (kind === 'square')
          return new TorusGeometry(0.056, 0.0075, 8, 4).rotateZ(Math.PI / 4).scale(1.05, 0.82, 1);
        const outline = starShape(0.07, 0.036).getPoints();
        return strand(
          [...outline, outline[0]!].map((point) => new Vector3(point.x, point.y, 0)),
          () => 0.006,
          () => 0.006,
          () => new Vector3(0, 0, 1),
          50,
          6,
        );
      }),
      material,
    );
    rim.position.copy(at);
    rim.lookAt(
      at
        .clone()
        .setZ(at.z + 1)
        .setX(at.x * 1.2),
    );
    const glass = new Mesh(
      kit.shape(
        `lens|${kind}`,
        () => new CircleGeometry(kind === 'star' ? 0.05 : 0.05, kind === 'star' ? 5 : 28),
      ),
      lens,
    );
    glass.position.copy(rim.position);
    glass.quaternion.copy(rim.quaternion);
    glasses.add(rim, glass);
    // The arm back to the ear.
    const arm = new Mesh(
      kit.shape(`glasses-arm|${side}`, () =>
        capsule(0.18, 0.005)
          .rotateX(Math.PI / 2)
          .translate(side * (HEAD.rx + 0.004), -0.02, 0.02),
      ),
      material,
    );
    glasses.add(arm);
  }
  glasses.add(
    new Mesh(
      kit.shape('glasses-bridge', () => {
        const bridge = new TorusGeometry(0.02, 0.005, 6, 12, Math.PI);
        bridge.translate(0, -0.03 + 0.004, 0);
        return bridge;
      }),
      material,
    ),
  );
  glasses.children
    .at(-1)!
    .position.copy(onHead(0, -0.02, 0.2, 0.026))
    .setY(-0.026);
  return glasses;
}
