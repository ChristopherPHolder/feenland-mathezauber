import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { GardenKit, hash, MomoModel, TINT } from './garden-models';

/** One walk over the three stones takes this long; the scene loops on it. */
export const LAP_SECONDS = 3.2;
/** Momo sets off for the next stone on this beat. */
export const BEAT_SECONDS = 0.8;
/** She does her happy flip on the last stone this long into a lap. */
const FLIP_AT = 2.25;
/** The three stepping stones, left to right. */
const STONE_X = [-1.25, 0, 1.25] as const;
const STONE_COLOURS = [TINT.blank, TINT.cell, TINT.lit] as const;
const MOMO_SCALE = 1.15;
const FIREFLIES = 6;
const DEG = Math.PI / 180;
const PITCH = 30;
const LOOK_Y = 0.55;
/** The shared loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;

/**
 * Where a lap stands at time `t`: which lap it is, the stone Momo is on or hopping to (0 left,
 * 2 right), how much she is shown (she pops in on the first stone and out on the last), and
 * whether her flip on the last stone has started.
 */
export function hopPhase(t: number) {
  const lap = Math.floor(t / LAP_SECONDS);
  const into = t - lap * LAP_SECONDS;
  const stone = Math.min(2, Math.floor(into / BEAT_SECONDS));
  const left = LAP_SECONDS - into;
  const shown = into < 0.2 ? into / 0.2 : left < 0.25 ? left / 0.25 : 1;
  return { lap, stone, shown, flipped: into >= FLIP_AT };
}

/**
 * The garden's loading scene: Momo the moon rabbit hops along three stepping stones under the
 * moon, flips on the last one and starts again, fireflies drifting around her. Under calm
 * motion it holds one posed frame: Momo on the middle stone.
 */
