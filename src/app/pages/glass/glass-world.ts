import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, clamp01, easeOutBack, EventCounter, shake } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { disposeTree, Stage } from '../../shared/three/stage';
import { Kit } from '../../shared/three/toy-kit';
import type { StateWorld } from '../../shared/three/three-stage';
import type { Customer } from './glass-levels';
import { GlassArt, GlassFrame, GLASS, paintArt, RAINBOW, trackInset } from './glass-frame';
import { outlineBox, parseOutline, Tower } from './glass-shapes';

import { Kiln } from './glass-kiln';
import { GlassRoom, ROOM_DARK } from './glass-room';
import { buildShelves } from './glass-shelves';
import { buildIris } from './iris-model';
import { SOLID_DISTANCE, SolidModels } from './solid-models';
import { reachOf, type SolidId } from './solid-shapes';
import { lensAt, pathOf, SHELF_TURN, SOLID_FOV, strokesOf } from './solid-view';

const DEG = Math.PI / 180;
/** Height of the middle of the window in the wall. */
const WINDOW_Y = 3.3;
/** Where the turntable stands in front of the wall. */
const TABLE = new Vector3(0, 0, 3.2);
const TABLE_TOP = 0.9;
/** Characters stand on the floor this far in front of the wall. */
const FLOOR_Z = 1.7;
/** Where the window sits on the canvas: its middle, and how much of the canvas it may fill. */
const WINDOW_AIM = { x: 0.5, y: 0.38, w: 0.92, h: 0.7 };
const TOWER_AIM = { x: 0.5, y: 0.52, w: 0.78, h: 0.72 };
/** How big the kiln stands in the room. */
const KILN_SIZE = 0.62;
/** The light of a warm room, and of one whose fire has gone out. */
const WARM = new Color('#fff4e0');
const COLD = new Color('#8fb4ff');
/** How thick the bars of the box round a tower are. */
const CAGE = 0.05;
const CUBE = 0.96;
const ROOM_FOV = 30;
/** The solids' own corner of the workshop, far above the room, so neither gets in the way. */
const SOLIDS_AT = new Vector3(0, 60, 0);

interface View {
  readonly position: Vector3;
  readonly target: Vector3;
  readonly offX: number;
  readonly offY: number;
}

/**
 * The Glass Workshop in 3D, drawn from the game's plain frame and deciding nothing. A plum
 * stone wall holds the window being glazed (the game's own board sits in front of it), the floor
 * catches coloured sunlight through each window once it is fired, the kiln's fire
 * burns down with the time, Iris the glass fairy hovers by the bench and the customer waits on the other
 * side. Finished showpieces hang beside the window. For towers the camera swings down to the
 * turntable, where crystal cubes stack and the tower turns a quarter at a time. Glass solids
 * have a dim corner of their own, seen straight on, so they line up with the game's buttons.
 */
