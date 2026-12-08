import { BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry } from 'three';
import { easeOutBack } from '../../shared/three/motion';
import { stonePlace } from './garden-layout';

type FlatMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

/** How much wider than its arrow the dark outline is, all round. */
const OUTLINE = 0.035;
const EDGE_TINT = '#3a1d5c';

/**
 * A chunky arrow lying on the ground, pointing along +x and `length` long, with a round tail.
 * `grow` fattens it all round: the same arrow a little bigger is its own dark outline.
 */
function chunkyArrow(length: number, grow = 0): BufferGeometry {
  const shaft = 0.075 + grow;
  const head = 0.18 + grow * 1.5;
  const tail = -length / 2 - grow + shaft;
  const neck = length * 0.08 - grow * 0.5;
  const tip = length / 2 + grow * 1.8;
  const shape = new Shape();
  shape.moveTo(tail, -shaft);
  shape.lineTo(neck, -shaft);
  shape.lineTo(neck, -head);
  shape.lineTo(tip, 0);
  shape.lineTo(neck, head);
  shape.lineTo(neck, shaft);
  shape.lineTo(tail, shaft);
  shape.absarc(tail, 0, shaft, Math.PI / 2, (3 * Math.PI) / 2, false);
  return new ShapeGeometry(shape, 6).rotateX(-Math.PI / 2);
}

/**
 * How long an arrow from one stone to a neighbour is, for a step of `dx` columns and `dz` rows:
 * short enough to lie in the gap and stay clear of both numbers.
 */
export function arrowLength(dx: number, dz: number): number {
  if (dx !== 0 && dz !== 0) return 0.5;
  // Numbers are wider than they are tall, so there is more room between two rows.
  return dx !== 0 ? 0.3 : 0.46;
}

/** Arrow shapes by length, made once and shared by every arrow of the garden. */
export class ArrowShapes {
  private readonly shapes = new Map<string, BufferGeometry>();

  get(length: number, outline = false): BufferGeometry {
    const key = `${length}|${outline}`;
    let shape = this.shapes.get(key);
    if (!shape) {
      shape = chunkyArrow(length, outline ? OUTLINE : 0);
      this.shapes.set(key, shape);
    }
    return shape;
  }

  dispose() {
    for (const shape of this.shapes.values()) shape.dispose();
  }
}

/**
 * One arrow on the ground: a coloured body over its dark outline. It lies at the group's place
 * and points along the group's +x; `aim` turns it to a step and gives it the right length.
 */
export class GroundArrow {
  readonly group = new Group();
  readonly body: FlatMesh;
  private readonly edge: FlatMesh;

  constructor(
    private readonly shapes: ArrowShapes,
    color: string,
  ) {
    const material = (tint: string, opacity: number) =>
      new MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false });
    this.edge = new Mesh(shapes.get(0.3, true), material(EDGE_TINT, 0.65));
    this.body = new Mesh(shapes.get(0.3), material(color, 1));
    this.edge.renderOrder = 6;
    this.body.renderOrder = 7;
    this.body.position.y = 0.002;
    this.group.add(this.edge, this.body);
    this.group.visible = false;
  }

  /** Lays the arrow in the gap between a stone at (`x`, `z`) and its neighbour `dx`, `dz` on. */
  aim(x: number, z: number, dx: number, dz: number) {
    const length = arrowLength(dx, dz);
    this.body.geometry = this.shapes.get(length);
    this.edge.geometry = this.shapes.get(length, true);
    this.group.position.x = x + dx / 2;
    this.group.position.z = z + dz / 2;
    this.group.rotation.y = Math.atan2(-dz, dx);
    this.group.visible = true;
  }
}

interface WayArrow {
  readonly arrow: GroundArrow;
  from: number;
  to: number;
  /** When it pops up, and when Momo last hopped over it. */
  shownAt: number;
  passedAt: number;
}

/**
 * The arrows of a way walked on the ground: one in the gap between each pair of the way's
 * stones, pointing along it. They pop up one after another, nudge gently along the way, and
 * each flashes as Momo hops over it.
 */
export class WayArrows {
  readonly root = new Group();
  private readonly arrows: WayArrow[] = [];
  private key = '';
  private readonly tint = new Color('#ffb52e');
  private readonly bright = new Color('#fff3ae');

  constructor(private readonly shapes: ArrowShapes) {}

  /** Lays the arrows along `route`, or clears them away for null. */
  show(route: readonly number[] | null, t: number, first: boolean) {
    const key = route ? route.join('>') : '';
    if (key === this.key) return;
    this.key = key;
    for (const { arrow } of this.arrows) arrow.group.visible = false;
    if (!route) return;
    for (let index = 0; index + 1 < route.length; index++) {
      let entry = this.arrows[index];
      if (!entry) {
        entry = {
          arrow: new GroundArrow(this.shapes, '#ffffff'),
          from: 0,
          to: 0,
          shownAt: -10,
          passedAt: -10,
        };
        this.root.add(entry.arrow.group);
        this.arrows[index] = entry;
      }
      const from = stonePlace(route[index]!);
      const to = stonePlace(route[index + 1]!);
      entry.from = route[index]!;
      entry.to = route[index + 1]!;
      entry.arrow.aim(from.x, from.z, to.x - from.x, to.z - from.z);
      // One after another along the way, once the camera is nearly there.
      entry.shownAt = first ? -10 : t + 0.3 + index * 0.1;
      entry.passedAt = -10;
    }
  }

  /** Momo has hopped over arrow `index`. */
  pass(index: number, t: number) {
    const entry = this.arrows[index];
    if (entry) entry.passedAt = t;
  }

  /** `topOf` says how high a stone's top stands right now: the arrows lie just above. */
  write(t: number, calm: boolean, topOf: (stone: number) => number) {
    for (let index = 0; index < this.arrows.length; index++) {
      const { arrow, from, to, shownAt, passedAt } = this.arrows[index]!;
      if (!arrow.group.visible) continue;
      const pop = calm ? 1 : easeOutBack((t - shownAt) / 0.3);
      const passed = t - passedAt;
      const flash = passed > 0 && passed < 0.5 ? 1 - passed / 0.5 : 0;
      // A slow nudge, each arrow a little after the one before.
      const nudge = calm ? 0 : Math.sin(t * 3.2 - index * 0.9) * 0.036;
      const size = Math.max(0.001, pop) * (1 + flash * 0.3 + nudge);
      arrow.group.scale.set(size, 1, size);
      arrow.group.position.y = Math.max(topOf(from), topOf(to)) + 0.02;
      arrow.body.material.color.copy(this.tint).lerp(this.bright, flash);
    }
  }
}
