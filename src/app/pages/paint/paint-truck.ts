import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  type MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const [STEEL, DARK, WHITE, BLACK] = ['#8b93a8', '#3d3a52', '#ffffff', '#1f1b30'];

/**
 * The road roller with the chameleon at the wheel. It looks along +x, is about one unit long and
 * stands on y = 0. The drum and the chameleon take the colour of the paint.
 */
export class PaintTruck extends Group {
  private readonly drum: Mesh;
  private readonly body: Mesh;
  private readonly rider = new Group();
  private readonly head = new Group();
  private readonly skin: MeshStandardMaterial;
  private readonly wet: MeshStandardMaterial;
  private pot = '';

  constructor(private readonly kit: Kit) {
    super();
    this.skin = kit.painted.clone();
    this.wet = kit.painted.clone();
    this.wet.roughness = 0.25;
    this.drum = this.tinted(
      kit.bake('drum', () => this.buildDrum()),
      this.wet,
    );
    this.drum.position.set(0.34, 0.2, 0);
    this.body = kit.bake('body #ffc21a', () => this.buildBody('#ffc21a'));
    const torso = this.tinted(
      kit.bake('torso', () => this.buildTorso()),
      this.skin,
    );
    const face = this.tinted(
      kit.bake('face', () => this.buildFace()),
      this.skin,
    );
    this.head.add(
      face,
      kit.bake('eyes', () => this.buildEyes()),
    );
    this.head.position.set(0.06, 0.86, 0);
    this.rider.add(torso, this.head);
    this.rider.position.set(-0.16, 0, 0);
    this.add(this.drum, this.body, this.rider);
    this.traverse((one) => {
      one.castShadow = true;
    });
  }
  private tinted(mesh: Mesh, material: MeshStandardMaterial): Mesh {
    mesh.material = material;
    return mesh;
  }

