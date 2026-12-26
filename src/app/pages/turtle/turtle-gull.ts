import { Group, Mesh, MeshBasicMaterial, type Scene, Shape, ShapeGeometry } from 'three';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { GLIDE, gullPlace, lifted, wayOfGull } from './turtle-gull-way';
import type { Layout } from './turtle-layout';
import { makeGull, makePrey } from './turtle-models';

/** So long the gull takes to swoop past, in seconds. */
const SWOOP = 2.4;
/** Her shadow lies on the tops of the trees. */
const ON = 0.86;

/** The gull over Turtle Land: she comes nearer while the time runs out, and then takes a tile. */
export class GullFlight {
  private readonly root = new Group();
  private readonly gull;
  private readonly prey: Mesh;
  private readonly dark = new MeshBasicMaterial({ color: '#0c3550', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); // prettier-ignore
  private readonly shadow = new Mesh(shadowShape(), this.dark);
  private gone = 0;
  /** From far off, 0, to here, 1. */
  private here = 0;
  private leaves = false;
  private swoopAt = -100;

  constructor(scene: Scene, kit: Kit) {
    this.gull = makeGull(kit);
    this.prey = makePrey(kit);
    const { root } = this.gull;
    root.add(this.prey);
    // Her shadow is drawn by itself: soft and light, so that the fields stay easy to read.
    root.traverse((part) => (part.castShadow = false));
    root.rotation.order = 'YXZ';
    this.root.add(root, this.shadow);
    this.root.visible = false;
    scene.add(this.root);
  }
  /** The time is up. */
  swoop(t: number) {
    this.swoopAt = t;
    this.leaves = false;
  }
  /** `gone` is the part of the time that has passed, or null when no clock runs. */
  update(gone: number | null, at: Layout, dt: number, t: number, calm: boolean) {
    const share = (t - this.swoopAt) / SWOOP;
    if (share < 1) {
      this.swoops(share, at, t);
      this.here = 0;
      return;
    }
    // Laid in time: she turns away, and comes again with the next tile.
    if (this.here > 0.02 && (gone === null || gone < this.gone - 0.06)) this.leaves = true;
    if (this.here <= 0.02 && gone !== null) [this.gone, this.leaves] = [gone, false];
    this.here = approach(this.here, this.leaves || gone === null ? 0 : 1, this.leaves ? 2.6 : 2, dt); // prettier-ignore
    this.root.visible = this.here > 0.02;
    if (!this.root.visible) return;
    if (!this.leaves && gone !== null) this.gone = approach(this.gone, gone, 4, dt);

    const place = gullPlace(at, this.gone, calm ? GLIDE : undefined);
    const far = 1 - this.here;
    const { x, y, z } = lifted(place.x * (1 + far), place.z * (1 + far * 0.8), place.y + far * 2);
    const { root } = this.gull;
    root.position.set(x, y + (calm ? 0 : Math.sin(t * 1.3) * 0.05), z);
    root.scale.setScalar(place.size * (0.4 + 0.6 * this.here));
    root.rotation.set(calm ? 0 : -0.22 * wayOfGull(at), place.turn, 0);
    // Mostly she glides; now and then a few beats.
    const beats = clamp01(Math.sin(t * 1.1) * 2);
    this.flap(calm ? 0.18 : 0.18 + Math.sin(t * 11) * 0.5 * beats);
    this.prey.visible = false;
    this.shade(x, z, place.turn, place.size, (0.12 + 0.13 * this.gone) * this.here);
  }

  /** Past the front of the shell, low in the middle, and off with a tile. */
  private swoops(share: number, at: Layout, t: number) {
    const { root } = this.gull;
    const to = wayOfGull(at);
    const side = (at.width / at.scale / 2 + 2.5) * to;
    const low = Math.cos((share - 0.5) * Math.PI) ** 2;
    const way = { x: (share * 2 - 1) * side, y: 4.2 - low * 2.9, z: at.grid.rows / 2 + 1.1 - (1 - low) * 2.5 }; // prettier-ignore
    // From where her circles ended.
    const last = gullPlace(at, 1);
    const from = lifted(last.x, last.z, last.y);
    const k = smooth(clamp01(share / 0.4));
    const mix = (a: number, b: number) => a + (b - a) * k;
    root.position.set(mix(from.x, way.x), mix(from.y, way.y), mix(from.z, way.z));
    root.scale.setScalar(mix(last.size, 1));
    const [ahead, now] = to > 0 ? [0, last.turn] : [Math.PI, (last.turn + Math.PI * 2) % (Math.PI * 2)]; // prettier-ignore
    root.rotation.set(-0.35 * to, mix(now, ahead), (share < 0.5 ? -1 : 1) * Math.sin(share * Math.PI * 2) ** 2 * 0.35 * k); // prettier-ignore
    this.flap(share < 0.5 ? 0.25 : Math.sin(t * 17) * 0.75);
    this.prey.visible = share > 0.42;
    this.root.visible = true;
    this.shade(root.position.x, root.position.z, ahead, 1, 0.24 * low);
  }
  private flap(turn: number) {
    const [left, right] = this.gull.wings;
    left.rotation.x = turn;
    right.rotation.x = -turn;
  }
  private shade(x: number, z: number, turn: number, size: number, dark: number) {
    const on = lifted(x, z, ON);
    this.shadow.position.set(on.x, on.y, on.z);
    this.shadow.rotation.y = turn;
    this.shadow.scale.setScalar(size * 1.1);
    this.dark.opacity = dark;
  }
  dispose() {
    this.shadow.geometry.dispose();
    this.dark.dispose();
  }
}

/** A gull from above, her beak towards +x. */
function shadowShape(): ShapeGeometry {
  const shape = new Shape();
  shape.moveTo(0.95, 0);
  shape.bezierCurveTo(0.75, 0.22, 0.45, 0.24, 0.3, 0.26);
  shape.bezierCurveTo(0.42, 0.7, 0.2, 1.15, -0.2, 1.42);
  shape.bezierCurveTo(-0.16, 1, -0.2, 0.6, -0.28, 0.26);
  shape.quadraticCurveTo(-0.6, 0.2, -0.95, 0.24);
  shape.lineTo(-0.95, -0.24);
  shape.quadraticCurveTo(-0.6, -0.2, -0.28, -0.26);
  shape.bezierCurveTo(-0.2, -0.6, -0.16, -1, -0.2, -1.42);
  shape.bezierCurveTo(0.2, -1.15, 0.42, -0.7, 0.3, -0.26);
  shape.bezierCurveTo(0.45, -0.24, 0.75, -0.22, 0.95, 0);
  return new ShapeGeometry(shape, 8).rotateX(-Math.PI / 2);
}
