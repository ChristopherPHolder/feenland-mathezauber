import type { AnimalKind } from '../../shared/animals/animals';
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  impactSquash,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import {
  BridgeFrame,
  CROSS_SECONDS,
  FALL_SECONDS,
  GNAW_SECONDS,
  LANDS_SECONDS,
  LANTERN_COLORS,
  RETRY_SECONDS,
  SCROLL_SECONDS,
  SHOW_MISS_SECONDS,
  TOSS_SECONDS,
} from './bridge-frame';
import {
  BENCH_TOP,
  CAMERA,
  cameraPlace,
  DECK,
  LOG,
  PIECE,
  RULER_WIDTH,
  SIGN,
  stepX,
  viewFor,
} from './bridge-layout';
import { Rain } from './bridge-fx';
import { BridgeStorm } from './bridge-storm';
import type { Verdict } from './bridge-levels';
import {
  barkMaterial,
  barkTexture,
  BEAM,
  BEAM_Y,
  BEAM_Z,
  Benno,
  boardGeometry,
  deckSectionGeometry,
  Guest,
  Hedgehog,
  type Walker,
  Kit,
  lanternPlace,
  Lodge,
  makeBackdrop,
  makeBench,
  makeCloud,
  Piece,
  pilingGeometry,
  rippleTexture,
  TONES,
} from './bridge-models';
import {
  BANK_EDGE,
  crossedSpot,
  crossShare,
  DECK_REACH,
  deckSections,
  calmCross,
  cloudFit,
  FINISH_SHIFT,
  FRIENDS,
  GapSpan,
  gapSpan,
  Lie,
  pilingSpots,
  PITCH,
  Place,
  restPlace,
  settleIn,
  settleOut,
  tossPoint,
  waitSpot,
  worldLength,
} from './bridge-world-plan';

const DEG = Math.PI / 180;
const SIN = Math.sin(CAMERA.tilt * DEG);
const COS = Math.cos(CAMERA.tilt * DEG);
const HALF_FOV = Math.tan((CAMERA.fov * DEG) / 2);
/** From the far bank to under the controls: behind an upright page it is seen all the way down. */
const RIVER = { wide: 40, middle: 15.6 } as const;
/** Benno stands behind the log, so the log, the cut mark and the ruler stay in plain view. */
const BENNO_Z = LOG.z - 0.72;
/** How high a tossed piece rises above the straight line from the bench to the bridge. */
const TOSS_LIFT = 1.5;
/** Benno turns once on the spot to flip the piece off the bench with his tail. */
const SLAP_SECONDS = 0.42;
/** A fresh log slides onto the bench this fast. */
const SWAP_SECONDS = 0.55;
/** The bridge slides on to the lodge this long after the last gap. */
const FINISH_SECONDS = 1.5;
/** Pieces shorter than this flip end over end on their way; longer ones only rock. */
const FLIP_LENGTH = 3;
const FRIEND_SIZES = [0.8, 0.58, 0.52] as const;
const FRIEND_SCARVES = ['#e4574e', '#4f8fe0', '#f2c230'] as const;
/** The cloud hangs this far behind the bridge's middle, over heads that reach this high. */
const CLOUD_Z = PIECE.z - 0.5;
const HEADS = DECK.top + 0.72;
/** How wide a board of the deck is, and how many boards and beams the bridge can show. */
const BOARD_WIDTH = 0.44;
const BOARDS = 280;
const BEAMS = 144;
const BOARD_TONES = ['#d9b27c', '#cfa670', '#e0bb86', '#c99e68', '#d4ad77'] as const;
const WHITE = new Color('#ffffff');
const STORM = new Color('#7f8a99');
const UNLIT = new Color('#cfc8ba');

/** One gap of the bridge and what belongs to it; it slides along with the bridge. */
interface Site {
  readonly group: Group;
  readonly key: string;
  /** The gap's edges, from the site's own middle. */
  readonly span: GapSpan;
  /** The piece that mends it, shown once a fitting piece has landed. */
  readonly mended: Piece;
  readonly post: Mesh | null;
  readonly lodge: Lodge | null;
  /** What to free when the site has slid away. */
  readonly own: { dispose(): void }[];
  /** When the fitting piece landed, or -1. */
  fitAt: number;
  /** When the friends set off over it, or -1. */
  crossAt: number;
}

/** One cut and what becomes of the piece, played on the world's own clock. */
interface Chomp {
  readonly at: number;
  readonly verdict: Verdict;
  /** Where Benno cuts, and how long the piece is, in world units. */
  readonly cutX: number;
  readonly length: number;
  readonly site: Site;
  readonly from: Place;
  readonly to: Lie;
  /** The open gap's left edge, where a piece that does not fit rests its left end. */
  readonly open: number;
  split: boolean;
  landed: boolean;
  splashed: boolean;
  chips: number;
}

const siteKey = (frame: BridgeFrame) =>
  [
    frame.gap,
    frame.span,
    frame.gapAt,
    frame.placed,
    frame.pieces,
    frame.length,
    frame.after,
    frame.finale,
    frame.signpost,
  ].join(':');

/**
 * Benno's river in 3D, seen through a long lens from the front: the pond with the log bridge on
 * its pilings, the hedgehog family waiting at the gap, and in front Benno on his dam with the
 * log he cuts. He shuffles along the log with the cut mark, gnaws it through when the child
 * taps Chomp and flips the piece over to the bridge with his tail: it drops flush into the gap,
 * or shows the hole it leaves and falls into the water, or leans on the deck and rolls off. The
 * bridge slides on from gap to gap until the lodge with its lanterns comes into view.
 *
 * It only draws the frame the game gives it. The camera is the one `bridge-layout` describes,
 * so the page's DOM rulers, sign and cut mark lie exactly over the log and the gap.
 */
export class BridgeWorld extends Stage implements StateWorld<BridgeFrame> {
  private readonly kit = new Kit();
  private frame?: BridgeFrame;

  // The water and the banks
  private readonly ripples: CanvasTexture[] = [];
  private readonly backdrop = new Group();
  private readonly surface = new Group();
  private readonly river: Mesh[] = [];
  private readonly waterPaint = new MeshStandardMaterial({ color: TONES.water, roughness: 0.32 });

  // The bridge
  private readonly strip = new Group();
  private readonly bark: MeshStandardMaterial;
  private readonly beams: InstancedMesh;
  private readonly boards: InstancedMesh;
  private readonly pilings: InstancedMesh;
  private readonly edgeRing = new CylinderGeometry(BEAM + 0.004, BEAM + 0.004, 0.05, 20, 1, true);
  private site?: Site;
  /** The gap sliding in while the bridge scrolls. */
  private next?: Site;
  private scrollAt = -100;
  private finishAt = -100;

  // The bench
  private readonly benchBark: MeshStandardMaterial;
  private readonly ringMaterial: MeshStandardMaterial;
  private readonly stocks: [Piece, Piece];
  /** Which stock lies on the bench. */
  private live = 0;
  private whole = true;
  private swapAt = -100;
  private swapFrom = 0;
  private readonly flyer: Piece;
  private readonly drift: Piece;
  private driftAt = -100;
  private chomp?: Chomp;