  private buildDrum() {
    const { kit } = this;
    const all = new Group();
    const roll = new Mesh(new CylinderGeometry(0.2, 0.2, 0.56, 28), kit.mat(WHITE!));
    roll.rotation.x = Math.PI / 2;
    all.add(roll);
    // Little marks, so everybody sees it turning
    for (let n = 0; n < 6; n++) {
      const turn = (n / 6) * Math.PI * 2;
      all.add(kit.blob(kit.mat('#dcdcdc'), 0.03, 0.03, 0.2, Math.cos(turn) * 0.19, Math.sin(turn) * 0.19, 0)); // prettier-ignore
    }
    return all;
  }
  private buildBody(color: string) {
    const { kit } = this;
    const all = new Group();
    const mat = kit.mat(color);
    const steel = kit.mat(STEEL!);
    const dark = kit.mat(DARK!);
    for (const z of [-0.33, 0.33])
      all.add(kit.rod(steel, v(0.34, 0.2, z), v(0.02, 0.36, z), 0.035));
    all.add(kit.rod(steel, v(0.03, 0.36, -0.34), v(0.03, 0.36, 0.34), 0.035));
    all.add(kit.blob(mat, 0.4, 0.17, 0.27, -0.2, 0.34, 0));
    all.add(kit.blob(mat, 0.2, 0.15, 0.22, 0.06, 0.42, 0));
    for (const z of [-0.27, 0.27]) {
      const wheel = new Mesh(new CylinderGeometry(0.19, 0.19, 0.13, 24), dark);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(-0.34, 0.19, z);
      const hub = new Mesh(new CylinderGeometry(0.09, 0.09, 0.15, 16), kit.mat(WHITE!));
      hub.rotation.x = Math.PI / 2;
      hub.position.copy(wheel.position);
      all.add(wheel, hub);
    }
    // The tank with the paint, and the wheel to steer with
    all.add(kit.can(kit.mat(WHITE!), 0.13, 0.2, -0.46, 0.54, 0));
    all.add(kit.can(steel, 0.14, 0.03, -0.46, 0.65, 0));
    all.add(kit.rod(dark, v(0.12, 0.5, 0), v(0.05, 0.64, 0), 0.02));
    const wheel = new Mesh(new TorusGeometry(0.1, 0.02, 8, 20), dark);
    wheel.position.set(0.05, 0.65, 0);
    wheel.rotation.set(Math.PI / 2, 0.5, 0);
    all.add(wheel);
    return all;
  }
  private buildTorso() {
    const { kit } = this;
    const all = new Group();
    const mat = kit.mat(WHITE!);
    all.add(kit.blob(mat, 0.15, 0.19, 0.16, 0, 0.62, 0));
    for (const z of [-1, 1]) {
      all.add(kit.rod(mat, v(0.05, 0.68, 0.13 * z), v(0.2, 0.67, 0.09 * z), 0.045));
      all.add(kit.rod(mat, v(0.02, 0.52, 0.13 * z), v(0.16, 0.48, 0.17 * z), 0.05));
    }
    // The curled tail
    const curl = new Mesh(new TorusGeometry(0.11, 0.045, 10, 28, Math.PI * 1.75), mat);
    curl.position.set(-0.2, 0.68, 0);
    curl.rotation.z = -0.4;
    const tip = new Mesh(new TorusGeometry(0.05, 0.035, 8, 20, Math.PI * 1.6), mat);
    tip.position.set(-0.2, 0.7, 0);
    all.add(curl, tip);
    return all;
  }
  private buildFace() {
    const { kit } = this;
    const all = new Group();
    const mat = kit.mat(WHITE!);
    all.add(kit.blob(mat, 0.19, 0.16, 0.17));
    all.add(kit.blob(mat, 0.13, 0.09, 0.13, 0.13, -0.04, 0));
    // The crest at the back of the head, and the round lids of its eyes
    all.add(kit.rod(mat, v(-0.08, 0.05, 0), v(-0.2, 0.2, 0), 0.12, 0.02));
    for (const z of [-1, 1]) all.add(kit.blob(mat, 0.1, 0.1, 0.09, 0.05, 0.08, 0.15 * z));
    return all;
  }
  private buildEyes() {
    const { kit } = this;
    const all = new Group();
    for (const z of [-1, 1]) {
      all.add(kit.blob(kit.mat(WHITE!), 0.062, 0.062, 0.05, 0.09, 0.11, 0.2 * z));
      all.add(kit.blob(kit.mat(BLACK!), 0.034, 0.034, 0.03, 0.125, 0.12, 0.225 * z));
    }
    all.add(kit.blob(kit.mat('#ffb3c0'), 0.03, 0.03, 0.02, 0.17, -0.02, 0.11));
    all.add(kit.blob(kit.mat('#ffb3c0'), 0.03, 0.03, 0.02, 0.17, -0.02, -0.11));
    const mouth = new Mesh(new TorusGeometry(0.07, 0.013, 6, 16, Math.PI), kit.mat(BLACK!));
    mouth.position.set(0.23, -0.03, 0);
    mouth.rotation.set(Math.PI, Math.PI / 2, 0);
    all.add(mouth);
    return all;
  }

  /** The colour of the truck: a pot out of the collection. */
  wear(color: string) {
    if (this.pot === color) return;
    this.pot = color;
    this.body.geometry = this.kit.bake(`body ${color}`, () => this.buildBody(color)).geometry;
  }
  /** The colour that comes next: on the drum at once, in the chameleon's skin a moment later. */
  dip(color: string, share: number) {
    this.wet.color.lerp(TINT.set(color), share);
    this.skin.color.lerp(TINT, share * 0.6);
  }
  /** Drives on by so many units, and rocks a little. */
  pose({
    rolled,
    t,
    mood,
    calm,
  }: {
    rolled: number;
    t: number;
    mood: 'rest' | 'drive' | 'stuck' | 'glad';
    calm: boolean;
  }) {
    // prettier-ignore
    this.drum.rotation.z = -rolled / 0.2;
    if (calm) {
      this.head.rotation.set(0, 0, 0);
      this.rider.position.y = 0;
      return;
    }
    const { head, rider } = this;
    rider.position.y = mood === 'glad' ? Math.abs(Math.sin(t * 7)) * 0.16 : mood === 'drive' ? Math.sin(t * 24) * 0.012 : 0; // prettier-ignore
    head.rotation.y = mood === 'stuck' ? Math.sin(t * 9) * 0.5 : mood === 'drive' ? 0 : Math.sin(t * 1.1) * 0.45; // prettier-ignore
    head.rotation.z = mood === 'glad' ? 0.25 : 0;
  }
  free() {
    this.skin.dispose();
    this.wet.dispose();
  }
}
const TINT = new Color();