export class GlassWorld extends Stage implements StateWorld<GlassFrame> {
  private frame?: GlassFrame;
  private readonly windowGroup = new Group();
  private readonly frameBars: Mesh[] = [];
  private readonly sky: MeshBasicMaterial;
  private readonly lunette = new Group();
  private readonly sill: Mesh;
  private readonly shaft: Mesh;
  private readonly shaftMaterial: MeshBasicMaterial;
  private readonly patch: Mesh;
  private readonly patchMaterial: MeshBasicMaterial;
  private readonly patchCanvas = document.createElement('canvas');
  private readonly patchTexture: CanvasTexture;
  private readonly kiln = new Kiln();
  private readonly kit = new Kit();
  private readonly room = new GlassRoom(this.kit);
  /** Slot 0 is the light of the kiln's fire. */
  private readonly fx = new ParticleSystem({ capacity: 130, pinned: 1 });
  private readonly breath = new Color('#e8f3ff');
  /** How cold it is: 0 with a fresh fire or no timer, 1 when it is out. */
  private cold = 0;
  private breathAt = 0;
  private readonly iris = buildIris();
  private readonly irisHome = new Vector3();
  private customerGroup = new Group();
  private readonly customerHome = new Vector3();
  private customerKind: Customer | null = null;
  private readonly galleryGroup = new Group();
  private galleryKey = '';
  private galleryShown: readonly GlassArt[] | null = null;
  private readonly table = new Group();
  private readonly turntable = new Group();
  private readonly plate: Mesh;
  private readonly frontGem: Mesh;
  private readonly cubes = new Group();
  /** Cubes just taken away, lifting off the stack before they go. */
  private readonly leaving = new Group();
  /** Faint squares on the plate, one per square of the plan. */
  private readonly footprints = new Group();
  /** The golden edges of the glass box a tower wants to fill. */
  private readonly cage = new Group();
  private cageKey = '';
  private footprintKey = '';
  private readonly footprint = new MeshBasicMaterial({ color: '#f3ecdc' });
  private readonly footprintGeometry = new PlaneGeometry(0.84, 0.84);
  /** Light through a finished tower, spread on the table round the plate. */
  private readonly tableGlow: Mesh;
  private readonly tableGlowMaterial: MeshBasicMaterial;
  private cubeKey = '';
  private cubeTask = -1;
  private readonly cubeGeometry = new BoxGeometry(CUBE, CUBE, CUBE);
  private readonly cubeEdges = new EdgesGeometry(this.cubeGeometry);
  private readonly crystal = new MeshStandardMaterial({
    color: '#a9dbff',
    emissive: '#3d9be0',
    emissiveIntensity: 0.12,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.84,
  });
  /** The same crystal in gold, for squares of a right tower that are the child's own idea. */
  private readonly goldCrystal = new MeshStandardMaterial({
    color: '#ffd34d',
    emissive: '#e09a00',
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.9,
  });
  private readonly goldFootprint = new MeshBasicMaterial({ color: '#ffd34d' });
  private ownKey = '';
  private readonly crystalEdge = new LineBasicMaterial({ color: '#2f4a8a' });
  private readonly sparkles: { mesh: Mesh; born: number; dir: Vector3 }[] = [];
  private readonly fires = new EventCounter();
  private readonly hums = new EventCounter();
  private readonly clinks = new EventCounter();
  private firedAt = -10;
  private humAt = -10;
  private clinkAt = -10;
  private windowSize = { w: 3, h: 3 };
  private turnAngle = 0;
  private turnTarget = 0;
  private lastTurn = 0;
  private sunlight = 0;
  private readonly view = {
    position: new Vector3(0, 4, 9),
    target: new Vector3(0, WINDOW_Y, 0),
    offX: 0,
    offY: 0,
  };
  private wanted: View | null = null;
  private readonly probe = new Vector3();
  private solids: SolidModels | null = null;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: ROOM_FOV, background: ROOM_DARK });
    this.fill.intensity = 1.5;
    this.sun.position.set(3, 9, 8);
    this.sun.intensity = 2;

    this.scene.add(this.room.root, buildShelves(this.kit));

    // The window: lead frame, a bright sky behind clear glass, a sill and a little lunette.
    const lead = new MeshStandardMaterial({ color: '#4a3a62', roughness: 0.5 });
    for (let i = 0; i < 4; i++) {
      const bar = new Mesh(new BoxGeometry(1, 1, 0.22), lead);
      this.frameBars.push(bar);
      this.windowGroup.add(bar);
    }
    this.sky = new MeshBasicMaterial({ color: '#dff1ff' });
    const skyPane = new Mesh(new PlaneGeometry(1, 1), this.sky);
    skyPane.name = 'sky';
    this.windowGroup.add(skyPane);
    this.sill = new Mesh(
      new BoxGeometry(1, 0.16, 0.5),
      new MeshStandardMaterial({ color: '#cbb69a' }),
    );
    this.windowGroup.add(this.sill);
    const lunetteColours = [1, 2, 4, 3, 5];
    lunetteColours.forEach((colour, index) => {
      const slice = new Mesh(
        new CircleGeometry(1, 8, (index * Math.PI) / 5, Math.PI / 5),
        new MeshStandardMaterial({
          color: GLASS[colour],
          emissive: GLASS[colour],
          emissiveIntensity: 0.35,
          roughness: 0.3,
        }),
      );
      this.lunette.add(slice);
    });
    const rim = new Mesh(new TorusGeometry(1, 0.08, 6, 24, Math.PI), lead);
    this.lunette.add(rim);
    this.windowGroup.add(this.lunette);
    this.windowGroup.position.set(0, WINDOW_Y, 0.02);
    this.scene.add(this.windowGroup);

    // Sunlight: a soft shaft from the window down to the floor, and the window's colours on it.
    this.shaftMaterial = new MeshBasicMaterial({
      color: '#fff3b0',
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    });
    this.shaft = new Mesh(new BufferGeometry(), this.shaftMaterial);
    this.patchCanvas.width = 256;
    this.patchCanvas.height = 256;
    this.patchTexture = new CanvasTexture(this.patchCanvas);
    this.patchTexture.colorSpace = SRGBColorSpace;
    this.patchMaterial = new MeshBasicMaterial({
      map: this.patchTexture,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.patch = new Mesh(new PlaneGeometry(1, 1), this.patchMaterial);
    this.patch.rotation.x = -Math.PI / 2;
    this.scene.add(this.shaft, this.patch);

    // The kiln, its fire burning down with the time.
    this.kiln.root.scale.setScalar(KILN_SIZE);
    this.scene.add(this.kiln.root, this.fx);

    // Iris, the glass fairy.
    this.scene.add(this.iris.root);

    this.scene.add(this.galleryGroup);

    // The turntable on its little table, for towers.
    const wood = new MeshStandardMaterial({ color: '#d8a468', roughness: 0.7 });
    const top = new Mesh(new CylinderGeometry(2.6, 2.6, 0.14, 40), wood);
    top.position.y = TABLE_TOP - 0.07;
    const leg = new Mesh(new CylinderGeometry(0.25, 0.4, TABLE_TOP - 0.14, 14), wood);
    leg.position.y = (TABLE_TOP - 0.14) / 2;
    this.table.add(top, leg, inlay(this.kit));
    this.plate = new Mesh(
      new BoxGeometry(1, 0.14, 1),
      new MeshStandardMaterial({ color: '#d9cdb4', roughness: 0.7 }),
    );
    this.plate.position.y = 0.07;
    this.frontGem = new Mesh(
      new OctahedronGeometry(0.16),
      new MeshStandardMaterial({ color: '#f4b740', emissive: '#c98a00', emissiveIntensity: 0.5 }),
    );
    this.cubes.position.y = 0.14;
    this.leaving.position.y = 0.14;
    this.footprints.position.y = 0.142;
    this.cage.position.y = 0.14;
    this.turntable.add(this.plate, this.footprints, this.frontGem, this.cubes, this.leaving);
    this.turntable.add(this.cage);
    const glowTexture = new CanvasTexture(prismCanvas());
    glowTexture.colorSpace = SRGBColorSpace;
    this.tableGlowMaterial = new MeshBasicMaterial({
      map: glowTexture,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.tableGlow = new Mesh(new CircleGeometry(1, 40), this.tableGlowMaterial);
    this.tableGlow.rotation.x = -Math.PI / 2;
    this.tableGlow.position.y = TABLE_TOP + 0.004;
    this.table.add(this.tableGlow);
    this.turntable.position.y = TABLE_TOP;
    this.table.add(this.turntable);
    this.table.position.copy(TABLE);
    this.scene.add(this.table);

    // A pool of sparkles for bursts.
    const sparkleGeometry = new OctahedronGeometry(0.07);
    for (let i = 0; i < 18; i++) {
      const mesh = new Mesh(
        sparkleGeometry,
        new MeshBasicMaterial({ color: RAINBOW[i % RAINBOW.length], transparent: true }),
      );
      mesh.visible = false;
      this.sparkles.push({ mesh, born: -10, dir: new Vector3() });
      this.scene.add(mesh);
    }
  }

  setState(frame: GlassFrame) {
    const previous = this.frame;
    this.frame = frame;
    if (frame.customer !== this.customerKind) this.buildCustomer(frame.customer);
    this.buildGallery(frame.gallery);
    if (frame.mode === 'window') this.sizeWindow(frame);
    if (frame.tower) {
      this.buildTower(frame.tower, frame.task);
      this.showOwn(frame.tower, frame.own, frame.boxed);
      this.buildCage(frame.boxed);
    }
    if (previous?.task !== frame.task) {
      this.sunlight = 0;
      this.room.throwLight(null);
      this.turnAngle = this.turnTarget = 0;
      this.lastTurn = 0;
    }
    const step = (((frame.turn - this.lastTurn) % 4) + 4) % 4;
    if (step) this.turnTarget -= (step === 3 ? -1 : step) * (Math.PI / 2);
    this.lastTurn = frame.turn;
    if (frame.mode === 'solid' && !this.solids) {
      this.solids = new SolidModels();
      this.solids.root.position.copy(SOLIDS_AT);
      this.scene.add(this.solids.root);
    }
    if (previous && (previous.mode === 'solid') !== (frame.mode === 'solid')) this.wanted = null;
    if (this.fires.take(frame.fires)) {
      this.firedAt = this.elapsed;
      this.kiln.fire();
      if (frame.art && frame.mode === 'window') {
        paintArt(this.patchContext(), frame.art, 256, 256, frame.rainbow, true);
        this.room.throwLight(frame.art, frame.rainbow);
      }
      this.patchTexture.needsUpdate = true;
      this.burst(
        frame.mode === 'solid'
          ? this.probe.copy(SOLIDS_AT).setZ(0.8)
          : frame.mode === 'tower'
            ? this.towerTop()
            : this.irisWand(),
      );
    }
    if (this.hums.take(frame.hums)) this.humAt = this.elapsed;
    if (this.clinks.take(frame.clinks)) this.clinkAt = this.elapsed;
    this.aimFor(frame);
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    if (this.frame) this.aimFor(this.frame);
  }

  // ---- Building ---------------------------------------------------------------------------

  /** Shapes the window to the glass on the bench, so the board in front of it lines up. */
  private sizeWindow(frame: GlassFrame) {
    const ratio = artRatio(frame.art, frame);
    const h = ratio > 1.6 ? 3.4 / ratio + 0.9 : 3.2;
    const w = Math.min(6.4, h * ratio);
    if (Math.abs(w - this.windowSize.w) < 0.01 && Math.abs(h - this.windowSize.h) < 0.01) return;
    this.windowSize = { w, h };
    const bar = 0.2;
    const [top, bottom, left, right] = this.frameBars;
    top.scale.set(w + bar * 2, bar, 1);
    top.position.set(0, h / 2 + bar / 2, 0);
    bottom.scale.set(w + bar * 2, bar, 1);
    bottom.position.set(0, -h / 2 - bar / 2, 0);
    left.scale.set(bar, h, 1);
    left.position.set(-w / 2 - bar / 2, 0, 0);
    right.scale.set(bar, h, 1);
    right.position.set(w / 2 + bar / 2, 0, 0);
    const sky = this.windowGroup.getObjectByName('sky')!;
    sky.scale.set(w, h, 1);
    this.sill.scale.set(w + 0.8, 1, 1);
    this.sill.position.set(0, -h / 2 - bar - 0.08, 0.2);
    const r = Math.min(0.9, w / 2.6);
    this.lunette.scale.set(r, r, 1);
    this.lunette.position.set(0, h / 2 + bar, 0);
    // The light: from the window's bottom edge down onto the floor in front of the wall.
    const y0 = WINDOW_Y - h / 2;
    const y1 = WINDOW_Y + h / 2;
    const near = FLOOR_Z - 0.1;
    const far = FLOOR_Z + 1.4 + h * 0.3;
    const spread = w * 0.62;
    this.shaft.geometry.dispose();
    this.shaft.geometry = shaftGeometry(
      [
        [-w / 2, y1, 0.06],
        [w / 2, y1, 0.06],
        [w / 2, y0, 0.06],
        [-w / 2, y0, 0.06],
      ],
      [
        [-spread, 0.02, near],
        [spread, 0.02, near],
        [spread, 0.02, far],
        [-spread, 0.02, far],
      ],
    );
    this.patch.scale.set(spread * 2, far - near, 1);
    this.patch.position.set(0, 0.025, (near + far) / 2);
    this.placeGallery();
  }

  private buildCustomer(kind: Customer) {
    this.scene.remove(this.customerGroup);
    disposeTree(this.customerGroup);
    this.customerGroup = buildCustomer(kind);
    this.customerKind = kind;
    this.scene.add(this.customerGroup);
  }

  private buildGallery(gallery: readonly GlassArt[]) {
    if (gallery === this.galleryShown) return;
    this.galleryShown = gallery;
    const key = JSON.stringify(gallery);
    if (key === this.galleryKey) return;
    this.galleryKey = key;
    for (const child of [...this.galleryGroup.children]) {
      this.galleryGroup.remove(child);
      disposeTree(child);
    }
    const lead = new MeshStandardMaterial({ color: '#4a3a62' });
    gallery.forEach((art) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const context = canvas.getContext('2d');
      if (context && art.kind === 'tower') paintTowerIcon(context, art.tower);
      else if (context && art.kind === 'solid') paintSolidIcon(context, art.solid);
      else if (context) paintArt(context, art, 128, 128);
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      const pane = new Group();
      const back = new Mesh(new BoxGeometry(0.72, 0.72, 0.06), lead);
      const face = new Mesh(
        new PlaneGeometry(0.6, 0.6),
        new MeshStandardMaterial({
          map: texture,
          emissive: '#ffffff',
          emissiveMap: texture,
          emissiveIntensity: 0.35,
        }),
      );
      face.position.z = 0.035;
      pane.add(back, face);
      this.galleryGroup.add(pane);
    });
    this.placeGallery();
  }

  /** Every showpiece hangs beside the window, three to a column, the nearest columns first. */
  private placeGallery() {
    const { w } = this.windowSize;
    this.galleryGroup.children.forEach((pane, index) => {
      const side = index % 2 ? 1 : -1;
      const slot = Math.floor(index / 2);
      const col = Math.floor(slot / 3);
      const row = slot % 3;
      pane.position.set(side * (w / 2 + 0.9 + col * 0.9), WINDOW_Y + 0.9 - row * 0.95, 0.05);
    });
  }

  /**
   * Stacks the cubes. While a child builds, a new cube drops onto its stack and a cube taken
   * away lifts off; a new task's tower simply stands there.
   */
  private buildTower(tower: Tower, task: number) {
    const key = `${tower.w}x${tower.d}:${tower.heights.join('')}`;
    if (key === this.cubeKey && task === this.cubeTask) return;
    const building = task === this.cubeTask;
    const before = new Map(this.cubes.children.map((cube) => [cube.name, cube]));
    this.cubeKey = key;
    this.cubeTask = task;
    for (const child of [...this.leaving.children]) this.leaving.remove(child);
    this.plate.scale.set(tower.w + 0.4, 1, tower.d + 0.4);
    this.frontGem.position.set(0, 0.16, tower.d / 2 + 0.32);
    this.placeFootprints(tower);
    const r = Math.hypot(tower.w, tower.d) / 2 + 0.9;
    this.tableGlow.scale.set(r, r, 1);
    const names = new Set<string>();
    for (let z = 0; z < tower.d; z++)
      for (let x = 0; x < tower.w; x++)
        for (let y = 0; y < tower.heights[z * tower.w + x]; y++) {
          const name = `${x},${y},${z}`;
          names.add(name);
          if (building && before.has(name)) continue;
          const cube = new Mesh(this.cubeGeometry, this.crystal);
          cube.add(new LineSegments(this.cubeEdges, this.crystalEdge));
          cube.name = name;
          cube.position.set(x - (tower.w - 1) / 2, y + CUBE / 2, z - (tower.d - 1) / 2);
          cube.userData['y'] = cube.position.y;
          cube.userData['born'] = building ? this.elapsed : -10;
          this.cubes.add(cube);
        }
    for (const [name, cube] of before) {
      if (building && names.has(name)) continue;
      this.cubes.remove(cube);
      if (!building) continue;
      cube.userData['left'] = this.elapsed;
      this.leaving.add(cube);
    }
  }

  /** Turns the child's own squares gold, cubes and footprint alike, and back again. */
  private showOwn(tower: Tower, own: readonly number[], boxed: Tower | null) {
    const key = `${this.cubeTask}:${this.cubeKey}:${own.join()}:${boxed?.heights.join() ?? ''}`;
    if (key === this.ownKey) return;
    this.ownKey = key;
    for (const cube of this.cubes.children as Mesh[]) {
      const [x, y, z] = cube.name.split(',').map(Number);
      const square = z * tower.w + x;
      const added = y >= (boxed?.heights[square] ?? Infinity);
      cube.material = own.includes(square) || added ? this.goldCrystal : this.crystal;
    }
    this.footprints.children.forEach((square, index) => {
      const gold = own.includes(index);
      (square as Mesh).material = gold ? this.goldFootprint : this.footprint;
      square.scale.setScalar(gold ? 1.17 : 1);
    });
  }

  /** Twelve golden bars round the space the tower wants to fill, as tall as its tallest stack. */
  private buildCage(boxed: Tower | null) {
    const top = boxed ? Math.max(...boxed.heights) : 0;
    const key = boxed ? `${boxed.w}x${boxed.d}x${top}` : '';
    if (key === this.cageKey) return;
    this.cageKey = key;
    for (const bar of [...this.cage.children] as Mesh[]) {
      this.cage.remove(bar);
      bar.geometry.dispose();
    }
    if (!boxed) return;
    const [w, d] = [boxed.w + 0.06, boxed.d + 0.06];
    const add = (size: [number, number, number], at: [number, number, number]) => {
      const bar = new Mesh(new BoxGeometry(...size), this.goldFootprint);
      bar.position.set(...at);
      this.cage.add(bar);
    };
    for (const y of [0.02, top + 0.02])
      for (const side of [-0.5, 0.5]) {
        add([w, CAGE, CAGE], [0, y, side * d]);
        add([CAGE, CAGE, d], [side * w, y, 0]);
      }
    for (const x of [-0.5, 0.5])
      for (const z of [-0.5, 0.5]) add([CAGE, top, CAGE], [x * w, top / 2, z * d]);
  }

  private placeFootprints(tower: Tower) {
    const key = `${tower.w}x${tower.d}`;
    if (key === this.footprintKey) return;
    this.footprintKey = key;
    for (const child of [...this.footprints.children]) this.footprints.remove(child);
    for (let z = 0; z < tower.d; z++)
      for (let x = 0; x < tower.w; x++) {
        const square = new Mesh(this.footprintGeometry, this.footprint);
        square.rotation.x = -Math.PI / 2;
        square.position.set(x - (tower.w - 1) / 2, 0, z - (tower.d - 1) / 2);
        this.footprints.add(square);
      }
  }

  // ---- Camera -----------------------------------------------------------------------------

  private aimFor(frame: GlassFrame) {
    if (this.width < 2 || this.height < 2) return;
    if (frame.mode === 'solid') return;
    if (this.camera.fov !== ROOM_FOV) {
      this.camera.fov = ROOM_FOV;
      this.camera.updateProjectionMatrix();
    }
    const cut = !this.wanted;
    const tower = frame.mode === 'tower' && frame.tower;
    const { w, h } = this.windowSize;
    // Frame the tallest the tower will get, so the view holds still while it is built.
    const top = tower ? Math.max(frame.reach, ...tower.heights, 1) : 1;
    const target = tower
      ? new Vector3(TABLE.x, TABLE_TOP + top * 0.45, TABLE.z)
      : new Vector3(0, WINDOW_Y, 0);
    const pitch = (tower ? 30 : 13) * DEG;
    const corners: Vector3[] = tower
      ? boxCorners(
          target.x,
          TABLE.z,
          Math.hypot(tower.w, tower.d) / 2 + 0.3,
          TABLE_TOP,
          TABLE_TOP + top + 0.2,
        )
      : [
          new Vector3(-w / 2 - 0.25, WINDOW_Y - h / 2 - 0.3, 0),
          new Vector3(w / 2 + 0.25, WINDOW_Y - h / 2 - 0.3, 0),
          new Vector3(-w / 2 - 0.25, WINDOW_Y + h / 2 + 0.2 + Math.min(0.9, w / 2.6), 0),
          new Vector3(w / 2 + 0.25, WINDOW_Y + h / 2 + 0.2 + Math.min(0.9, w / 2.6), 0),
        ];
    // The time track takes the top of the picture: everything moves into what is left under it.
    const full = tower ? TOWER_AIM : WINDOW_AIM;
    const top0 = frame.timed ? trackInset(this.height) / this.height : 0;
    const aim = { ...full, y: top0 + full.y * (1 - top0), h: full.h * (1 - top0) };
    const camera = this.camera;
    camera.clearViewOffset();
    let distance = 4;
    let box = this.project(corners, target, pitch, distance);
    while (
      (box.right - box.left > aim.w * this.width || box.bottom - box.top > aim.h * this.height) &&
      distance < 90
    ) {
      distance *= 1.04;
      box = this.project(corners, target, pitch, distance);
    }
    const position = this.probe
      .set(0, Math.sin(pitch), Math.cos(pitch))
      .multiplyScalar(distance)
      .add(target)
      .clone();
    this.wanted = {
      position,
      target,
      offX: (box.left + box.right) / 2 - aim.x * this.width,
      offY: (box.top + box.bottom) / 2 - aim.y * this.height,
    };
    // Characters stand near the edges of what the camera sees of the floor.
    const reach = Math.min(
      4.6,
      Math.max(1.4, distance * Math.tan(15 * DEG) * this.camera.aspect * 0.6),
    );
    if (tower) {
      const side = Math.hypot(tower.w, tower.d) / 2 + 0.9;
      // Both stay in the picture on a narrow phone, however wide the plate is.
      const edge = distance * Math.tan((ROOM_FOV / 2) * DEG) * this.camera.aspect;
      this.irisHome.set(TABLE.x - Math.min(side, edge - 0.55), TABLE_TOP + 0.75, TABLE.z + 0.2);
      // The customer waits on the table: behind it, only the top of a crown would show.
      this.customerHome.set(TABLE.x + Math.min(side, edge - 0.45), TABLE_TOP, TABLE.z + 0.5);
      this.kiln.root.position.set(TABLE.x + side * 0.72, TABLE_TOP, TABLE.z - 1.9);
    } else {
      this.irisHome.set(-reach, 1.15, FLOOR_Z);
      this.customerHome.set(reach, 0, this.standingZ(target, pitch, distance));
      this.kiln.root.position.set(reach * 0.42, 0.45, 0.8);
    }
    this.customerGroup.position.copy(this.customerHome);
    this.customerGroup.scale.setScalar(tower ? 0.6 : 0.78);
    this.iris.root.position.copy(this.irisHome);
    this.iris.root.scale.setScalar(1);
    this.iris.root.visible = true;
    if (cut || this.calm || this.elapsed < 0.2) this.snapView();
  }

  /**
   * How far in front of the wall the customer stands: as near to the child as the picture shows
   * the feet, because a wide, low window cuts the front of the floor off.
   */
  private standingZ(target: Vector3, pitch: number, distance: number) {
    const feet = new Vector3();
    let z = FLOOR_Z;
    for (; z > 0.75; z -= 0.1) {
      const { bottom } = this.project([feet.set(0, 0, z + 0.4)], target, pitch, distance);
      if (bottom - (this.wanted?.offY ?? 0) < this.height - 4) break;
    }
    return z;
  }

  private project(corners: readonly Vector3[], target: Vector3, pitch: number, distance: number) {
    const camera = this.camera;
    camera.position.set(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(distance).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const corner of corners) {
      const { x, y } = this.probe.copy(corner).project(camera);
      const px = ((x + 1) / 2) * this.width;
      const py = ((1 - y) / 2) * this.height;
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    return box;
  }

  private snapView() {
    if (!this.wanted) return;
    this.view.position.copy(this.wanted.position);
    this.view.target.copy(this.wanted.target);
    this.view.offX = this.wanted.offX;
    this.view.offY = this.wanted.offY;
    this.applyView();
  }

  private applyView() {
    const camera = this.camera;
    camera.position.copy(this.view.position);
    camera.lookAt(this.view.target);
    camera.setViewOffset(
      this.width,
      this.height,
      this.view.offX,
      this.view.offY,
      this.width,
      this.height,
    );
  }

  /**
   * The solids and the camera on them, once per frame: straight on, with the eye where the
   * picture has it, so a point of the picture is the same pixel here.
   */
  private showSolids(frame: GlassFrame) {
    const picture = frame.solids();
    if (!picture || !this.solids) return;
    this.solids.place(picture);
    const camera = this.camera;
    if (camera.fov !== SOLID_FOV) {
      camera.fov = SOLID_FOV;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(SOLIDS_AT).setZ(SOLID_DISTANCE);
    camera.rotation.set(0, 0, 0);
    // Iris watches from a corner that is always free, a little behind the glass.
    const px = (2 * SOLID_DISTANCE * Math.tan((SOLID_FOV / 2) * DEG)) / picture.height;
    const tall = Math.min(picture.width * 0.13, picture.height * 0.16);
    const [ix, iy] = picture.board
      ? [picture.width * 0.92, picture.height * 0.17 + picture.top * 0.8]
      : [picture.width * 0.1, Math.max(picture.height * 0.31, 56 + tall * 0.7) + picture.top];
    this.irisHome.set(
      SOLIDS_AT.x + (ix - picture.lens.x) * px,
      SOLIDS_AT.y - (iy - picture.lens.y) * px,
      -0.6,
    );
    this.iris.root.position.copy(this.irisHome);
    this.iris.root.scale.setScalar(tall * px);
    // On a phone, and in a squarish window like a sideways tablet's, the glass to light needs the
    // whole table: she would hover right behind its corners.
    const roomy = picture.width >= 420 && picture.width >= picture.height * 1.12;
    this.iris.root.visible = !!picture.board || roomy;
    const scale = this.height / picture.height;
    camera.setViewOffset(
      this.width,
      this.height,
      this.width / 2 - picture.lens.x * scale,
      this.height / 2 - picture.lens.y * scale,
      this.width,
      this.height,
    );
  }

  // ---- Motion -----------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    if (frame.mode === 'solid') this.showSolids(frame);
    else if (this.wanted) {
      const rate = calm ? 1000 : 4;
      this.view.position.x = approach(this.view.position.x, this.wanted.position.x, rate, dt);
      this.view.position.y = approach(this.view.position.y, this.wanted.position.y, rate, dt);
      this.view.position.z = approach(this.view.position.z, this.wanted.position.z, rate, dt);
      this.view.target.x = approach(this.view.target.x, this.wanted.target.x, rate, dt);
      this.view.target.y = approach(this.view.target.y, this.wanted.target.y, rate, dt);
      this.view.target.z = approach(this.view.target.z, this.wanted.target.z, rate, dt);
      this.view.offX = approach(this.view.offX, this.wanted.offX, rate, dt);
      this.view.offY = approach(this.view.offY, this.wanted.offY, rate, dt);
      this.applyView();
    }

    const tower = frame.mode === 'tower';
    this.table.visible = tower;
    // The glass to fill and the windows to compare bring their own frames: no second one behind.
    this.windowGroup.visible = frame.mode === 'window' && !frame.framed;
    if (this.solids) this.solids.root.visible = frame.mode === 'solid';

    // Sunlight through a fired window.
    const lit = frame.fired && !tower;
    this.sunlight = approach(this.sunlight, lit ? 1 : 0, lit ? 2.2 : 6, dt);
    this.shaftMaterial.opacity = this.sunlight * 0.08;
    this.patchMaterial.opacity = this.sunlight * 0.7;
    const glow = this.sunlight;
    if (frame.rainbow && !calm) this.sky.color.setHSL((t * 0.15) % 1, 0.7, 0.85);
    else this.sky.color.set('#dff1ff').lerp(SUNNY, glow);

    // A slip makes the window frame hum; a clink makes it ring a little.
    const humming = shake(t, this.humAt, 0.5, 0.06);
    this.windowGroup.position.x = calm ? 0 : humming;
    this.windowGroup.rotation.z = calm ? 0 : shake(t, this.clinkAt, 0.3, 0.004);

    this.burn(frame, dt, t);
    this.room.update({ shining: frame.fired, cold: this.cold, calm }, dt, t);

    const fired = t - this.firedAt;
    this.iris.root.position.y = this.irisHome.y + (calm ? 0 : Math.sin(t * 2.1) * 0.06);
    this.iris.root.rotation.y =
      0.3 + (calm || fired > 1.2 ? 0 : easeOutBack(fired / 1.2) * Math.PI * 2);
    this.iris.head.rotation.y = calm ? 0 : shake(t, this.humAt, 0.7, 0.45);
    const flap = calm ? 0.32 : 0.42 + 0.28 * Math.sin(t * 12);
    this.iris.wings[0].rotation.y = -flap;
    this.iris.wings[1].rotation.y = flap;

    // The customer bobs, and hops for joy at each fired window.
    const hop = fired < 0.8 && !calm ? Math.sin((fired / 0.8) * Math.PI) * 0.4 : 0;
    this.customerGroup.position.y = this.customerHome.y + hop;
    this.customerGroup.rotation.z = calm ? 0 : Math.sin(t * 1.6) * 0.03;

    // The turntable turns a quarter at a time; new cubes drop onto it and bounce.
    this.turnAngle = calm ? this.turnTarget : approach(this.turnAngle, this.turnTarget, 6, dt);
    this.turntable.rotation.y = this.turnAngle;
    const towerGlow = frame.fired && tower ? clamp01(fired * 2) : 0;
    this.crystal.emissiveIntensity = 0.12 + towerGlow * 0.5;
    this.tableGlowMaterial.opacity = towerGlow * (calm ? 0.55 : 0.5 + Math.sin(t * 3) * 0.08);
    this.tableGlow.rotation.z = calm ? 0 : t * 0.2;
    for (const cube of this.cubes.children) {
      const drop = calm ? DROP_TIME : t - (cube.userData['born'] as number);
      const fall = dropFall(drop);
      cube.position.y = (cube.userData['y'] as number) + fall.y;
      cube.scale.set(fall.wide, fall.tall, fall.wide);
    }
    for (const cube of [...this.leaving.children]) {
      const age = (t - (cube.userData['left'] as number)) / LIFT_TIME;
      if (calm || age >= 1) {
        this.leaving.remove(cube);
        continue;
      }
      cube.position.y = (cube.userData['y'] as number) + easeOut(age) * 1.1;
      cube.scale.setScalar(Math.max(0.001, 1 - age * age));
    }

    this.fx.update(dt);

    // Sparkles fly out and fade.
    for (const sparkle of this.sparkles) {
      const age = t - sparkle.born;
      sparkle.mesh.visible = age >= 0 && age < 1.1 && !calm;
      if (!sparkle.mesh.visible) continue;
      sparkle.mesh.position.addScaledVector(sparkle.dir, dt);
      sparkle.dir.y -= dt * 1.6;
      sparkle.mesh.rotation.y += dt * 6;
      (sparkle.mesh.material as Material).opacity = 1 - age / 1.1;
    }
  }

  /** The child's time as the kiln's fire: it burns down, and with it the room gets cold. */
  private burn(frame: GlassFrame, dt: number, t: number) {
    const { calm, fx } = this;
    const goal = frame.kiln === null ? 0 : 1 - frame.kiln;
    this.cold = calm ? goal : approach(this.cold, goal, goal < this.cold ? 6 : 3, dt);
    const cold = this.cold ** 1.4;
    this.sun.color.copy(WARM).lerp(COLD, cold * 0.85);
    this.sun.intensity = 2 - cold * 0.7;
    this.fill.intensity = 1.5 - cold * 0.45;
    const out = frame.kiln === 0;
    this.kiln.update({ heat: 1 - goal, out, calm }, fx, dt, t);
    if (frame.mode === 'solid') fx.hide(0, 1);
    // Iris and her customer shiver; when the fire is out, their breath shows.
    const shiver = calm
      ? 0
      : clamp01((this.cold - 0.65) / 0.3) * (out ? 0.6 + Math.sin(t * 1.9) * 0.4 : 1);
    this.iris.root.position.x = this.irisHome.x + Math.sin(t * 47) * 0.018 * shiver;
    this.iris.root.rotation.z = Math.sin(t * 41) * 0.035 * shiver;
    const customer = this.customerGroup;
    customer.rotation.y = Math.sin(t * 43) * 0.07 * shiver;
    this.breathAt -= dt;
    if (!out || calm || this.breathAt > 0) return;
    this.breathAt = 0.95;
    for (const [from, lift] of [
      [this.iris.root.position, 0.35 * this.iris.root.scale.y],
      [customer.position, 0.9],
    ] as const) {
      // Nobody breathes on a glass solid who is not in its picture.
      const there = from === customer.position ? frame.mode !== 'solid' : this.iris.root.visible;
      if (!there) continue;
      const inward = from.x > (frame.mode === 'solid' ? SOLIDS_AT.x : 0) ? -1 : 1;
      const spec = fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.1;
      spec.size = 0.2;
      spec.grow = 2.6;
      spec.alpha = 0.85;
      spec.cover = 1;
      spec.color.copy(this.breath);
      fx.emit(from.x + inward * 0.2, from.y + lift, from.z + 0.35, inward * 0.5, 0.18, 0.1);
    }
  }

  private burst(from: Vector3) {
    this.sparkles.forEach((sparkle, index) => {
      sparkle.born = this.elapsed + (index % 3) * 0.05;
      sparkle.mesh.position.copy(from);
      const angle = (index / this.sparkles.length) * Math.PI * 2;
      sparkle.dir.set(Math.cos(angle) * 1.6, 1.4 + (index % 4) * 0.4, Math.sin(angle) * 0.8);
    });
  }

  private towerTop() {
    const tower = this.frame?.tower;
    const top = tower ? Math.max(...tower.heights, 1) : 1;
    return new Vector3(TABLE.x, TABLE_TOP + top + 0.3, TABLE.z);
  }

  private irisWand() {
    return this.iris.wandTip.getWorldPosition(new Vector3());
  }

  private patchContext() {
    return this.patchCanvas.getContext('2d')!;
  }

  override dispose() {
    this.fx.dispose();
    this.room.dispose();
    this.kit.dispose();
    this.solids?.dispose();
    this.patchTexture.dispose();
    this.cubeGeometry.dispose();
    this.cubeEdges.dispose();
    this.footprint.dispose();
    this.goldFootprint.dispose();
    this.goldCrystal.dispose();
    this.footprintGeometry.dispose();
    this.tableGlowMaterial.map?.dispose();
    this.tableGlowMaterial.dispose();
    this.crystal.dispose();
    this.crystalEdge.dispose();
    super.dispose();
  }
}

const SUNNY = new Color('#fff6c4');
/** A cube falls this high onto its stack, lands at FALL_TIME and has settled by DROP_TIME. */
const DROP_HEIGHT = 1.6;
const FALL_TIME = 0.2;
const DROP_TIME = 0.5;
const LIFT_TIME = 0.32;

const easeOut = (x: number) => 1 - (1 - x) * (1 - x);

/** Where a dropped cube is `age` seconds after the tap: falling, squashing, a small bounce. */
export function dropFall(age: number): { y: number; tall: number; wide: number } {
  if (age >= DROP_TIME) return { y: 0, tall: 1, wide: 1 };
  if (age < FALL_TIME) {
    const f = Math.max(0, age) / FALL_TIME;
    return { y: DROP_HEIGHT * (1 - f * f), tall: 1.04, wide: 0.97 };
  }
  const b = (age - FALL_TIME) / (DROP_TIME - FALL_TIME);
  const squash = Math.max(0, 1 - b * 3) * 0.14;
  return {
    y: Math.sin(Math.min(1, b * 1.6) * Math.PI) * 0.12 * (1 - b),
    tall: 1 - squash,
    wide: 1 + squash * 0.5,
  };
}

/** Rainbow light fading out from the middle, for a finished tower's glow on the table. */
function prismCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  RAINBOW.forEach((colour, index) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(64, 64);
    c.arc(
      64,
      64,
      64,
      (index / RAINBOW.length) * Math.PI * 2,
      ((index + 1) / RAINBOW.length) * Math.PI * 2,
    );
    c.fill();
  });
  const fade = c.createRadialGradient(64, 64, 10, 64, 64, 64);
  fade.addColorStop(0, '#ffffffff');
  fade.addColorStop(0.55, '#ffffff99');
  fade.addColorStop(1, '#ffffff00');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = fade;
  c.fillRect(0, 0, 128, 128);
  return canvas;
}

