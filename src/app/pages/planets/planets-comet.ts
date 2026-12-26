import { type CanvasTexture, type Scene, Vector3 } from 'three';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import { type ParticleSystem, ParticleShape } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';
import { cometLane, type CometLane, cometPlace } from './planets-comet-way';
import { type PlanetsFrame, SWEEP } from './planets-frame';
import { trackInset } from './planets-layout';
import { makeZip } from './planets-models';

/** What the comet has to know of the picture: its size in pixels, and pixels to one unit. */
export interface CometBox {
  readonly width: number;
  readonly height: number;
  readonly unit: number;
  readonly timed: boolean;
}

/** Zip the comet: far off, on its way, looking round the corner, or racing right through. */
export class CometFlight {
  private readonly zip;
  private lane: CometLane | null = null;
  /** How far it has come on its lane, and how much of it is there. */
  private gone = 0;
  private here = 0;
  /** Looking round the corner before the planets are whirled away. */
  private peeks = 0;
  /** It has raced off from the end of its lane. */
  private ran = false;
  private readonly at = new Vector3();

  constructor(
    scene: Scene,
    kit: Kit,
    glow: CanvasTexture,
    private readonly fx: ParticleSystem,
  ) {
    this.zip = makeZip(kit, glow);
    this.zip.visible = false;
    scene.add(this.zip);
  }
  /** Another size of the picture, or another task. */
  settle(frame: PlanetsFrame, { width, height }: CometBox) {
    this.lane = cometLane(frame, width, height);
  }
  update(frame: PlanetsFrame, since: number, box: CometBox, dt: number, t: number, calm: boolean) {
    const { zip } = this;
    const { look, near, mood } = frame;
    const [w, h] = [box.width / box.unit, box.height / box.unit];
    const [tail, head] = zip.children as [(typeof zip.children)[0], (typeof zip.children)[0]];
    if (since < SWEEP && !calm) {
      this.races(since / (SWEEP * 0.8), w, h, box, t, dt);
      this.here = this.peeks = 0;
      return;
    }
    this.ran = false;

    // Before a task it lurks in the upper corner: its nose looks round the edge of the picture.
    this.peeks = calm ? (look ? 0.7 : 0) : approach(this.peeks, look ? 0.7 : 0, 2.5, dt);
    if (look || this.peeks > 0.02) {
      const size = Math.max(0.62, Math.min(1.15, Math.min(w, h) * 0.13));
      const inset = box.timed ? trackInset(box.height) / box.unit : 0;
      const bob = calm ? 0 : Math.sin(t * 2.6) * 0.07;
      zip.visible = true;
      zip.scale.set(-size, size, size);
      zip.position.set(w / 2 + size * 0.5 - this.peeks * size * 1.35, h / 2 - inset - size * 0.75 + bob, 4); // prettier-ignore
      zip.rotation.z = 0.25;
      tail.rotation.z = head.rotation.z = 0;
      head.scale.x = Math.abs(head.scale.x);
      tail.scale.set(1, 1, 1);
      return;
    }

    // On its way. When the task is done in time it is off again, out of the picture.
    const comes = near !== null && mood === 'play' && !!this.lane;
    if (comes && this.here <= 0.02) this.gone = near;
    const leaves = !comes || near < this.gone - 0.06;
    this.here = calm ? Number(comes) : approach(this.here, leaves ? 0 : 1, leaves ? 4 : 3, dt);
    zip.visible = this.here > 0.02;
    if (!zip.visible || !this.lane) return;
    if (!leaves) this.gone = calm ? near : approach(this.gone, near, 4, dt);
    const { x, y, r, turn } = cometPlace(this.lane, this.gone);
    const size = (r * 2) / box.unit;
    const away = 1 - this.here;
    const bob = calm ? 0 : Math.sin(t * 2.4) * 0.05 * size;
    this.toWorld(x, y, box);
    // Behind the planets and their places.
    zip.position.set(this.at.x, this.at.y + bob + away * 1.2, -2.4);
    zip.scale.setScalar(size * this.here);
    zip.rotation.z = 0;
    const hurry = this.gone > 0.75 && !calm ? Math.sin(t * 30) * 0.05 : 0;
    // It looks where it flies.
    const left = Math.cos(turn) < -0.3;
    head.scale.x = Math.abs(head.scale.x) * (left ? -1 : 1);
    head.rotation.z = Math.sin(turn) * (left ? -0.35 : 0.35) + hurry;
    tail.rotation.z = turn;
    // At first there is only a light; the tail grows.
    const flicker = calm ? 0 : Math.sin(t * 9) * 0.04;
    tail.scale.set(0.6 + this.gone * 1.1 + flicker, 0.95 + this.gone * 0.35, 1);
    if (!calm && !leaves) this.glitter(zip.position, turn, size, dt, t);
  }

