import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CoachDialog,
  CollectionRow,
  Icon,
  LevelRow,
  PaceChooser,
  PlayBar,
  RewardBurst,
  RewardBurstKind,
  TimeTrack,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { outlineSolution } from './glass-designs';
import { GlassDemo } from './glass-demo';
import { GLASS, type GlassArt, type GlassFrame, type GlassMode } from './glass-frame';
import {
  customerFor,
  glassPosition,
  glassStage,
  glassStages,
  isMastered,
  TOTAL_STAGES,
} from './glass-levels';
import {
  cleanTask,
  commissionStars,
  createCommission,
  firingPoints,
  GLASS_PACES,
  type GlassPace,
  kilnSeconds,
  parseGlassPace,
  RAINBOW_STREAK,
  type Task,
  towerDone,
  ownSquares,
  viewMismatches,
  withEncore,
} from './glass-tasks';
import { GlassChill } from './glass-chill';
import { glassText, GlassMessageKey } from './glass-messages';
import { BoardPiece, GlassOutline, OUTLINE_MARGIN } from './glass-outline';
import { GlassPane } from './glass-pane';
import { GlassScene } from './glass-scene';
import { GlassScores } from './glass-scores';
import { GlassSounds } from './glass-sounds';
import {
  coverOf,
  cubeCount,
  fullBox,
  fits,
  fitsSomewhere,
  flipPose,
  halfWindow,
  missingCubes,
  isGiven,
  mirrorMistakes,
  MirrorLine,
  outlineBox,
  parseOutline,
  PieceKind,
  pieceAdvice,
  Placement,
  Pose,
  SHAPE_NAMES,
  shapeOf,
  shapePath,
  shapeSize,
  ShapeName,
  snap,
  towerView,
  turnPose,
  windowColours,
} from './glass-shapes';
import { PieceIcon } from './piece-icon';
import { SolidBoard } from './solid-board';
import { SolidIcon } from './solid-icon';
import { SolidMotion } from './solid-motion';
import { SolidPanel } from './solid-panel';
import { keepsake } from './solid-picture';
import {
  allFound,
  allLit,
  askedPart,
  guess,
  holdUp,
  lightPart,
  sayNumber,
  solidGuide,
  type SolidGuide,
  type SolidMove,
  type SolidWork,
  sortInto,
  startSolid,
} from './solid-play';
import { SolidScene } from './solid-scene';
import { type PartKind, type SolidId } from './solid-shapes';
import { type Crate, CRATES, isSolidTask, type SolidTask } from './solid-tasks';
import { solidParts } from './solid-view';
import { type Note, solidWords } from './solid-words';
import { TowerPicture } from './tower-picture';
import { TowerSketch } from './tower-sketch';
import { saved } from '../../core/saved';
import { GLASS_MUSIC } from './glass-music';

/** A piece drawn on its own on screen: where, how big, and its outline in a 40-unit cell. */
interface Floating {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly view: string;
  readonly d: string;
  readonly fill: string;
}
type Phase = 'work' | 'name' | 'fired';
type Hop = 'turn' | 'flip' | 'view' | 'spin' | null;
export type GlassReward = 'fired' | 'first' | 'rainbow' | 'showpiece';

interface PieceState {
  readonly kind: PieceKind;
  readonly pose: Pose;
  /** Where it is set in the window, or null while it lies in the tray or in hand. */
  readonly at: { readonly x: number; readonly y: number } | null;
}

/** Everything the child changes while working on one window or tower. */
interface Work {
  readonly painted: readonly number[];
  readonly colour: number;
  readonly pieces: readonly PieceState[];
  /** The piece in hand, hovering over the window at `cursor`. */
  readonly held: number | null;
  readonly cursor: { readonly x: number; readonly y: number };
  readonly heights: readonly number[];
  /** The piece that glows for "which shape is this?". */
  readonly nameTarget: number;
  /** The solids task: what glows, what is sorted, how it is turned. */
  readonly solid: SolidWork;
}

interface Round {
  readonly tasks: readonly Task[];
  /** Which tasks are a missed tower coming back for another go. */
  readonly again: readonly boolean[];
  readonly index: number;
  readonly work: Work;
  readonly phase: Phase;
  /** Slips on this window: mistakes, bounced pieces and wrong picks. */
  readonly slips: number;
  readonly score: number;
  readonly gain: number;
  readonly tags: readonly GlassMessageKey[];
  readonly reward: GlassReward | null;
  readonly streak: number;
  readonly bestStreak: number;
  readonly firstTries: number;
  /** The kiln cooled before this window was done: no heat bonus. */
  readonly cooled: boolean;
  readonly complete: boolean;
  readonly fires: number;
  readonly hums: number;
  readonly clinks: number;
  readonly lineGlow: boolean;
  readonly hop: Hop;
  readonly help: Note | null;
  readonly note: Note | null;
  /** The finished showpiece, for the gallery. */
  readonly showpiece: GlassArt | null;
}

const PACE_KEY = 'feenland.glass-pace.v1';
const ADVANCE_DELAY = 4200;
/** Longer, to look at the gold squares and read why they are gold. */
const OWN_DELAY = 6500;
const BANNER_TIME = 2600;
/** Orders that always show the next-tap hop on a new device; after that only after a wait. */
const GUIDED = 3;
/** How long a child may wait before the next controls hop again. */
const IDLE_GUIDE = 6000;
/** The kiln's last seconds: the workshop tune hurries. */
const HURRY_MS = 5000;
/** Pixels a finger may wobble on a tray piece and still count as a tap, not a drag. */
const TAP_SLOP = 8;
const SHAPE_CHOICES: readonly ShapeName[] = ['triangle', 'square', 'parallelogram', 'rectangle'];

