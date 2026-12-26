import { BufferAttribute, BufferGeometry, DynamicDrawUsage, type Group, Mesh, MeshBasicMaterial } from 'three'; // prettier-ignore
import { approach } from '../../shared/three/motion';
import { type ParticleSystem, ParticleShape } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';
import { alongWay, lengthOf, type Spot } from './jam-layout';
import type { Leaf } from './jam-leaf';
import { makeSnail } from './jam-models';
import { snailWay } from './jam-snail-way';

/** So many pieces the silver trail has. */
const PIECES = 72;
const WIDE = 0.085;
/** Where the trail ends once the snail has bitten holes into the edge. */
const EATEN = 1.3;

/** The snail on the edge of the leaf: the further it is, the more of the time is gone. */
export class SnailTrail {
  private readonly snail: Mesh;
  private readonly shape = new BufferGeometry();
  private readonly silver = new MeshBasicMaterial({ color: '#f2feff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }); // prettier-ignore
  private readonly trail = new Mesh(this.shape, this.silver);
  private readonly places = new BufferAttribute(new Float32Array((PIECES + 1) * 6), 3);
  private way: readonly Spot[] = [];
  private long = 1;
  /** How far it has come, 0 to 1; a little less than 0 is off the leaf. */
  private at = OFF;
  private due = 0;

  constructor(
    leaf: Group,
    kit: Kit,
    private readonly fx: ParticleSystem,
  ) {
    this.snail = makeSnail(kit);
    this.places.setUsage(DynamicDrawUsage);
    this.shape.setAttribute('position', this.places);
    const index: number[] = [];
    for (let n = 0; n < PIECES; n++) {
      const a = n * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.shape.setIndex(index);
    this.trail.frustumCulled = false;
    this.trail.renderOrder = 1;
    this.snail.visible = this.trail.visible = false;
    leaf.add(this.trail, this.snail);
  }
  /** A new leaf, with another way to its flower. */
  settle(leaf: Leaf) {
    this.way = snailWay(leaf);
    this.long = lengthOf(this.way);
    this.at = OFF;
    for (let n = 0; n <= PIECES; n++) {
      const { x, z, dx, dz } = alongWay(this.way, (n / PIECES) * this.long);
      this.places.setXYZ(n * 2, x + dz * WIDE, 0.055, z - dx * WIDE);
      this.places.setXYZ(n * 2 + 1, x - dz * WIDE, 0.055, z + dx * WIDE);
    }
    this.places.needsUpdate = true;
  }
  /**
   * `gone` is the part of the time that has passed, or null when no clock runs; `late` how long the
   * snail has been at the flower, or null.
   */
  update(gone: number | null, late: number | null, dt: number, t: number, calm: boolean) {
    const { snail, trail } = this;
    const to = late !== null ? 1 : (gone ?? OFF);
    // Too late to catch anybody: it slides back the way it came.
    this.at = calm && to !== OFF ? to : approach(this.at, to, to < this.at ? 3.4 : 4, dt);
    snail.visible = this.at > OFF * 0.6;
    trail.visible = snail.visible && this.at > 0;
    if (!snail.visible) return;
    const { x, z, dx, dz } = alongWay(this.way, Math.max(0, this.at) * this.long);
    // It stretches and draws itself together again.
    const pull = calm || late !== null ? 0 : Math.sin(t * 3.4) * 0.07;
    const chew = !calm && late !== null && late < 3.4 ? Math.sin(late * 24) * 0.05 : 0;
    const out = 0.1 + Math.max(0, -this.at) * 6;
    const size = 1.08;
    snail.position.set(x - dz * out, 0.02, z + dx * out);
    snail.rotation.set(-0.35, Math.atan2(-dz, dx), chew);
    snail.scale.set(size * (1 + pull + chew), size * (1 - pull * 0.7 - chew), size);
    const shown = late !== null ? 1 - (EATEN / this.long) * Math.min(1, late) : this.at;
    this.shape.setDrawRange(0, Math.max(0, Math.round(shown * PIECES)) * 6);
    if (calm || gone === null) return;
    // The silver glints now and then.
    this.due += dt * 1.4;
    if (this.due < 1 || this.at < 0.05) return;
    this.due = 0;
    const glint = alongWay(this.way, Math.random() * this.at * this.long);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.color.set('#ffffff');
    spec.size = 0.22;
    spec.life = 0.7;
    spec.cover = 0.3;
    this.fx.emit(glint.x, 0.14, glint.z, 0, 0.1, 0);
  }
  dispose() {
    this.shape.dispose();
    this.silver.dispose();
  }
}
const OFF = -0.08;