export class GardenLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new GardenKit();
  private readonly momo: MomoModel;
  private readonly moon = new Group();
  private readonly flies: Mesh[] = [];
  private readonly own: (MeshBasicMaterial | MeshStandardMaterial)[] = [];
  private readonly probe = new Vector3();
  private readonly frameBox: readonly Vector3[];
  private lap = -1;
  private stone = -1;
  private flipped = false;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.color = new Color('#cfd6ff');
    this.fill.intensity = 1.5;
    this.sun.color = new Color('#fff3d6');
    this.sun.position.set(-3, 8, 6);
    const kit = this.kit;

    const shadow = this.keep(
      new MeshBasicMaterial({
        map: kit.shadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );
    STONE_X.forEach((x, index) => {
      const material = this.keep(
        new MeshStandardMaterial({
          map: kit.stoneMap,
          color: STONE_COLOURS[index],
          roughness: 0.92,
        }),
      );
      const stone = new Mesh(kit.stone, material);
      stone.position.set(x, 0, 0);
      const under = new Mesh(kit.flat, shadow);
      under.scale.set(1.5, 1, 1.3);
      under.position.set(x, -0.2, 0.05);
      this.scene.add(under, stone);
      // A flower or two beside each stone.
      for (const side of [-1, 1]) {
        const bloom = new Group();
        const tint = side < 0 ? '#bfa8ff' : '#fff2c4';
        for (let petal = 0; petal < 5; petal++) {
          const turn = (petal / 5) * Math.PI * 2;
          bloom.add(
            kit.blob(
              kit.mat(tint, { emissive: tint, emissiveIntensity: 0.25 }),
              0.045,
              0.02,
              0.045,
              Math.cos(turn) * 0.055,
              0,
              Math.sin(turn) * 0.055,
            ),
          );
        }
        bloom.add(kit.blob(kit.mat('#ffc95e'), 0.03, 0.025, 0.03));
        bloom.position.set(
          x + side * (0.5 + hash(index, side + 2) * 0.08),
          -0.1,
          0.34 * side * (hash(index, side + 5) - 0.2),
        );
        this.scene.add(bloom);
      }
    });

    // The moon, low behind the stones, with a soft halo.
    const disc = new Mesh(kit.disc, this.keep(new MeshBasicMaterial({ color: TINT.moon })));
    disc.rotation.x = Math.PI / 2 - PITCH * DEG;
    disc.scale.setScalar(0.5);
    const halo = new Mesh(
      kit.flat,
      this.keep(
        new MeshBasicMaterial({
          map: kit.glowMap,
          color: TINT.moon,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      ),
    );
    halo.rotation.x = Math.PI / 2 - PITCH * DEG;
    halo.scale.setScalar(2.6);
    halo.position.z = -0.02;
    this.moon.add(halo, disc);
    this.moon.position.set(0.95, 1.75, -1.6);
    this.scene.add(this.moon);

    const glow = this.keep(
      new MeshBasicMaterial({
        map: kit.glowMap,
        color: TINT.firefly,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    for (let i = 0; i < FIREFLIES; i++) {
      const fly = new Mesh(kit.flat, glow);
      fly.rotation.x = Math.PI / 2 - PITCH * DEG;
      this.flies.push(fly);
      this.scene.add(fly);
    }

    this.momo = new MomoModel(kit);
    this.momo.root.scale.setScalar(MOMO_SCALE);
    this.momo.shadow.scale.setScalar(0.62);
    this.own.push(this.momo.shadow.material as MeshBasicMaterial);
    this.scene.add(this.momo.shadow, this.momo.root);
    this.momo.place(STONE_X[1], 0, 0);

    this.frameBox = [
      new Vector3(STONE_X[0] - 0.75, -0.15, 0.5),
      new Vector3(STONE_X[2] + 0.75, -0.15, 0.5),
      new Vector3(0, 2.3, -1.6),
    ];
  }

  setState(_: null) {}

  private keep<M extends MeshBasicMaterial | MeshStandardMaterial>(material: M): M {
    this.own.push(material);
    return material;
  }

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill, the stones just above it.
    const { width, height } = this;
    const top = height * 0.08;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.9, y: floor - top };
    let distance = 7;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 90) {
      distance *= 1.03;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(
      0,
      LOOK_Y + Math.sin(PITCH * DEG) * distance,
      Math.cos(PITCH * DEG) * distance,
    );
    camera.lookAt(0, LOOK_Y, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of this.frameBox) {
      const { x, y } = this.probe.copy(point).project(camera);
      const px = ((x + 1) / 2) * this.width;
      const py = ((1 - y) / 2) * this.height;
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const calm = this.calm;
    const momo = this.momo;
    let shown = 1;
    if (calm) {
      if (this.stone !== 1 || this.lap !== -1) {
        momo.place(STONE_X[1], 0, 0);
        momo.facing = 0.35;
        this.stone = 1;
        this.lap = -1;
      }
    } else {
      const phase = hopPhase(t);
      shown = phase.shown;
      if (phase.lap !== this.lap) {
        this.lap = phase.lap;
        this.stone = 0;
        this.flipped = false;
        momo.place(STONE_X[0], 0, 0);
        momo.facing = Math.PI / 2;
      }
      if (phase.stone !== this.stone) {
        this.stone = phase.stone;
        momo.hopTo(STONE_X[phase.stone], 0, 0);
      }
      if (phase.flipped && !this.flipped) {
        this.flipped = true;
        momo.facing = 0.2;
        momo.flip();
      }
    }
    momo.update(dt, calm);
    momo.root.scale.setScalar(MOMO_SCALE * Math.max(0.001, shown));
    const { x, y, z } = momo.root.position;
    const lift = Math.max(0, y);
    momo.shadow.position.set(x, 0.012, z);
    momo.shadow.scale.setScalar(0.62 * shown * (1 - Math.min(0.5, lift * 0.4)));
    (momo.shadow.material as MeshBasicMaterial).opacity = 0.7 - Math.min(0.4, lift * 0.35);

    this.moon.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 1.1) * 0.03);
    const time = calm ? 0 : t;
    for (let i = 0; i < this.flies.length; i++) {
      const fly = this.flies[i]!;
      const turn = hash(i, 1) * Math.PI * 2 + time * (0.35 + hash(i, 2) * 0.35);
      const reach = 1.1 + hash(i, 3) * 1.0;
      fly.position.set(
        Math.cos(turn) * reach,
        0.55 + hash(i, 4) * 1.2 + Math.sin(time * 1.3 + i * 2.1) * 0.12,
        -0.9 + Math.sin(turn) * 0.7,
      );
      const blink = calm ? 0.85 : 0.6 + 0.4 * Math.sin(time * 2.6 + i * 1.7);
      fly.scale.setScalar(0.2 + 0.12 * blink);
    }
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
    for (const material of this.own) material.dispose();
  }
}
