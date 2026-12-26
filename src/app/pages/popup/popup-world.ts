import {
  Color,
  type CanvasTexture,
  Group,
  HemisphereLight,
  type Mesh,
  Mesh as Solid,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from 'three';
import type { Bit } from '../../shared/bits/bits';
import { made, solid } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { ToyId } from '../../shared/toys/toy-list';
import { WormBites } from './popup-bites';
import { blotBits, cupBits, headBits, markBits, partBits, pencilBits } from './popup-bits';
import type { Cell } from './popup-cross';
import { cutout, loadSheet } from '../../shared/toys/toy-cutout';
import {
  type CellView,
  FLIPS,
  lookOf,
  needsOf,
  type PictureView,
  type PopupFrame,
  STANDS,
  TURNS,
} from './popup-frame';
import { landOf } from './popup-lands';
import {
  BOOK,
  cellSpot,
  bitten,
  crawlTo,
  DISTANCE,
  LAYER_OUT,
  LEAN,
  MARK_AT,
  onBack,
  PICTURE_OUT,
  PITCH,
  popupLayout,
  type PopupLayout,
  SINKS,
} from './popup-layout';
import { COVER, DESK, INK, pale, PAPER, SQUARES, type SquareLook } from './popup-looks';

export interface PopupState {
  readonly frame: PopupFrame;
  readonly timed: boolean;
}
const NEVER = Number.NEGATIVE_INFINITY;
const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];
const PARTS = 5;

interface Tile {
  readonly root: Group;
  readonly paper: Mesh;
  letter: Mesh | null;
  written: string;
  look: SquareLook;
  readonly n: number;
  /** It was written, or turned to its solved side, at this time. */
  putAt: number;
  solvedAt: number;
  shakeAt: number;
}
interface Picture {
  readonly toy: ToyId;
  readonly place: number;
  readonly root: Group;
  readonly face: Mesh;
  readonly glow: Mesh;
  blot: Mesh | null;
  solved: boolean;
  solvedAt: number;
  out: number;
}
/** What stands on the back page: folded away when the page is turned. */
interface Scenery {
  readonly root: Group;
  readonly layers: readonly { readonly mesh: Mesh; out: number; at: number; colour: boolean }[];
  readonly pictures: Picture[];
  readonly land: number;
}

