import {
  BufferAttribute,
  BufferGeometry,
  Group,
  MeshStandardMaterial,
  Mesh,
  Points,
  PointsMaterial,
  SphereGeometry,
} from 'three';
import { climateOf } from '../../shared/archipelago/climates';
import { animateLandmark, buildLandmark, type Landmark } from '../../shared/archipelago/landmarks';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';

const FLAKES = 70;
const RADIUS = 0.62;
/** Where the ball's middle is, above the foot. */
const MIDDLE = 0.78;
/** How long the snow whirls after a shake, in seconds. */
const STORM = 5;

/** A snow globe with one island of the games map in it. A shake makes it snow. */
export class SnowGlobe {
  readonly root = new Group();
  private readonly landmark: Landmark;
  private readonly flakes: Points<BufferGeometry, PointsMaterial>;
  private readonly speeds: readonly number[];
  private shakenAt: number;

  constructor(
    kit: Kit,
    readonly place: string,
    now: number,
  ) {
    this.shakenAt = now;
    const climate = climateOf(place);
    const foot = kit.bake(`globe:${place}`, () => {
      const p = new SoftParts(kit);
      p.can('#a8683a', [0, 0.1, 0], 0.62, 0.2)
        .can('#c98a4f', [0, 0.23, 0], 0.54, 0.1)
        .can('#ffcb3d', [0, 0.295, 0], 0.5, 0.05);
      p.ball(climate.grass, [0, MIDDLE - 0.36, 0], [0.5, 0.13, 0.5]);
      return p.group;
    });
    foot.castShadow = true;
    this.landmark = buildLandmark(kit, place);
    this.landmark.root.scale.setScalar(0.155);
    this.landmark.root.position.y = MIDDLE - 0.25;
    this.landmark.root.traverse((part) => (part.castShadow = false));
    const glass = new Mesh(
      new SphereGeometry(RADIUS, 32, 20),
      new MeshStandardMaterial({
        color: '#dff4ff',
        transparent: true,
        opacity: 0.2,
        roughness: 0.05,
        metalness: 0.1,
        depthWrite: false,
      }),
    );
    glass.position.y = MIDDLE;
    // The window's light on the glass.
    const glint = new Mesh(
      new SphereGeometry(0.1, 12, 8).scale(1, 1.5, 0.3),
      new MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffffff',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    );
    glint.position.set(-0.27, MIDDLE + 0.3, 0.44);
    glint.rotation.set(-0.5, -0.5, 0.6);

    const at = new Float32Array(FLAKES * 3);
    this.speeds = Array.from({ length: FLAKES }, () => 0.14 + Math.random() * 0.16);
    const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3));
    this.flakes = new Points(shape, new PointsMaterial({ color: '#ffffff', size: 0.045 }));
    this.flakes.frustumCulled = false;
    for (let i = 0; i < FLAKES; i++) this.drop(i, Math.random() * 2 - 1);
    this.root.add(foot, this.landmark.root, this.flakes, glass, glint);
  }

  shake(now: number) {
    this.shakenAt = now;
  }

  update(dt: number, t: number, calm: boolean) {
    animateLandmark(this.landmark, t, calm);
    const age = t - this.shakenAt;
    const storm = age < STORM ? 1 - age / STORM : 0;
    this.root.rotation.z = calm || age > 0.8 ? 0 : Math.sin(age * 26) * 0.14 * (1 - age / 0.8);
    if (calm) return;
    const at = this.flakes.geometry.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < FLAKES; i++) {
      const x = at.getX(i);
      const z = at.getZ(i);
      const y = at.getY(i) - this.speeds[i]! * dt * (0.5 + storm * 2);
      // The storm drives the flakes round the ball.
      const turn = storm * 3.4 * dt;
      const nx = x * Math.cos(turn) - z * Math.sin(turn);
      const nz = x * Math.sin(turn) + z * Math.cos(turn);
      if (y < MIDDLE - 0.3 || Math.hypot(nx, y - MIDDLE, nz) > RADIUS - 0.05) this.drop(i, 1);
      else at.setXYZ(i, nx, y, nz);
    }
    at.needsUpdate = true;
  }

  /** Puts a flake back inside the ball, at a height between -1 and 1. */
  private drop(i: number, height: number) {
    const r = Math.sqrt(Math.random()) * 0.42;
    const a = Math.random() * Math.PI * 2;
    const y = MIDDLE + Math.max(-0.28, height * Math.sqrt(0.54 * 0.54 - r * r));
    this.flakes.geometry
      .getAttribute('position')
      .setXYZ(i, Math.cos(a) * r, y - Math.random() * 0.1, Math.sin(a) * r);
  }
}
