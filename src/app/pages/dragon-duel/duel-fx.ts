import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  Quaternion,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite as Billboard,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { clamp01, easeOut, easeOutBack } from '../../shared/three/motion';
import type { DragonElement } from '../../core/dragons/dragons';
import { ATTACK_COLORS } from './duel-looks';

/** Effects for the duel arena, built once and reused, so a fight allocates nothing per hit. */

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A soft round glow for auras. */
export function glowTexture() {
  return canvasTexture(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 128);
  });
}

/**
 * A sweep from white at twelve o'clock down to black, clockwise. As an alpha map with
 * `alphaTest = 1 − share`, a ring shows exactly `share` of itself, filling like a clock.
 */
function sweepTexture() {
  const texture = canvasTexture(256, 256, (c) => {
    const steps = 180;
    for (let i = 0; i < steps; i++) {
      const from = -Math.PI / 2 + (i / steps) * Math.PI * 2;
      const value = Math.round(255 * (1 - i / steps));
      c.fillStyle = `rgb(${value},${value},${value})`;
      c.beginPath();
      c.moveTo(128, 128);
      c.arc(128, 128, 130, from, from + (Math.PI * 2) / steps + 0.01);
      c.closePath();
      c.fill();
    }
  });
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return texture;
}

/** A five-pointed star of `outer` radius, flat in the xy plane. */
export function starShape(outer: number, inner = outer * 0.45) {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const angle = Math.PI / 2 + (i / 10) * Math.PI * 2;
    if (i === 0) shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  shape.closePath();
  return shape;
}