/** The pop-up book on a desk: words in front, and what they mean behind. */
export class PopupWorld extends Stage implements StateWorld<PopupState> {
  private readonly kit = new Kit();
  private readonly desk = new Group();
  private readonly book = new Group();
  /** The front page with its squares, and the back page as its own leaning space. */
  private readonly front = new Group();
  private readonly easel = new Group();
  private readonly sheet = new Group();
  private readonly spray = new ParticleSystem({ capacity: 320 });
  private readonly sky = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  private readonly skyGoal = new Color('#ffffff');
  private readonly tiles = new Map<Cell, Tile>();
  private scenery: Scenery | null = null;
  private folding: Scenery | null = null;
  private readonly textures = new Map<
    string,
    { map: CanvasTexture; material: MeshBasicMaterial }
  >();
  private image: HTMLImageElement | null = null;
  private readonly glow: MeshBasicMaterial;
  private readonly worm = new Group();
  private readonly parts: readonly Mesh[];
  private readonly heads: readonly [Mesh, Mesh];
  private readonly marks: readonly [Mesh, Mesh];
  private readonly bites = new WormBites(this.kit);
  private crawl = 0;
  private eaten = 0;
  private lateAt = NEVER;
  private wasLate = false;
  private state?: PopupState;
  private at?: PopupLayout;
  private needs = '';
  private sized = false;
  private page = Number.NaN;
  private flipAt = NEVER;
  private readonly shakes = new EventCounter();
  private nextBits = 0;
  private gone = false;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: DESK.wood, toneMapping: 'neutral', shadows: true });
    const { scene, sun, fill, kit, desk, book, front, easel, sheet, worm } = this;
    sun.position.set(-7, 15, 9);
    sun.intensity = 2.1;
    sun.color.set('#fff0d6');
    fill.intensity = 0.6;
    Object.assign(sun.shadow.camera, {
      left: -11,
      right: 11,
      top: 11,
      bottom: -11,
      near: 1,
      far: 50,
    });
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.03;
    this.glow = new MeshBasicMaterial({
      color: '#ffd23e',
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      toneMapped: false,
    });
    const part = () => made(kit, 'part', () => partBits);
    this.parts = Array.from({ length: PARTS }, part);
    this.heads = [
      made(kit, 'head', () => headBits(false)),
      made(kit, 'head full', () => headBits(true)),
    ];
    this.marks = [
      made(kit, 'mark', () => markBits(false), true),
      made(kit, 'mark bitten', () => markBits(true), true),
    ];
    worm.add(...this.parts, ...this.heads);
    worm.visible = false;
    easel.rotation.x = -LEAN;
    book.add(front, easel, sheet);
    scene.add(new HemisphereLight('#ffffff', '#e8c49a', 1.7), desk, book, this.spray);
    void loadSheet().then(
      (image) => {
        if (this.gone) return;
        this.image = image;
        for (const one of [...(this.scenery?.pictures ?? []), ...(this.folding?.pictures ?? [])])
          this.paint(one);
      },
      // Without pictures there are still the pictures in the desk.
      () => undefined,
    );
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.frameUp(this.state);
    this.sync(this.state.frame);
  }
  setState(state: PopupState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || this.needs !== keyOf(state)) this.frameUp(state);
    this.sync(state.frame);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  private slab(color: string, w: number, h: number, thick: number, r = 0.12): Mesh {
    const key = `slab ${color} ${w.toFixed(2)} ${h.toFixed(2)} ${thick}`;
    return this.kit.bake(key, () => {
      const mesh = new Solid(solid(roundRect(w, h, r), thick, 0.03), this.kit.mat(color));
      return new Group().add(mesh);
    });
  }
  private frameUp(state: PopupState) {
    const { width, height, kit, desk, front, easel, sheet } = this;
    this.needs = keyOf(state);
    const at = (this.at = popupLayout(width, height, needsOf(state.frame, state.timed)));
    aimFarCamera(
      this.camera,
      { width, height, scale: at.scale, cx: at.cx, cy: at.cy },
      { pitch: PITCH, distance: DISTANCE },
    );
    // The desk goes on beyond the scene, behind the header and the controls.
    const { left, right, top, bottom } = this.around;
    const wide = ((width + left + right) / at.scale) * 1.3 + 6;
    const deep = ((height + top + bottom) / at.scale) * 1.5 + 8;
    desk.clear();
    const boards = kit.bake(`desk ${Math.ceil(wide)} ${Math.ceil(deep)}`, () => {
      const all = new Group();
      const count = Math.ceil(deep / 2.2);
      for (let n = 0; n < count; n++) {
        const board = new Solid(kit.plane, kit.mat([DESK.wood, DESK.light, DESK.wood][n % 3]!));
        board.scale.set(wide, 2.14, 1);
        board.position.y = (n - count / 2) * 2.2;
        const gap = new Solid(kit.plane, kit.mat(DESK.dark));
        gap.scale.set(wide, 0.08, 1);
        gap.position.set(0, board.position.y + 1.1, -0.01);
        all.add(board, gap);
      }
      return all;
    });
    boards.rotation.x = -Math.PI / 2;
    boards.position.y = -0.62;
    boards.receiveShadow = true;
    desk.add(boards);
    // Beside the book, when there is room; otherwise behind it.
    const side = width / at.scale / 2 - BOOK * 0.56;
    const thing = (mesh: Mesh, x: number, z: number, turn: number, size = 1) => {
      mesh.rotation.set(-Math.PI / 2, 0, turn);
      mesh.position.set(x, -0.6, z);
      mesh.scale.setScalar(size);
      desk.add(mesh);
    };
    const [red, blue] = ['#e2574c', '#3f8fc4'].map((color) =>
      made(kit, `pencil ${color}`, () => pencilBits(color), true),
    );
    const cup = made(kit, 'cup', () => cupBits, true);
    if (side > 1.2) {
      const x = BOOK * 0.56 + Math.min(side, 3) / 2;
      thing(red!, -x, at.front * 0.55, 0.22);
      thing(blue!, -x - 0.45, at.front * 0.5, 0.1);
      thing(cup, x + 0.1, at.front * 0.62, 0.5, Math.min(1.25, side / 2));
    } else {
      thing(red!, -3.4, at.front + 1.35, 1.75);
      thing(cup, 3.9, -at.back - 1.2, 0.6);
    }

    front.clear();
    this.tiles.clear();
    const cover = this.slab(COVER.cloth, BOOK + 0.7, at.front + 0.45, 0.16, 0.3);
    cover.position.set(0, -0.58, at.front / 2 + 0.05);
    const block = this.slab(PAPER.edge, BOOK + 0.1, at.front, 0.3, 0.1);
    block.position.set(0, -0.4, at.front / 2);
    const page = this.slab(PAPER.page, BOOK, at.front - 0.06, 0.09, 0.1);
    page.position.set(0, -0.12, at.front / 2);
    for (const one of [cover, block, page]) {
      one.rotation.x = -Math.PI / 2;
      one.receiveShadow = true;
      one.castShadow = true;
    }
    front.add(cover, block, page);

    easel.clear();
    const behind = this.slab(COVER.cloth, BOOK + 0.7, at.back + 0.4, 0.16, 0.3);
    behind.position.set(0, at.back / 2 + 0.05, -0.55);
    const leaves = this.slab(PAPER.edge, BOOK + 0.1, at.back, 0.3, 0.1);
    leaves.position.set(0, at.back / 2, -0.38);
    const key = `sky ${at.back.toFixed(2)}`;
    const air = new Solid(
      kit.shape(key, () => solid(roundRect(BOOK, at.back - 0.06, 0.1), 0.08, 0.02)),
      this.sky,
    );
    air.position.set(0, at.back / 2, -0.09);
    for (const one of [behind, leaves, air]) {
      one.receiveShadow = true;
      one.castShadow = one === behind;
    }
    easel.add(behind, leaves, air, this.bites.mesh, this.worm, ...this.marks);
    for (const mark of this.marks) mark.position.set(MARK_AT, at.back + 0.16, 0.1);
    this.worm.position.set(0, at.back + 0.2, 0.05);
    this.bites.settle(at);

    sheet.clear();
    const leaf = this.slab(PAPER.page, BOOK, at.front - 0.06, 0.05, 0.1);
    leaf.rotation.x = -Math.PI / 2;
    leaf.position.set(0, 0, at.front / 2);
    leaf.castShadow = true;
    sheet.add(leaf);
    sheet.visible = false;

    // Everything that is on this page already is at once where it belongs now.
    const { frame } = state;
    this.folding = null;
    if (this.page === frame.page) {
      this.scenery = this.landscape(frame, true);
      easel.add(this.scenery.root);
    } else this.scenery = null;
  }

  private landscape({ land, pictures }: PopupFrame, ready: boolean): Scenery {
    const { kit, at } = this;
    const root = new Group();
    const layers = landOf(land).layers.map((bits, n) => {
      const mesh = made(kit, `land ${land} ${n} pale`, () => faded(bits), true);
      root.add(mesh);
      return { mesh, out: LAYER_OUT[n]![0], at: NEVER, colour: false };
    });
    const scenery: Scenery = { root, layers, pictures: [], land };
    pictures.forEach((view, place) => {
      const group = new Group();
      const face = new Solid(kit.plane, this.glow);
      face.visible = false;
      face.castShadow = true;
      const glow = new Solid(kit.disc, this.glow);
      glow.scale.setScalar(0.52);
      glow.position.z = -0.05;
      glow.visible = false;
      group.add(glow, face);
      if (view.number) {
        const disc = new Solid(
          kit.plane,
          kit.label(`number ${view.number}`, `${view.number}`, {
            width: 96,
            height: 96,
            fill: '#ffffff',
            border: INK,
            ink: INK,
            radius: 0.5,
          }),
        );
        disc.scale.setScalar(0.26);
        disc.position.set(-0.38, 0.38, 0.06);
        group.add(disc);
      }
      const one: Picture = {
        toy: view.toy,
        place,
        root: group,
        face,
        glow,
        blot: null,
        solved: view.solved,
        solvedAt: ready ? NEVER : this.elapsed,
        out: PICTURE_OUT[view.solved ? 1 : 0],
      };
      if (view.blot && !view.solved) {
        one.blot = made(kit, 'blot', () => blotBits);
        const asks = new Solid(
          kit.plane,
          kit.label('blot asks', '?', { width: 128, height: 128, ink: '#ffffff' }),
        );
        asks.scale.setScalar(0.72);
        asks.position.z = 0.06;
        one.blot.add(asks);
        group.add(one.blot);
      }
      if (at) group.scale.setScalar(at.places[place]!.size);
      root.add(group);
      scenery.pictures.push(one);
      this.paint(one);
    });
    return scenery;
  }
  /** Gives a picture its paper, as soon as the picture sheet is here. */
  private paint(one: Picture) {
    const { image } = this;
    if (!image) return;
    const key = `${one.toy} ${one.solved ? 'ink' : 'pencil'}`;
    let entry = this.textures.get(key);
    if (!entry) {
      const map = cutout(image, one.toy, !one.solved);
      entry = {
        map,
        material: new MeshBasicMaterial({
          map,
          alphaTest: 0.4,
          transparent: true,
          toneMapped: false,
        }),
      };
      this.textures.set(key, entry);
    }
    one.face.material = entry.material;
    one.face.visible = !one.blot;
  }

  // ---- What has changed -----------------------------------------------------------------------------------

  private sync(frame: PopupFrame) {
    const { at, easel } = this;
    if (!at) return;
    const now = this.elapsed;
    if (frame.page !== this.page) {
      const first = Number.isNaN(this.page);
      this.page = frame.page;
      for (const { root } of this.tiles.values()) root.removeFromParent();
      this.tiles.clear();
      this.folding?.root.removeFromParent();
      this.folding = this.scenery;
      this.scenery = this.landscape(frame, false);
      easel.add(this.scenery.root);
      // The first page is open already; the others come over from the front.
      this.flipAt = first || this.calm ? NEVER : now;
      if (this.calm) this.fold();
      this.wasLate = false;
      this.lateAt = NEVER;
    }
    for (const cell of frame.cells) this.tile(cell, at, now);
    if (this.shakes.take(frame.shakes))
      for (const cell of frame.cells) {
        const tile = this.tiles.get(cell.cell);
        if (tile && (cell.active || cell.state === 'wrong')) tile.shakeAt = now;
      }
    this.scene_(frame, now);
    if (frame.late && !this.wasLate) this.lateAt = now;
    this.wasLate = frame.late;
  }
  private fold() {
    this.folding?.root.removeFromParent();
    this.folding = null;
  }
  private tile(view: CellView, at: PopupLayout, now: number) {
    const { kit, front, tiles } = this;
    const look = lookOf(view);
    let tile = tiles.get(view.cell);
    if (!tile) {
      const root = new Group();
      const paper = this.square(look);
      root.add(paper);
      const spot = cellSpot(at, view.x, view.y);
      root.position.set(spot.x, spot.y, spot.z);
      root.scale.set(at.cell * at.broad, at.cell, at.cell);
      if (view.number) {
        const number = new Solid(
          kit.plane,
          kit.label(`corner ${view.number}`, `${view.number}`, {
            width: 96,
            height: 96,
            ink: '#5b4a86',
          }),
        );
        number.rotation.x = -Math.PI / 2;
        number.position.set(-0.31, 0.155, -0.29);
        // On top of the letter, and never a hole in it.
        number.renderOrder = 2;
        number.scale.set(0.4 / at.broad, 0.4, 1);
        root.add(number);
      }
      front.add(root);
      tile = {
        root,
        paper,
        letter: null,
        written: '',
        look,
        n: view.n,
        putAt: NEVER,
        solvedAt: NEVER,
        shakeAt: NEVER,
      };
      tiles.set(view.cell, tile);
    } else if (tile.look !== look) {
      if (look === 'solved') tile.solvedAt = now;
      tile.look = look;
      tile.paper.geometry = this.square(look).geometry;
    }
    if (tile.written !== view.letter) {
      tile.letter?.removeFromParent();
      tile.letter = null;
      if (view.letter) {
        const letter = new Solid(
          kit.plane,
          kit.label(`letter ${view.letter}`, view.letter, {
            width: Math.round(160 * at.broad),
            height: 160,
            ink: INK,
          }),
        );
        letter.rotation.x = -Math.PI / 2;
        letter.position.set(view.number ? 0.06 : 0, 0.15, 0.03);
        letter.renderOrder = 1;
        letter.scale.setScalar(letterSize(at));
        tile.root.add(letter);
        tile.letter = letter;
        // What is printed was there before.
        tile.putAt = view.state === 'printed' ? NEVER : now;
      }
      tile.written = view.letter;
    }
  }
  private square(look: SquareLook): Mesh {
    const { kit } = this;
    const mesh = kit.bake(`square ${look}`, () => {
      const { paper, rim } = SQUARES[look];
      const into = new Group();
      const under = new Solid(solid(roundRect(0.94, 0.94, 0.16), 0.1, 0.02), kit.mat(rim));
      const top = new Solid(solid(roundRect(0.8, 0.8, 0.11), 0.05, 0.015), kit.mat(paper));
      top.position.z = 0.08;
      into.add(under, top);
      into.rotation.x = -Math.PI / 2;
      return new Group().add(into);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  private scene_(frame: PopupFrame, now: number) {
    const { scenery, kit } = this;
    if (!scenery) return;
    const done = frame.pictures.filter(({ solved }) => solved).length;
    const share = done / Math.max(1, frame.pictures.length);
    scenery.layers.forEach((layer, n) => {
      const colour = share > n / 3 || frame.mood !== 'play';
      if (colour === layer.colour) return;
      layer.colour = colour;
      layer.at = now + n * 0.16;
      const bits = landOf(scenery.land).layers[n]!;
      layer.mesh.geometry = made(kit, `land ${scenery.land} ${n}`, () => bits).geometry;
    });
    const { sky } = landOf(scenery.land);
    this.skyGoal.set(pale(sky)).lerp(new Color(sky), share);
    frame.pictures.forEach((view: PictureView, n) => {
      const one = scenery.pictures[n]!;
      one.glow.visible = view.active && !view.solved;
      if (view.solved && !one.solved) {
        one.solved = true;
        const letters = frame.cells.filter(({ state }) => state === 'solved').length;
        one.solvedAt = now + (letters ? Math.min(8, letters) * TURNS : 0);
        one.blot?.removeFromParent();
        one.blot = null;
        this.paint(one);
      }
    });
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm } = this;
    if (!state || !at) return;
    const { frame } = state;
    this.sky.color.lerp(this.skyGoal, calm ? 1 : 1 - Math.exp(-dt * 4));
    this.flip(at, t);
    for (const view of frame.cells) this.moveTile(view, at, t);
    if (this.scenery) this.moveScenery(this.scenery, frame, at, dt, t);
    this.moveWorm(frame, dt, t);
    this.party(frame, at, t);
    this.spray.update(dt);
  }
  /** The old page comes up from the front, goes over, and covers what was on the back page. */
  private flip(at: PopupLayout, t: number) {
    const s = clamp01((t - this.flipAt) / FLIPS);
    const { sheet, folding, scenery } = this;
    const turning = s < 1;
    sheet.visible = turning;
    sheet.rotation.x = -smooth(s) * (Math.PI / 2 + LEAN);
    sheet.position.y = 0.05;
    if (folding) {
      const flat = Math.max(0.001, 1 - smooth(clamp01(s / 0.55)));
      folding.root.scale.set(1, flat, flat);
      if (!turning) this.fold();
    }
    if (scenery) scenery.root.visible = !turning || s > 0.93;
    if (!turning && this.flipAt !== NEVER) {
      this.flipAt = NEVER;
      this.puff(0, at.back * 0.4);
    }
  }
  private moveTile(view: CellView, at: PopupLayout, t: number) {
    const tile = this.tiles.get(view.cell);
    if (!tile) return;
    const { calm } = this;
    const { root, letter } = tile;
    const spot = cellSpot(at, view.x, view.y);
    const turn = calm ? 1 : clamp01((t - tile.solvedAt - tile.n * TURNS) / 0.42);
    const hop = Math.sin(turn * Math.PI);
    root.rotation.x = turn < 1 ? -Math.PI * 2 * smooth(turn) : 0;
    const shakes = calm ? 1 : clamp01((t - tile.shakeAt) / 0.5);
    const wobble = shakes < 1 ? Math.sin(shakes * Math.PI * 6) * (1 - shakes) * 0.12 : 0;
    const waits = view.cursor && !calm ? 0.06 + Math.sin(t * 5) * 0.05 : 0;
    const joy =
      this.state!.frame.mood === 'play' || calm
        ? 0
        : Math.max(0, Math.sin(t * 5 - view.x * 0.6 - view.y * 0.4)) * 0.16;
    root.position.set(spot.x + wobble * at.cell, (hop * 0.9 + waits + joy) * at.cell, spot.z);
    if (!letter) return;
    const falls = calm ? 1 : clamp01((t - tile.putAt) / 0.26);
    letter.position.y = 0.15 + (1 - smooth(falls)) * 1.3;
    letter.scale.setScalar(letterSize(at) * (1 + (1 - falls) * 0.5));
  }
  private moveScenery(scenery: Scenery, frame: PopupFrame, at: PopupLayout, dt: number, t: number) {
    const { calm } = this;
    const { layers, pictures } = scenery;
    const cheers = frame.mood !== 'play' && !calm;
    let front = 0;
    layers.forEach((layer, n) => {
      const [flat, stands] = LAYER_OUT[n]!;
      const s = layer.colour ? (calm ? 1 : clamp01((t - layer.at) / STANDS)) : 0;
      const up = easeOutBack(s);
      const out = flat + (stands - flat) * up;
      front = Math.max(front, out);
      layer.mesh.position.set(0, out * SINKS * 0.6, out);
      layer.mesh.scale.set(1, layer.colour ? 0.9 + 0.1 * up : 1, 1);
      layer.mesh.rotation.z = cheers ? Math.sin(t * 2.4 + n * 1.7) * 0.008 * (n + 1) : 0;
    });
    pictures.forEach((one, n) => {
      const spot = at.places[one.place]!;
      const s = one.solved ? (calm ? 1 : clamp01((t - one.solvedAt) / STANDS)) : 0;
      const jump = one.solved && !calm ? Math.sin(clamp01(s) * Math.PI) : 0;
      // Trees that stand up already never hide what is still being looked for.
      const waiting = Math.max(PICTURE_OUT[0], Math.min(front + 0.1, PICTURE_OUT[1] - 0.03));
      one.out = waiting + (PICTURE_OUT[1] - waiting) * easeOutBack(s);
      const hop = cheers ? Math.max(0, Math.sin(t * 4.6 + n * 1.2)) * 0.22 : 0;
      const breath = one.solved && !calm ? Math.sin(t * 1.7 + n) * 0.012 : 0;
      const waits = one.glow.visible && !calm ? Math.sin(t * 4) * 0.02 : 0;
      one.root.position.set(
        spot.x,
        spot.y + spot.size / 2 + one.out * SINKS + jump * 0.7 + hop,
        one.out,
      );
      one.root.scale.setScalar(spot.size * (1 + jump * 0.18 + breath + waits));
      one.root.rotation.z = cheers
        ? Math.sin(t * 3.1 + n * 2) * 0.07
        : jump * 0.16 * (n % 2 ? 1 : -1);
      if (one.solved && !one.root.userData['cheered'] && s > 0 && s < 1) {
        one.root.userData['cheered'] = true;
        this.puff(spot.x, spot.y + spot.size / 2);
      }
    });
    void dt;
  }
  /** Along the upper edge of the book to the golden bookmark. */
  private moveWorm({ near, late, page }: PopupFrame, dt: number, t: number) {
    const { worm, parts, heads, marks, calm } = this;
    const here = near !== null || late;
    worm.visible = here;
    marks[0].visible = here && !late;
    marks[1].visible = here && late;
    if (!here) {
      this.crawl = 0;
      this.bites.update(null, dt, calm);
      return;
    }
    const goal = late ? 1 : near!;
    this.crawl = calm || goal < this.crawl ? goal : approach(this.crawl, goal, 5, dt);
    const x = crawlTo(this.crawl);
    this.bites.update(this.crawl, dt, calm);
    const count = bitten(this.crawl);
    if (count > this.eaten && !calm)
      for (let n = 0; n < 5; n++)
        this.crumb(onBack(x, this.at!.back + 0.1, 0.4), PAPER.edge, 1.6, 0.8);
    this.eaten = count;
    const eats = late && !calm ? clamp01((t - this.lateAt) / 1.2) : 1;
    const munch = eats < 1 ? Math.sin(t * 24) * 0.07 : 0;
    const wave = calm || late ? 0 : 1;
    parts.forEach((part, n) => {
      const along = x - 0.42 - n * 0.32;
      const hump = Math.max(0, Math.sin(this.crawl * 60 - n * 1.1)) * 0.2 * wave;
      part.position.set(along, hump, 0.05 - n * 0.02);
      const fat = late ? 1.25 - Math.abs(n - 1.5) * 0.08 : 1 - n * 0.09;
      part.scale.setScalar(fat);
    });
    heads.forEach((head, n) => {
      head.visible = (n === 1) === late;
      head.position.set(x, 0.12 + munch, 0.14);
      head.rotation.z = calm ? 0 : Math.sin(t * 2.1) * 0.06 + munch;
    });
    if (late && eats < 0.5 && t > this.nextBits) {
      this.nextBits = t + 0.07;
      this.crumb(onBack(x + 0.4, this.at!.back + 0.1, 0.4), '#ffc83a', 1.2, 0.8);
    }
    void page;
  }

  private crumb(
    at: { x: number; y: number; z: number },
    color: string,
    fall: number,
    life: number,
  ) {
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = life;
    spec.size = 0.2;
    spec.fall = fall;
    spec.color.set(color);
    this.spray.emit(at.x, at.y, at.z, (Math.random() - 0.5) * 2.4, Math.random() * 1.6 + 0.6, 0.6);
  }
  private puff(x: number, up: number) {
    if (this.calm) return;
    for (let n = 0; n < 14; n++)
      this.crumb(onBack(x, up, 1.2), CONFETTI[n % CONFETTI.length]!, 2.6, 0.9);
  }
  private party({ mood }: PopupFrame, at: PopupLayout, t: number) {
    if (mood !== 'party' || this.calm || t < this.nextBits) return;
    this.nextBits = t + 0.05;
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 3;
    spec.size = 0.22;
    spec.fall = 1.1;
    spec.drag = 0.6;
    spec.curl = 0.8;
    spec.curlRate = 1.3;
    spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
    const { x, y, z } = onBack((Math.random() - 0.5) * BOOK * 1.1, at.back + 1.6, 2);
    this.spray.emit(x, y, z, (Math.random() - 0.5) * 0.6, -0.9, 0.9);
  }

  override dispose() {
    this.gone = true;
    super.dispose();
    this.spray.dispose();
    this.bites.dispose();
    this.glow.dispose();
    this.sky.dispose();
    for (const { map, material } of this.textures.values()) {
      map.dispose();
      material.dispose();
    }
    this.kit.dispose();
  }
}
/** A letter fills its square; the parts of a word stay apart from each other. */
const letterSize = ({ broad }: PopupLayout) => (broad > 1 ? 0.92 : 1.18);
const faded = (bits: readonly Bit[]): readonly Bit[] =>
  bits.map((bit) => ({ ...bit, color: pale(bit.color) }));
const keyOf = ({ frame, timed }: PopupState) => Object.values(needsOf(frame, timed)).join();
