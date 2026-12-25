import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { approach, clamp01, easeOutBack } from '../../shared/three/motion';

/** Eyes start to open in the dark from this share of the oil gone. */
const EYES_FROM = 0.4;
const BATS = 11;
/** How long the bats take across the screen. */
const FLIGHT = 1.5;

/**
 * What the dark does in the mine: it closes in from the edges as the lantern's oil runs out, eyes
 * blink in it, and when the lantern goes out a cloud of bats bursts across the cave. The middle of
 * the picture, where the cart and the numbers are, always stays clear.
 */
export class MineDark extends Group {
  private readonly shade: ShaderMaterial;
  private readonly eyes: InstancedMesh;
  private readonly pupils: InstancedMesh;
  private readonly bats: { readonly root: Group; readonly wings: readonly Mesh[] }[] = [];
  /** Where each pair of eyes looks out, set with the camera. */
  private readonly spots: Vector3[] = [];
  private size = 0.05;
  private depth = 0;
  private flewAt = -10;
  /** The bats' path: from here, across to there. */
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly pose = new Matrix4();
  private readonly spot = new Vector3();
  private readonly scaling = new Vector3();
  private readonly turn = new Quaternion();

  constructor() {
    super();
    this.shade = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { depth: { value: 0 }, tint: { value: new Color('#070414') } },
      vertexShader:
        'varying vec2 at; void main() { at = position.xy * 2.0; gl_Position = vec4(at, 0.0, 1.0); }',
      // An oval of light over the cart; the more oil is gone, the tighter it gets.
      fragmentShader: `uniform float depth; uniform vec3 tint; varying vec2 at;
        void main() {
          float r = length((at - vec2(0.0, -0.2)) * vec2(0.82, 0.72));
          float dark = smoothstep(1.02 - 0.42 * depth, 1.42 - 0.42 * depth, r);
          gl_FragColor = vec4(tint, dark * min(1.0, depth * 1.5) * 0.9);
        }`,
    });
    const curtain = new Mesh(new PlaneGeometry(1, 1), this.shade);
    curtain.frustumCulled = false;
    curtain.renderOrder = 20;
    this.eyes = new InstancedMesh(
      new SphereGeometry(1, 10, 8),
      new MeshBasicMaterial({ color: '#ffe45c', depthTest: false, transparent: true }),
      24,
    );
    this.eyes.renderOrder = 21;
    this.eyes.frustumCulled = false;
    this.pupils = new InstancedMesh(
      this.eyes.geometry,
      new MeshBasicMaterial({ color: '#2b1408', depthTest: false, transparent: true }),
      24,
    );
    this.pupils.renderOrder = 22;
    this.pupils.frustumCulled = false;
    const pupil = new MeshBasicMaterial({ color: '#ffe97a' });
    const fur = new MeshBasicMaterial({ color: '#2a1d49', side: 2 });
    const wing = wingShape();
    const body = new SphereGeometry(0.1, 10, 8).scale(1, 1.2, 1);
    const ear = new SphereGeometry(0.035, 6, 5).scale(0.7, 1.8, 0.7);
    const eye = new SphereGeometry(0.022, 6, 5);
    for (let n = 0; n < BATS; n++) {
      const root = new Group();
      const wings = [-1, 1].map((side) => {
        const mesh = new Mesh(wing, fur);
        mesh.scale.x = side;
        mesh.position.x = side * 0.06;
        const tip = new Mesh(ear, fur);
        tip.position.set(side * 0.05, 0.13, 0);
        const look = new Mesh(eye, pupil);
        look.position.set(side * 0.04, 0.04, 0.09);
        root.add(mesh, tip, look);
        return mesh;
      });
      root.add(new Mesh(body, fur));
      root.visible = false;
      this.bats.push({ root, wings });
      this.add(root);
    }
    this.add(curtain, this.eyes, this.pupils);
  }

  /** The bats' way across the screen, and the corners where eyes look out, in world space. */
  aim(spots: readonly Vector3[], size: number, from: Vector3, to: Vector3) {
    this.spots.splice(0, this.spots.length, ...spots);
    this.size = size;
    this.from.copy(from);
    this.to.copy(to);
  }

  fly(t: number) {
    this.flewAt = t;
  }

  /** `gone` is the share of the oil burnt; at 1 the crystals light the cave, so it opens a bit. */
  update(gone: number, dt: number, t: number, calm: boolean) {
    const depth = gone >= 1 ? 0.5 : gone * gone * 0.95;
    this.depth = calm ? depth : approach(this.depth, depth, gone >= 1 ? 2.2 : 5, dt);
    this.shade.uniforms['depth']!.value = this.depth;
    this.visible = this.depth > 0.004;
    if (!this.visible) return;
    this.blink(gone, t, calm);
    this.swarm(t, calm);
  }

  private blink(gone: number, t: number, calm: boolean) {
    const pairs = Math.min(this.spots.length, this.eyes.count / 2);
    for (let n = 0; n < this.eyes.count / 2; n++) {
      const spot = this.spots[n];
      const since = EYES_FROM + (n / Math.max(1, pairs)) * 0.58;
      const open = spot ? clamp01((gone - since) / 0.06) : 0;
      const beat = (t * 0.45 + n * 0.37) % 1;
      const lid = calm || beat > 0.07 ? 1 : 0.08;
      // Pairs of different sizes, some looking sideways.
      const size = this.size * (0.8 + (n % 3) * 0.22) * open;
      for (const side of [-1, 1]) {
        if (spot) this.spot.copy(spot);
        this.spot.x += side * size * 1.5 + (calm ? 0 : Math.sin(t * 0.8 + n * 2) * size * 0.6);
        this.scaling.set(size, Math.max(1e-4, size * 1.15 * lid), size);
        this.pose.compose(this.spot, this.turn, this.scaling);
        const index = n * 2 + (side > 0 ? 1 : 0);
        this.eyes.setMatrixAt(index, this.pose);
        // A slit of a pupil that glances about.
        if (!calm) this.spot.x += Math.sin(t * 1.1 + n * 3) * size * 0.35;
        this.scaling.set(size * 0.3, Math.max(1e-4, size * 0.8 * lid), size);
        this.pose.compose(this.spot, this.turn, this.scaling);
        this.pupils.setMatrixAt(index, this.pose);
      }
    }
    this.eyes.instanceMatrix.needsUpdate = true;
    this.pupils.instanceMatrix.needsUpdate = true;
  }

  private swarm(t: number, calm: boolean) {
    const age = t - this.flewAt;
    const on = !calm && age < FLIGHT + 1;
    this.bats.forEach(({ root, wings }, n) => {
      const k = (age - n * 0.06) / FLIGHT;
      root.visible = on && k > 0 && k < 1;
      if (!root.visible) return;
      const spread = ((n * 7) % BATS) / BATS - 0.5;
      const { from, to } = this;
      root.position.lerpVectors(from, to, k);
      root.position.x += Math.sin(k * 5 + n) * 0.25 + spread * 1.6 * k;
      root.position.y += (spread + 0.35) * 1.3 * k + Math.sin(k * 9 + n * 1.7) * 0.16;
      root.rotation.z = Math.sin(t * 6 + n) * 0.25;
      root.scale.setScalar((0.7 + (n % 3) * 0.28) * easeOutBack(clamp01(k * 6)));
      const beat = Math.sin(t * 26 + n * 1.3) * 0.9;
      wings[0]!.rotation.z = -beat;
      wings[1]!.rotation.z = beat;
    });
  }
}

/** One bat wing with three points, spread to the right. */
function wingShape(): BufferGeometry {
  const rim = [0.02, 0.06, 0.24, 0.2, 0.52, 0.06, 0.38, 0, 0.3, -0.12, 0.17, -0.02, 0.06, -0.08];
  const points: number[] = [];
  for (let n = 0; n < rim.length - 2; n += 2)
    points.push(0, 0, 0, rim[n]!, rim[n + 1]!, 0, rim[n + 2]!, rim[n + 3]!, 0);
  const wing = new BufferGeometry();
  wing.setAttribute('position', new Float32BufferAttribute(points, 3));
  return wing;
}
