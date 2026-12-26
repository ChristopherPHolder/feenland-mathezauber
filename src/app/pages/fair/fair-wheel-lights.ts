import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  type Texture,
  TorusGeometry,
  Mesh,
  Vector3,
} from 'three';
import { approach } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import type { FairFrame } from './fair-frame';
import { BULB_TONES } from './fair-layout';
import { LAMPS, spokeAngle, spokeLit, SPOKES, TURNS } from './fair-wheel';

const DARK = new Color('#4b4478');
const WARM = new Color('#ffe0a0');
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
/** From the spoke that went out last to the first one when the lights come back on. */
const WAVE = 0.5;

/** The lamps and the thin steel of the big wheel; it is only there while the lantern burns. */
export class WheelLights {
  /** One unit is the wheel's radius. */
  readonly root = new Group();
  private readonly ball = new SphereGeometry(1, 10, 8);
  private readonly card = new PlaneGeometry(1, 1);
  private readonly paint = new MeshBasicMaterial({ toneMapped: false });
  private readonly shine: MeshBasicMaterial;
  private readonly bulbs: InstancedMesh;
  private readonly halos: InstancedMesh;
  private readonly levels = new Float32Array(SPOKES).fill(0);
  private readonly matrix = new Matrix4();
  private readonly tint = new Color();
  private readonly tones = BULB_TONES.map((tone) => new Color(tone));
  private wasSolved = false;
  private waveAt = -10;
  private drawn = '';

  constructor(kit: Kit, glow: Texture | null) {
    this.shine = new MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending }); // prettier-ignore
    this.bulbs = new InstancedMesh(this.ball, this.paint, LAMPS.length);
    this.halos = new InstancedMesh(this.card, this.shine, LAMPS.length);
    this.bulbs.frustumCulled = this.halos.frustumCulled = false;
    LAMPS.forEach(({ x, y, size }, n) =>
      this.bulbs.setMatrixAt(n, this.matrix.makeScale(size, size, size).setPosition(x, y, 0.02)),
    );
    const steel = kit.bake('big wheel', () => {
      const group = new Group();
      const paint = kit.mat('#6f62b8');
      for (const [r, thick] of [
        [1, 0.008],
        [0.62, 0.005],
      ] as const)
        group.add(new Mesh(new TorusGeometry(r, thick, 5, 60), paint));
      for (let n = 0; n < SPOKES; n++) {
        const a = spokeAngle(n);
        group.add(kit.rod(paint, new Vector3(), new Vector3(Math.cos(a), Math.sin(a), 0), 0.006));
      }
      // Small and purple: next to the bags it must not look like one of the balls.
      group.add(kit.blob(paint, 0.05, 0.05, 0.05));
      return group;
    });
    this.root.add(steel, this.bulbs, this.halos);
    this.root.visible = false;
  }

  update({ timed, timer, gone: over, solved }: FairFrame, dt: number, t: number, calm: boolean) {
    this.root.visible = timed;
    if (!timed) {
      this.levels.fill(0);
      this.drawn = '';
      return;
    }
    if (solved && !this.wasSolved) this.waveAt = t;
    this.wasSolved = solved;
    const gone = timer === null ? 0 : 1 - timer;
    const { levels } = this;
    let sum = '';
    for (let n = 0; n < SPOKES; n++) {
      const waiting = !calm && t - this.waveAt < ((SPOKES - 1 - TURNS[n]!) / SPOKES) * WAVE && levels[n]! < 0.5; // prettier-ignore
      const on = !over && spokeLit(n, gone) && !waiting;
      levels[n] = calm ? +on : approach(levels[n]!, +on, on ? 14 : 5, dt);
      if (Math.abs(levels[n]! - +on) < 0.004) levels[n] = +on;
      sum += `${levels[n]!.toFixed(3)} `;
    }
    // Between two spokes there is nothing new to draw.
    if (sum === this.drawn) return;
    this.drawn = sum;
    const { bulbs, halos, tint, matrix } = this;
    LAMPS.forEach(({ x, y, size, spoke, cabin }, n) => {
      const level = levels[spoke]!;
      const tone = cabin ? this.tones[spoke % this.tones.length]! : WARM;
      bulbs.setColorAt(n, tint.copy(DARK).lerp(tone, level));
      const wide = size * (cabin ? 6.5 : 5) * level;
      halos.setMatrixAt(n, wide > 0.0005 ? matrix.makeScale(wide, wide, 1).setPosition(x, y, 0.05) : HIDDEN); // prettier-ignore
      halos.setColorAt(n, tint.copy(tone).multiplyScalar(0.5));
    });
    bulbs.instanceColor!.needsUpdate = true;
    halos.instanceColor!.needsUpdate = true;
    halos.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const one of [this.ball, this.card, this.paint, this.shine, this.bulbs, this.halos]) one.dispose(); // prettier-ignore
  }
}