/** The width over height of the window for the glass on the bench. */
function artRatio(art: GlassArt | null, frame: GlassFrame): number {
  if (!art) return 1;
  if (art.kind === 'grid') return Math.max(0.6, Math.min(2.2, art.grid.w / art.grid.h));
  if (art.kind === 'pieces') {
    const box = outlineBox(parseOutline(art.rows));
    return Math.max(0.6, Math.min(2.2, (box.w + 1.2) / (box.h + 1.2)));
  }
  return frame.mode === 'tower' ? 1 : 1;
}

/** A ring of coloured glass set into the table top, with a dark edge round the whole table. */
function inlay(kit: Kit): Mesh {
  return kit.bake('glass-inlay', () => {
    const group = new Group();
    const count = 40;
    for (let n = 0; n < count; n++) {
      const angle = (n / count) * Math.PI * 2;
      const tile = new Mesh(new BoxGeometry(0.29, 0.02, 0.17), kit.mat(GLASS[1 + ((n * 2) % 5)]));
      tile.position.set(Math.sin(angle) * 2.22, TABLE_TOP + 0.002, Math.cos(angle) * 2.22);
      tile.rotation.y = angle;
      group.add(tile);
    }
    const edge = new Mesh(new TorusGeometry(2.6, 0.075, 8, 48), kit.mat('#8a5a33'));
    edge.rotation.x = Math.PI / 2;
    edge.position.y = TABLE_TOP - 0.07;
    group.add(edge);
    return group;
  });
}