@Component({
  selector: 'app-glass',
  imports: [
    GlassChill,
    TimeTrack,
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    NgTemplateOutlet,
    Icon,
    GameHeader,
    ThreeStage,
    RewardBurst,
    CoachDialog,
    GlassDemo,
    GlassScene,
    GlassPane,
    GlassOutline,
    PieceIcon,
    TowerPicture,
    TowerSketch,
    SolidBoard,
    SolidIcon,
    SolidPanel,
    SolidScene,
    PaceChooser,
    PlayBar,
  ],
  providers: [GameMusic, GlassSounds, SolidMotion],
  templateUrl: './glass.html',
  styleUrls: [
    './glass.css',
    './glass-play.css',
    './glass-board.css',
    './glass-pieces.css',
    './glass-tower.css',
  ],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:pointermove)': 'dragMove($event)',
    '(document:pointerup)': 'dragEnd($event)',
    '(document:pointercancel)': 'dragCancel()',
  },
})
export class Glass {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(GlassSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(GlassScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly guide = guideCounter('feenland.glass-guided.v1');
  /** Solids are played another way than windows: they show what to tap on their own count. */
  private readonly solidGuided = guideCounter('feenland.glass-solids-guided.v1');
  private readonly solidMotion = inject(SolidMotion);
  private readonly motion = inject(MotionPreference);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly shapeChoices = SHAPE_CHOICES;
  protected readonly glassColours = GLASS;
  protected readonly stage = computed(
    () => glassStage(this.params()?.get('id')) ?? glassStage('glass-1')!,
  );
  protected readonly levelId = computed(() => `glass-${this.stage().stage}`);
  protected readonly position = computed(() => glassPosition(this.stage()));
  protected readonly levelLinks = glassStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `glass-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = glassStages[this.position()];
    return next ? ['/adventure', `glass-${next.stage}`] : null;
  });
  protected readonly customer = computed(() => customerFor(this.stage()));

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = GLASS_PACES;
  protected readonly pace = saved(PACE_KEY, parseGlassPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly kiln = countdown(() => {
    this.patch({ cooled: true, note: this.round().help ? this.round().note : { key: 'cooled' } });
    this.sounds.play('cool');
  });
  protected readonly secondsLeft = this.kiln.secondsLeft;
  protected readonly kilnTotal = this.kiln.total;
  /** Quarter turns of the tower, so a child can look from another side. */
  protected readonly turn = signal(0);
  protected readonly banner = signal<GlassMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly coachOpen = signal(false);
  private readonly learning = computed(
    () => (this.mode() === 'solid' ? this.solidGuided : this.guide).count() < GUIDED,
  );
  private readonly idle = signal(false);
  /** The last turn or flip of the piece in hand, so it swings into its new pose. */
  protected readonly handMotion = signal<{ kind: 'turn' | 'flip' | null; n: number }>({
    kind: null,
    n: 0,
  });
  /** The piece that last snapped into the window, so it flashes and settles. */
  protected readonly settled = signal<{ index: number; n: number } | null>(null);
  /** A dropped piece sliding home to its tray slot, from where the finger let go. */
  protected readonly returning = signal<{
    n: number;
    left: number;
    top: number;
    width: number;
    height: number;
    view: string;
    d: string;
    fill: string;
    dx: number;
    dy: number;
    scale: number;
  } | null>(null);
  /** The mirror cell that holds the keyboard focus in the window. */
  protected readonly focusCell = signal(-1);
  /** A piece being dragged: where the floating copy is on screen. */
  protected readonly drag = signal<{
    index: number;
    left: number;
    top: number;
    cell: number;
    moved: boolean;
  } | null>(null);
  private dragStart: {
    pointer: number;
    x: number;
    y: number;
    dx: number;
    dy: number;
    from: 'tray' | 'board';
  } | null = null;

  protected readonly task = computed(() => this.round().tasks[this.round().index]);
  protected readonly mirrorTask = computed(() => only(this.task(), 'mirror'));
  protected readonly spotTask = computed(() => only(this.task(), 'spot'));
  protected readonly lineTask = computed(() => only(this.task(), 'line'));
  protected readonly piecesTask = computed(() => only(this.task(), 'pieces'));
  protected readonly countTask = computed(() => only(this.task(), 'count'));
  protected readonly viewTask = computed(() => only(this.task(), 'view'));
  protected readonly buildTask = computed(() => only(this.task(), 'build'));
  protected readonly solidTask = computed<SolidTask | null>(() => {
    const task = this.task();
    return isSolidTask(task) ? task : null;
  });
  protected readonly work = computed(() => this.round().work);
  protected readonly phase = computed(() => this.round().phase);
  protected readonly length = computed(() => this.round().tasks.length);
  /** The last order of the commission as it was taken; a second go may come after it. */
  private readonly showpieceAt = computed(() => this.round().again.lastIndexOf(false));
  protected readonly slots = computed(() =>
    this.round().tasks.map((task, index) => ({
      index,
      kind: modeOf(task),
      showpiece: index === this.showpieceAt(),
    })),
  );
  protected readonly showpiece = computed(() => this.round().index === this.showpieceAt());
  /** This order is a second go at something missed. */
  protected readonly encore = computed(() => this.round().again[this.round().index] ?? false);
  protected readonly rainbow = computed(
    () => this.round().streak >= RAINBOW_STREAK && this.round().slips === 0,
  );
  protected readonly mode = computed<GlassMode>(() => modeOf(this.task()));
  /** Encores do not count towards the stars: those go by the commission as ordered. */
  protected readonly stars = computed(() =>
    commissionStars(
      this.round().firstTries,
      this.length() - this.round().again.filter(Boolean).length,
    ),
  );
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(
      this.round().firstTries,
      this.length() - this.round().again.filter(Boolean).length,
    ),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly kilnShare = this.kiln.share;

  // ---- Mirror ---------------------------------------------------------------------------------

  protected readonly mirrorCells = computed(() => {
    const task = this.task();
    if (task.kind !== 'mirror') return [];
    const work = this.work();
    return task.window.cells.map((_, index) => ({
      index,
      given: isGiven(task.window, task.window.line, index),
      colour: work.painted[index] ?? 0,
    }));
  });
  protected readonly palette = computed(() => {
    const task = this.task();
    return task.kind === 'mirror' ? windowColours(task.window) : [];
  });

  // ---- Pieces ---------------------------------------------------------------------------------

  protected readonly outline = computed(() => {
    const task = this.task();
    return task.kind === 'pieces' ? task.outline : null;
  });
  private readonly cover = computed(() => {
    const outline = this.outline();
    return outline ? parseOutline(outline.rows) : new Set<string>();
  });
  protected readonly placedPieces = computed<BoardPiece[]>(() =>
    this.work().pieces.flatMap((piece, index) =>
      piece.at ? [{ index, placement: { kind: piece.kind, pose: piece.pose, ...piece.at } }] : [],
    ),
  );
  private readonly taken = computed(() =>
    coverOf(this.placedPieces().map((piece) => piece.placement)),
  );
  protected readonly heldPiece = computed<BoardPiece | null>(() => {
    const work = this.work();
    if (work.held === null || this.phase() !== 'work') return null;
    const piece = work.pieces[work.held];
    return { index: work.held, placement: { kind: piece.kind, pose: piece.pose, ...work.cursor } };
  });
  /** The floating copy that follows a finger, drawn at the window's cell size. */
  protected readonly floating = computed<(Floating & { index: number }) | null>(() => {
    const drag = this.drag();
    if (!drag || !drag.moved) return null;
    const piece = this.work().pieces[drag.index];
    const shape = shapeOf(piece.kind, piece.pose);
    const size = shapeSize(shape);
    return {
      ...drag,
      width: size.w * drag.cell,
      height: size.h * drag.cell,
      view: `0 0 ${size.w * 40} ${size.h * 40}`,
      d: shapePath(shape, 40),
      fill: GLASS[[1, 3, 2, 4, 5, 1, 3][drag.index % 7]],
    };
  });
  /** Width over height of the window frame for glass pieces, margin included. */
  protected readonly outlineRatio = computed(() => {
    const box = outlineBox(this.cover());
    return (box.w + 2 * OUTLINE_MARGIN) / (box.h + 2 * OUTLINE_MARGIN);
  });

  /** The gallery's showpieces, ready to draw. */
  protected readonly gallery = computed(() =>
    this.scores.gallery().map((item) => ({
      level: item.level,
      title: `glass${item.level.slice(6)}` as MessageKey,
      ...artView(item.art),
    })),
  );
  protected readonly showpieceView = computed(() => {
    const art = this.round().showpiece;
    return art ? artView(art) : null;
  });

  // ---- Towers ---------------------------------------------------------------------------------

  protected readonly tower = computed(() => {
    const task = this.task();
    if (task.kind === 'build') return { ...task.tower, heights: this.work().heights };
    // The missing cubes drop into the box once the child knows how many.
    if (task.kind === 'count' && task.fill && this.phase() === 'fired') return fullBox(task.tower);
    return task.kind === 'count' || task.kind === 'view' ? task.tower : null;
  });
  /** The tower that stands in a glass box, before the box is full. */
  protected readonly boxed = computed(() => {
    const task = this.task();
    return task.kind === 'count' && task.fill ? task.tower : null;
  });
  protected readonly padCells = computed(() => {
    const task = this.task();
    if (task.kind !== 'build') return [];
    const { w, d } = task.tower;
    return this.work().heights.map((height, index) => {
      const square = this.squareName(index % w, Math.floor(index / w), w, d);
      const plan = task.from === 'plan' ? task.tower.heights[index] : null;
      return {
        index,
        height,
        plan,
        name: plan === null ? square : this.t('squarePlan', { square, plan }),
        short: square,
      };
    });
  });
  /** The two pictures a tower is built from on the views level. */
  protected readonly views = computed(() => {
    const task = this.task();
    if (task.kind !== 'build' || task.from !== 'views') return null;
    const front = towerView(task.tower, 'front');
    const side = towerView(task.tower, 'side');
    const stacks = (picture: typeof front) =>
      Array.from(
        { length: picture.w },
        (_, x) => picture.cells.filter((cell, i) => cell && i % picture.w === x).length,
      ).join(', ');
    return {
      front,
      side,
      summary: this.t('viewsSummary', { front: stacks(front), side: stacks(side) }),
    };
  });

  // ---- The scene ------------------------------------------------------------------------------

  protected readonly art = computed<GlassArt | null>(() => {
    const task = this.task();
    const work = this.work();
    if (task.kind === 'mirror')
      return {
        kind: 'grid',
        grid: { w: task.window.w, h: task.window.h, cells: work.painted },
        line: task.window.line,
      };
    if (task.kind === 'pieces')
      return {
        kind: 'pieces',
        rows: task.outline.rows,
        pieces: this.placedPieces().map((piece) => piece.placement),
      };
    if (task.kind === 'spot')
      return { kind: 'grid', grid: task.windows[task.answer], line: task.line };
    if (task.kind === 'line') return { kind: 'grid', grid: task.window };
    if (isSolidTask(task)) return { kind: 'solid', solid: keepsake(task) };
    const tower = this.boxed() ?? this.tower();
    return tower ? { kind: 'tower', tower } : null;
  });

  /** The tallest the tower will get, so the camera frames it once and holds still. */
  private readonly reach = computed(() => {
    const task = this.task();
    return task.kind === 'build' ? Math.max(...task.tower.heights) : 0;
  });

  /** Where a right tower is the child's own idea. Never before it is right: that would be a hint. */
  protected readonly own = computed<readonly number[]>(() => {
    const task = this.task();
    return task.kind === 'build' && this.phase() === 'fired'
      ? ownSquares(task, this.work().heights)
      : [];
  });

  private readonly galleryArt = computed(() => this.scores.gallery().map((item) => item.art));
  protected readonly frame = computed<GlassFrame>(() => {
    const round = this.round();
    const timer = this.timed() && this.kilnTotal() ? this.kilnShare() : null;
    return {
      mode: this.mode(),
      task: round.index,
      art: this.art(),
      framed: this.task().kind === 'pieces' || this.task().kind === 'spot',
      fired: round.phase === 'fired' || round.complete,
      rainbow: this.rainbow(),
      lineGlow: round.lineGlow,
      tower: this.tower(),
      reach: this.reach(),
      own: this.own(),
      boxed: this.boxed(),
      turn: this.turn(),
      timed: this.timed(),
      kiln: round.phase === 'fired' ? null : round.cooled ? 0 : timer,
      customer: this.customer(),
      gallery: this.galleryArt(),
      finished: round.complete,
      fires: round.fires,
      hums: round.hums,
      clinks: round.clinks,
      solids: this.solidMotion.live,
    };
  });
  protected readonly loadWorld = earlyWorld<GlassFrame>(() =>
    import('./glass-world').then((m) => m.GlassWorld),
  );

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'fired' || !round.reward || round.complete) return null;
    const cheers: Record<GlassReward, GlassMessageKey> = {
      fired: this.mode() === 'solid' ? 'rewardDone' : 'rewardFired',
      first: 'rewardFirst',
      rainbow: 'rewardRainbow',
      showpiece: 'rewardShowpiece',
    };
    const kinds: Record<GlassReward, RewardBurstKind> = {
      fired: 'plain',
      first: 'golden',
      rainbow: 'plain',
      showpiece: 'big',
    };
    return {
      kind: kinds[round.reward],
      rainbow: round.reward === 'rainbow',
      cheer: this.t(cheers[round.reward]),
      badges: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  private readonly glazed = computed(() => {
    const task = this.task();
    if (task.kind !== 'mirror') return false;
    const { painted } = this.work();
    // Mending: as many panes changed as are wrong. Whether they are the right ones stays open.
    if (task.mend) {
      const { cells, wrong } = task.mend;
      return painted.filter((colour, index) => colour !== cells[index]).length >= wrong;
    }
    const panes = (cells: readonly number[]) => cells.filter((colour) => colour > 0).length;
    return panes(painted) >= panes(task.window.cells);
  });
  /** Which controls hop to say "use one of these": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    const hop = this.round().hop;
    if (hop) return hop;
    if (!this.learning() && !this.idle()) return null;
    if (this.phase() === 'fired') return 'next';
    const solid = this.solidTask();
    if (solid) return solidGuide(solid, this.work().solid, this.darkInView());
    // A wrong choice is a tried choice: after one, a halo on the choices would narrow towards the answer.
    const tried = Array.from({ length: this.round().slips });
    if (this.phase() === 'name') return guideMayRingChoices(tried) ? 'choices' : null;
    switch (this.task().kind) {
      case 'mirror':
        // The kiln's button only once as many panes have glass as the window needs.
        return this.glazed() ? 'fire' : 'paint';
      case 'pieces':
        return this.work().held === null ? 'tray' : 'move';
      case 'build':
        return 'pad';
      default:
        return guideMayRingChoices(tried) ? 'choices' : null;
    }
  });

  /** The same for the solids' own buttons, which only know their own hints. */
  protected readonly solidHop = computed<SolidGuide>(() => {
    const tap = this.nextTap();
    return SOLID_HOPS.find((hop) => hop === tap) ?? null;
  });

  /** Parts of the asked kind in view: as many as a sighted child sees, lit and dark. */
  private readonly partsInView = computed(() => {
    const task = this.solidTask();
    const { solid } = this.work();
    return task?.kind === 'light' ? solidParts(task.solid, askedPart(task, solid), solid) : [];
  });
  private readonly darkInView = computed(() => {
    const { lit } = this.work().solid;
    return this.partsInView().filter((part) => !lit.includes(part)).length;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly outlineRef = viewChild<GlassOutline, ElementRef<HTMLElement>>(GlassOutline, {
    read: ElementRef,
  });
  private timer?: ReturnType<typeof setTimeout>;
  private homeTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The kiln's last seconds: the tune hurries.
    this.music.follow(this.kiln, { hurry: () => HURRY_MS / 1000 });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
      // The level picker: the workshop tune, calm.
      else untracked(() => this.music.play(GLASS_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.bannerTimer);
      clearTimeout(this.idleTimer);
      clearTimeout(this.homeTimer);
    });
  }

  protected t(key: GlassMessageKey, values: Record<string, string | number> = {}) {
    return glassText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `glass${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as GlassMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: this.paceSeconds(option.id) }),
    })),
  );

  protected paceSeconds(pace: GlassPace) {
    return kilnSeconds(pace, this.round().tasks[0]);
  }

  protected selectPace(pace: GlassPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.kiln.clear();
  }

  protected play() {
    this.chain.reset();
    clearTimeout(this.timer);
    this.kiln.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play(GLASS_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
    this.armIdle();
  }

  // ---- Mirror windows -----------------------------------------------------------------------

  protected pickColour(colour: number) {
    if (this.work().colour === colour) return;
    this.patchWork({ colour });
    this.sounds.play('tap');
  }

  /** Glazes a pane in the chosen colour, or clears it when it already has that colour. */
  protected paint(index: number) {
    const task = this.task();
    if (task.kind !== 'mirror' || this.phase() !== 'work') return;
    if (isGiven(task.window, task.window.line, index)) return;
    const work = this.work();
    const painted = [...work.painted];
    painted[index] = painted[index] === work.colour ? 0 : work.colour;
    this.focusCell.set(index);
    this.patch({ work: { ...work, painted }, note: null });
    this.sounds.play('tap');
  }

  /** Arrows move between the panes a child can glaze; Enter or Space glazes. */
  protected cellKey(event: KeyboardEvent, index: number) {
    const task = this.task();
    if (task.kind !== 'mirror') return;
    const { w, h } = task.window;
    const steps: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    let col = index % w;
    let row = Math.floor(index / w);
    for (let guard = 0; guard < Math.max(w, h); guard++) {
      col += step[0];
      row += step[1];
      if (col < 0 || row < 0 || col >= w || row >= h) return;
      const next = row * w + col;
      if (!isGiven(task.window, task.window.line, next)) {
        this.focusCell.set(next);
        this.focus(`.cell[data-index="${next}"]`);
        return;
      }
    }
  }

  protected cellTabIndex(index: number) {
    const focus = this.focusCell();
    const first = this.mirrorCells().find((cell) => !cell.given)?.index ?? -1;
    return index === (focus >= 0 && !this.mirrorCells()[focus]?.given ? focus : first) ? 0 : -1;
  }

  protected cellLabel(index: number) {
    const task = this.task();
    if (task.kind !== 'mirror') return '';
    const { w } = task.window;
    const colour = this.work().painted[index] ?? 0;
    return this.t('cellLabel', {
      row: Math.floor(index / w) + 1,
      col: (index % w) + 1,
      colour: this.t(`colour${colour}` as GlassMessageKey),
    });
  }

  protected fireMirror() {
    const task = this.task();
    if (task.kind !== 'mirror' || this.phase() !== 'work') return;
    const mistakes = mirrorMistakes(task.window, this.work().painted);
    if (mistakes === 0) return this.fire();
    this.slip({ key: 'hintMirror' }, null, true);
  }

  // ---- Choices: spot the window, find the line, count, view, name the shape ------------------

  protected chooseWindow(slot: number) {
    const task = this.task();
    if (task.kind !== 'spot' || this.phase() !== 'work') return;
    if (slot === task.answer) return this.fire();
    this.slip({ key: 'hintSpot' }, null, true);
  }

  protected chooseLine(line: MirrorLine) {
    const task = this.task();
    if (task.kind !== 'line' || this.phase() !== 'work') return;
    if (line === task.answer) return this.fire();
    this.slip({ key: 'hintLine' });
  }

  protected chooseCount(n: number) {
    const task = this.task();
    if (task.kind !== 'count' || this.phase() !== 'work') return;
    if (n === (task.fill ? missingCubes : cubeCount)(task.tower)) return this.fire();
    this.slip({ key: task.fill ? 'hintFill' : 'hintCount' }, 'view');
  }

  protected chooseView(slot: number) {
    const task = this.task();
    if (task.kind !== 'view' || this.phase() !== 'work') return;
    if (slot === task.answer) return this.fire();
    this.slip({ key: task.side === 'top' ? 'hintTop' : 'hintSide' }, 'view');
  }

  protected chooseShape(name: ShapeName) {
    if (this.phase() !== 'name') return;
    const piece = this.work().pieces[this.work().nameTarget];
    if (SHAPE_NAMES[piece.kind] === name) return this.fire();
    this.slip({ key: 'hintName' });
  }

  // ---- Towers -------------------------------------------------------------------------------

  protected turnView(step: number) {
    this.turn.update((turn) => (turn + step + 4) % 4);
    this.patch({ hop: null, note: { key: 'noteTurnedTower' } });
    this.sounds.play('turn');
  }

  protected addCube(index: number, step: number) {
    const task = this.task();
    if (task.kind !== 'build' || this.phase() !== 'work') return;
    const heights = [...this.work().heights];
    const next = Math.max(0, Math.min(4, heights[index] + step));
    if (next === heights[index]) return;
    heights[index] = next;
    this.patch({
      work: { ...this.work(), heights },
      clinks: this.round().clinks + (step > 0 ? 1 : 0),
      note: {
        key: next === 1 ? 'noteCube' : 'noteCubes',
        values: { square: this.padCells()[index].short, n: next },
      },
    });
    this.sounds.play(step > 0 ? 'cube' : 'lift', next);
  }

  protected fireTower() {
    const task = this.task();
    if (task.kind !== 'build' || this.phase() !== 'work') return;
    if (towerDone(task, this.work().heights)) return this.fire();
    if (task.from === 'plan') return this.slip({ key: 'hintBuild' }, 'view');
    const wrong = viewMismatches(task.tower, this.work().heights);
    const key =
      wrong.length > 1
        ? 'hintViewsBoth'
        : wrong[0] === 'front'
          ? 'hintViewsFront'
          : 'hintViewsSide';
    this.slip({ key }, 'view');
  }

  // ---- Glass solids -------------------------------------------------------------------------

  private readonly words = computed(() => solidWords(this.i.locale()));

  protected sort(crate: Crate) {
    const task = only(this.task(), 'sort');
    if (!task || this.phase() !== 'work') return;
    const { solid } = this.work();
    this.make(sortInto(task, solid, crate, this.words()), `sort-${solid.step}`);
  }

  protected light(part: { kind: PartKind; index: number }) {
    const task = only(this.task(), 'light');
    if (!task || this.phase() !== 'work') return;
    this.make(lightPart(task, this.work().solid, part.kind, part.index), 'solo');
  }

  protected say(n: number) {
    const task = only(this.task(), 'light');
    if (!task || this.phase() !== 'work') return;
    this.make(sayNumber(task, this.work().solid, n, this.words()), 'solo');
  }

  /** "They all glow!" and "That is all of them!" */
  protected commit() {
    const task = this.task();
    if (this.phase() !== 'work') return;
    const { solid } = this.work();
    if (task.kind === 'light') this.make(allLit(task, solid, this.words()), 'solo');
    else if (task.kind === 'print') this.make(allFound(task, solid), `shelf-${solid.up}`);
  }

  protected pickSolid(id: SolidId) {
    const task = this.task();
    if (this.phase() !== 'work') return;
    const { solid } = this.work();
    if (task.kind === 'print') this.make(holdUp(task, solid, id, this.words()), `shelf-${id}`);
    else if (task.kind === 'riddle') this.make(guess(task, solid, id, this.words()), `shelf-${id}`);
  }

  protected turnSolid(view: { quarter: number; below: boolean }) {
    if (this.phase() !== 'work') return;
    this.patchWork({ solid: { ...this.work().solid, ...view } });
    this.patch({
      hop: null,
      note: {
        key: 'noteTurnedSolid',
        values: { n: this.partsInView().length, m: this.darkInView() },
      },
    });
    this.sounds.play('turn');
  }

  /** Carries a move out: the new state, what is said, and a slip or the finished order. */
  private make(move: SolidMove, key: string) {
    if (move.result === 'slip') {
      this.patchWork({ solid: move.work });
      this.slip(move.help!, move.spin ? 'spin' : null, false, move.slips);
      this.solidMotion.nod(key);
      return;
    }
    this.patch({
      work: { ...this.work(), solid: move.work },
      note: move.note ?? null,
      help: move.help ?? (move.result === 'none' ? this.round().help : null),
      hop: null,
      clinks: this.round().clinks + (move.result === 'good' ? 1 : 0),
    });
    if (move.sound) this.sounds.play(...move.sound);
    if (move.result === 'done') this.fire(move.note);
  }

  // ---- Glass pieces -------------------------------------------------------------------------

  /** Takes a piece from the tray into hand, or lifts a set piece back out of the window. */
  protected holdPiece(index: number) {
    if (this.task().kind !== 'pieces' || this.phase() !== 'work') return;
    const work = this.work();
    const piece = work.pieces[index];
    if (work.held === index && !piece.at) return;
    const pieces = work.pieces.map((p, i) => (i === index ? { ...p, at: null } : p));
    const box = outlineBox(this.cover());
    const size = shapeSize(shapeOf(piece.kind, piece.pose));
    const cursor = piece.at ?? {
      x: Math.max(0, Math.floor((box.w - size.w) / 2)),
      y: Math.max(0, Math.floor((box.h - size.h) / 2)),
    };
    this.patch({
      work: { ...work, pieces, held: index, cursor },
      note: {
        key: piece.at ? 'noteLifted' : 'noteHeld',
        values: { shape: this.shapeLabel(piece.kind) },
      },
      help: null,
      hop: null,
    });
    this.handMotion.update((motion) => ({ kind: null, n: motion.n + 1 }));
    this.sounds.play('pick');
  }

  protected turnHeld() {
    this.changePose(turnPose, 'noteTurned', 'turn');
  }

  protected flipHeld() {
    this.changePose(flipPose, 'noteFlipped', 'flip');
  }

  private changePose(change: (pose: Pose) => Pose, key: GlassMessageKey, kind: 'turn' | 'flip') {
    const work = this.work();
    if (work.held === null || this.phase() !== 'work') return;
    const pieces = work.pieces.map((p, i) =>
      i === work.held ? { ...p, pose: change(p.pose) } : p,
    );
    this.patch({ work: { ...work, pieces }, note: { key }, hop: null });
    this.handMotion.update((motion) => ({ kind, n: motion.n + 1 }));
    this.sounds.play(kind);
  }

  /** Moves the piece in hand by whole cells, staying near the window. */
  protected moveHeld(dx: number, dy: number) {
    const work = this.work();
    if (work.held === null || this.phase() !== 'work') return;
    const box = outlineBox(this.cover());
    const piece = work.pieces[work.held];
    const size = shapeSize(shapeOf(piece.kind, piece.pose));
    const x = Math.max(-1, Math.min(box.w - size.w + 1, work.cursor.x + dx));
    const y = Math.max(-1, Math.min(box.h - size.h + 1, work.cursor.y + dy));
    this.patch({ work: { ...work, cursor: { x, y } }, note: null });
  }

  /** Sets the piece in hand down where it hovers: it clinks in if it fits, or hums and bounces. */
  protected placeHeld() {
    const work = this.work();
    if (work.held === null || this.phase() !== 'work') return;
    const piece = work.pieces[work.held];
    const placement = { kind: piece.kind, pose: piece.pose, ...work.cursor };
    if (fits(this.cover(), this.taken(), placement)) this.setPiece(work.held, work.cursor);
    else this.bounce(work.held);
  }

  /** Puts the piece in hand back in the tray. */
  protected dropHeld() {
    const work = this.work();
    if (work.held === null) return;
    this.patch({ work: { ...work, held: null }, note: null });
  }

  private setPiece(index: number, at: { x: number; y: number }) {
    const work = this.work();
    const pieces = work.pieces.map((p, i) => (i === index ? { ...p, at } : p));
    const round = this.round();
    this.patch({
      work: { ...work, pieces, held: null },
      clinks: round.clinks + 1,
      note: { key: 'notePlaced', values: { shape: this.shapeLabel(pieces[index].kind) } },
      help: null,
      hop: null,
    });
    this.settled.update((last) => ({ index, n: (last?.n ?? 0) + 1 }));
    this.sounds.play('clink');
    if (pieces.every((p) => p.at)) this.windowFull();
    else this.checkStuck();
  }

  /** The piece hums and the hint says why; `hop` is false when it went back to the tray. */
  private bounce(index: number, hop = true) {
    const piece = this.work().pieces[index];
    const advice = pieceAdvice(this.cover(), this.taken(), piece.kind, piece.pose);
    const keys = {
      spot: 'hintPieceSpot',
      turn: 'hintTurn',
      flip: 'hintFlip',
      stuck: 'hintStuck',
    } as const;
    this.slip(
      { key: keys[advice] },
      hop && (advice === 'turn' || advice === 'flip') ? advice : null,
    );
  }

  /** When no piece left in the tray fits anywhere, say so; never where they should go. */
  private checkStuck() {
    const work = this.work();
    const left = work.pieces.filter((p) => !p.at);
    const room = left.some((p) =>
      [0, 1, 2, 3, 4, 5, 6, 7].some((n) =>
        fitsSomewhere(this.cover(), this.taken(), p.kind, {
          turn: n % 4,
          flip: n > 3,
        }),
      ),
    );
    if (!room) this.patch({ help: { key: 'hintStuck' } });
  }

  private windowFull() {
    const task = this.task();
    if (task.kind !== 'pieces') return;
    if (!task.name) return this.fire();
    const pieces = this.work().pieces;
    const para = pieces.findIndex((p) => p.kind === 'para');
    const target =
      para >= 0 && this.round().index % 2 === 0 ? para : this.round().index % pieces.length;
    this.patch({
      phase: 'name',
      work: { ...this.work(), nameTarget: target },
      note: { key: 'noteFull' },
    });
    this.focus('.shape-choice');
  }

  // Pointer: drag a piece from the tray or out of the window; tap the window to set it there.

  protected trayDown(index: number, event: PointerEvent) {
    if (event.button > 0 || this.task().kind !== 'pieces' || this.phase() !== 'work') return;
    const piece = this.work().pieces[index];
    if (piece.at) return;
    const cell = this.cellSize();
    if (!cell) return;
    const size = shapeSize(shapeOf(piece.kind, piece.pose));
    this.dragStart = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: (size.w * cell) / 2,
      dy: (size.h * cell) / 2,
      from: 'tray',
    };
    this.drag.set({
      index,
      left: event.clientX - this.dragStart.dx,
      top: event.clientY - this.dragStart.dy,
      cell,
      moved: false,
    });
  }

  /** Keyboard and switch users pick a piece with a click; a set piece lifts out on a tap too. */
  protected trayClick(index: number, event: MouseEvent) {
    if (event.detail === 0 || this.work().pieces[index].at) this.holdPiece(index);
  }

  protected grabPlaced(grab: { index: number; event: PointerEvent }) {
    const { index, event } = grab;
    if (event.button > 0 || this.phase() !== 'work') return;
    event.stopPropagation();
    const piece = this.work().pieces[index];
    const origin = this.outlineOrigin();
    if (!piece.at || !origin) return;
    const left = origin.left + piece.at.x * origin.cell;
    const top = origin.top + piece.at.y * origin.cell;
    this.holdPiece(index);
    this.dragStart = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: event.clientX - left,
      dy: event.clientY - top,
      from: 'board',
    };
    this.drag.set({ index, left, top, cell: origin.cell, moved: false });
  }

  /** A tap on the window with a piece in hand sets it down there. */
  protected outlineDown(event: PointerEvent) {
    const work = this.work();
    if (event.button > 0 || work.held === null || this.drag() || this.phase() !== 'work') return;
    const origin = this.outlineOrigin();
    if (!origin) return;
    const piece = work.pieces[work.held];
    const size = shapeSize(shapeOf(piece.kind, piece.pose));
    const fx = (event.clientX - origin.left) / origin.cell - size.w / 2;
    const fy = (event.clientY - origin.top) / origin.cell - size.h / 2;
    this.dropAt(work.held, fx, fy);
  }

  protected dragMove(event: PointerEvent) {
    const start = this.dragStart;
    const drag = this.drag();
    if (!start || !drag || event.pointerId !== start.pointer) return;
    const moved =
      drag.moved || Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP;
    if (moved && !drag.moved && start.from === 'tray') {
      // Picking it up: it is the piece in hand from now on.
      this.holdPiece(drag.index);
    }
    this.drag.set({
      ...drag,
      moved,
      left: event.clientX - start.dx,
      top: event.clientY - start.dy,
    });
  }

  protected dragEnd(event: PointerEvent) {
    const start = this.dragStart;
    const drag = this.drag();
    if (!start || !drag || event.pointerId !== start.pointer) return;
    const float = this.floating();
    this.dragStart = null;
    this.drag.set(null);
    if (!drag.moved) {
      if (start.from === 'tray') this.holdPiece(drag.index);
      return;
    }
    const origin = this.outlineOrigin();
    if (!origin) return;
    const fx = (drag.left - origin.left) / origin.cell;
    const fy = (drag.top - origin.top) / origin.cell;
    const box = outlineBox(this.cover());
    // Dropped well away from the window: it slides back to the tray, no harm done.
    if (fx < -2 || fy < -2 || fx > box.w + 1 || fy > box.h + 1) {
      this.dropHeld();
      this.slideHome(drag.index, float);
      return;
    }
    const piece = this.work().pieces[drag.index];
    if (snap(this.cover(), this.taken(), piece.kind, piece.pose, fx, fy))
      return this.dropAt(drag.index, fx, fy);
    // It does not fit there: it hums, then slides back to the tray to try again.
    this.bounce(drag.index, false);
    this.dropHeld();
    this.slideHome(drag.index, float);
  }

  /** Lets a dropped piece glide from where it was let go back to its slot in the tray. */
  private slideHome(index: number, from: Floating | null) {
    const calm =
      this.motion.calm() || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const slot = this.host.nativeElement.querySelectorAll<HTMLElement>('.tray-piece')[index];
    if (!from || calm || !slot) return;
    const box = slot.getBoundingClientRect();
    const scale = Math.min(1, (box.width * 0.8) / Math.max(from.width, from.height, 1));
    this.returning.update((last) => ({
      n: (last?.n ?? 0) + 1,
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height,
      view: from.view,
      d: from.d,
      fill: from.fill,
      dx: box.left + box.width / 2 - (from.left + from.width / 2),
      dy: box.top + box.height / 2 - (from.top + from.height / 2),
      scale,
    }));
    clearTimeout(this.homeTimer);
    this.homeTimer = setTimeout(() => this.returning.set(null), 700);
  }

  protected dragCancel() {
    this.dragStart = null;
    this.drag.set(null);
  }

  private dropAt(index: number, fx: number, fy: number) {
    const piece = this.work().pieces[index];
    const spot = snap(this.cover(), this.taken(), piece.kind, piece.pose, fx, fy);
    if (spot) return this.setPiece(index, spot);
    const work = this.work();
    this.patch({
      work: { ...work, held: index, cursor: { x: Math.round(fx), y: Math.round(fy) } },
    });
    this.bounce(index);
  }

  /** The window's top-left cell corner on screen, and one cell's size in pixels. */
  private outlineOrigin() {
    const element = this.outlineRef()?.nativeElement;
    if (!element) return null;
    const box = element.getBoundingClientRect();
    const size = outlineBox(this.cover());
    const cell = box.width / (size.w + 2 * OUTLINE_MARGIN);
    if (!cell) return null;
    return { left: box.left + OUTLINE_MARGIN * cell, top: box.top + OUTLINE_MARGIN * cell, cell };
  }

  private cellSize() {
    return this.outlineOrigin()?.cell ?? 0;
  }

  // ---- Firing, slips and the next window ------------------------------------------------------

  private fire(solved?: Note) {
    this.kiln.stop();
    const round = this.round();
    const task = this.task();
    const firstTry = cleanTask(task, round.slips);
    const rainbow = this.rainbow();
    const showpiece = this.showpiece();
    const hot = this.timed() && this.kilnTotal() > 0 && !round.cooled;
    const gain = firingPoints({ firstTry, hot, rainbow, showpiece }) + this.chain.add(hot);
    const streak = firstTry ? round.streak + 1 : 0;
    const again = round.again[round.index] ?? false;
    const encore = withEncore(
      round.tasks,
      round.again,
      round.index,
      firstTry,
      round.work.solid.missed,
    );
    const tags: GlassMessageKey[] = [];
    if (firstTry && (rainbow || showpiece)) tags.push('rewardFirst');
    if (hot) tags.push('hotBonus');
    if (rainbow) tags.push('rainbowBonus');
    const own = task.kind === 'build' && ownSquares(task, round.work.heights).length > 0;
    if (own) tags.push('ownBonus');
    this.scores.make();
    this.patch({
      phase: 'fired',
      score: round.score + gain,
      gain,
      tags,
      reward: showpiece ? 'showpiece' : rainbow ? 'rainbow' : firstTry ? 'first' : 'fired',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      firstTries: round.firstTries + (firstTry && !again ? 1 : 0),
      ...encore,
      fires: round.fires + 1,
      lineGlow: false,
      hop: null,
      help: null,
      note: solved ?? {
        key:
          this.mode() === 'tower'
            ? own
              ? 'builtOwn'
              : firstTry
                ? 'builtFirst'
                : 'built'
            : firstTry
              ? 'firedFirst'
              : 'fired',
      },
      showpiece: showpiece ? this.art() : round.showpiece,
      work: { ...round.work, held: null },
    });
    (this.mode() === 'solid' ? this.solidGuided : this.guide).add();
    this.sounds.play('fire');
    this.sounds.play('chime', streak);
    if (streak === RAINBOW_STREAK) {
      this.sounds.play('rainbow');
      this.showBanner('rainbowBanner');
    }
    this.mood();
    this.timer = setTimeout(() => this.next(), own ? OWN_DELAY : ADVANCE_DELAY);
    this.focus('.next-button');
  }

  private slip(help: Note, hop: Hop = null, lineGlow = false, slips = 1) {
    const round = this.round();
    this.sounds.play('hum');
    this.patch({
      slips: round.slips + slips,
      streak: 0,
      hums: round.hums + 1,
      help,
      hop,
      lineGlow: lineGlow || round.lineGlow,
      note: null,
    });
    this.mood();
  }

  protected next() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'fired' || round.complete) return;
    if (round.index + 1 < round.tasks.length) {
      const index = round.index + 1;
      this.patch({
        index,
        work: this.startWork(round.tasks[index]),
        phase: 'work',
        slips: 0,
        cooled: false,
        reward: null,
        note: null,
        help: null,
        lineGlow: false,
        hop: null,
      });
      if (this.showpiece()) {
        this.showBanner('showpieceBanner');
        this.sounds.play('showpiece');
      } else if (this.encore())
        this.showBanner(this.mode() === 'solid' ? 'solidEncore' : 'encoreBanner');
      this.mood();
      this.beginTask();
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score, round.showpiece);
    this.newBest.set(result.best);
    const fanfare = this.music.win(this.stars());
    if (result.best) this.sounds.play('best', 0, fanfare / 1000 + 0.2);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys ---------------------------------------------------------------------------------

  /**
   * Keys: with a piece in hand, arrows move it, R turns, F flips, Enter sets it down and Escape
   * puts it back; 1–6 pick a choice; T turns the tower or the solid.
   */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    const key = event.key.toLowerCase();
    const task = this.task();
    if (this.phase() === 'work' && task.kind === 'pieces' && this.work().held !== null) {
      const moves: Record<string, [number, number]> = {
        arrowup: [0, -1],
        arrowdown: [0, 1],
        arrowleft: [-1, 0],
        arrowright: [1, 0],
      };
      if (moves[key]) {
        event.preventDefault();
        this.moveHeld(...moves[key]);
        return;
      }
      if (event.repeat) return;
      if (key === 'r') this.turnHeld();
      else if (key === 'f') this.flipHeld();
      else if (key === 'escape') this.dropHeld();
      else if (key === 'enter' && !target?.closest('button, a')) this.placeHeld();
      else return;
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (key === 't' && task.kind === 'light') {
      event.preventDefault();
      const { quarter, below } = this.work().solid;
      this.turnSolid({ quarter: quarter + 1, below });
      return;
    }
    if (key === 't' && this.mode() === 'tower') {
      event.preventDefault();
      this.turnView(1);
      return;
    }
    if (!/^[1-6]$/.test(key)) return;
    const n = Number(key) - 1;
    if (this.phase() === 'name') {
      event.preventDefault();
      if (SHAPE_CHOICES[n]) this.chooseShape(SHAPE_CHOICES[n]);
    } else if (this.phase() === 'work') {
      if (task.kind === 'spot' && n < task.windows.length) this.chooseWindow(n);
      else if (task.kind === 'line' && n < task.options.length) this.chooseLine(task.options[n]);
      else if (task.kind === 'count' && n < task.choices.length) this.chooseCount(task.choices[n]);
      else if (task.kind === 'view' && n < task.choices.length) this.chooseView(n);
      else if (task.kind === 'sort' && CRATES[task.rule][n]) this.sort(CRATES[task.rule][n]);
      else if (task.kind === 'light' && task.choices) {
        const said = task.choices[this.work().solid.step]?.[n];
        if (said === undefined) return;
        this.say(said);
      } else if ((task.kind === 'print' || task.kind === 'riddle') && task.solids[n])
        this.pickSolid(task.solids[n]);
      else return;
      event.preventDefault();
    }
  }

  // ---- Words ----------------------------------------------------------------------------------

  protected statusText() {
    const round = this.round();
    return round.note ? this.t(round.note.key, round.note.values) : '';
  }

  protected taskPrompt() {
    const task = this.task();
    switch (task.kind) {
      case 'mirror':
        if (task.mend) return this.t('askMend', { n: task.mend.wrong });
        return this.t(`ask_${task.window.line}` as GlassMessageKey);
      case 'spot':
        return this.t('askSpot');
      case 'line':
        return this.t('askLine');
      case 'pieces':
        return this.t('askPieces', {
          name: this.t(`outline_${task.outline.name}` as GlassMessageKey),
        });
      case 'count':
        return this.t(task.fill ? 'askFill' : 'askCount');
      case 'build':
        return this.t(task.from === 'views' ? 'askBuildViews' : 'askBuild');
      case 'view':
        return this.t(`askView_${task.side}` as GlassMessageKey);
      case 'sort':
        return this.t(`askSort_${task.rule}`);
      case 'light': {
        const part = askedPart(task, this.work().solid);
        return task.choices
          ? this.t(`askMany_${part}`, { the: this.words().the(task.solid) })
          : this.t(`askLight_${part}`);
      }
      case 'print':
        return this.t(task.all ? 'askPrintAll' : 'askPrint');
      case 'riddle':
        return this.t('askRiddle');
    }
  }

  protected orderLine() {
    const customer = this.customerName();
    if (this.showpiece()) return this.t('orderShowpiece', { name: customer });
    const mode = this.mode();
    if (this.encore() && mode === 'solid') return this.t('solidEncore');
    const key = { window: 'orderCount', tower: 'orderTower', solid: 'orderSolid' } as const;
    return this.t(key[mode], {
      n: this.round().index + 1,
      total: this.length() - 1,
      name: customer,
    });
  }

  /** Who signs the thank-you note. */
  protected senderName() {
    return this.t(`signed_${this.customer()}` as GlassMessageKey);
  }
  protected customerName() {
    return this.t(`customer_${this.customer()}` as GlassMessageKey);
  }

  protected shapeName(name: ShapeName) {
    return this.t(`shape_${name}` as GlassMessageKey);
  }

  protected colourName(colour: number) {
    return this.t(`colour${colour}` as GlassMessageKey);
  }

  /** A shape's name inside a sentence: lower case, except for German nouns. */
  protected shapeLabel(kind: PieceKind) {
    const name = this.t(`shape_${SHAPE_NAMES[kind]}` as GlassMessageKey);
    return this.i.locale() === 'de' ? name : name.toLocaleLowerCase(this.i.locale());
  }

  protected pieceLabel(index: number) {
    const piece = this.work().pieces[index];
    const shape = this.shapeLabel(piece.kind);
    if (piece.at) return this.t('pieceSet', { shape, n: index + 1 });
    return this.work().held === index
      ? this.t('pieceHeld', { shape, n: index + 1 })
      : this.t('pieceTray', { shape, n: index + 1 });
  }

  protected lineLabel(line: MirrorLine) {
    return this.t(`line_${line}` as GlassMessageKey);
  }

  protected viewChoiceLabel(slot: number) {
    return this.t('pictureLabel', { n: slot + 1 });
  }

  protected spotLabel(slot: number) {
    return this.t('windowLabel', { n: slot + 1 });
  }

  /** "back left", "front right" and so on, as the plan shows the square. */
  private squareName(x: number, z: number, w: number, d: number) {
    const rows = d === 1 ? [''] : d === 2 ? ['back', 'front'] : ['back', 'middle', 'front'];
    const cols = w === 1 ? [''] : w === 2 ? ['left', 'right'] : ['left', 'middle', 'right'];
    const parts = [rows[z], cols[x]].filter(Boolean);
    const key =
      parts.length === 2 ? `square_${parts[0]}_${parts[1]}` : `square_${parts[0] ?? 'middle'}`;
    return this.t(key as GlassMessageKey);
  }

  protected padLabel(cell: { name: string; height: number }, add: boolean) {
    const key = add ? (cell.height === 1 ? 'padAddOne' : 'padAdd') : 'padRemove';
    return this.t(key, { square: cell.name, n: cell.height });
  }

  protected towerSummary() {
    const tower = this.tower();
    if (!tower) return '';
    return this.t('towerSummary', { turn: this.turn() * 90 });
  }

  // ---- Timer ----------------------------------------------------------------------------------

  private beginTask() {
    this.turn.set(0);
    this.settled.set(null);
    this.focusCell.set(-1);
    this.kiln.start(kilnSeconds(this.pace(), this.task()));
    const kind = this.task().kind;
    this.focus(
      kind === 'mirror'
        ? '.cell[tabindex="0"]'
        : kind === 'pieces'
          ? '.tray-piece'
          : kind === 'build'
            ? '.pad-add'
            : (SOLID_FOCUS[kind] ?? '.choice'),
    );
  }

  /** The band plays everything on a hot streak and for the showpiece. */
  private mood() {
    const round = this.round();
    if (round.complete) return;
    this.music.intensity(this.showpiece() || round.streak >= RAINBOW_STREAK ? 2 : 1);
  }

  // ---- Helpers --------------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private patchWork(change: Partial<Work>) {
    this.patch({ work: { ...this.work(), ...change } });
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to glaze". The kiln holds its heat while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.kiln.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.kiln.release('coach');
    this.armIdle();
    this.focus('.help');
  }

  private showBanner(key: GlassMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private startWork(task: Task): Work {
    const pieces =
      task.kind === 'pieces'
        ? outlineSolution(task.outline).map((placement: Placement, index) => ({
            kind: placement.kind,
            pose: task.poses[index],
            at: null,
          }))
        : [];
    return {
      painted: task.kind === 'mirror' ? [...(task.mend?.cells ?? halfWindow(task.window))] : [],
      colour: task.kind === 'mirror' ? (windowColours(task.window)[0] ?? 1) : 1,
      pieces,
      held: null,
      cursor: { x: 0, y: 0 },
      heights: task.kind === 'build' ? task.tower.heights.map(() => 0) : [],
      nameTarget: 0,
      solid: startSolid(),
    };
  }

  private fresh(): Round {
    const tasks = createCommission(this.stage());
    return {
      tasks,
      again: tasks.map(() => false),
      index: 0,
      work: this.startWork(tasks[0]),
      phase: 'work',
      slips: 0,
      score: 0,
      gain: 0,
      tags: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      firstTries: 0,
      cooled: false,
      complete: false,
      fires: 0,
      hums: 0,
      clinks: 0,
      lineGlow: false,
      hop: null,
      help: null,
      note: null,
      showpiece: null,
    };
  }
}

