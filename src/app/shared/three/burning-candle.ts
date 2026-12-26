import {
  AdditiveBlending,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three';
import { clamp01, easeOutBack } from './motion';
import { ParticleShape, type ParticleSystem, softDot } from './particles';
import type { Kit } from './toy-kit';
import { dripLength, waxLeft } from './candle-wax';

const DRIPS = 6;
export interface CandleLook {
  /** Radius and height of the new candle, in the world's units. */
  readonly radius: number;
  readonly tall: number;
  readonly wax?: string;
  readonly wax2?: string;
  /** Tilts the flame and its glow towards a camera that looks down. */
  readonly pitch?: number;
}

/**
 * A big candle that really burns down: the wax gets shorter, drips run down its side and a puddle
 * grows round its foot. When it is out, a thread of smoke goes up. It stands on y = 0; the dish
 * under it is the game's own.
 *
 *     candle.update(gone, out, t, calm);
 */
export class BurningCandle extends Group {
  private readonly body: Mesh;
  private readonly runs: InstancedMesh;
  private readonly top = new Group();
  private readonly fire = new Group();
  private readonly flame = new MeshBasicMaterial({ color: '#ffb02e', toneMapped: false });
  private readonly heart = new MeshBasicMaterial({ color: '#fffbe8', toneMapped: false });
  private readonly paint: MeshStandardMaterial;
  private readonly halo = new MeshBasicMaterial({ map: softDot(), color: '#ff9c3c', transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, toneMapped: false }); // prettier-ignore
  private readonly dummy = new Object3D();
  private readonly place = new Vector3();
  private was = 0;
  private flare = 0;
  private outAt = -10;
  private nextSmoke = 0;
  private shone = true;

  constructor(
    kit: Kit,
    private readonly look: CandleLook,
  ) {
    super();
    const { radius: r, wax = '#fff6e0', wax2 = '#ffe6bd', pitch = 0 } = look;
    // Wax lets a little of the light through.
    this.paint = new MeshStandardMaterial({
      color: wax,
      emissive: wax2,
      emissiveIntensity: 0.22,
      roughness: 0.55,
    });
    this.body = kit.can(this.paint, r, 1);
    this.runs = new InstancedMesh(kit.ball, this.paint, DRIPS + 2);
    this.runs.frustumCulled = false;
    const wick = kit.can(kit.mat('#4a3040'), r * 0.09, r * 0.5, 0, r * 0.25, 0);
    const flame = kit.blob(this.flame, r * 0.4, r * 0.85, r * 0.4, 0, r * 1.1, 0);
    const heart = kit.blob(this.heart, r * 0.2, r * 0.42, r * 0.2, 0, r * 0.85, r * 0.24);
    const glow = new Mesh(kit.disc, this.halo);
    glow.scale.setScalar(r * 4.6);
    glow.position.y = r * 1.1;
    glow.rotation.x = -pitch;
    this.fire.add(flame, heart, glow);
    this.top.add(wick, this.fire);
    this.add(this.body, this.runs, this.top);
    this.body.castShadow = true;
    this.update(0, false, 0, true);
  }

  /** The middle of the flame above the candle's foot. */
  get flameAt(): number {
    return this.top.position.y + this.look.radius * 1.1;
  }

  update(gone: number, out: boolean, t: number, calm: boolean) {
    const { radius: r, tall } = this.look;
    const high = tall * waxLeft(gone);
    this.body.scale.y = high;
    this.body.position.y = high / 2;
    this.top.position.y = high;
    this.drip(gone, high);
    // A new candle after a quick answer flares up for a moment.
    if (gone < this.was - 0.004) this.flare = 1;
    this.was = gone;
    this.flare = calm ? 0 : Math.max(0, this.flare - 0.025);
    if (out && this.shone) this.outAt = t;
    this.shone = !out;
    this.fire.visible = !out;
    const weak = 1 - 0.25 * clamp01((gone - 0.7) / 0.3);
    const flick = calm ? 1 : 1 + Math.sin(t * 13 + r * 9) * 0.08 + Math.sin(t * 7.3) * 0.07;
    const big = weak * (1 + easeOutBack(this.flare) * 0.5);
    this.fire.scale.set((2 - flick) * big, flick * big, big);
    this.halo.opacity = 0.5 * weak * flick + this.flare * 0.3;
  }

  private drip(gone: number, high: number) {
    const { runs, dummy } = this;
    const { radius: r, tall } = this.look;
    for (let n = 0; n < DRIPS; n++) {
      // Most of them on the side one sees.
      const turn = Math.PI / 2 + (n % 2 ? 1 : -1) * (0.22 + n * 0.27);
      const long = Math.max(r * 0.2, dripLength(gone, n) * tall);
      dummy.position.set(Math.cos(turn) * r * 0.97, high - long / 2, Math.sin(turn) * r * 0.97);
      dummy.scale.set(r * 0.21, long / 2 + r * 0.12, r * 0.17);
      dummy.updateMatrix();
      runs.setMatrixAt(n, dummy.matrix);
    }
    // The soft rim round the flame, and the puddle round the foot.
    dummy.position.set(0, high, 0);
    dummy.scale.set(r * 1.04, r * 0.16, r * 1.04);
    dummy.updateMatrix();
    runs.setMatrixAt(DRIPS, dummy.matrix);
    dummy.position.set(0, r * 0.04, 0);
    dummy.scale.set(r * (1 + gone * 0.75), r * (0.08 + gone * 0.2), r * (1 + gone * 0.75));
    dummy.updateMatrix();
    runs.setMatrixAt(DRIPS + 1, dummy.matrix);
    runs.instanceMatrix.needsUpdate = true;
  }

  /** The thread of smoke after it has gone out. */
  smoke(fx: ParticleSystem, t: number) {
    if (this.shone || t < this.nextSmoke || t - this.outAt > 3.5) return;
    this.nextSmoke = t + 0.09;
    const { radius: r } = this.look;
    this.top.getWorldPosition(this.place);
    const spec = fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 1.8;
    spec.size = r * 0.6;
    spec.grow = 1.8;
    spec.alpha = 0.55;
    spec.cover = 0.5;
    spec.color.set('#d8d4ea');
    const { x, y, z } = this.place;
    fx.emit(x + Math.sin(t * 5) * r * 0.12, y + r * 0.5, z, Math.sin(t * 2.4) * r * 0.3, r * 2.2, 0); // prettier-ignore
  }

  /** The shapes belong to the kit. */
  override dispose() {
    this.runs.dispose();
    this.halo.map?.dispose();
    for (const one of [this.flame, this.heart, this.halo, this.paint]) one.dispose();
  }
}
