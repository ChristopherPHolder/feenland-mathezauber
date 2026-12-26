import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  type DirectionalLight,
  Float32BufferAttribute,
  Group,
  type HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three';
import { made } from '../../shared/bits/bits-solid';
import { easeOutBack } from '../../shared/three/motion';
import { turnOf } from '../../shared/three/time-gone';
import type { Kit } from '../../shared/three/toy-kit';
import { lanternsOf } from './farm-evening';
import type { Layout, Spot } from './farm-layout';
import { lanternBits } from './farm-pictures';

const MOST = 16;
/** A lamp hangs so high on its pole. */
const HIGH = 0.62;
const matrix = new Matrix4();
const color = new Color();
/** The sky and the sun in the morning, in the golden hour and when the sun has set. */
const SKY = ['#eaf7ff', '#ffe0ae', '#b3a9f5'].map((one) => new Color(one));
const SUN = ['#fff3d6', '#ffb64f', '#ff9d8c'].map((one) => new Color(one));
const MOON = new Color('#6f86e8');

const between = (tones: readonly Color[], gone: number, into: Color): Color => {
  const at = Math.min(tones.length - 1.0001, gone * (tones.length - 1));
  return into.lerpColors(tones[Math.floor(at)]!, tones[Math.floor(at) + 1]!, at % 1);
};

/** A pool of light on the ground, bright in the middle. */
function pool(): BufferGeometry {
  const geometry = new BufferGeometry();
  const place = [0, 0, 0];
  const tint = [1, 1, 1];
  const index: number[] = [];
  const rings = [
    [0.35, 0.5],
    [0.7, 0.14],
    [1, 0],
  ] as const;
  for (const [r, light] of rings)
    for (let n = 0; n < 24; n++) {
      const turn = (n / 24) * Math.PI * 2;
      place.push(Math.cos(turn) * r, 0, Math.sin(turn) * r);
      tint.push(light, light, light);
    }
  for (let n = 0; n < 24; n++) {
    const next = (n + 1) % 24;
    index.push(0, 1 + next, 1 + n);
    for (let ring = 0; ring < 2; ring++) {
      const [a, b] = [1 + ring * 24, 25 + ring * 24];
      index.push(a + n, a + next, b + n, a + next, b + next, b + n);
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(place, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(tint, 3));
  geometry.setIndex(index);
  return geometry;
}

/**
 * The time as the evening: the sun goes down, so the shadows get longer and the light golden and
 * then violet, and the lanterns on the fence come on one by one. In the morning it is all over.
 */
export class FarmDusk {
  readonly root = new Group();
  private readonly glow = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly lamps: InstancedMesh;
  private readonly pools: InstancedMesh;
  private readonly poles: InstancedMesh;
  private spots: readonly Spot[] = [];

  constructor(kit: Kit) {
    this.lamps = new InstancedMesh(
      kit.shape('lamp', () => new SphereGeometry(0.09, 12, 9)),
      new MeshBasicMaterial({ toneMapped: false }),
      MOST,
    );
    this.pools = new InstancedMesh(kit.shape('pool', pool), this.glow, MOST);
    const pole = made(kit, 'lantern', () => lanternBits);
    this.poles = new InstancedMesh(pole.geometry, pole.material, MOST);
    this.poles.castShadow = true;
    this.pools.renderOrder = 4;
    for (const mesh of [this.poles, this.lamps, this.pools]) mesh.frustumCulled = false;
    this.root.add(this.poles, this.lamps, this.pools);
  }

  /** The lanterns stand round the farm, wherever it is on this screen. */
  place(at: Layout) {
    this.spots = lanternsOf(at).slice(0, MOST);
    this.spots.forEach(({ x, z }, n) => this.poles.setMatrixAt(n, matrix.makeTranslation(x, 0, z)));
    this.poles.instanceMatrix.needsUpdate = true;
    for (const mesh of [this.poles, this.lamps, this.pools]) mesh.count = this.spots.length;
  }

  /** `gone` is the share of the day that is over, `dark` the short night between two days. */
  update(
    gone: number,
    dark: number,
    t: number,
    calm: boolean,
    sun: DirectionalLight,
    day: HemisphereLight,
  ) {
    const late = Math.max(0, gone - 0.5) * 2;
    between(SKY, gone, day.color).lerp(MOON, dark);
    day.intensity = 1.35 + late * 0.12 - dark * 0.85;
    between(SUN, gone, sun.color).lerp(MOON, dark);
    sun.intensity = 2 + Math.min(gone, 0.5) * 0.7 - late * 1.15 - dark * 1.4;
    // From high on the left down to low on the right: the shadows sweep over the field.
    const [turn, high] = [-0.79 + gone * 2.1, 0.96 - gone * 0.7];
    sun.position.set(
      Math.sin(turn) * Math.cos(high) * 17,
      Math.sin(high) * 17,
      Math.cos(turn) * Math.cos(high) * 17,
    );
    this.spots.forEach(({ x, z }, n) => {
      const on = turnOf(gone, n + 1, this.spots.length + 1);
      const flares = calm ? on : easeOutBack(on);
      const lit = Math.max(flares, dark * 0.9);
      const flicker = calm ? 1 : 1 + Math.sin(t * 5 + n * 2.3) * 0.04;
      this.lamps.setColorAt(n, color.lerpColors(OFF, ON, Math.min(1, lit)));
      this.lamps.setMatrixAt(n, matrix.makeScale(1, 1.2, 1).setPosition(x, HIGH, z));
      this.pools.setColorAt(
        n,
        color.copy(WARM).multiplyScalar(Math.min(1, lit) * (0.2 + late * 0.25)),
      );
      const wide = Math.max(0.001, 1.25 * lit * flicker);
      this.pools.setMatrixAt(n, matrix.makeScale(wide, 1, wide).setPosition(x, 0.035, z));
    });
    for (const mesh of [this.lamps, this.pools]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const mesh of [this.lamps, this.pools, this.poles]) mesh.dispose();
    (this.lamps.material as MeshBasicMaterial).dispose();
    this.glow.dispose();
  }
}
const [OFF, ON, WARM] = ['#e9e2cf', '#fff2a6', '#ff9d3c'].map((one) => new Color(one)) as [Color, Color, Color]; // prettier-ignore