/** The lightning bolt from the charge icon, about one unit tall, centred. */
function boltShape() {
  const points = [
    [13, 2],
    [5, 13],
    [11, 13],
    [9, 22],
    [18, 10],
    [12, 10],
  ];
  const shape = new Shape();
  points.forEach(([x, y], index) => {
    const px = (x - 11.5) / 20;
    const py = (12 - y) / 20;
    if (index === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();
  return shape;
}

const CHARGE_COLORS = [new Color('#ffd43f'), new Color('#ff8a3d'), new Color('#ff3b6b')];

/**
 * The sprite's charge, readable at a glance: a thick ring round the sprite that fills like a
 * clock, from gold through orange to red, with a bolt at the top and a glow behind the sprite
 * that swells with it. Near full it pulses: the zap is coming.
 */
export class ChargeRing {
  readonly root = new Group();
  readonly aura: Billboard;
  private readonly fill: MeshBasicMaterial;
  private readonly track: MeshBasicMaterial;
  private readonly bolt: Mesh;
  private readonly boltMaterial: MeshBasicMaterial;
  private readonly auraMaterial: SpriteMaterial;
  private readonly color = new Color();

  constructor(glow: CanvasTexture) {
    const ring = new RingGeometry(0.8, 0.98, 72, 1);
    this.track = new MeshBasicMaterial({
      color: '#2a2148',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this.fill = new MeshBasicMaterial({
      color: '#ffd43f',
      alphaMap: sweepTexture(),
      alphaTest: 0.999,
    });
    const track = new Mesh(ring, this.track);
    const fill = new Mesh(ring, this.fill);
    fill.position.z = 0.01;
    this.boltMaterial = new MeshBasicMaterial({ color: '#ffe27a' });
    const outline = new Mesh(
      new ShapeGeometry(boltShape()),
      new MeshBasicMaterial({ color: '#2a2148' }),
    );
    outline.scale.setScalar(0.5);
    this.bolt = new Mesh(new ShapeGeometry(boltShape()), this.boltMaterial);
    this.bolt.scale.setScalar(0.38);
    this.bolt.position.z = 0.01;
    const badge = new Group();
    badge.add(outline, this.bolt);
    badge.position.set(0, 0.9, 0.03);
    this.root.add(track, fill, badge);
    this.root.renderOrder = 2;
    this.auraMaterial = new SpriteMaterial({
      map: glow,
      color: '#ffd43f',
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    this.aura = new Billboard(this.auraMaterial);
    this.root.visible = false;
  }

  /** Shows `share` of the charge at `at`, facing the camera. */
  set(share: number, at: Vector3, radius: number, facing: Quaternion, t: number, calm: boolean) {
    const on = share > 0.004;
    this.root.visible = on;
    this.aura.visible = on;
    if (!on) return;
    this.fill.alphaTest = Math.min(0.999, Math.max(0.002, 1 - share));
    const warm = clamp01(share / 0.75);
    this.color.copy(CHARGE_COLORS[0]).lerp(CHARGE_COLORS[1], warm);
    if (share > 0.75) this.color.lerp(CHARGE_COLORS[2], clamp01((share - 0.75) / 0.2));
    this.fill.color.copy(this.color);
    const danger = share > 0.75 && !calm;
    const pulse = danger ? 1 + Math.abs(Math.sin(t * 9)) * 0.06 : 1;
    this.root.position.copy(at);
    this.root.quaternion.copy(facing);
    this.root.scale.setScalar(radius * pulse);
    this.track.opacity = 0.25 + share * 0.2;
    this.bolt.scale.setScalar(0.38 * (danger ? 1 + Math.abs(Math.sin(t * 12)) * 0.25 : 1));
    this.boltMaterial.color.copy(this.color).lerp(new Color('#fffefc'), 0.35);
    this.aura.position.set(at.x, at.y, at.z - 0.4);
    this.aura.scale.setScalar(radius * (1.8 + share * 1.6) * pulse);
    this.auraMaterial.color.copy(this.color);
    this.auraMaterial.opacity = 0.15 + share * share * 0.75;
  }
}

interface Pop {
  readonly sprite: Billboard;
  readonly context: CanvasRenderingContext2D;
  readonly texture: CanvasTexture;
  readonly from: Vector3;
  born: number;
  size: number;
  drift: number;
}

/**
 * Numbers that fly off a hit: "−3" in white, a critical in gold and bigger, a heart lost in pink.
 * A small pool of canvas billboards, redrawn only when one is used.
 */
export class DamagePops {
  readonly root = new Group();
  private readonly pops: Pop[] = [];
  private next = 0;

  constructor(count = 4) {
    for (let i = 0; i < count; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const context = canvas.getContext('2d')!;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      const sprite = new Billboard(
        new SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        }),
      );
      sprite.renderOrder = 5;
      sprite.visible = false;
      this.root.add(sprite);
      this.pops.push({
        sprite,
        context,
        texture,
        from: new Vector3(),
        born: -10,
        size: 1,
        drift: 0,
      });
    }
  }

  show(text: string, fill: string, at: Vector3, size: number, t: number, drift = 0) {
    const pop = this.pops[this.next];
    this.next = (this.next + 1) % this.pops.length;
    const c = pop.context;
    c.clearRect(0, 0, 256, 128);
    c.font = '600 92px Fredoka, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 16;
    c.strokeStyle = '#2a2148';
    c.strokeText(text, 128, 68);
    c.fillStyle = fill;
    c.fillText(text, 128, 68);
    pop.texture.needsUpdate = true;
    pop.from.copy(at);
    pop.born = t;
    pop.size = size;
    pop.drift = drift;
    pop.sprite.visible = true;
  }

  update(t: number) {
    for (const pop of this.pops) {
      if (!pop.sprite.visible) continue;
      const age = t - pop.born;
      if (age > 1.1) {
        pop.sprite.visible = false;
        continue;
      }
      const grow = easeOutBack(age / 0.22);
      pop.sprite.scale.set(pop.size * grow, pop.size * grow * 0.5, 1);
      pop.sprite.position.set(
        pop.from.x + pop.drift * easeOut(age / 1.1),
        pop.from.y + easeOut(age / 1.1) * 0.7,
        pop.from.z,
      );
      pop.sprite.material.opacity = age < 0.75 ? 1 : 1 - (age - 0.75) / 0.35;
    }
  }
}

/** A flat ring that bursts out from an impact and fades. */
export class Shockwave {
  readonly mesh: Mesh<RingGeometry, MeshBasicMaterial>;
  private born = -10;
  private size = 1;

  constructor() {
    this.mesh = new Mesh(
      new RingGeometry(0.82, 1, 48),
      new MeshBasicMaterial({
        color: '#fffefc',
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.mesh.visible = false;
    this.mesh.renderOrder = 3;
  }

  fire(at: Vector3, color: string, size: number, t: number) {
    this.mesh.position.copy(at);
    this.mesh.material.color.set(color);
    this.born = t;
    this.size = size;
    this.mesh.visible = true;
  }

  update(t: number, facing: Quaternion) {
    if (!this.mesh.visible) return;
    const age = (t - this.born) / 0.4;
    if (age >= 1) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.quaternion.copy(facing);
    this.mesh.scale.setScalar(this.size * (0.25 + easeOut(age) * 1.2));
    this.mesh.material.opacity = 1 - age;
  }
}

/**
 * One attack shape per element, built once: a blazing fire ball, a wobbling water ball, a
 * swirl of leaves, a spinning star, a puffy cloud and a rainbow beam (six coloured strands
 * that stretch from mouth to sprite). `pose` places it along its flight.
 */
export class AttackShapes {
  readonly root = new Group();
  private readonly shapes: Record<DragonElement, Group>;
  private readonly spin: Record<DragonElement, Group>;

  constructor() {
    const glow = (color: string, extra = {}) => new MeshBasicMaterial({ color, ...extra });
    const sphere = new SphereGeometry(1, 20, 14);
    const make = (build: (spin: Group) => void) => {
      const group = new Group();
      const spin = new Group();
      group.add(spin);
      build(spin);
      group.visible = false;
      this.root.add(group);
      return [group, spin] as const;
    };
    const ball = (spin: Group, material: MeshBasicMaterial, r: number, x = 0, y = 0, z = 0) => {
      const mesh = new Mesh(sphere, material);
      mesh.scale.setScalar(r);
      mesh.position.set(x, y, z);
      spin.add(mesh);
      return mesh;
    };
    const fire = make((spin) => {
      ball(spin, glow('#fff3b0'), 0.12);
      ball(spin, glow('#ffd43f', { transparent: true, opacity: 0.9 }), 0.17, -0.03).scale.x = 0.22;
      ball(spin, glow('#ff7a2f', { transparent: true, opacity: 0.75 }), 0.23, -0.07).scale.x = 0.3;
      const flame = new Mesh(
        new ConeGeometry(0.17, 0.42, 14),
        glow('#ff5a1f', { transparent: true, opacity: 0.7 }),
      );
      flame.rotation.z = Math.PI / 2;
      flame.position.x = -0.24;
      spin.add(flame);
    });
    const water = make((spin) => {
      ball(spin, glow('#86d3f6', { transparent: true, opacity: 0.85 }), 0.2);
      ball(spin, glow('#cdf1ff'), 0.08, 0.06, 0.07, 0.1);
      const tail = new Mesh(
        new ConeGeometry(0.16, 0.36, 14),
        glow('#3da5df', { transparent: true, opacity: 0.8 }),
      );
      tail.rotation.z = Math.PI / 2;
      tail.position.x = -0.22;
      spin.add(tail);
    });
    const leaf = make((spin) => {
      const colors = ATTACK_COLORS.leaf;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const piece = ball(
          spin,
          glow(colors[i % 3]),
          0.1,
          0,
          Math.sin(angle) * 0.2,
          Math.cos(angle) * 0.2,
        );
        piece.scale.set(0.18, 0.05, 0.09);
        piece.rotation.set(angle, 0, angle * 0.5);
      }
    });
    const star = make((spin) => {
      const geometry = new ExtrudeGeometry(starShape(0.26), {
        depth: 0.06,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.025,
        bevelSegments: 1,
      });
      geometry.center();
      spin.add(new Mesh(geometry, glow('#ffd43f')));
      const core = new Mesh(new ShapeGeometry(starShape(0.13)), glow('#fff8d6'));
      core.position.z = 0.07;
      spin.add(core);
    });
    const cloud = make((spin) => {
      const white = glow('#fffefc');
      const blue = glow('#d6e6f8');
      for (const [x, y, r, m] of [
        [0, 0, 0.16, white],
        [-0.13, 0.07, 0.12, white],
        [-0.12, -0.07, 0.11, blue],
        [0.1, 0.08, 0.1, blue],
        [-0.25, 0, 0.09, white],
      ] as const)
        ball(spin, m, r, x, y, 0);
    });
    const rainbow = make((spin) => {
      const strand = new CylinderGeometry(0.035, 0.035, 1, 8);
      strand.rotateZ(Math.PI / 2);
      strand.translate(0.5, 0, 0);
      ATTACK_COLORS.rainbow.forEach((color, i) => {
        const piece = new Mesh(strand, glow(color));
        piece.position.y = (2.5 - i) * 0.055;
        spin.add(piece);
      });
    });
    this.shapes = {
      fire: fire[0],
      water: water[0],
      leaf: leaf[0],
      star: star[0],
      cloud: cloud[0],
      rainbow: rainbow[0],
    };
    this.spin = {
      fire: fire[1],
      water: water[1],
      leaf: leaf[1],
      star: star[1],
      cloud: cloud[1],
      rainbow: rainbow[1],
    };
  }

  hide() {
    for (const group of Object.values(this.shapes)) group.visible = false;
  }

  /**
   * Places `element`'s shape `share` (0–1) of the way from `from` to `to`, `big` for a
   * critical. Returns where its head is, for the trail.
   */
  pose(
    element: DragonElement,
    share: number,
    from: Vector3,
    to: Vector3,
    big: boolean,
    t: number,
    out: Vector3,
  ) {
    const group = this.shapes[element];
    const spin = this.spin[element];
    group.visible = true;
    const size = big ? 1.35 : 1;
    if (element === 'rainbow') {
      // The beam reaches out in the first half and holds on the sprite.
      const reach = easeOut(share / 0.5);
      group.position.copy(from);
      group.rotation.set(0, 0, Math.atan2(to.y - from.y, to.x - from.x));
      group.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
      spin.scale.set(
        Math.max(0.01, from.distanceTo(to) * reach),
        size * (1 + Math.sin(t * 40) * 0.08),
        size,
      );
      return out.copy(from).lerp(to, reach);
    }
    const arc = element === 'water' ? 0.55 : element === 'leaf' ? 0.25 : 0.32;
    out.copy(from).lerp(to, share);
    out.y += Math.sin(share * Math.PI) * arc;
    group.position.copy(out);
    // Point along the flight: up while rising, down while falling.
    const slope = Math.cos(share * Math.PI) * arc * Math.PI;
    group.rotation.set(0, 0, Math.atan2(slope, to.x - from.x));
    group.scale.setScalar(size);
    spin.rotation.set(0, 0, 0);
    if (element === 'fire')
      spin.scale.set(1.15 + Math.sin(t * 50) * 0.08, 1 - Math.sin(t * 50) * 0.06, 1);
    if (element === 'water') spin.scale.set(1.2, 0.85 + Math.sin(t * 30) * 0.1, 1);
    if (element === 'leaf') spin.rotation.x = t * 16;
    if (element === 'star') spin.rotation.z = -t * 14;
    if (element === 'cloud') spin.scale.setScalar(0.8 + share * 0.5);
    return out;
  }
}