const SOLID_HOPS = ['crates', 'parts', 'spin', 'commit', 'numbers', 'shelf'] as const;
/** The first thing to tap in each solids order. */
const SOLID_FOCUS: Partial<Record<Task['kind'], string>> = {
  sort: '.crate',
  light: '.part',
  print: '.shelf-cell',
  riddle: '.shelf-cell',
};

const modeOf = (task: Task): GlassMode =>
  isSolidTask(task)
    ? 'solid'
    : task.kind === 'count' || task.kind === 'build' || task.kind === 'view'
      ? 'tower'
      : 'window';

/** The task if it is of this kind, so the template can read its fields. */
function only<K extends Task['kind']>(task: Task, kind: K): Extract<Task, { kind: K }> | null {
  return task.kind === kind ? (task as Extract<Task, { kind: K }>) : null;
}

/** A finished window or tower, split for the template's drawings. */
function artView(art: GlassArt) {
  return {
    grid: art.kind === 'grid' ? art.grid : null,
    rows: art.kind === 'pieces' ? art.rows : null,
    pieces:
      art.kind === 'pieces'
        ? art.pieces.map((placement, index): BoardPiece => ({ index, placement }))
        : [],
    tower: art.kind === 'tower' ? art.tower : null,
    solid: art.kind === 'solid' ? art.solid : null,
  };
}
