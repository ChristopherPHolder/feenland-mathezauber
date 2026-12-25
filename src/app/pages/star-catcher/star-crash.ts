import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  RingGeometry,
  type Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';
import { approach, clamp01, easeOut, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';

/** From this share of the fall on, the star shakes and sheds its last dust. */
const LATE = 0.75;
/** From the net down to the walkway, in seconds. */
export const PLUNGE = 0.26;
/** On the bridge it sits this much bigger, in Nova's lap: it must show behind the handle. */
export const SEATED = 1.12;
/** The little stars that circle over a dizzy one. */
const DIZZY = 3;
const DUST = new Color('#cfc6f2');
const EMBER = new Color('#ffb35c');
const HEAT_LOW = new Color('#ffe08a');
const HEAT_HIGH = new Color('#ff7a3c');

export interface CrashState {
  /** How far the star has fallen, 0 to 1; a hovering star (No rush) never falls. */
  readonly fall: number;
  readonly hover: boolean;
  /** Still to be caught; a caught star is on its way up. */
  readonly open: boolean;
  /** A new value is a new star. */
  readonly item: number;
}

/** What goes dark with the thud. */
export interface BridgeLights {
  readonly lamps: MeshStandardMaterial;
  readonly glass: MeshStandardMaterial;
  readonly posts: MeshStandardMaterial;
}

/**
 * The end of the fall. The last stretch heats the star up: it glows red, shakes and sheds
 * sparks. When its stardust is spent it drops past the net and thuds onto the walkway: a ring of
 * dust, the bridge jumps, the lamps go out, and the star sits at Nova's feet with little stars
 * circling over it until it is caught. Then the lamps come back on.
 *
 * It always sits where Nova stands, never at a number of its own: the thud is not a hint.
 */
export class StarCrash {
  readonly root = new Group();
  /** 0 above the net, 1 on the walkway. */
  down = 0;
  /** 0 to 1 over the last quarter of the fall. */
  late = 0;
  /** 0 with the lamps on, 1 when the thud has knocked them out. */
  dark = 0;
  /** When it hit the walkway, or long ago. */
  hitAt = -100;
  private fellAt = -100;
  private item = NaN;
  private over = false;
  private falling = false;
  private hit = false;
  private shed = 0;
  private readonly heat: Sprite;
  private readonly rings: Mesh<RingGeometry, MeshBasicMaterial>[] = [];
  private readonly ringShape = new RingGeometry(0.72, 1, 56);
  private readonly dizzy: Sprite[] = [];
  private readonly dizzyPaint: SpriteMaterial;
  /** The dazed star, over the plain one. */
  private readonly faces: Sprite[] = [];
  private readonly facePaint: SpriteMaterial;
  private readonly fx = new ParticleSystem({ capacity: 110, renderOrder: 18 });
  private readonly on: { lamps: number; glass: number; posts: number; sky: number };

  constructor(
    private readonly scene: Scene,
    private readonly lights: BridgeLights,
    glow: Texture,
    star: Texture,
    face: Texture,
  ) {
    this.on = {
      lamps: lights.lamps.emissiveIntensity,
      glass: lights.glass.emissiveIntensity,
      posts: lights.posts.emissiveIntensity,
      sky: scene.backgroundIntensity,
    };
    this.heat = new Sprite(
      new SpriteMaterial({
        map: glow,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.heat.renderOrder = 10;
    this.heat.visible = false;
    this.dizzyPaint = new SpriteMaterial({ map: star, transparent: true, depthWrite: false });
    this.facePaint = new SpriteMaterial({ map: face, transparent: true, depthWrite: false });
    for (let nr = 0; nr < 2; nr++) {
      const dazed = new Sprite(this.facePaint);
      dazed.renderOrder = 13;
      dazed.visible = false;
      this.faces.push(dazed);
    }
    for (let nr = 0; nr < DIZZY * 2; nr++) {
      const small = new Sprite(this.dizzyPaint);
      small.renderOrder = 14;
      small.visible = false;
      this.dizzy.push(small);
    }
    for (let nr = 0; nr < 2; nr++) {
      const ring = new Mesh(
        this.ringShape,
        new MeshBasicMaterial({
          color: DUST,
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = 13;
      ring.visible = false;
      this.rings.push(ring);
    }
    this.root.add(this.heat, ...this.rings, ...this.faces, ...this.dizzy, this.fx);
  }

  update(dt: number, t: number, calm: boolean, state: CrashState) {
    const { fall, hover, open, item } = state;
    const over = open && !hover && fall >= 1;
    if (item !== this.item) {
      this.item = item;
      this.down = 0;
      this.hit = false;
      this.hitAt = this.fellAt = -100;
      this.over = false;
      // A board that is opened again with the star already down: no thud, just the star.
      if (over) {
        this.over = this.hit = true;
        this.down = this.dark = 1;
      }
    }
    if (over && !this.over) this.fellAt = t;
    this.over = over;
    this.falling = open && !hover && !over;
    // The glow is only drawn round a falling star: turning the timer off ends the fall for good.
    if (!this.falling) this.heat.visible = false;
    this.late = !open || hover || over || calm ? 0 : smooth(clamp01((fall - LATE) / 0.2));
    if (over) {
      const k = calm ? 1 : clamp01((t - this.fellAt) / PLUNGE);
      this.down = Math.max(this.down, k * k);
    } else if (open) this.down = 0;
    this.dark = calm
      ? this.hit && over
        ? 1
        : 0
      : approach(this.dark, this.hit && over ? 1 : 0, over ? 14 : 5, dt);
    const { lights, on, dark } = this;
    lights.lamps.emissiveIntensity = on.lamps * (1 - 0.94 * dark);
    lights.glass.emissiveIntensity = on.glass * (1 - 0.5 * dark);
    lights.posts.emissiveIntensity = on.posts * (1 - 0.5 * dark);
    this.scene.backgroundIntensity = on.sky * (1 - 0.4 * dark);
    this.fx.update(dt);
  }

  /** True once per star, in the frame in which it reaches the walkway. */
  lands(t: number): boolean {
    if (this.hit || !this.over || this.down < 1) return false;
    this.hit = true;
    this.hitAt = t;
    return true;
  }

  /** The red glow round the falling star, and the sparks it sheds. */
  glow(at: Vector3, size: number, fall: number, dt: number, t: number, calm: boolean) {
    const { heat, late } = this;
    heat.visible = this.falling && fall > 0.3;
    if (!heat.visible) return;
    const warm = smooth(clamp01((fall - 0.3) / 0.7));
    const beat = calm ? 1 : 1 + late * 0.12 * Math.sin(t * 9);
    heat.position.set(at.x, at.y, at.z - 0.05);
    heat.scale.setScalar(size * (1.7 + 1.3 * warm) * beat);
    heat.material.color.copy(HEAT_LOW).lerp(HEAT_HIGH, warm);
    heat.material.opacity = 0.75 * warm;
    if (calm || !late) return;
    this.shed += dt * late * 34;
    while (this.shed > 1) {
      this.shed--;
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Puff;
      spec.life = 0.75;
      spec.size = size * 0.2;
      spec.fall = -size * 1.2;
      spec.drag = 1;
      spec.twinkle = 0.4;
      spec.color.copy(EMBER);
      const side = Math.random() - 0.5;
      this.fx.emit(
        at.x + side * size * 0.6,
        at.y + size * 0.2,
        at.z + 0.05,
        side * size * 2.4,
        size * (1 + Math.random()),
        0,
      );
    }
  }

  /** The thud: dust rolls out along the walkway to both sides, and a few sparks jump. */
  thud(at: Vector3, size: number) {
    for (let nr = 0; nr < 26; nr++) {
      const spec = this.fx.spec.reset();
      const side = nr % 2 ? 1 : -1;
      const far = 0.35 + 0.65 * Math.random();
      spec.shape = ParticleShape.Smoke;
      spec.life = 0.9 + Math.random() * 0.7;
      spec.size = size * (0.34 + Math.random() * 0.26);
      spec.grow = 1.1;
      spec.drag = 2.6;
      spec.alpha = 0.5;
      spec.cover = 0.9;
      spec.color.copy(DUST);
      this.fx.emit(
        at.x + side * size * 0.3,
        size * 0.1,
        at.z + (Math.random() - 0.3) * size * 0.5,
        side * far * size * 6,
        size * (0.25 + Math.random() * 1.1),
        0,
      );
    }
    for (let nr = 0; nr < 14; nr++) {
      const spec = this.fx.spec.reset();
      const turn = (nr / 13) * Math.PI;
      spec.shape = ParticleShape.Sparkle;
      spec.life = 0.8;
      spec.size = size * 0.24;
      spec.fall = size * 9;
      spec.color.copy(nr % 2 ? EMBER : HEAT_LOW);
      this.fx.emit(
        at.x,
        size * 0.3,
        at.z + 0.1,
        Math.cos(turn) * size * 3.4,
        (1.4 + Math.sin(turn) * 2.6) * size,
        0,
      );
    }
  }

  /** The dust ring spreading over the walkway, and the little stars circling over the dizzy one. */
  settle(spots: readonly Vector3[], grounded: boolean, size: number, t: number, calm: boolean) {
    const since = t - this.hitAt;
    const [first] = spots;
    for (const [nr, ring] of this.rings.entries()) {
      const k = clamp01((since - nr * 0.12) / 0.75);
      ring.visible = !calm && grounded && !!first && k > 0 && k < 1;
      if (!ring.visible) continue;
      ring.position.set(first!.x, 0.05, first!.z);
      const wide = size * (0.4 + easeOut(k) * (2.6 - nr * 0.7));
      ring.scale.set(wide, wide * 0.8, 1);
      ring.material.opacity = 0.75 * (1 - k);
    }
    const show = this.over && this.hit;
    for (const [nr, dazed] of this.faces.entries()) {
      const at = spots[nr];
      dazed.visible = show && !!at;
      if (!dazed.visible) continue;
      dazed.position.set(at!.x, at!.y, at!.z + 0.03);
      dazed.scale.setScalar(size);
      this.facePaint.rotation = calm ? 0 : Math.sin(t * 2.4) * 0.2;
    }
    for (const [nr, small] of this.dizzy.entries()) {
      const at = spots[Math.floor(nr / DIZZY)];
      small.visible = show && !!at;
      if (!small.visible) continue;
      const turn = (nr / DIZZY) * Math.PI * 2 + (calm ? 0.5 : t * 3.6);
      const pop = calm ? 1 : clamp01((since - 0.15) / 0.3);
      const near = Math.sin(turn);
      small.position.set(
        at!.x + Math.cos(turn) * size * 0.56,
        at!.y + size * (0.5 - near * 0.1),
        at!.z + near * 0.12,
      );
      small.scale.setScalar(Math.max(0.001, size * (0.28 + near * 0.05) * pop));
    }
  }

  dispose() {
    this.heat.material.dispose();
    this.dizzyPaint.dispose();
    this.facePaint.dispose();
    for (const ring of this.rings) ring.material.dispose();
    this.ringShape.dispose();
    this.fx.dispose();
  }
}

/** A chubby star with spiral eyes and a wavy mouth: the one that sits on the bridge. */
export function dazedStar(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (let nr = 0; nr < 10; nr++) {
    const far = nr % 2 ? 56 : 98;
    const turn = -Math.PI / 2 + (nr * Math.PI) / 5;
    c.lineTo(128 + Math.cos(turn) * far, 134 + Math.sin(turn) * far);
  }
  c.closePath();
  // A wide stroke under the fill rounds the points off.
  c.strokeStyle = '#6b3f1d';
  c.lineWidth = 44;
  c.stroke();
  const body = c.createLinearGradient(0, 30, 0, 230);
  body.addColorStop(0, '#fff0a6');
  body.addColorStop(0.55, '#ffd257');
  body.addColorStop(1, '#eda23a');
  c.strokeStyle = c.fillStyle = body;
  c.lineWidth = 30;
  c.stroke();
  c.fill();
  c.strokeStyle = '#4a2f63';
  c.lineWidth = 7;
  for (const x of [96, 160]) {
    c.fillStyle = '#fffdf4';
    c.beginPath();
    c.arc(x, 120, 25, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    for (let step = 0; step <= 40; step++) {
      const turn = (step / 40) * Math.PI * 3.6;
      const far = 1 + (step / 40) * 18;
      c.lineTo(x + Math.cos(turn) * far, 120 + Math.sin(turn) * far);
    }
    c.stroke();
  }
  c.lineWidth = 8;
  c.beginPath();
  for (let step = 0; step <= 24; step++)
    c.lineTo(98 + step * 2.5, 169 + Math.sin((step / 24) * Math.PI * 4) * 7);
  c.stroke();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