/** Eight corners of an upright box around a point, for framing the tower. */
function boxCorners(x: number, z: number, r: number, y0: number, y1: number): Vector3[] {
  const corners: Vector3[] = [];
  for (const dx of [-r, r])
    for (const dz of [-r, r])
      for (const y of [y0, y1]) corners.push(new Vector3(x + dx, y, z + dz));
  return corners;
}

/** A shaft of light between the window (four corners) and its patch on the floor. */
function shaftGeometry(top: number[][], bottom: number[][]): BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = top[i];
    const b = top[(i + 1) % 4];
    const c = bottom[(i + 1) % 4];
    const d = bottom[i];
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return geometry;
}

/** A little crystal tower drawn flat, for the gallery. */
function paintTowerIcon(c: CanvasRenderingContext2D, tower: Tower) {
  c.fillStyle = '#f4f1ea';
  c.fillRect(0, 0, 128, 128);
  const size = 84 / Math.max(tower.w + tower.d, 4);
  const top = Math.max(...tower.heights, 1);
  const ox = 64 + ((tower.d - tower.w) * size * 0.87) / 2;
  const oy = 100 - (tower.w + tower.d) * size * 0.25 + top * size * 0.2;
  const point = (x: number, y: number, z: number) =>
    [ox + (x - z) * size * 0.87, oy + (x + z) * size * 0.5 - y * size] as const;
  for (let z = 0; z < tower.d; z++)
    for (let x = 0; x < tower.w; x++)
      for (let y = 0; y < tower.heights[z * tower.w + x]; y++) {
        const faces: [string, (readonly [number, number])[]][] = [
          [
            '#8ec8f5',
            [
              point(x, y, z + 1),
              point(x + 1, y, z + 1),
              point(x + 1, y + 1, z + 1),
              point(x, y + 1, z + 1),
            ],
          ],
          [
            '#6aa6e6',
            [
              point(x + 1, y, z),
              point(x + 1, y, z + 1),
              point(x + 1, y + 1, z + 1),
              point(x + 1, y + 1, z),
            ],
          ],
          [
            '#d8f0ff',
            [
              point(x, y + 1, z),
              point(x + 1, y + 1, z),
              point(x + 1, y + 1, z + 1),
              point(x, y + 1, z + 1),
            ],
          ],
        ];
        for (const [fill, points] of faces) {
          c.beginPath();
          points.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
          c.closePath();
          c.fillStyle = fill;
          c.fill();
          c.strokeStyle = '#2f4a8a';
          c.lineWidth = 1.5;
          c.stroke();
        }
      }
}