  private toWorld(x: number, y: number, { width, height, unit }: CometBox) {
    this.at.set((x - width / 2) / unit, (height / 2 - y) / unit, 0);
  }
  /** Right through the middle, down to the lower left: from the upper right or from its lane. */
  private races(way: number, w: number, h: number, box: CometBox, t: number, dt: number) {
    const { zip } = this;
    const [tail, head] = zip.children as [(typeof zip.children)[0], (typeof zip.children)[0]];
    if (this.here > 0.5) this.ran = true;
    const size = Math.max(0.62, Math.min(1.15, Math.min(w, h) * 0.13)) * 1.7;
    zip.visible = way < 1.25;
    zip.position.set(w * (0.62 - way * 1.35), h * (0.42 - way * 0.82), 5);
    zip.rotation.z = 0.55;
    tail.rotation.z = head.rotation.z = 0;
    head.scale.x = Math.abs(head.scale.x);
    tail.scale.set(1, 1, 1);
    let grown = size;
    if (this.ran && this.lane) {
      // From where it was, straight on past the Sun.
      const { x, y, r } = cometPlace(this.lane, 1);
      this.toWorld(x, y, box);
      const [far, deep] = [-w / 2 - size * 2 - this.at.x, -h * 0.42 - this.at.y];
      const k = way ** 1.5;
      zip.position.set(this.at.x + far * k, this.at.y + deep * k, 5);
      zip.rotation.z = Math.atan2(-deep, -far);
      const small = (r * 2) / box.unit;
      grown = small + (size - small) * smooth(clamp01(way / 0.3));
    }
    // Mirrored: it is made to fly to the right, and here it comes the other way.
    zip.scale.set(-grown, grown, grown);
    this.trail(zip.position, dt, t);
  }
  private glitter({ x, y }: Vector3, turn: number, size: number, dt: number, t: number) {
    const often = 2 + this.gone * 8;
    if (Math.floor(t * often) === Math.floor((t - dt) * often)) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 1.1;
    spec.size = 0.12 + size * 0.14;
    spec.cover = 0.1;
    spec.color.set('#d6f6ff');
    const back = size * (0.6 + Math.random() * 1.2);
    const off = (Math.random() - 0.5) * size * 0.5;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    this.fx.emit(x - c * back - s * off, y - s * back + c * off, -2.6, -c * 0.25, -s * 0.25, 0);
  }
  private trail({ x, y, z }: Vector3, dt: number, t: number) {
    if (Math.floor(t * 50) === Math.floor((t - dt) * 50)) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.9;
    spec.size = 0.42;
    spec.cover = 0.1;
    for (let n = 0; n < 3; n++) {
      spec.color.set(n ? '#bff0ff' : '#fff6c8');
      const off = Math.sin(t * 90 + n * 2) * 0.7;
      this.fx.emit(x + off, y + Math.cos(t * 70 + n) * 0.6, z - 0.5, 1 + off, 0.8, 0);
    }
  }
}
