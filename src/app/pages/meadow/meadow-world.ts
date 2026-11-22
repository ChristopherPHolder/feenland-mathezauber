import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Fog,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import { approach, EventCounter, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { framedProgress, FrameWalker, MeadowFrame, pathPoint } from './meadow-frame';
import { pictureCount, tallyGroups } from './meadow-levels';
import { buildCritter, buildFern, Critter, Fern, forgetPaint, paint, pose } from './meadow-models';

const DEG = Math.PI / 180;
/** Fern's signboard: its centre, and the paper sheet the chart is drawn on. */
const BOARD = { x: 1.3, y: 2.05, z: -2.7, width: 5, height: 2.9 };
const PAPER = { width: 4.6, height: 2.5 };
/** The chart area on the paper, in the board's own units (centre at 0, 0). */
const PLOT = { left: -1.85, right: 2.15, bottom: -0.78, top: 1.05 };
const FERN = { x: 4.6, z: -1.3 };
const FIREFLIES = 26;
const SPARKS = 18;

interface Walking {
  readonly critter: Critter;
  walk: number;
  last: number;
  counted: boolean;
  cheer: number;
}

interface ChartPart {
  readonly group: Group;
  readonly glow: Mesh;
  /** Bars: the stem and flower that grow towards `target`. */
  readonly stem?: Mesh;
  readonly flower?: Object3D;
  height: number;
  target: number;
}

/**
 * The meadow in 3D: a sunny meadow with a winding path, the creatures crossing it with their own
 * walks, Fern the ranger with her clipboard, and her wooden signboard where the chart grows as
 * flower-stem bars, rows of flower pictures or tally sticks. It only draws the frame: every
 * control and all the text live in the page.
 *
 * Creatures carry their start time on the game clock, so they move smoothly between frames.
 * Under calm motion they still cross (counting needs it), slower and without bouncing; Fern
 * nods instead of hopping, and the fireflies glow in place.
 */
export class MeadowWorld extends Stage implements StateWorld<MeadowFrame> {
  private frame?: MeadowFrame;
  /** Game time when the frame arrived, and the page clock then, to move on between frames. */
  private frameAt = 0;
  private readonly walkers = new Map<number, Walking>();
  private readonly fern: Fern;
  private readonly board = new Group();
  private chartKey = '';
  private parts: ChartPart[] = [];
  private gapMarker?: Mesh;
  private readonly labels: TextLabel[] = [];
  private readonly fireflies: InstancedMesh;
  private readonly fireflyMaterial: MeshBasicMaterial;
  private fireflyGlow = 0;
  private readonly sparks: { mesh: Mesh; born: number; from: Vector3; dir: Vector3 }[] = [];
  private readonly counted = new EventCounter();
  private readonly rights = new EventCounter();
  private readonly slips = new EventCounter();
  private nodAt = -10;
  private hopAt = -10;
  private tiltAt = -10;
  private readonly look = new Vector3(0, 0.8, 0);
  private readonly lookTarget = new Vector3(0, 0.8, 0);
  private readonly eye = new Vector3(0, 5, 10);
  private readonly eyeTarget = new Vector3(0, 5, 10);
  private readonly dummy = new Object3D();
  private placed = false;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 38, shadows: true, background: '#cdeaff' });
    this.scene.fog = new Fog('#cdeaff', 18, 40);
    this.fill.intensity = 1.45;
    this.sun.position.set(-5, 11, 7);
    this.sun.shadow.camera.left = -10;
    this.sun.shadow.camera.right = 10;
    this.sun.shadow.camera.top = 8;
    this.sun.shadow.camera.bottom = -6;
    this.buildMeadow();
    this.fern = buildFern();
    this.fern.root.position.set(FERN.x, 0, FERN.z);
    this.fern.root.rotation.y = 0.9 * Math.PI;
    this.fern.root.scale.setScalar(1.15);
    this.scene.add(this.fern.root);
    this.buildBoard();
    this.fireflyMaterial = new MeshBasicMaterial({
      color: '#fff59a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.fireflies = new InstancedMesh(
      new SphereGeometry(0.06, 8, 6),
      this.fireflyMaterial,
      FIREFLIES,
    );
    this.scene.add(this.fireflies);
    const sparkGeometry = new OctahedronGeometry(0.09);
    const sparkMaterial = new MeshBasicMaterial({ color: '#ffe680', transparent: true });
    for (let i = 0; i < SPARKS; i++) {
      const mesh = new Mesh(sparkGeometry, sparkMaterial);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparks.push({ mesh, born: -10, from: new Vector3(), dir: new Vector3() });
    }
  }

  setState(frame: MeadowFrame) {
    const previous = this.frame;
    this.frame = frame;
    this.frameAt = this.elapsed;
    if (this.counted.take(frame.counted)) this.nodAt = this.elapsed;
    if (this.rights.take(frame.rights)) this.hopAt = this.elapsed;
    if (this.slips.take(frame.slips)) this.tiltAt = this.elapsed;
    this.syncWalkers(frame);
    this.syncChart(frame);
    if (!previous || previous.phase !== frame.phase) this.aimCamera();
    if (!this.placed) {
      this.eye.copy(this.eyeTarget);
      this.look.copy(this.lookTarget);
      this.placed = true;
    }
  }

  override dispose() {
    for (const label of this.labels) label.texture.dispose();
    super.dispose();
    forgetPaint();
  }

  // ---- The meadow ---------------------------------------------------------------------------

  private buildMeadow() {
    const ground = new Mesh(new PlaneGeometry(80, 60), paint('#8fd07a', { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    for (const [x, z, r, color] of [
      [-12, -16, 9, '#a5dc8c'],
      [6, -20, 12, '#9ad482'],
      [20, -14, 8, '#b2e29a'],
    ] as const) {
      const hill = new Mesh(new SphereGeometry(r, 32, 16), paint(color, { roughness: 1 }));
      hill.scale.y = 0.35;
      hill.position.set(x, 0, z);
      this.scene.add(hill);
    }
    this.scene.add(this.ribbon(1.5, '#c9a66b', 0.01), this.ribbon(1.15, '#ecd7a6', 0.02));
    // Trees at the back of the meadow.
    for (const [x, z, size] of [
      [-6.5, -5.5, 1.1],
      [-3.5, -7, 1.4],
      [6.8, -5, 1.2],
      [9, -7.5, 1.5],
      [-9.5, -4, 1],
    ] as const) {
      const trunk = new Mesh(
        new CylinderGeometry(0.16 * size, 0.22 * size, 1.4 * size, 10),
        paint('#8a5a33'),
      );
      trunk.position.set(x, 0.7 * size, z);
      const crown = new Mesh(new SphereGeometry(1 * size, 18, 14), paint('#5aa848'));
      crown.position.set(x, 1.9 * size, z);
      crown.scale.set(1, 0.9, 1);
      trunk.castShadow = crown.castShadow = true;
      this.scene.add(trunk, crown);
    }
    // Flowers and grass tufts, kept off the path.
    const petals = ['#f4a0c0', '#ffd23f', '#fffaf0', '#b9a3e3', '#ff9a6a'];
    let seed = 7;
    const random = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const flowerGeometry = new SphereGeometry(0.09, 8, 6);
    const flowers = new InstancedMesh(
      flowerGeometry,
      new MeshStandardMaterial({ roughness: 0.8 }),
      90,
    );
    const tufts = new InstancedMesh(new ConeGeometry(0.06, 0.32, 5), paint('#5aa848'), 160);
    let f = 0;
    let g = 0;
    for (let i = 0; i < 400 && (f < 90 || g < 160); i++) {
      const x = -11 + random() * 22;
      const z = -4.5 + random() * 9;
      const onPath = Math.abs(z - pathPoint((x + 7.2) / 14.4).z) < 1.1;
      const underBoard = Math.abs(x - BOARD.x) < 2.8 && Math.abs(z - BOARD.z) < 0.5;
      if (onPath || underBoard) continue;
      this.dummy.rotation.set(0, random() * 6, (random() - 0.5) * 0.4);
      if (f < 90 && random() < 0.4) {
        this.dummy.position.set(x, 0.12, z);
        this.dummy.scale.setScalar(0.7 + random() * 0.6);
        this.dummy.updateMatrix();
        flowers.setMatrixAt(f, this.dummy.matrix);
        flowers.setColorAt(f, paint(petals[f % petals.length]).color);
        f++;
      } else if (g < 160) {
        this.dummy.position.set(x, 0.14, z);
        this.dummy.scale.setScalar(0.8 + random() * 0.8);
        this.dummy.updateMatrix();
        tufts.setMatrixAt(g, this.dummy.matrix);
        g++;
      }
    }
    flowers.count = f;
    tufts.count = g;
    this.scene.add(flowers, tufts);
  }

  /** A flat strip along the path, `width` wide. */
  private ribbon(width: number, color: string, y: number) {
    const steps = 60;
    const positions: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = -0.15 + (i / steps) * 1.3;
      const { x, z, heading } = pathPoint(p);
      const nx = -Math.sin(heading) * (width / 2);
      const nz = Math.cos(heading) * (width / 2);
      positions.push(x + nx, y, z + nz, x - nx, y, z - nz);
      if (i < steps) {
        const a = i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const strip = new Mesh(geometry, paint(color, { roughness: 1, side: DoubleSide }));
    strip.receiveShadow = true;
    return strip;
  }

  // ---- The signboard ------------------------------------------------------------------------

  private buildBoard() {
    const wood = paint('#a06a38', { roughness: 0.9 });
    const frame = new Mesh(new BoxGeometry(BOARD.width, BOARD.height, 0.14), wood);
    frame.castShadow = true;
    const paper = new Mesh(
      new PlaneGeometry(PAPER.width, PAPER.height),
      paint('#fffaf0', { roughness: 1 }),
    );
    paper.position.z = 0.075;
    const roof = new Mesh(new BoxGeometry(BOARD.width + 0.4, 0.14, 0.4), paint('#7a4a22'));
    roof.position.set(0, BOARD.height / 2 + 0.07, 0.05);
    this.board.add(frame, paper, roof);
    for (const x of [-BOARD.width / 2 + 0.3, BOARD.width / 2 - 0.3]) {
      const post = new Mesh(new BoxGeometry(0.18, BOARD.y, 0.18), wood);
      post.position.set(x, -BOARD.y / 2, -0.02);
      post.castShadow = true;
      this.board.add(post);
    }
    this.board.position.set(BOARD.x, BOARD.y, BOARD.z);
    this.board.rotation.y = -6 * DEG;
    this.scene.add(this.board);
  }

  private syncChart(frame: MeadowFrame) {
    const key = [frame.chart, frame.scale, frame.top, frame.kinds.join()].join('|');
    if (key !== this.chartKey) {
      this.chartKey = key;
      this.buildChart(frame);
    }
    const count = frame.kinds.length;
    this.parts.forEach((part, index) => {
      const value = frame.values[index] ?? 0;
      part.glow.visible = frame.highlight.includes(index);
      if (frame.chart === 'bar') part.target = value / frame.top;
      else if (
        part.group.userData['value'] !== value ||
        part.group.userData['shown'] !== frame.values.length
      ) {
        part.group.userData['value'] = value;
        part.group.userData['shown'] = frame.values.length;
        this.fillRow(part, frame, frame.values.length ? value : 0, count);
      }
    });
    this.syncGap(frame);
  }

  /** Lays out bars or rows for the frame's categories, with axis numbers and little creatures. */
  private buildChart(frame: MeadowFrame) {
    for (const part of this.parts) {
      this.board.remove(part.group);
      disposeGeometries(part.group);
    }
    for (const label of this.labels.splice(0)) label.texture.dispose();
    if (this.axis) {
      this.board.remove(this.axis);
      disposeGeometries(this.axis);
      this.axis = undefined;
    }
    this.parts = [];
    const count = Math.max(1, frame.kinds.length);
    const width = PLOT.right - PLOT.left;
    const height = PLOT.top - PLOT.bottom;
    if (frame.chart === 'bar') {
      const axis = new Group();
      const line = paint('#6f4422');
      const left = new Mesh(new BoxGeometry(0.04, height + 0.1, 0.02), line);
      left.position.set(PLOT.left, (PLOT.top + PLOT.bottom) / 2, 0.09);
      const base = new Mesh(new BoxGeometry(width, 0.04, 0.02), line);
      base.position.set((PLOT.left + PLOT.right) / 2, PLOT.bottom, 0.09);
      axis.add(left, base);
      for (let tick = 0; tick <= frame.top; tick += frame.scale) {
        const y = PLOT.bottom + (tick / frame.top) * height;
        const label = new TextLabel(String(tick), { width: 128, height: 96, ink: '#3b2a1c' });
        this.labels.push(label);
        const plate = new Mesh(
          new PlaneGeometry(0.32, 0.24),
          new MeshBasicMaterial({ map: label.texture, transparent: true }),
        );
        plate.position.set(PLOT.left - 0.22, y, 0.09);
        const grid = new Mesh(new BoxGeometry(width, 0.012, 0.01), paint('#e2cfae'));
        grid.position.set((PLOT.left + PLOT.right) / 2, y, 0.085);
        axis.add(plate, grid);
      }
      this.board.add(axis);
      this.axis = axis;
    }
    const petals = ['#f4a0c0', '#ffd23f', '#b9a3e3', '#8ec5ee', '#ff9a6a'];
    frame.kinds.forEach((kind, index) => {
      const group = new Group();
      const glow = new Mesh(
        new PlaneGeometry(1, 1),
        new MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0.7 }),
      );
      glow.visible = false;
      const mini = buildCritter(kind);
      mini.root.scale.setScalar(frame.chart === 'bar' ? 0.46 : 0.54);
      mini.root.rotation.y = -Math.PI / 2;
      group.add(glow, mini.root);
      const part: ChartPart = { group, glow, height: 0, target: 0 };
      if (frame.chart === 'bar') {
        const slot = width / count;
        const x = PLOT.left + slot * (index + 0.5);
        glow.scale.set(slot * 0.9, height + 0.1, 1);
        glow.position.set(x, (PLOT.top + PLOT.bottom) / 2, 0.08);
        mini.root.position.set(x - 0.02, PLOT.bottom - 0.32, 0.1);
        const stemGeometry = new BoxGeometry(0.2, 1, 0.06);
        stemGeometry.translate(0, 0.5, 0);
        const stem = new Mesh(stemGeometry, paint('#4f9a3a'));
        stem.position.set(x, PLOT.bottom, 0.12);
        stem.scale.y = 0.001;
        const flower = new Group();
        const heart = new Mesh(new CircleGeometry(0.07, 12), paint('#fff4c2'));
        heart.position.z = 0.02;
        flower.add(heart);
        for (let p = 0; p < 6; p++) {
          const petal = new Mesh(
            new CircleGeometry(0.08, 10),
            paint(petals[index % petals.length]),
          );
          petal.position.set(
            Math.cos((p / 6) * Math.PI * 2) * 0.1,
            Math.sin((p / 6) * Math.PI * 2) * 0.1,
            0.01,
          );
          flower.add(petal);
        }
        flower.position.set(x, PLOT.bottom, 0.16);
        group.add(stem, flower);
        Object.assign(part, { stem, flower });
      } else {
        const row = height / count;
        const y = PLOT.top - row * (index + 0.5);
        glow.scale.set(width + 0.3, row * 0.92, 1);
        glow.position.set((PLOT.left + PLOT.right) / 2, y, 0.08);
        mini.root.position.set(PLOT.left + 0.05, y - 0.12, 0.1);
        group.userData['y'] = y;
        group.userData['row'] = row;
      }
      this.board.add(group);
      this.parts.push(part);
    });
  }

  private axis?: Group;

  /** Redraws one row of flower pictures or tally sticks. */
  private fillRow(part: ChartPart, frame: MeadowFrame, value: number, count: number) {
    const group = part.group;
    for (const child of [...group.children])
      if (child.userData['mark']) {
        group.remove(child);
        if (child instanceof Mesh) child.geometry.dispose();
      }
    const y = group.userData['y'] as number;
    const row = group.userData['row'] as number;
    const start = PLOT.left + 0.55;
    if (frame.chart === 'picture') {
      const { whole, half } = pictureCount(value, frame.scale);
      const slots = Math.ceil(frame.top / frame.scale);
      const step = Math.min(0.38, (PLOT.right - start) / Math.max(1, slots));
      const radius = Math.min(0.17, row * 0.38, step * 0.44);
      const color = paint(
        ['#f4a0c0', '#ffd23f', '#b9a3e3', '#8ec5ee', '#ff9a6a'][this.parts.indexOf(part) % 5],
      );
      for (let i = 0; i < whole + (half ? 1 : 0); i++) {
        const disc = new Mesh(
          new CircleGeometry(radius, 16, 0, i === whole ? Math.PI : Math.PI * 2),
          color,
        );
        disc.rotation.z = i === whole ? Math.PI / 2 : 0;
        disc.position.set(start + step * (i + 0.5), y, 0.1);
        disc.userData['mark'] = true;
        const heart = new Mesh(
          new CircleGeometry(radius * 0.4, 10, 0, i === whole ? Math.PI : Math.PI * 2),
          paint('#fff4c2'),
        );
        heart.rotation.z = disc.rotation.z;
        heart.position.set(disc.position.x, y, 0.11);
        heart.userData['mark'] = true;
        group.add(disc, heart);
      }
      return;
    }
    const groups = tallyGroups(value);
    // Thick dark sticks and a bold crossing line, so a bundle reads at phone size.
    const stick = Math.min(0.5, row * 0.74);
    let x = start;
    for (const marks of groups) {
      for (let m = 0; m < Math.min(4, marks); m++) {
        const line = new Mesh(new BoxGeometry(0.085, stick, 0.01), paint('#2a1c10'));
        line.position.set(x + m * 0.14, y, 0.1);
        line.userData['mark'] = true;
        group.add(line);
      }
      if (marks === 5) {
        const cross = new Mesh(new BoxGeometry(0.64, 0.08, 0.012), paint('#c0392b'));
        cross.position.set(x + 0.21, y, 0.11);
        cross.rotation.z = 0.5;
        cross.userData['mark'] = true;
        group.add(cross);
      }
      x += 0.76;
    }
    void count;
  }

  private syncGap(frame: MeadowFrame) {
    if (this.gapMarker) {
      this.board.remove(this.gapMarker);
      this.gapMarker.geometry.dispose();
      this.gapMarker = undefined;
    }
    if (!frame.gap || frame.chart !== 'bar' || frame.highlight.length !== 2) return;
    const [a, b] = frame.highlight.map((index) => frame.values[index] ?? 0);
    const tall = a >= b ? frame.highlight[0] : frame.highlight[1];
    const height = PLOT.top - PLOT.bottom;
    const low = (Math.min(a, b) / frame.top) * height;
    const high = (Math.max(a, b) / frame.top) * height;
    const slot = (PLOT.right - PLOT.left) / frame.kinds.length;
    const marker = new Mesh(
      new BoxGeometry(slot * 0.6, Math.max(0.02, high - low), 0.04),
      new MeshBasicMaterial({ color: '#e8669a', transparent: true, opacity: 0.45 }),
    );
    marker.position.set(PLOT.left + slot * (tall + 0.5), PLOT.bottom + (low + high) / 2, 0.2);
    this.gapMarker = marker;
    this.board.add(marker);
  }

  // ---- Creatures ----------------------------------------------------------------------------

  private syncWalkers(frame: MeadowFrame) {
    const ids = new Set(frame.walkers.map((walker) => walker.id));
    for (const [id, walking] of this.walkers)
      if (!ids.has(id)) {
        this.scene.remove(walking.critter.root);
        disposeGeometries(walking.critter.root);
        this.walkers.delete(id);
      }
    for (const walker of frame.walkers) {
      let walking = this.walkers.get(walker.id);
      if (!walking) {
        const critter = buildCritter(walker.kind);
        critter.root.scale.setScalar(walker.kind === 'moth' ? 1.15 : 1.25);
        this.scene.add(critter.root);
        walking = { critter, walk: 0, last: -1, counted: walker.counted, cheer: -10 };
        this.walkers.set(walker.id, walking);
      }
      if (walker.counted && !walking.counted) {
        walking.counted = true;
        walking.cheer = this.elapsed;
        this.burst(walking.critter.root.position);
      }
    }
  }

  private gameNow() {
    const frame = this.frame;
    if (!frame) return 0;
    return frame.running ? frame.clock + (this.elapsed - this.frameAt) : frame.clock;
  }

  private placeWalker(
    walker: FrameWalker,
    walking: Walking,
    now: number,
    dt: number,
    calm: boolean,
  ) {
    const p = framedProgress(walker, now);
    const { x, z, heading } = pathPoint(p);
    const root = walking.critter.root;
    root.position.set(x, 0, z);
    root.rotation.y = -heading;
    const moving = Math.abs(p - walking.last) > 1e-5;
    walking.last = p;
    if (moving) walking.walk += dt * (calm ? 0.7 : 1);
    pose(walking.critter, walking.walk, this.elapsed, moving, calm);
    // A happy little jump when counted (a glow under calm motion), then it walks on.
    const since = this.elapsed - walking.cheer;
    if (since < 0.6 && !calm)
      walking.critter.body.position.y += Math.sin((since / 0.6) * Math.PI) * 0.3;
    const fade = p > 1 ? Math.max(0, 1 - (p - 1) / 0.25) : p < 0 ? Math.max(0, 1 + p / 0.1) : 1;
    root.scale.setScalar((walker.kind === 'moth' ? 1.15 : 1.25) * Math.max(0.001, fade));
  }

  private burst(at: Vector3) {
    let made = 0;
    for (const spark of this.sparks) {
      if (this.elapsed - spark.born < 0.8) continue;
      spark.born = this.elapsed;
      spark.from.set(at.x, 0.6, at.z);
      const a = (made / 6) * Math.PI * 2;
      spark.dir.set(Math.cos(a) * 0.9, 1.4 + (made % 2) * 0.4, Math.sin(a) * 0.5);
      if (++made >= 6) break;
    }
  }

  // ---- Camera -------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.aimCamera();
    if (!this.placed) {
      this.eye.copy(this.eyeTarget);
      this.look.copy(this.lookTarget);
    }
  }

  /**
   * While counting, the camera takes in the path (narrow screens crop its ends, so the creatures
   * stay big); for the chart and questions it moves in on Fern and her signboard.
   */
  private aimCamera() {
    const aspect = this.width / this.height;
    const counting = !this.frame || this.frame.phase === 'count';
    const narrow = aspect < 0.85;
    const vertical = Math.tan((this.camera.fov / 2) * DEG);
    const horizontal = vertical * aspect;
    const pitch = (counting ? 27 : 14) * DEG;
    const want = counting
      ? narrow
        ? { width: 7.8, height: 5.4, x: 1.1, y: 2.1, z: -1.2 }
        : { width: aspect < 1.3 ? 10.5 : 14.5, height: 5.4, x: aspect < 1.3 ? 0.6 : 0, y: 1, z: 0 }
      : { width: aspect < 1.6 ? 7.6 : 9.4, height: 3.4, x: 2.3, y: 1.9, z: -2.2 };
    const distance = Math.max(want.width / 2 / horizontal, want.height / 2 / vertical) + 1;
    this.lookTarget.set(want.x, want.y, want.z);
    this.eyeTarget.set(
      want.x,
      want.y + Math.sin(pitch) * distance,
      want.z + Math.cos(pitch) * distance,
    );
  }

  // ---- Frame loop ---------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    const calm = this.calm;
    this.eye.set(
      approach(this.eye.x, this.eyeTarget.x, 2.5, dt),
      approach(this.eye.y, this.eyeTarget.y, 2.5, dt),
      approach(this.eye.z, this.eyeTarget.z, 2.5, dt),
    );
    this.look.set(
      approach(this.look.x, this.lookTarget.x, 2.5, dt),
      approach(this.look.y, this.lookTarget.y, 2.5, dt),
      approach(this.look.z, this.lookTarget.z, 2.5, dt),
    );
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.look);
    if (!frame) return;
    const now = this.gameNow();
    for (const walker of frame.walkers) {
      const walking = this.walkers.get(walker.id);
      if (walking) this.placeWalker(walker, walking, now, frame.running ? dt : 0, calm);
    }
    // Bars grow towards their value.
    for (const part of this.parts) {
      if (!part.stem || !part.flower) continue;
      part.height = calm ? part.target : approach(part.height, part.target, 7, dt);
      const height = part.height * (PLOT.top - PLOT.bottom);
      part.stem.scale.y = Math.max(0.001, height);
      part.flower.position.y = PLOT.bottom + height + 0.02;
      part.flower.visible = part.height > 0.001;
    }
    this.moveFern(t, calm);
    this.moveSparks(t);
    this.moveFireflies(frame.fireflies, dt, t, calm);
  }

  private moveFern(t: number, calm: boolean) {
    const { root, head, arm, wings } = this.fern;
    const hop = t - this.hopAt;
    const nod = t - this.nodAt;
    const tilt = t - this.tiltAt;
    root.position.y = !calm && hop < 0.6 ? Math.sin((hop / 0.6) * Math.PI) * 0.35 : 0;
    root.rotation.z = calm ? 0 : Math.sin(t * 1.4) * 0.025;
    head.rotation.z = nod < 0.4 ? -Math.sin((nod / 0.4) * Math.PI) * 0.25 : 0;
    head.rotation.x = tilt < 0.9 ? Math.sin((tilt / 0.9) * Math.PI) * 0.3 : 0;
    arm.rotation.z = nod < 0.3 ? Math.sin((nod / 0.3) * Math.PI) * 0.25 : 0;
    const beat = calm ? 0 : Math.sin(t * (hop < 0.6 ? 26 : 5)) * (hop < 0.6 ? 0.5 : 0.18);
    wings.forEach((wing, i) => (wing.rotation.y = (i ? 1 : -1) * (0.7 + beat)));
  }

  private moveSparks(t: number) {
    for (const spark of this.sparks) {
      const age = t - spark.born;
      spark.mesh.visible = age >= 0 && age < 0.8;
      if (!spark.mesh.visible) continue;
      const k = smooth(age / 0.8);
      spark.mesh.position.set(
        spark.from.x + spark.dir.x * k,
        spark.from.y + spark.dir.y * k,
        spark.from.z + spark.dir.z * k,
      );
      spark.mesh.rotation.y = age * 6;
      spark.mesh.scale.setScalar(1 - k * 0.8);
    }
  }

  private moveFireflies(on: boolean, dt: number, t: number, calm: boolean) {
    this.fireflyGlow = approach(this.fireflyGlow, on ? 1 : 0, 2, dt);
    this.fireflyMaterial.opacity = this.fireflyGlow * (0.75 + Math.sin(t * 5) * 0.2);
    this.fireflies.visible = this.fireflyGlow > 0.01;
    if (!this.fireflies.visible) return;
    for (let i = 0; i < FIREFLIES; i++) {
      const a = i * 2.39996;
      const drift = calm ? 0 : t * (0.3 + (i % 5) * 0.06);
      this.dummy.position.set(
        Math.cos(a + drift) * (3 + (i % 7) * 0.9) + 0.6,
        0.8 + (i % 4) * 0.55 + (calm ? 0 : Math.sin(t * 1.7 + i) * 0.25),
        -1.5 + Math.sin(a * 1.3 + drift) * 2.6,
      );
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(0.7 + ((i * 37) % 10) / 20);
      this.dummy.updateMatrix();
      this.fireflies.setMatrixAt(i, this.dummy.matrix);
    }
    this.fireflies.instanceMatrix.needsUpdate = true;
  }
}

/** Frees the geometries under a group; the shared materials stay for the next creature. */
function disposeGeometries(root: Object3D) {
  root.traverse((object) => {
    if (object instanceof Mesh) object.geometry.dispose();
  });
}