/** A glass solid drawn flat, for the gallery. */
function paintSolidIcon(c: CanvasRenderingContext2D, solid: SolidId) {
  c.fillStyle = '#f4f1ea';
  c.fillRect(0, 0, 128, 128);
  const at = { x: 64, y: 64, size: 52 / reachOf(solid), ...SHELF_TURN };
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#2f4a8a';
  for (const stroke of strokesOf(lensAt({ x: 64, y: 64 }, 200), at, solid)) {
    const path = new Path2D(pathOf(stroke.points, stroke.closed));
    if (stroke.kind === 'front' || stroke.kind === 'curved') {
      c.fillStyle = '#ffe08acc';
      c.fill(path);
    }
    c.lineWidth = stroke.kind === 'hidden' ? 1.5 : 3.5;
    if (stroke.kind !== 'back') c.stroke(path);
  }
}

/** The customer at the counter, built from simple shapes. */
function buildCustomer(kind: Customer): Group {
  const group = new Group();
  const gold = new MeshStandardMaterial({
    color: '#f4b740',
    emissive: '#c98a00',
    emissiveIntensity: 0.25,
    metalness: 0.3,
  });
  const white = new MeshStandardMaterial({ color: '#ffffff' });
  const dark = new MeshBasicMaterial({ color: '#2b2340' });
  const eyes = (y: number, z: number, spread: number, size: number, parent: Group = group) => {
    for (const x of [-spread, spread]) {
      const ball = new Mesh(new SphereGeometry(size, 12, 10), white);
      ball.position.set(x, y, z);
      const pupil = new Mesh(new SphereGeometry(size * 0.5, 8, 6), dark);
      pupil.position.set(0, 0, size * 0.75);
      ball.add(pupil);
      parent.add(ball);
    }
  };
  const crown = (y: number, r: number) => {
    const band = new Mesh(new CylinderGeometry(r, r, r * 0.6, 14, 1, true), gold);
    band.position.y = y;
    group.add(band);
    for (let i = 0; i < 5; i++) {
      const point = new Mesh(new ConeGeometry(r * 0.25, r * 0.6, 6), gold);
      const angle = (i / 5) * Math.PI * 2;
      point.position.set(Math.sin(angle) * r, y + r * 0.55, Math.cos(angle) * r);
      group.add(point);
    }
  };
  if (kind === 'frog') {
    const green = new MeshStandardMaterial({ color: '#5fbf6f', roughness: 0.6 });
    const body = new Mesh(new SphereGeometry(0.55, 20, 16), green);
    body.scale.set(1, 0.8, 0.9);
    body.position.y = 0.45;
    const belly = new Mesh(
      new SphereGeometry(0.4, 16, 12),
      new MeshStandardMaterial({ color: '#d6f1c4' }),
    );
    belly.scale.set(1, 0.8, 0.5);
    belly.position.set(0, 0.38, 0.3);
    group.add(body, belly);
    for (const x of [-0.24, 0.24]) {
      const bump = new Mesh(new SphereGeometry(0.17, 12, 10), green);
      bump.position.set(x, 0.85, 0.12);
      group.add(bump);
    }
    eyes(0.88, 0.25, 0.24, 0.1);
    crown(1.06, 0.18);
  } else if (kind === 'queen') {
    const gown = new Mesh(
      new ConeGeometry(0.5, 1.2, 20),
      new MeshStandardMaterial({ color: '#9160d8', roughness: 0.5 }),
    );
    gown.position.y = 0.6;
    const head = new Mesh(
      new SphereGeometry(0.2, 16, 12),
      new MeshStandardMaterial({ color: '#ffd9c2' }),
    );
    head.position.y = 1.35;
    const hair = new Mesh(
      new SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new MeshStandardMaterial({ color: '#7a4a2a' }),
    );
    hair.position.y = 1.37;
    hair.rotation.x = -0.3;
    group.add(gown, head, hair);
    const eye = new MeshBasicMaterial({ color: '#2b2340' });
    for (const x of [-0.07, 0.07]) {
      const dot = new Mesh(new SphereGeometry(0.025, 8, 6), eye);
      dot.position.set(x, 1.37, 0.19);
      group.add(dot);
    }
    crown(1.58, 0.15);
  } else if (kind === 'dragon') {
    const scales = new MeshStandardMaterial({ color: '#3fae8f', roughness: 0.5 });
    const body = new Mesh(new SphereGeometry(0.45, 18, 14), scales);
    body.scale.set(1, 1.1, 0.95);
    body.position.y = 0.5;
    const head = new Mesh(new SphereGeometry(0.32, 18, 14), scales);
    head.position.set(0, 1.1, 0.08);
    const snout = new Mesh(
      new SphereGeometry(0.18, 14, 10),
      new MeshStandardMaterial({ color: '#7fd6b8' }),
    );
    snout.scale.set(1.2, 0.8, 1);
    snout.position.set(0, 1.02, 0.34);
    group.add(body, head, snout);
    for (const x of [-0.16, 0.16]) {
      const horn = new Mesh(
        new ConeGeometry(0.06, 0.25, 8),
        new MeshStandardMaterial({ color: '#f5e6b8' }),
      );
      horn.position.set(x, 1.4, 0);
      horn.rotation.z = -x;
      group.add(horn);
      const wing = new Mesh(
        new ConeGeometry(0.3, 0.6, 3),
        new MeshStandardMaterial({ color: '#f2a227', side: DoubleSide }),
      );
      wing.scale.set(1, 1, 0.15);
      wing.position.set(x * 3.4, 0.75, -0.15);
      wing.rotation.z = x * 6;
      group.add(wing);
    }
    eyes(1.16, 0.27, 0.13, 0.07);
  } else {
    const feathers = new MeshStandardMaterial({ color: '#9b6b43', roughness: 0.8 });
    const body = new Mesh(new SphereGeometry(0.5, 18, 14), feathers);
    body.scale.set(1, 1.15, 0.9);
    body.position.y = 0.55;
    const belly = new Mesh(
      new SphereGeometry(0.36, 14, 10),
      new MeshStandardMaterial({ color: '#efd6b0' }),
    );
    belly.scale.set(1, 1.1, 0.5);
    belly.position.set(0, 0.45, 0.28);
    const beak = new Mesh(
      new ConeGeometry(0.06, 0.16, 8),
      new MeshStandardMaterial({ color: '#f2a227' }),
    );
    beak.rotation.x = Math.PI / 2 + 0.4;
    beak.position.set(0, 0.8, 0.44);
    group.add(body, belly, beak);
    for (const x of [-0.25, 0.25]) {
      const tuft = new Mesh(new ConeGeometry(0.1, 0.25, 6), feathers);
      tuft.position.set(x, 1.15, 0);
      tuft.rotation.z = -x;
      group.add(tuft);
    }
    eyes(0.92, 0.36, 0.17, 0.12);
  }
  group.rotation.y = -0.35;
  return group;
}