  // Benno
  private readonly benno: Benno;
  private bennoX = 0;
  private walk = 0;
  private gnaw = 0;
  private gold = 0;
  private mood: BridgeFrame['mood'] = 'wait';
  private moodAt = -100;
  private sorry = 0;
  private gaze = 0;
  private blinkAt = 2.4;
  private sparkleDue = 0;

  // The friends
  private readonly friends: Walker[] = [];
  /** The level's own friend, in front of the little hedgehogs; the big hedgehog on level 1. */
  private guest?: Guest;
  private readonly leader: Walker;
  private readonly friendX: number[] = [];
  private readonly scrollFrom: number[] = [];
  private startleAt = -100;
  private shelter = 0;

  // The weather
  private readonly cloud: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly rain = new Rain();
  /** What the rain does to the river: light, reeds, water level. */
  private readonly storm: BridgeStorm;
  private skyTop = 5;
  private cloudX = 40;
  private cloudY = 3.3;
  private cloudSize = 1;
  private dark = 0;
  private wet = 0;
  private dripDue = 0;
  private confettiDue = 0;

  private readonly fx = new ParticleSystem({ capacity: 720, pinned: LANTERN_COLORS.length });
  private readonly cuts = new EventCounter();
  private readonly matrix = new Matrix4();
  private readonly probe = new Vector3();
  private readonly tint = new Color();
  /** Half of what the camera sees at the bridge and at the bench, in world units. */
  private edge = 8;
  private benchEdge = 8;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: CAMERA.fov,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      exposure: 1.08,
      background: '#86bf72',
    });
    const { kit, scene } = this;
    // Warm afternoon sun from the front left, soft light from all round.
    this.sun.color.set('#fff1d6');
    this.sun.intensity = 2.5;
    this.sun.position.set(-7, 13, 9);
    this.sun.target.position.set(0, 0.8, -0.6);
    scene.add(this.sun.target);
    const shade = this.sun.shadow;
    shade.camera.left = -15;
    shade.camera.right = 15;
    shade.camera.top = 7;
    shade.camera.bottom = -7;
    shade.camera.near = 2;
    shade.camera.far = 40;
    shade.mapSize.set(2048, 2048);
    shade.bias = -0.0005;
    shade.normalBias = 0.02;
    this.fill.intensity = 0.7;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    this.buildWater();
    scene.add(this.backdrop);
    const tile = makeBackdrop(kit, PITCH);
    const reeds: Mesh[] = [];
    for (const at of [-1, 0, 1, 2, 3]) {
      for (const part of [tile.land, tile.lilies, ...tile.reeds]) {
        const stretch = at === 0 ? part : new Mesh(part.geometry, kit.painted);
        stretch.position.x = at * PITCH;
        stretch.castShadow = true;
        stretch.receiveShadow = true;
        this.backdrop.add(stretch);
        if (part === tile.lilies) this.river.push(stretch);
        if (tile.reeds.includes(part)) reeds.push(stretch);
      }
    }
    scene.add(makeBench(kit));

    // The bridge: stretched log sections and pilings, drawn as two instanced meshes.
    const grain = barkTexture();
    this.bark = barkMaterial(grain);
    this.benchBark = barkMaterial(grain);
    this.benchBark.emissive.set('#b06c00');
    this.benchBark.emissiveIntensity = 0;
    this.ringMaterial = new MeshStandardMaterial({ color: '#6c4629', roughness: 0.9 });
    this.edgeRing.rotateZ(Math.PI / 2);
    this.beams = new InstancedMesh(
      deckSectionGeometry(),
      new MeshStandardMaterial({ color: TONES.bark, map: grain, roughness: 0.88 }),
      BEAMS,
    );
    this.boards = new InstancedMesh(
      boardGeometry(),
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
      BOARDS,
    );
    this.pilings = new InstancedMesh(pilingGeometry(kit), kit.painted, 72);
    for (const mesh of [this.beams, this.boards, this.pilings]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.strip.add(mesh);
    }
    scene.add(this.strip);

    // The bench's logs: two take turns, so a fresh one can slide in as the old one leaves.
    this.stocks = [new Piece(this.benchBark, LOG.radius), new Piece(this.benchBark, LOG.radius)];
    this.flyer = new Piece(this.benchBark, LOG.radius);
    this.drift = new Piece(this.benchBark, LOG.radius);
    for (const piece of [...this.stocks, this.flyer, this.drift]) {
      // A log spins about its own axis, whichever way it is tilted.
      piece.root.rotation.order = 'ZYX';
      piece.root.visible = false;
      scene.add(piece.root);
    }

    this.benno = new Benno(kit);
    this.benno.root.position.set(0, BENCH_TOP, BENNO_Z);
    scene.add(this.benno.root);

    for (let index = 0; index < FRIENDS; index++) {
      const friend = new Hedgehog(kit, FRIEND_SIZES[index], FRIEND_SCARVES[index], index === 0);
      friend.phase = index * 1.7;
      friend.root.position.set(-3 - index, DECK.top, PIECE.z);
      scene.add(friend.root);
      this.friends.push(friend);
      this.friendX.push(-3 - index);
      this.scrollFrom.push(0);
    }

    this.leader = this.friends[0];

    this.cloud = makeCloud(kit);
    this.cloud.castShadow = true;
    this.cloud.visible = false;
    scene.add(this.cloud, this.rain);
    scene.add(this.fx);
    this.storm = new BridgeStorm(
      kit,
      scene,
      this.sun,
      this.fill,
      [this.surface, ...this.river],
      this.waterPaint,
      reeds,
      this.benno.head,
      this.fx,
    );
  }

  // ---- Building ----------------------------------------------------------------------------

  private buildWater() {
    const water = new Mesh(new PlaneGeometry(170, RIVER.wide), this.waterPaint);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0, RIVER.middle);
    water.receiveShadow = true;
    this.surface.add(water);
    this.scene.add(this.surface);
    const lines = rippleTexture();
    for (const [size, opacity, lift] of [
      [4.6, 0.42, 0.012],
      [8.5, 0.22, 0.02],
    ]) {
      const map = this.ripples.length ? lines.clone() : lines;
      map.repeat.set(170 / size, RIVER.wide / size);
      map.needsUpdate = true;
      this.ripples.push(map);
      const sheet = new Mesh(
        new PlaneGeometry(170, RIVER.wide),
        new MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }),
      );
      sheet.rotation.x = -Math.PI / 2;
      sheet.position.set(0, lift, RIVER.middle);
      sheet.renderOrder = 1;
      this.surface.add(sheet);
    }
    // The far bank: a meadow rising a little from the water, darker towards the forest.
    const meadow = new Mesh(new BoxGeometry(170, 0.6, 90), this.kit.mat(TONES.grass));
    meadow.position.set(0, -0.16, -4.3 - 45);
    meadow.receiveShadow = true;
    this.scene.add(meadow);
  }

  private makeSite(frame: BridgeFrame, origin: number): Site {
    const group = new Group();
    group.position.x = origin;
    const span = gapSpan(frame);
    const own: { dispose(): void }[] = [];
    // A pale ring where each end of the deck was cut.
    for (const x of [span.left - 0.025, span.far + 0.025])
      for (const z of BEAM_Z) {
        const ring = new Mesh(this.edgeRing, this.kit.mat(TONES.cut));
        ring.position.set(x, BEAM_Y, z);
        group.add(ring);
      }
    const pieces = frame.pieces ?? 1;
    const each = (span.open - span.left) / pieces;
    const lying = frame.placed
      ? Array.from({ length: pieces }, (_, index) => ({ from: span.left + index * each, each }))
      : [];
    if (frame.after) lying.push({ from: span.right, each: span.far - span.right });
    for (const { from, each } of lying) {
      const placed = new Piece(this.bark, DECK.radius, TONES.barkPlaced);
      // A hair of air between two pieces, so they can be counted.
      placed.setLength(each - (lying.length > 1 ? 0.03 : 0));
      placed.root.position.set(from + each / 2, PIECE.y, PIECE.z);
      group.add(placed.root);
      own.push(placed.mesh.geometry);
    }
    const mended = new Piece(this.bark, DECK.radius);
    mended.setLength(span.right - span.open);
    mended.root.position.set((span.open + span.right) / 2, PIECE.y, PIECE.z);
    mended.root.visible = false;
    group.add(mended.root);
    own.push(mended.mesh.geometry);
    let post: Mesh | null = null;
    if (frame.signpost) {
      post = this.kit.bake('signpost', () => {
        const parts = new Group();
        const wood = this.kit.mat(TONES.post);
        parts.add(
          this.kit.rod(wood, new Vector3(0, -0.5, 0), new Vector3(0, SIGN.y, 0), 0.06, 0.045),
          this.kit.rod(
            this.kit.mat('#5f4530'),
            new Vector3(0, -0.5, 0),
            new Vector3(0, 0.12, 0),
            0.068,
          ),
          this.kit.rod(
            wood,
            new Vector3(-0.22, SIGN.y - 0.04, 0),
            new Vector3(0.22, SIGN.y - 0.04, 0),
            0.04,
          ),
        );
        return parts;
      });
      post.castShadow = true;
      post.position.set((span.open + span.right) / 2, 0, PIECE.z);
      group.add(post);
    }
    let lodge: Lodge | null = null;
    if (frame.finale) {
      lodge = new Lodge(this.kit);
      lodge.root.position.x = BANK_EDGE;
      group.add(lodge.root);
      for (const lantern of lodge.lanterns) own.push(lantern.material);
    }
    this.strip.add(group);
    return { group, key: siteKey(frame), span, mended, post, lodge, own, fitAt: -1, crossAt: -1 };
  }

  private freeSite(site: Site | undefined) {
    if (!site) return;
    this.strip.remove(site.group);
    for (const thing of site.own) thing.dispose();
  }

  /** Lays the deck's sections and the pilings round the gaps that are there now. */
  private layDeck() {
    const sites = [this.site, this.next].filter((site): site is Site => !!site);
    const gaps = sites.map((site) => ({
      left: site.span.left + site.group.position.x,
      open: site.span.open + site.group.position.x,
      right: site.span.right + site.group.position.x,
      far: site.span.far + site.group.position.x,
      props: site.span.props.map((x) => x + site.group.position.x),
    }));
    const bank = sites.find((site) => site.lodge);
    const to = bank ? bank.group.position.x + BANK_EDGE : DECK_REACH.right;
    const sections = deckSections(gaps, DECK_REACH.left, to).slice(0, BEAMS / 2);
    let beam = 0;
    let board = 0;
    for (const section of sections) {
      const width = section.to - section.from;
      for (const z of BEAM_Z) {
        this.matrix.makeScale(width, 1, 1).setPosition(section.from, BEAM_Y, z);
        this.beams.setMatrixAt(beam++, this.matrix);
      }
      // Boards across the beams: whole ones, so a section's two ends are clean edges.
      const count = Math.max(1, Math.round(width / BOARD_WIDTH));
      const each = width / count;
      for (let index = 0; index < count && board < BOARDS; index++) {
        const seam = index > 0 ? 0.022 : 0;
        const x = section.from + index * each;
        // The same board keeps its tone when the bridge snaps back one pitch after a slide.
        const pick =
          Math.abs(
            Math.sin(Math.round((((x % PITCH) + PITCH) % PITCH) * 50) * 12.9898) * 43758.5453,
          ) % 1;
        this.matrix
          .makeScale(each - seam, 1, 0.95 + 0.05 * pick)
          .setPosition(x + seam, DECK.top, DECK.front);
        this.boards.setMatrixAt(board, this.matrix);
        this.boards.setColorAt(
          board++,
          this.tint.set(BOARD_TONES[Math.floor(pick * BOARD_TONES.length)]),
        );
      }
    }
    this.beams.count = beam;
    this.beams.instanceMatrix.needsUpdate = true;
    this.boards.count = board;
    this.boards.instanceMatrix.needsUpdate = true;
    if (this.boards.instanceColor) this.boards.instanceColor.needsUpdate = true;
    const spots = pilingSpots(gaps, DECK_REACH.left, to - 0.3).slice(0, 72);
    spots.forEach((x, index) => {
      this.matrix.makeTranslation(x, 0, 0);
      this.pilings.setMatrixAt(index, this.matrix);
    });
    this.pilings.count = spots.length;
    this.pilings.instanceMatrix.needsUpdate = true;
  }

  // ---- State -------------------------------------------------------------------------------

  setState(frame: BridgeFrame) {
    const before = this.frame;
    this.frame = frame;
    if (!!frame.timed !== !!before?.timed && this.height) this.layout(this.width / this.height);
    this.invite(frame.friend);
    const now = this.elapsed;
    const key = siteKey(frame);
    const current = this.next ?? this.site;
    if (!before || !current) this.reset(frame);
    else if (key !== current.key) {
      if (frame.gap === before.gap + 1) this.scrollTo(frame);
      else this.reset(frame);
    }
    const site = (this.next ?? this.site)!;
    if (this.cuts.take(frame.cuts) > 0 && frame.attempt) this.startChomp(frame, site);
    if (frame.mended && site.crossAt < 0) {
      // The friends wait for the piece to land, however early the game says "mended".
      const landing = this.chomp && this.chomp.site === site ? this.chomp.at + LANDS_SECONDS : now;
      site.crossAt = Math.max(now, landing);
      if (site.fitAt < 0 && !this.chomp) {
        site.fitAt = now - 5;
        site.mended.root.visible = true;
      }
    }
    if (frame.finished && this.finishAt < 0) {
      const crossed = site.crossAt >= 0 ? site.crossAt + CROSS_SECONDS : now;
      this.finishAt = Math.max(now, crossed);
    } else if (!frame.finished && this.finishAt >= 0 && before?.finished) {
      this.reset(frame);
    }
    this.paintLanterns();
  }

  /** A piece that did not fit is still on show: the bench is not to be touched. */
  private busy(now: number) {
    return !!this.chomp && now < this.chomp.at + RETRY_SECONDS && this.chomp.verdict !== 'fit';
  }

  /** Ends a cut that is still playing, as if its piece had landed long ago. */
  private settleChomp() {
    const chomp = this.chomp;
    if (!chomp) return;
    if (chomp.verdict === 'fit' && !chomp.landed) {
      chomp.site.mended.root.visible = true;
      chomp.site.fitAt = this.elapsed - 5;
    }
    this.flyer.root.visible = false;
    this.chomp = undefined;
  }

  /** Starts over at this frame's gap, without any sliding. */
  private reset(frame: BridgeFrame) {
    this.freeSite(this.site);
    this.freeSite(this.next);
    this.next = undefined;
    this.site = this.makeSite(frame, 0);
    this.strip.position.x = 0;
    this.backdrop.position.x = 0;
    this.scrollAt = -100;
    this.finishAt = -100;
    this.chomp = undefined;
    this.driftAt = -100;
    this.drift.root.visible = false;
    this.flyer.root.visible = false;
    this.fx.stop();
    this.layDeck();
    this.friends.forEach(
      (_, index) => (this.friendX[index] = waitSpot(this.site!.span.left, index)),
    );
    this.stocks[1 - this.live].root.visible = false;
    this.wholeLog(this.stocks[this.live], frame.span);
    this.stocks[this.live].root.position.set(0, LOG.y, LOG.z);
    this.whole = true;
    this.swapAt = -100;
    this.bennoX = stepX(frame.span, frame.cut);
    this.mood = frame.mood;
    if (frame.mended) {
      this.site.mended.root.visible = true;
      this.site.fitAt = this.elapsed - 5;
      this.site.crossAt = this.elapsed - 5;
    }
  }

  /** The next gap: it comes in one pitch to the right and the bridge slides over to it. */
  private scrollTo(frame: BridgeFrame) {
    if (this.next) this.settleScroll();
    this.settleChomp();
    this.next = this.makeSite(frame, PITCH);
    this.scrollAt = this.elapsed;
    this.friends.forEach((_, index) => (this.scrollFrom[index] = this.friendX[index]));
    this.layDeck();
    if (!this.whole) this.freshLog();
    else this.wholeLog(this.stocks[this.live], frame.span);
  }

  /** The slide is over: the new gap is the gap, with its middle back at 0. */
  private settleScroll() {
    if (!this.next) return;
    this.freeSite(this.site);
    this.site = this.next;
    this.next = undefined;
    this.site.group.position.x = 0;
    this.strip.position.x = 0;
    this.backdrop.position.x = 0;
    this.scrollAt = -100;
    this.layDeck();
  }

  private wholeLog(piece: Piece, span: number) {
    piece.setLength(RULER_WIDTH);
    piece.root.rotation.set(0, 0, 0);
    piece.root.scale.setScalar(1);
    piece.root.visible = true;
    this.ringLog(piece, span, 0, span, 0);
  }

  /** Rings at every step of the ruler between `from` and `to`, on a piece centred at `centre`. */
  private ringLog(piece: Piece, span: number, from: number, to: number, centre: number) {
    const places: number[] = [];
    // A long fine ruler would put fifty rings on the log: there, only every fifth step.
    const every = span > 30 ? 5 : 1;
    for (let step = Math.ceil((from + 0.5) / every) * every; step < to; step += every)
      places.push(stepX(span, step) - centre);
    piece.setRings(places, Math.min(0.034, (RULER_WIDTH / span) * 0.12 * every), this.ringMaterial);
  }

  /** The used log leaves to the left and a fresh one slides in from the right. */
  private freshLog() {
    const frame = this.frame;
    if (!frame) return;
    const old = this.stocks[this.live];
    this.swapFrom = old.root.position.x;
    this.live = 1 - this.live;
    const fresh = this.stocks[this.live];
    this.wholeLog(fresh, frame.span);
    fresh.root.position.set(this.benchEdge + RULER_WIDTH, LOG.y, LOG.z);
    this.whole = true;
    this.swapAt = this.elapsed;
  }

  private startChomp(frame: BridgeFrame, site: Site) {
    const attempt = frame.attempt;
    if (!attempt) return;
    if (!this.whole) {
      // A cut on a log that is not whole cannot be drawn: put a fresh one there at once.
      this.freshLog();
      this.swapAt = -100;
      this.stocks[1 - this.live].root.visible = false;
      this.stocks[this.live].root.position.x = 0;
    }
    const length = worldLength(frame.span, attempt.piece);
    const cutX = stepX(frame.span, attempt.piece);
    const origin = site.group.position.x + this.strip.position.x;
    const open = origin + site.span.open;
    const right = origin + site.span.right;
    this.chomp = {
      at: this.elapsed,
      verdict: attempt.verdict,
      cutX,
      length,
      site,
      from: { x: (stepX(frame.span, 0) + cutX) / 2, y: LOG.y, z: LOG.z },
      to: restPlace(attempt.verdict, open, right, length),
      open,
      split: false,
      landed: false,
      splashed: false,
      chips: 0,
    };
  }

  /** Another level: another friend leads the way. */
  private invite(kind: AnimalKind) {
    if (kind === (this.guest?.kind ?? 'hedgehog')) return;
    this.guest?.dispose();
    this.guest = kind === 'hedgehog' ? undefined : new Guest(this.kit, kind);
    if (this.guest) {
      this.guest.root.position.copy(this.leader.root.position);
      this.scene.add(this.guest.root);
    }
    this.leader.root.visible = !this.guest;
    this.friends[0] = this.guest ?? this.leader;
  }

  private paintLanterns() {
    const frame = this.frame;
    for (const site of [this.site, this.next]) {
      if (!site?.lodge || !frame) continue;
      site.lodge.lanterns.forEach((lantern, index) => {
        const lit = !!frame.lanterns[index];
        lantern.material.color.set(lit ? LANTERN_COLORS[index] : UNLIT);
        lantern.material.emissiveIntensity = lit ? 0.85 : 0;
      });
    }
  }

  // ---- Framing -----------------------------------------------------------------------------

  protected override layout(aspect: number) {
    super.layout(aspect);
    // Exactly the camera the page's DOM rulers are laid out for.
    const view = viewFor(this.width, this.height, this.frame?.timed);
    const at = cameraPlace(view);
    this.camera.position.set(at.x, at.y, at.z);
    this.camera.lookAt(0, view.y, 0);
    this.camera.near = Math.max(1, view.distance - 34);
    this.camera.far = view.distance + 150;
    this.camera.updateProjectionMatrix();
    const depth = (y: number, z: number) => view.distance - (y - view.y) * SIN - z * COS;
    this.edge = HALF_FOV * depth(PIECE.y, PIECE.z) * aspect;
    this.benchEdge = HALF_FOV * depth(LOG.y, LOG.z) * aspect;
    // The cloud floats just under the top of the picture.
    const top =
      view.y +
      (HALF_FOV * (view.distance - CLOUD_Z * COS) + CLOUD_Z * SIN) / (COS + HALF_FOV * SIN);
    const cloud = cloudFit(top, HEADS);
    this.cloudY = cloud.y;
    this.skyTop = top + 0.6;
    this.cloudSize = cloud.scale;
  }

  // ---- Every frame -------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    const calm = this.calm;
    const flow = calm ? 0.25 : 1;
    this.ripples[0].offset.y += dt * 0.11 * flow;
    this.ripples[1].offset.y += dt * 0.06 * flow;
    this.ripples[1].offset.x += dt * 0.015 * flow;
    if (!frame || !this.site) {
      this.fx.update(dt);
      return;
    }
    this.slide(t);
    // The game asks for a fresh log by clearing the attempt; it comes once the old piece is gone.
    if (!frame.attempt && !this.whole && !this.busy(t)) this.freshLog();
    this.swapLogs(t);
    const gnawing = this.playChomp(dt, t);
    this.floatDrift(dt, t);
    this.moveBenno(dt, t, frame, gnawing, calm);
    this.moveSites(dt, t, frame);
    this.moveFriends(dt, t, frame, calm);
    this.guest?.live(t, calm);
    this.weather(dt, t, frame, calm);
    this.storm.update(dt, t, calm, {
      timer: frame.timer,
      raining: frame.raining && !frame.mended,
      edge: this.edge,
      top: this.skyTop,
    });
    this.party(dt, t, frame);
    this.fx.update(dt);
  }

  /** The bridge and the far bank slide left: on to the next gap, and at the end to the lodge. */
  private slide(t: number) {
    if (this.next) {
      // Calm motion: the next gap is simply there.
      const k = this.calm ? 1 : (t - this.scrollAt) / SCROLL_SECONDS;
      if (k >= 1) this.settleScroll();
      else {
        const x = -PITCH * smooth(k);
        this.strip.position.x = x;
        this.backdrop.position.x = x;
      }
    } else if (this.finishAt >= 0) {
      const x = -FINISH_SHIFT * (this.calm ? 1 : smooth((t - this.finishAt) / FINISH_SECONDS));
      this.strip.position.x = x;
      this.backdrop.position.x = x;
    }
  }

  private swapLogs(t: number) {
    if (this.swapAt < 0) return;
    const k = this.calm ? 1 : (t - this.swapAt) / SWAP_SECONDS;
    const fresh = this.stocks[this.live];
    const old = this.stocks[1 - this.live];
    const reach = this.benchEdge + RULER_WIDTH;
    fresh.root.position.x = reach * (1 - easeOut(k));
    old.root.position.x = this.swapFrom - reach * smooth(k);
    if (k >= 1) {
      fresh.root.position.x = 0;
      old.root.visible = false;
      this.swapAt = -100;
    }
  }

  /** Plays the cut that is under way. Returns how hard Benno is gnawing, 0 to 1. */
  private playChomp(dt: number, t: number): number {
    const chomp = this.chomp;
    const frame = this.frame!;
    if (!chomp) return 0;
    const age = t - chomp.at;
    const stock = this.stocks[this.live];
    const flyer = this.flyer;
    const calm = this.calm;
    if (age < GNAW_SECONDS) {
      // Calm motion: he nibbles, and nothing flies.
      if (calm) return 0.35;
      // Chips fly from his teeth while he gnaws.
      chomp.chips += dt;
      while (chomp.chips > 0.045) {
        chomp.chips -= 0.045;
        this.chips(chomp.cutX, LOG.y + LOG.radius, LOG.z + 0.05, 2);
      }
      return 1;
    }
    if (!chomp.split) {
      chomp.split = true;
      const piece = Math.round((chomp.length / RULER_WIDTH) * frame.span);
      const rest = RULER_WIDTH - chomp.length;
      flyer.setLength(chomp.length);
      this.ringLog(flyer, frame.span, 0, piece, chomp.from.x);
      flyer.root.visible = chomp.length > 0.01;
      flyer.root.scale.setScalar(1);
      stock.setLength(rest);
      stock.root.position.x = chomp.cutX + rest / 2;
      stock.root.visible = rest > 0.01;
      this.ringLog(stock, frame.span, piece, frame.span, chomp.cutX + rest / 2);
      this.whole = false;
      if (!calm) this.chips(chomp.cutX, LOG.y + LOG.radius, LOG.z, 16);
    }
    const flight = (age - GNAW_SECONDS) / TOSS_SECONDS;
    if (flight < 1 && calm) {
      // No toss: the piece grows in where it comes to rest, and is whole when it would land.
      flyer.root.position.set(chomp.to.x, chomp.to.y, chomp.to.z);
      flyer.root.rotation.set(0, 0, chomp.to.tilt);
      flyer.root.scale.setScalar(settleIn(flight));
      return 0;
    }
    if (flight < 1) {
      const at = tossPoint(flight, chomp.from, chomp.to, TOSS_LIFT);
      flyer.root.position.set(at.x, at.y, at.z);
      const flips = chomp.length < FLIP_LENGTH;
      flyer.root.rotation.set(
        flight * Math.PI * 2,
        0,
        flips
          ? -Math.PI * 2 * smooth(flight) + chomp.to.tilt
          : Math.sin(flight * Math.PI * 2) * 0.22 * (1 - flight) + chomp.to.tilt * flight,
      );
      return 0;
    }
    if (!chomp.landed) {
      chomp.landed = true;
      flyer.root.rotation.set(0, 0, chomp.to.tilt);
      flyer.root.position.set(chomp.to.x, chomp.to.y, chomp.to.z);
      flyer.root.scale.setScalar(1);
      if (chomp.verdict === 'fit' && calm) {
        flyer.root.visible = false;
        chomp.site.mended.root.visible = true;
        // Long ago, as far as the squash and bounce are concerned.
        chomp.site.fitAt = t - 5;
      } else if (calm) {
        // It simply lies there.
      } else if (chomp.verdict === 'fit') {
        flyer.root.visible = false;
        chomp.site.mended.root.visible = true;
        chomp.site.fitAt = t;
        this.dust(chomp.to.x, DECK.top, PIECE.z + 0.25, chomp.length);
        this.sparkles(chomp.to.x, DECK.top + 0.35, PIECE.z + 0.3, chomp.length, this.gold > 0.5);
      } else {
        this.dust(
          chomp.verdict === 'short' ? chomp.open : chomp.to.x,
          DECK.top,
          PIECE.z + 0.25,
          0.6,
        );
      }
    }
    if (chomp.verdict !== 'fit') this.playMiss(chomp, age - LANDS_SECONDS, t);
    if (age > RETRY_SECONDS + 0.2) this.chomp = undefined;
    return 0;
  }

  /** A piece that does not fit: it lies there for all to see, then goes into the water. */
  private playMiss(chomp: Chomp, since: number, t: number) {
    const flyer = this.flyer;
    if (chomp.splashed) return;
    const half = chomp.length / 2;
    const fall = (since - SHOW_MISS_SECONDS) / FALL_SECONDS;
    if (this.calm) {
      // Calm motion: it lies still for all to see, then shrinks away. No fall, no splash.
      flyer.root.rotation.set(0, 0, chomp.to.tilt);
      flyer.root.position.set(chomp.to.x, chomp.to.y, chomp.to.z);
      flyer.root.scale.setScalar(settleOut(fall / 0.5));
      if (fall >= 0.5) {
        chomp.splashed = true;
        flyer.root.visible = false;
        flyer.root.scale.setScalar(1);
      }
      return;
    }
    if (chomp.verdict === 'short') {
      // It rests on the left shelf only: it sags, then tips over its end and drops.
      const sag = -0.03 - 0.025 * Math.sin(since * 10) * Math.max(0, 1 - since);
      const tip = fall <= 0 ? sag : sag - 1.25 * smooth(fall / 0.6);
      const drop = fall <= 0 ? 0 : 5.5 * (fall * FALL_SECONDS) ** 2;
      const leftY = PIECE.y - drop;
      flyer.root.rotation.set(0, 0, tip);
      flyer.root.position.set(
        chomp.open + Math.cos(tip) * half,
        leftY + Math.sin(tip) * half,
        PIECE.z + Math.max(0, fall) * 0.4,
      );
    } else {
      // It leans on the deck and rocks, then rolls off the front.
      const rock = 0.035 * Math.sin(since * 12) * Math.max(0.25, 1 - since / SHOW_MISS_SECONDS);
      const bump = Math.abs(Math.sin(Math.min(1, since / 0.3) * Math.PI)) * 0.08;
      if (fall <= 0) {
        flyer.root.rotation.set(0, 0, chomp.to.tilt + rock);
        flyer.root.position.set(chomp.to.x, chomp.to.y + bump, chomp.to.z);
      } else {
        const roll = smooth(fall / 0.7);
        const drop = Math.max(0, fall - 0.18) / 0.52;
        flyer.root.rotation.set(fall * 7, 0, chomp.to.tilt * (1 - roll));
        flyer.root.position.set(
          chomp.to.x,
          chomp.to.y - (chomp.to.y + 0.1) * Math.min(1, drop * drop),
          chomp.to.z + 1.15 * roll,
        );
      }
    }
    if (flyer.root.position.y <= 0.02 && fall > 0) {
      // Into the water: a splash, and the piece floats off down the river.
      chomp.splashed = true;
      const { x, z } = flyer.root.position;
      this.splash(x, z, chomp.length);
      this.startleAt = t;
      flyer.root.visible = false;
      this.drift.setLength(chomp.length);
      this.drift.setRings([], 0.02, this.ringMaterial);
      this.drift.root.position.set(x, -0.12, z);
      this.drift.root.rotation.set(0, 0, 0);
      this.drift.root.scale.setScalar(1);
      this.drift.root.visible = chomp.length > 0.01;
      this.driftAt = t;
    }
  }

  private floatDrift(dt: number, t: number) {
    if (this.driftAt < 0) return;
    const age = t - this.driftAt;
    const drift = this.drift.root;
    if (age > 1.9) {
      drift.visible = false;
      this.driftAt = -100;
      return;
    }
    // Out from under the bridge, then away down the river: never into Benno's dam.
    drift.position.z += dt * 0.95 * (1 - smooth(age / 1.1));
    drift.position.x -= dt * 1.5 * smooth(age / 0.9);
    drift.position.y =
      -0.13 + Math.sin(age * 5) * 0.03 * Math.max(0, 1 - age) - smooth((age - 0.9) / 0.9) * 0.55;
    drift.rotation.y = Math.sin(age * 1.3) * 0.06;
    drift.rotation.x += dt * 0.6;
  }

  private moveBenno(dt: number, t: number, frame: BridgeFrame, gnawing: number, calm: boolean) {
    const benno = this.benno;
    const chomp = this.chomp;
    const cutting = chomp && t < chomp.at + LANDS_SECONDS;
    // He is only ever at the cut mark: never ahead of the child, never at the answer.
    const target = cutting ? chomp.cutX : stepX(frame.span, frame.cut);
    const before = this.bennoX;
    this.bennoX = approach(before, target, 11, dt);
    const speed = (this.bennoX - before) / Math.max(dt, 1e-3);
    const stride = Math.min(1, Math.abs(speed) / 2.5);
    this.walk += Math.abs(speed) * 7 * dt;

    // His mood follows the game's, but not before the piece has landed.
    const mood = cutting ? 'wait' : frame.mood;
    if (mood !== this.mood) {
      this.mood = mood;
      this.moodAt = t;
    }
    const since = t - this.moodAt;
    const cheer = this.mood === 'happy' ? smooth(since / 0.15) * clamp01((1.7 - since) / 0.5) : 0;
    // "Oops" is a moment, not a sulk: after it he only keeps his ears a little low.
    const rue = this.mood === 'oops' ? (since < 2.3 ? 1 : 0.2) : 0;
    this.sorry = approach(this.sorry, rue, since < 2.3 ? 9 : 4, dt);
    const hop = calm ? 0 : Math.abs(Math.sin(since * 10)) * 0.2 * cheer;

    // The spin that flips the piece off the bench.
    const slap = chomp ? (t - chomp.at - GNAW_SECONDS) / SLAP_SECONDS : -1;
    const turn = !calm && slap >= 0 && slap < 1 ? Math.PI * 2 * easeOut(slap) : 0;

    this.gnaw = approach(this.gnaw, gnawing, 18, dt);
    const g = this.gnaw;
    const breath = calm ? 0 : Math.sin(t * 2.1) * 0.012;
    benno.root.position.set(
      this.bennoX,
      BENCH_TOP + Math.abs(Math.sin(this.walk)) * 0.05 * stride + hop,
      BENNO_Z,
    );
    benno.root.rotation.set(
      0,
      turn,
      -Math.max(-0.16, Math.min(0.16, speed * 0.035)) + Math.sin(this.walk) * 0.07 * stride,
    );
    benno.lean.rotation.x = 0.05 + 0.2 * g + breath - 0.06 * this.sorry - 0.05 * cheer;
    benno.lean.scale.y = 1 + breath;
    const chew = Math.sin(t * 46) * g;
    // He watches the piece fly, and looks up at the bridge while he cheers.
    const flying = chomp
      ? (t - chomp.at - GNAW_SECONDS - SLAP_SECONDS) / (TOSS_SECONDS - SLAP_SECONDS)
      : -1;
    this.gaze = approach(this.gaze, flying > 0 && flying < 1.4 ? 1 : 0, 10, dt);
    benno.head.rotation.set(
      0.1 * g + chew * 0.06 - 0.12 * cheer - 0.22 * this.gaze,
      0,
      0.16 * this.sorry,
    );
    benno.head.position.y = 1.16 + chew * 0.012;

    // Arms: paws on the log, up in the air for a fit, one on his head for an oops.
    benno.arms.forEach((arm, index) => {
      const side = index === 0 ? -1 : 1;
      const wave = calm ? 0 : Math.sin(since * 13 + index) * 0.22 * cheer;
      const rue = index === 1 ? -2.3 * this.sorry : 0.15 * this.sorry;
      arm.rotation.set(
        rue - 0.12 * g - 0.5 * cheer,
        0,
        side * ((2.45 + wave) * cheer - (index === 1 ? 0.55 * this.sorry : 0)),
      );
    });
    benno.ears.forEach((ear, index) => {
      const side = index === 0 ? -1 : 1;
      ear.rotation.z = -side * (0.5 + 0.75 * this.sorry);
    });

    // The tail pats now and then, and slaps fast when he is pleased.
    const pat = calm ? 0 : -0.3 * Math.max(0, Math.sin(t * 1.6)) ** 12;
    benno.tail.rotation.z = 0.62 + pat + (calm ? 0 : Math.sin(since * 17) * 0.3 * cheer);

    // Blinking; smiling eyes while he cheers.
    if (t > this.blinkAt + 0.14) this.blinkAt = t + 2.2 + ((t * 7.3) % 1.9);
    const shut = t > this.blinkAt && t <= this.blinkAt + 0.14;
    benno.setEyes(shut ? 0 : 1 + 0.12 * cheer - 0.3 * this.sorry);

    // Golden teeth, and a golden sheen on the log he is about to cut.
    this.gold = approach(this.gold, frame.golden ? 1 : 0, 5, dt);
    const glow = this.gold * (0.85 + (calm ? 0 : Math.sin(t * 6) * 0.2));
    benno.teeth.emissive.set('#ffb000');
    benno.teeth.emissiveIntensity = glow;
    benno.teeth.color.set(TONES.tooth).lerp(this.tint.set('#ffd23f'), this.gold);
    this.benchBark.emissiveIntensity = this.gold * 0.5;
    if (this.gold > 0.5 && !calm && t > this.sparkleDue) {
      this.sparkleDue = t + 0.28;
      benno.head.localToWorld(this.probe.copy(benno.bite));
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Sparkle;
      spec.life = 0.7;
      spec.size = 0.2;
      spec.twinkle = 0.7;
      spec.color.set('#ffe27a');
      this.fx.emit(
        this.probe.x + (Math.random() - 0.5) * 0.25,
        this.probe.y + Math.random() * 0.15,
        this.probe.z + 0.1,
        (Math.random() - 0.5) * 0.4,
        0.5,
        0.2,
      );
    }
  }

  private moveSites(dt: number, t: number, frame: BridgeFrame) {
    for (const site of [this.site, this.next]) {
      if (!site) continue;
      if (site.fitAt >= 0) {
        // The piece drops in with a squash and a small bounce.
        const squash = impactSquash(t, site.fitAt, 0.32, 0.5);
        const root = site.mended.root;
        root.scale.set(1, squash, 2 - squash);
        root.position.y = PIECE.y - (1 - squash) * DECK.radius;
      }
      if (site.post) {
        // The signpost stands in the open gap and sinks away once the gap is closed.
        const gone = site.fitAt >= 0 || site.crossAt >= 0;
        const rest = gone ? -(SIGN.y + 0.7) : 0;
        site.post.position.y = this.calm ? rest : approach(site.post.position.y, rest, 7, dt);
        site.post.visible = site.post.position.y > -(SIGN.y + 0.6);
      }
      if (site.lodge) {
        const origin = site.group.position.x + this.strip.position.x + BANK_EDGE;
        site.lodge.lanterns.forEach((lantern, index) => {
          const lit = !!frame.lanterns[index];
          const pulse = frame.finished ? 0.25 * Math.sin(t * 4 + index * 0.9) : 0;
          lantern.material.emissiveIntensity = lit ? 0.85 + pulse : 0;
          if (!lit) {
            this.fx.pin(index, 0, -50, 0, 0.1, WHITE, 0);
            return;
          }
          const at = lanternPlace(index);
          this.fx.pin(
            index,
            at.x + origin,
            at.y,
            at.z + 0.05,
            0.62 + pulse * 0.4,
            this.tint.set(LANTERN_COLORS[index]),
            0.5 + pulse,
            ParticleShape.Glow,
          );
        });
      }
    }
    if (!this.site?.lodge && !this.next?.lodge) this.fx.hide();
  }

  private moveFriends(dt: number, t: number, frame: BridgeFrame, calm: boolean) {
    const site = this.site!;
    const partying = this.finishAt >= 0 && !!site.lodge;
    this.shelter = approach(this.shelter, frame.raining && !frame.mended ? 1 : 0, 6, dt);
    this.friends.forEach((friend, index) => {
      let x: number;
      let z = PIECE.z;
      let hop = 0;
      // Calm motion: no running. A friend shrinks where it stands and grows where it is going.
      let size = 1;
      if (partying && site.lodge) {
        // Off the bridge and up to the lodge's door, then a dance.
        const k = clamp01((t - this.finishAt - index * 0.12) / FINISH_SECONDS);
        const from = crossedSpot(site.span.far, index);
        const door = BANK_EDGE + site.lodge.door.x - 0.2 + (FRIENDS - 1 - index) * 0.62;
        const jump = calm ? calmCross(k) : null;
        const share = jump ? (jump.over ? 1 : 0) : smooth(k);
        if (jump) size = jump.size;
        x = from + (door - from) * share + this.strip.position.x;
        z = PIECE.z + (site.lodge.door.z - PIECE.z) * share;
        if (k >= 1 && !calm) hop = Math.abs(Math.sin(t * 6.5 + index * 1.3)) * 0.26;
      } else if (this.next) {
        // They scurry along while the bridge slides under them.
        const k = smooth((t - this.scrollAt) / SCROLL_SECONDS);
        x =
          this.scrollFrom[index] +
          (waitSpot(this.next.span.left, index) - this.scrollFrom[index]) * k;
      } else if (site.crossAt >= 0) {
        const share = crossShare((t - site.crossAt) / CROSS_SECONDS, index);
        const from = waitSpot(site.span.left, index);
        const jump = calm ? calmCross(share) : null;
        if (jump) size = jump.size;
        x =
          from +
          (crossedSpot(site.span.far, index) - from) * (jump ? (jump.over ? 1 : 0) : smooth(share));
        if (share <= 0 && !calm) hop = Math.abs(Math.sin((t - site.crossAt) * 12)) * 0.12;
      } else {
        x = waitSpot(site.span.left, index);
        // Waiting: an impatient little hop now and then, and a jump at a splash.
        if (!calm)
          hop = Math.max(0, Math.sin(t * 2.3 + index * 2.1)) ** 8 * 0.1 * (1 + this.storm.gusts);
        const startled = t - this.startleAt - index * 0.06;
        if (startled > 0 && startled < 0.5) hop += Math.sin((startled / 0.5) * Math.PI) * 0.22;
      }
      const moved = Math.abs(x - this.friendX[index]);
      // The bridge sliding under their feet counts as running, too.
      const ground = this.next ? (PITCH / SCROLL_SECONDS) * dt * 0.25 : 0;
      const pace = calm ? 0 : (moved + ground) / Math.max(dt, 1e-3);
      friend.phase += Math.min(26, pace * 9) * dt;
      this.friendX[index] = x;
      friend.root.position.set(x, DECK.top, z);
      friend.root.scale.setScalar(friend.size * size);
      friend.pose(Math.min(1, pace / 1.2), hop / friend.size, 0);
      const up = this.shelter;
      friend.umbrella.visible = up > 0.02;
      friend.umbrella.scale.setScalar(Math.max(0.001, calm ? up : easeOutBack(up)));
      friend.umbrella.rotation.z = -0.12 + (calm ? 0 : Math.sin(t * 3 + index) * 0.04);
    });
  }

  /**
   * The rain cloud: it drifts in from the right as the timer runs down, stops over the waiting
   * friends and rains on them until the gap is mended.
   */
  private weather(dt: number, t: number, frame: BridgeFrame, calm: boolean) {
    const site = this.next ?? this.site!;
    const away = this.edge + 2.4;
    // Over the queue, but never half out of the picture.
    const reach = Math.max(0, this.edge - 1.7);
    const queue = Math.max(
      -reach,
      Math.min(reach, site.group.position.x + this.strip.position.x + site.span.left - 1.25),
    );
    const share = frame.raining ? 0 : frame.timer;
    const target = share === null ? away + 1.5 : queue + (away - queue) * clamp01(share);
    if (this.cloudX > away + 6) this.cloudX = away + 1.5;
    this.cloudX = approach(this.cloudX, target, share === null ? 1.6 : 4, dt);
    this.dark = approach(this.dark, share === null ? 0 : 1 - clamp01(share), 3, dt);
    this.cloud.visible = this.cloudX < away + 1.2;
    const bob = calm ? 0 : Math.sin(t * 0.9) * 0.05;
    const shake = Math.sin(t * 23) * 0.05 * this.storm.gusts;
    this.cloud.position.set(this.cloudX + shake, this.cloudY + bob, CLOUD_Z);
    this.cloud.scale.setScalar(this.cloudSize);
    this.cloud.material.color.copy(WHITE).lerp(STORM, this.dark * 0.9);
    const raining = frame.raining && !frame.mended && Math.abs(this.cloudX - queue) < 1.5;
    this.wet = approach(this.wet, raining ? 1 : 0, 5, dt);
    this.rain.fall(
      calm ? 0 : t,
      this.wet,
      this.cloudX,
      this.cloudY - 0.3 * this.cloudSize,
      CLOUD_Z + 0.3,
      DECK.top,
      1.15 * this.cloudSize,
    );
    if (this.wet < 0.5 || calm) return;
    // Drops burst on the boards.
    this.dripDue += dt * 26;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.size = 0.09;
    spec.life = 0.28;
    spec.fall = 6;
    spec.cover = 0.7;
    spec.color.set('#dff1ff');
    while (this.dripDue > 1) {
      this.dripDue -= 1;
      this.fx.emit(
        this.cloudX + (Math.random() - 0.5) * 2.6 * this.cloudSize,
        DECK.top + 0.02,
        PIECE.z + (Math.random() - 0.5) * 0.8,
        (Math.random() - 0.5) * 0.6,
        1 + Math.random() * 0.6,
        0,
      );
    }
  }

  /** The round is over: confetti over the lodge. */
  private party(dt: number, t: number, frame: BridgeFrame) {
    const site = this.site;
    if (!frame.finished || this.finishAt < 0 || !site?.lodge || this.calm) return;
    const since = t - this.finishAt - FINISH_SECONDS * 0.6;
    if (since < 0 || since > 4) return;
    this.confettiDue += dt * 45;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.size = 0.14;
    spec.life = 2.4;
    spec.fall = 1.6;
    spec.drag = 0.9;
    spec.curl = 0.9;
    spec.curlRate = 5;
    spec.cover = 1;
    const middle = site.group.position.x + this.strip.position.x + BANK_EDGE + 1.6;
    while (this.confettiDue > 1) {
      this.confettiDue -= 1;
      spec.color.set(LANTERN_COLORS[Math.floor(Math.random() * LANTERN_COLORS.length)]);
      this.fx.emit(
        middle + (Math.random() - 0.5) * 7,
        4.2 + Math.random() * 0.6,
        PIECE.z + (Math.random() - 0.3) * 2.4,
        (Math.random() - 0.5) * 0.8,
        -0.8,
        0,
      );
    }
  }

  // ---- Bursts ------------------------------------------------------------------------------

  private chips(x: number, y: number, z: number, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 0.6;
    spec.size = 0.07;
    spec.fall = 9;
    spec.drag = 0.5;
    spec.cover = 1;
    for (let index = 0; index < count; index++) {
      spec.color.set(index % 2 ? '#f6e2b6' : '#dcb780');
      this.fx.emit(
        x + (Math.random() - 0.5) * 0.12,
        y,
        z,
        (Math.random() - 0.5) * 3.2,
        1.6 + Math.random() * 2.4,
        0.4 + Math.random() * 1.2,
      );
    }
  }

  private dust(x: number, y: number, z: number, width: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Smoke;
    spec.life = 0.6;
    spec.size = 0.26;
    spec.grow = 0.8;
    spec.alpha = 0.42;
    spec.cover = 1;
    spec.drag = 2.5;
    spec.color.set('#f1e6d2');
    for (const side of [-1, 1])
      for (let index = 0; index < 4; index++)
        this.fx.emit(
          x + (side * width) / 2,
          y + 0.05,
          z,
          side * (0.5 + Math.random()),
          0.7 + Math.random() * 0.8,
          0.3,
        );
  }

  private sparkles(x: number, y: number, z: number, width: number, golden: boolean) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 1;
    spec.size = 0.3;
    spec.twinkle = 0.6;
    spec.fall = 1.4;
    spec.drag = 1.2;
    const count = golden ? 26 : 14;
    for (let index = 0; index < count; index++) {
      spec.color.set(
        golden ? (index % 2 ? '#ffd23f' : '#fff3b0') : index % 2 ? '#fff6c4' : '#ffffff',
      );
      this.fx.emit(
        x + (Math.random() - 0.5) * Math.max(0.6, width),
        y,
        z,
        (Math.random() - 0.5) * 2,
        1.2 + Math.random() * 1.8,
        0.3,
      );
    }
  }

  private splash(x: number, z: number, width: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.75;
    spec.size = 0.16;
    spec.fall = 10;
    spec.cover = 0.6;
    spec.color.set('#effbff');
    const count = Math.round(16 + Math.min(14, width * 4));
    for (let index = 0; index < count; index++)
      this.fx.emit(
        x + (Math.random() - 0.5) * Math.max(0.5, width),
        0.05,
        z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 2.4,
        2.6 + Math.random() * 3,
        (Math.random() - 0.5) * 1.2,
      );
    spec.shape = ParticleShape.Disc;
    spec.life = 0.8;
    spec.size = 0.7;
    spec.grow = 1.6;
    spec.fall = 0;
    spec.alpha = 0.45;
    spec.cover = 1;
    for (let index = 0; index < 3; index++)
      this.fx.emit(x + ((index - 1) * Math.max(0.5, width)) / 3, 0.06, z + 0.1);
  }

  override dispose() {
    this.freeSite(this.site);
    this.freeSite(this.next);
    for (const piece of [...this.stocks, this.flyer, this.drift]) piece.mesh.geometry.dispose();
    this.scene.environment?.dispose();
    super.dispose();
    this.edgeRing.dispose();
    this.rain.release();
    this.storm.dispose();
    this.kit.dispose();
  }
}
