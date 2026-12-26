import {
  afterNextRender,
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
import { FactMemory } from '../../core/facts/fact-memory';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { BAKERY_MUSIC } from './bakery-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import {
  CollectionRow,
  Icon,
  LevelRow,
  PaceChooser,
  PlayBar,
  TimeTrack,
  type TimeTrackState,
  timeTrackRoom,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { dragonById } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { BakeryCard } from './bakery-card';
import { BakeryCoach } from './bakery-coach';
import { BakeryDemo, DemoKind } from './bakery-demo';
import { GUIDE_KEY, GUIDED_BAKES, IDLE_GUIDE } from './bakery-guide';
import { ANIMALS, BakeryFrame, Customer, dragonCustomer } from './bakery-frame';
import {
  BAKERY_PACES,
  BakeryPace,
  bakePoints,
  bakeryPosition,
  bakeryStage,
  bakeryStages,
  createRound,
  dueTrays,
  CutDir,
  factKey,
  factText,
  GOLDEN_STREAK,
  cookies,
  isMastered,
  ORDERS,
  ovenSeconds,
  parseBakeryPace,
  POINTS,
  product,
  rehearse,
  ROUND_LENGTH,
  roundStars,
  TOTAL_STAGES,
  traySteps,
  type Fact,
} from './bakery-levels';
import { bakeryText, BakeryMessageKey } from './bakery-messages';
import {
  addGhost,
  answerBite,
  answerFill,
  answerGhost,
  answerPiece,
  answerTotal,
  builds,
  canCut,
  canRecall,
  canTurn,
  cut,
  doneCutting,
  eatsHalf,
  fillTo,
  FULL,
  ghostCount,
  ghostDir,
  ghostFact,
  ghostLine,
  guideGaps,
  Help,
  knifeDirs,
  orderPieces,
  OrderState,
  pieceChoices,
  recall,
  removeGhost,
  shownFact,
  startOrder,
  trickCard,
  tryAnotherWay,
  turn,
  uncut,
  usedTrick,
  useKnife,
  waySum,
} from './bakery-order';
import { BakeryReward, BakeryRewardKind } from './bakery-reward';
import { BakeryScores } from './bakery-scores';
import { BakerySounds } from './bakery-sounds';
import { BakeryTray } from './bakery-tray';
import { fitTray, lineAt, lineTo, nearestGap, pieceAt, trayGeometry } from './tray-geometry';
import { saved } from '../../core/saved';

type Note = { readonly key: BakeryMessageKey; readonly values?: Record<string, string | number> };

interface Counters {
  readonly chops: number;
  readonly turns: number;
  readonly rights: number;
  readonly wrongs: number;
  readonly twins: number;
  readonly bakes: number;
  readonly nibbles: number;
  readonly pulses: number;
}

interface Round {
  readonly orders: readonly Fact[];
  readonly index: number;
  readonly order: OrderState;
  /** Four choices for the piece (or ghost tray) being named. */
  readonly choices: readonly number[];
  /** What the child typed on the number pad. */
  readonly entry: string;
  readonly score: number;
  /** Points the last bake (or second way) paid, and its bonus tags, for the reward card. */
  readonly gain: number;
  readonly tags: readonly BakeryMessageKey[];
  readonly reward: BakeryRewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  readonly firstTries: number;
  /** The slots of trays said straight from memory, without a cut: they get a star. */
  readonly fromMemory: readonly number[];
  readonly tricks: number;
  /** Menu board squares filled for the first time this round. */
  readonly squares: number;
  /** The oven timer ran out on this tray. */
  readonly crispy: boolean;
  /** Facts already put back later in this round. */
  readonly rehearsed: readonly string[];
  readonly complete: boolean;
  readonly counters: Counters;
  readonly pulse: BakeryFrame['pulse'];
  readonly help: Help | null;
  readonly note: Note | null;
}

const PACE_KEY = 'feenland.bakery-pace.v1';
const ADVANCE_DELAY = 4200;
const BANNER_TIME = 2600;
/** The band speeds up for the oven timer's last seconds (at most its last third). */
const HURRY_MS = 5000;
/** The oven door shuts before its bell rings, in seconds. */
const BELL_AFTER_DOOR = 0.45;
/** The levels with a film of their own; the others show a cut. */
const FILMS: readonly DemoKind[] = ['read', 'turn', 'ghost', 'fill', 'shape', 'bite', 'cross'];
/** The line above the total for one ghost row, several, and half the tray. */
const TOTAL_GHOSTS = ['statusTotalGhost', 'statusTotalGhosts', 'statusTotalHalf'] as const;
const NO_COUNTERS: Counters = {
  chops: 0,
  turns: 0,
  rights: 0,
  wrongs: 0,
  twins: 0,
  bakes: 0,
  nibbles: 0,
  pulses: 0,
};

@Component({
  selector: 'app-bakery',
  imports: [
    TimeTrack,
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    GameHeader,
    ThreeStage,
    BakeryTray,
    BakeryReward,
    BakeryCard,
    BakeryDemo,
    BakeryCoach,
  ],
  providers: [GameMusic, BakerySounds],
  templateUrl: './bakery.html',
  styleUrls: [
    './bakery.css',
    './bakery-play.css',
    './bakery-short.css',
    './bakery-guide.css',
    './bakery-build.css',
  ],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Bakery {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly hatchery = inject(HatcheryStore);
  protected readonly sounds = inject(BakerySounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(BakeryScores);
  private readonly facts = inject(FactMemory);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly orderSlots = Array.from({ length: ROUND_LENGTH }, (_, index) => index);
  protected readonly starSlots = [1, 2, 3];
  protected readonly digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  protected readonly stage = computed(
    () => bakeryStage(this.params()?.get('id')) ?? bakeryStage('bakery-1')!,
  );
  protected readonly levelId = computed(() => `bakery-${this.stage().stage}`);
  protected readonly position = computed(() => bakeryPosition(this.stage()));
  protected readonly levelLinks = bakeryStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `bakery-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = bakeryStages[this.position()];
    return next ? ['/adventure', `bakery-${next.stage}`] : null;
  });

  /**
   * A new round whenever the level changes. Only the level: the round also reads the facts to
   * rehearse, and a slip saves one, which must not throw the child back to the first order.
   */
  protected readonly round = linkedSignal<Round>(() => {
    this.stage();
    return untracked(() => this.fresh());
  });
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = BAKERY_PACES;
  protected readonly pace = saved(PACE_KEY, parseBakeryPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly oven = countdown(() => {
    this.patch({ crispy: true, note: this.round().help ? this.round().note : { key: 'crispy' } });
    this.sounds.play('timer');
  });
  protected readonly secondsLeft = this.oven.secondsLeft;
  protected readonly ovenTotal = this.oven.total;
  protected readonly knife = signal<{ dir: CutDir; at: number }>({ dir: 'rows', at: 1 });
  protected readonly showCookies = signal(false);
  protected readonly banner = signal<BakeryMessageKey | null>(null);
  protected readonly boardSize = signal({ width: 480, height: 400 });
  protected readonly newBest = signal(false);
  protected readonly treatAdded = signal(false);
  /** Whether the 3D bakery is drawing; the reward card waits for the oven in 3D. */
  protected readonly scene3d = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few trays on a device always show what to tap next. */
  private readonly guidedBakes = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guidedBakes.count() < GUIDED_BAKES);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);
  /** The film on the level card and in the ? dialog: the level's trick with made-up numbers. */
  protected readonly demoCard = computed(() => trickCard(this.stage(), this.order()));
  protected readonly demoKind = computed<DemoKind>(() => {
    const trick = this.stage().trick;
    if (trick === 'half' || trick === 'twoLess') return 'ghost';
    return FILMS.find((film) => film === trick) ?? 'cut';
  });
  /** Which controls hop to say "tap one of these": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const phase = this.phase();
    return phase === 'fill'
      ? 'fill'
      : phase === 'cut'
        ? 'knife'
        : phase === 'total'
          ? 'pad'
          : phase === 'baked'
            ? null
            : 'choices';
  });
  protected readonly order = computed(() => this.round().order);
  protected readonly phase = computed(() => this.order().phase);
  protected readonly shown = computed(() => shownFact(this.order()));
  protected readonly cake = computed(() => this.round().index === ROUND_LENGTH - 1);
  protected readonly pieces = computed(() => orderPieces(this.order()));
  /** The ways the knife may go now. */
  protected readonly dirs = computed(() => knifeDirs(this.stage(), this.order()));
  /** The tray as it lies there: while it is built, all ten rows, filled only so far. */
  private readonly laid = computed<Fact>(() => {
    const { filled } = this.order();
    if (!filled) return this.shown();
    return { rows: FULL, cols: this.stage().trick === 'shape' ? FULL : filled.cols };
  });
  protected readonly guide = computed(() => guideGaps(this.stage(), this.order()));
  protected readonly ghostOffer = computed(() => ghostDir(this.stage(), this.order()));
  protected readonly ghostTray = computed(() => ghostFact(this.order()));
  protected readonly golden = computed(
    () => this.round().streak >= GOLDEN_STREAK && this.order().slips === 0,
  );
  protected readonly canTurnTray = computed(
    () => this.stage().trick !== 'read' && this.phase() !== 'fill' && canTurn(this.order()),
  );
  protected readonly canKnowIt = computed(() => canRecall(this.stage(), this.order()));
  protected readonly shownProduct = computed(() => cookies(this.order().fact));
  /** Both ways of cutting the tray, once the second is done: 35 + 7 = 42 and 30 + 12 = 42. */
  protected readonly ways = computed(() => {
    const order = this.order();
    const first = order.firstSum;
    const second = waySum(order);
    if (!order.secondWay || !first || !second) return null;
    const total = this.shownProduct();
    return [first, second].map(({ parts, ghost, shape }) => {
      const sign = shape ? ' × ' : ghost ? ' − ' : ' + ';
      return `${parts.map((part) => this.i.format(part)).join(sign)} = ${this.i.format(total)}`;
    });
  });
  protected readonly hudLabel = computed(() => {
    const round = this.round();
    const values = { n: round.index, total: this.orderSlots.length, m: round.fromMemory.length };
    return this.t(round.fromMemory.length ? 'hudMemory' : 'hud', values);
  });
  protected readonly customer = computed<Customer>(() => {
    const index = this.round().index;
    const hatched = this.hatchery.hatchery().hatched;
    if (hatched.length && (index === 2 || index === ROUND_LENGTH - 1)) {
      const id = hatched[(index + this.stage().stage) % hatched.length];
      return `dragon:${id}:${this.hatchery.hatchery().stages[id] ?? 0}`;
    }
    return ANIMALS[(index + this.stage().stage) % ANIMALS.length];
  });
  protected readonly customerName = computed(() => {
    const customer = this.customer();
    const guest = dragonCustomer(customer);
    if (guest) {
      const dragon = dragonById(guest.id);
      return dragon ? this.hatchery.name(dragon) : this.t('fox');
    }
    return this.t(customer as 'fox' | 'rabbit' | 'hedgehog' | 'squirrel');
  });
  protected readonly ovenShare = this.oven.share;
  /** The time track over the board: until the tray is baked, and until its points are paid. */
  protected readonly track = computed<TimeTrackState | null>(() => {
    const { crispy, complete, order } = this.round();
    if (!this.timed() || !this.ovenTotal() || order.firstWay || complete) return null;
    if (order.phase === 'baked') return crispy ? null : 'won';
    return crispy ? 'over' : 'running';
  });
  /** On the master baker's level only trays said from memory count towards the stars. */
  protected readonly stars = computed(() =>
    roundStars(this.stage().recall ? this.round().fromMemory.length : this.round().firstTries),
  );
  protected readonly starsHelp = computed<BakeryMessageKey>(() => {
    const stars = this.stars();
    if (this.stage().recall)
      return stars === 3 ? 'recallThreeStars' : stars === 2 ? 'recallTwoStars' : 'recallOneStar';
    if (stars === 2) return this.stage().cut ? 'twoStars' : 'twoStarsPlain';
    return stars === 3 ? 'threeStars' : 'oneStar';
  });
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.round().firstTries, ROUND_LENGTH),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly card = computed(() =>
    this.round().help?.card ? trickCard(this.stage(), this.order()) : null,
  );
  protected readonly cardLines = computed(() => {
    const card = this.card();
    if (!card) return [];
    const { rows, cols, parts, across, bite } = card;
    if (bite) {
      const [full, gone] = [rows * cols, product(bite)];
      return [
        `${rows} × ${cols} = ${full}`,
        `${bite.rows} × ${bite.cols} = ${gone}`,
        `${full} − ${gone} = ${full - gone}`,
      ];
    }
    if (across) {
      const values = parts.map((part) => across.map((side) => part * side));
      return [
        ...parts.map((part, at) => across.map((side, n) => `${part} × ${side} = ${values[at][n]}`)),
      ]
        .map((line) => line.join(', '))
        .concat(`${values.flat().join(' + ')} = ${rows * cols}`);
    }
    if (parts.length === 1) {
      if (this.stage().trick === 'turn')
        return [this.t('cardTurn', { a: cols, b: rows }), `${rows} × ${cols} = ${rows * cols}`];
      const counts = Array.from({ length: Math.min(rows, 3) }, (_, i) => cols * (i + 1));
      return [
        this.t('cardCount', { list: counts.join(', ') }),
        `${rows} × ${cols} = ${rows * cols}`,
      ];
    }
    if (parts[1] < 0) {
      const full = parts[0] * cols;
      const gone = -parts[1] * cols;
      return [`${parts[0]} × ${cols} = ${full}`, `${full} − ${gone} = ${full - gone}`];
    }
    const values = parts.map((part) => part * cols);
    return [
      ...parts.map((part, index) => `${part} × ${cols} = ${values[index]}`),
      `${values.join(' + ')} = ${rows * cols}`,
    ];
  });

  protected readonly geometry = computed(() => {
    const order = this.order();
    const { rows, cols } = this.laid();
    const { dir, cuts, cross, ghost, ghosts } = order;
    return trayGeometry({ rows, cols, dir, cuts, cross, ghost, ghosts });
  });
  protected readonly fit = computed(() =>
    fitTray(
      this.boardSize().width,
      this.boardSize().height,
      this.geometry(),
      timeTrackRoom(this.timed(), this.boardSize().width, this.boardSize().height),
    ),
  );
  /** Where the child's finger or pointer is over the tray, in tray units. */
  private readonly pointer = signal<{ x: number; y: number } | null>(null);
  /**
   * The row under the finger while reading, cutting or naming pieces (the column when cutting
   * columns), so "4 rows of 9" maps to what the child sees. Equal when the same line stays lit,
   * so moving within a row does not redraw the scene.
   */
  protected readonly lit = computed<BakeryFrame['lit']>(
    () => {
      const point = this.pointer();
      const phase = this.phase();
      if (!point || (phase !== 'cut' && phase !== 'pieces' && phase !== 'total')) return null;
      const order = this.order();
      const dir = order.dir ?? (phase === 'cut' ? this.knife().dir : 'rows');
      const index = lineAt(this.geometry(), point.x, point.y, dir);
      return index === null ? null : { dir, index };
    },
    { equal: (a, b) => a?.dir === b?.dir && a?.index === b?.index },
  );
  /** Labels on each piece, placed over the tray in board pixels. */
  protected readonly pieceLabels = computed(() => {
    const order = this.order();
    const fit = this.fit();
    const geometry = this.geometry();
    const { bite } = order.fact;
    if (bite && order.ghostValue !== null) {
      // The bite is what is asked about now: its fact lies in the hole.
      if (order.phase === 'baked') return [];
      const value = order.values[0];
      const fact = `${bite.rows} × ${bite.cols}`;
      const { rows, cols } = this.shown();
      const x = (geometry.colX[cols - bite.cols] + geometry.colX[cols - 1]) / 2;
      const y = (geometry.rowY[rows - bite.rows] + geometry.rowY[rows - 1]) / 2;
      return [
        {
          index: 0,
          text: value === undefined ? fact : `${fact} = ${value}`,
          left: fit.x + x * fit.scale,
          top: fit.y + y * fit.scale,
          active: value === undefined,
          named: value !== undefined,
        },
      ];
    }
    if ((order.ghost || bite) && order.ghostValue === null) {
      const full = this.ghostTray()!;
      return [
        {
          index: -1,
          text: `${full.rows} × ${full.cols}`,
          left: fit.x + fit.width / 2,
          top: fit.y + fit.height / 2,
          active: true,
          named: false,
        },
      ];
    }
    if (!order.cuts.length || order.phase === 'baked') return [];
    return geometry.pieceRects.map((rect, index) => {
      const piece = geometry.pieces[index];
      const value = order.values[index];
      return {
        index,
        text:
          value === null || value === undefined
            ? `${piece.rows} × ${piece.cols}`
            : // Four pieces have less room each: once named, the number is enough.
              order.cross === null
              ? `${piece.rows} × ${piece.cols} = ${value}`
              : `${value}`,
        left: fit.x + (rect.x + rect.width / 2) * fit.scale,
        top: fit.y + (rect.y + rect.height / 2) * fit.scale,
        active: order.phase === 'pieces' && order.active === index,
        named: value !== null && value !== undefined,
      };
    });
  });
  /** Row and column counts along the edges of each piece, for the labelled trays. */
  protected readonly sideLabels = computed(() => {
    const order = this.order();
    if (
      this.stage().look === 'cookies' ||
      order.phase === 'baked' ||
      (order.ghost && order.ghostValue === null)
    )
      return [];
    const fit = this.fit();
    const geometry = this.geometry();
    if (order.filled) {
      // Only the filled part is numbered: "5 rows of 7", never how many that is.
      const { rows, cols } = order.filled;
      const x = (geometry.colX[0] + geometry.colX[cols - 1]) / 2;
      const y = (geometry.rowY[0] + geometry.rowY[rows - 1]) / 2;
      return [
        { text: rows, left: fit.x - 2, top: fit.y + y * fit.scale, side: 'left' },
        { text: cols, left: fit.x + x * fit.scale, top: fit.y - 2, side: 'top' },
      ];
    }
    return geometry.pieceRects.flatMap((rect, index) => {
      const piece = geometry.pieces[index];
      const labels = [
        {
          text: piece.rows,
          left: fit.x + rect.x * fit.scale - 2,
          top: fit.y + (rect.y + rect.height / 2) * fit.scale,
          side: 'left',
        },
        {
          text: piece.cols,
          left: fit.x + (rect.x + rect.width / 2) * fit.scale,
          top: fit.y + rect.y * fit.scale - 2,
          side: 'top',
        },
      ];
      // Cut both ways, the outer sides say it all; between the pieces there is no room.
      return order.cross === null
        ? labels
        : labels.filter((label) => (label.side === 'left' ? piece.col === 0 : piece.row === 0));
    });
  });
  protected readonly knifeHandle = computed(() => {
    const knife = this.knife();
    const fit = this.fit();
    const geometry = this.geometry();
    if (knife.dir === 'rows') {
      const y = geometry.rowGaps[knife.at - 1] ?? 0;
      return { left: fit.x, top: fit.y + y * fit.scale };
    }
    const x = geometry.colGaps[knife.at - 1] ?? 0;
    return { left: fit.x + x * fit.scale, top: fit.y };
  });

  /** The filled part of a tray being built, in board pixels: its corner is the grip to drag. */
  protected readonly filledBox = computed(() => {
    const { filled } = this.order();
    if (!filled) return null;
    const { x, y, scale } = this.fit();
    const { colX, rowY } = this.geometry();
    return {
      left: x + (colX[0] - 0.5) * scale,
      top: y + (rowY[0] - 0.5) * scale,
      width: (colX[filled.cols - 1] - colX[0] + 1) * scale,
      height: (rowY[filled.rows - 1] - rowY[0] + 1) * scale,
    };
  });

  protected readonly frame = computed<BakeryFrame>(() => {
    const round = this.round();
    const order = round.order;
    const shown = this.laid();
    const timer = this.timed() && this.ovenTotal() ? this.ovenShare() : null;
    return {
      order: round.index,
      rows: shown.rows,
      cols: shown.cols,
      dir: order.dir,
      cuts: order.cuts,
      cross: order.cross,
      ghost: order.ghost,
      ghosts: order.ghosts,
      filled: order.filled,
      bite: order.fact.bite ?? null,
      look: this.stage().look,
      cookies: this.showCookies(),
      values: order.values,
      ghostValue: order.ghostValue,
      active: order.phase === 'pieces' ? order.active : null,
      phase: round.complete ? 'baked' : order.phase,
      knife: order.phase === 'cut' ? this.knife() : null,
      guide: this.guide(),
      browning: timer === null ? 0 : 1 - timer,
      crispy: round.crispy,
      timed: this.timed() && this.started() && !round.complete,
      // The second way to cut a tray has no timer.
      timer: order.phase === 'baked' || order.firstWay ? null : timer,
      golden: this.golden(),
      cake: this.cake(),
      customer: this.customer(),
      board: this.scores.board(),
      treats: this.scores.treats(),
      finished: round.complete,
      ...round.counters,
      pulse: round.pulse,
      lit: this.lit(),
    };
  });
  protected readonly loadWorld = earlyWorld<BakeryFrame>(() =>
    import('./bakery-world').then((m) => m.BakeryWorld),
  );

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.order.phase !== 'baked' || !round.reward || round.complete) return null;
    const cheers: Record<BakeryRewardKind, BakeryMessageKey> = {
      baked: 'rewardBaked',
      perfect: 'rewardPerfect',
      golden: 'rewardGolden',
      cake: 'rewardCake',
      second: 'rewardSecond',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for a
   * golden streak or the cake. Null once the round is done, when the fanfare has the stage.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.golden() || this.cake() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly boardRef = viewChild<ElementRef<HTMLElement>>('board');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  private resize?: ResizeObserver;
  private drag: { pointer: number; dir: CutDir | null } | null = null;

  constructor() {
    // The band hurries for the oven's last seconds, and the timer ticks the last three.
    this.music.follow(this.oven, {
      hurry: (total) => Math.min(HURRY_MS / 1000, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(BAKERY_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Measure the board so the knife and piece targets sit on the tray, in 3D and flat.
    effect(() => {
      const board = this.boardRef()?.nativeElement;
      this.resize?.disconnect();
      if (!board || typeof ResizeObserver === 'undefined') return;
      this.resize = new ResizeObserver(() => {
        if (board.clientWidth && board.clientHeight)
          this.boardSize.set({ width: board.clientWidth, height: board.clientHeight });
      });
      this.resize.observe(board);
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.bannerTimer);
      clearTimeout(this.idleTimer);
      this.resize?.disconnect();
    });
    afterNextRender(() => this.resetKnife());
  }

  protected t(key: BakeryMessageKey, values: Record<string, string | number> = {}) {
    return bakeryText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `bakery${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as BakeryMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', {
              n: ovenSeconds(
                option.id,
                { rows: 6, cols: 7 },
                this.stage().cut,
                this.stage().recall,
                traySteps(this.stage()),
              ),
            }),
    })),
  );

  protected selectPace(pace: BakeryPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.oven.clear();
  }

  protected play() {
    this.chain.reset();
    clearTimeout(this.timer);
    this.oven.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.treatAdded.set(false);
    this.started.set(true);
    this.music.play(BAKERY_MUSIC, 1);
    this.sounds.play('start');
    this.beginOrder();
    this.armIdle();
  }

  // ---- Cutting ----------------------------------------------------------------------------

  /** Moves the knife to a gap, skipping lines already cut. */
  protected moveKnife(dir: CutDir, at: number) {
    if (this.phase() !== 'cut') return;
    if (!this.dirs().includes(dir)) return;
    const size = dir === 'rows' ? this.shown().rows : this.shown().cols;
    if (at < 1 || at >= size) return;
    if (this.knife().dir !== dir || this.knife().at !== at) this.sounds.play('knife');
    this.knife.set({ dir, at });
  }

  protected nudgeKnife(step: number, dir = this.knife().dir) {
    if (!this.dirs().includes(dir)) return;
    const size = dir === 'rows' ? this.shown().rows : this.shown().cols;
    const { cuts } = this.order();
    let at = this.knife().dir === dir ? this.knife().at : Math.ceil(size / 2);
    do at += step;
    while (this.order().dir === dir && cuts.includes(at) && at > 0 && at < size);
    this.moveKnife(dir, Math.max(1, Math.min(size - 1, at)));
  }

  protected setKnifeDir(dir: CutDir) {
    if (this.phase() !== 'cut' || !this.dirs().includes(dir)) return;
    const size = dir === 'rows' ? this.shown().rows : this.shown().cols;
    if (size < 2) return;
    this.knife.set({ dir, at: this.freeGap(dir, Math.floor(size / 2)) });
  }

  protected canCutHere() {
    return canCut(this.stage(), this.order(), this.knife().dir, this.knife().at);
  }

  protected doCut() {
    const round = this.round();
    const knife = this.knife();
    const hadGuide = !!this.guide();
    const step = cut(this.stage(), round.order, knife.dir, knife.at);
    if (step.result === 'invalid') return;
    if (step.result === 'same') {
      this.patch({ order: step.state, note: { key: 'sameCut' }, help: null });
      this.sounds.play('oops');
      this.resetKnife();
      return;
    }
    const counters = { ...round.counters, chops: round.counters.chops + 1 };
    this.sounds.play('chop');
    if (step.result === 'more') {
      this.patch({ order: step.state, counters, note: { key: this.cutMore() }, help: null });
      this.resetKnife();
      return;
    }
    this.sounds.play('slide');
    this.toPieces(step.state, counters, hadGuide);
  }

  /** After a first cut: another one along the tray, or across it on the level that cuts both ways. */
  private cutMore(): BakeryMessageKey {
    return this.stage().trick === 'cross' ? 'statusCutOther' : 'statusCutMore';
  }

  protected finishCutting() {
    const round = this.round();
    const hadGuide = !!guideGaps(this.stage(), { ...round.order, cuts: [] });
    const step = doneCutting(round.order);
    if (step.result === 'same') {
      this.patch({ order: step.state, note: { key: 'sameCut' } });
      return;
    }
    if (step.result === 'cut') this.toPieces(step.state, round.counters, hadGuide);
  }

  private toPieces(order: OrderState, counters: Counters, hadGuide: boolean) {
    const pieces = orderPieces(order);
    const twins =
      pieces.length > 1 &&
      pieces.every((p) => p.rows === pieces[0].rows && p.cols === pieces[0].cols);
    const list = this.joinList(pieces.map((p) => `${p.rows} × ${p.cols}`));
    const trick = !order.firstWay && usedTrick(this.stage(), order);
    const key: BakeryMessageKey =
      hadGuide && !trick && !order.firstWay
        ? 'cutWorks'
        : pieces.length > 2
          ? 'cutDoneMany'
          : 'cutDone';
    if (twins) this.sounds.play('boing');
    this.patch({
      order,
      counters: twins ? { ...counters, twins: counters.twins + 1 } : counters,
      choices: this.choicesFor(order),
      note: twins && key !== 'cutWorks' ? { key: 'twinsCut' } : { key, values: { pieces: list } },
      help: null,
    });
    this.focusChoices();
  }

  /** "I know it!": straight to the number pad, for the memory bonus. */
  protected knowIt() {
    const order = recall(this.stage(), this.order());
    if (order === this.order()) return;
    this.patch({ order, note: null, help: null, entry: '' });
    this.sounds.play('pop');
    this.focusPad();
  }

  /** From the memory pad back to the knife: work it out with the trick instead. */
  protected cutInstead() {
    const order = useKnife(this.order());
    if (order === this.order()) return;
    this.patch({ order, note: null, help: null, entry: '' });
    this.sounds.play('slide');
    this.resetKnife();
    this.focusKnife();
  }

  protected join() {
    const order = uncut(this.order());
    if (order === this.order()) return;
    this.patch({ order, note: null, help: null });
    this.resetKnife();
  }

  protected turnTray() {
    if (!this.canTurnTray()) return;
    const round = this.round();
    const order = turn(round.order);
    const shown = shownFact(order);
    this.patch({
      order,
      counters: { ...round.counters, turns: round.counters.turns + 1 },
      note: { key: 'turned', values: { rows: shown.rows, cols: shown.cols } },
      help: null,
    });
    this.sounds.play('slide');
    this.resetKnife();
  }

  protected addGhostRow() {
    const order = addGhost(this.stage(), this.order());
    if (order === this.order()) return;
    const full = ghostFact(order)!;
    this.patch({
      order,
      choices: pieceChoices(full),
      note: {
        key: order.ghosts > 1 ? 'ghostsAdded' : 'ghostAdded',
        values: { rows: full.rows, cols: full.cols },
      },
      help: null,
    });
    this.sounds.play('pop');
    this.focusChoices();
  }

  protected dropGhost() {
    const order = removeGhost(this.order());
    if (order === this.order()) return;
    this.patch({ order, note: null, help: null });
    this.resetKnife();
  }

  /** The button that adds the ghosts: how many, and how many rows (or columns) that makes. */
  protected ghostButton(dir: CutDir) {
    const g = ghostCount(this.stage(), this.order(), dir);
    const n = this.shown()[dir] + g;
    const many = g > 1;
    return dir === 'rows'
      ? this.t(many ? 'ghostsRows' : 'ghostRows', { g, n })
      : this.t(many ? 'ghostsCols' : 'ghostCols', { g, n });
  }

  // ---- Building a tray ----------------------------------------------------------------------

  protected readonly building = computed(() => builds(this.stage()));
  protected readonly anyShape = computed(() => this.stage().trick === 'shape');

  /** Fills the tray up to a row (and a column, where the child chooses both). */
  protected fill(rows: number, cols = this.order().filled?.cols ?? 1) {
    const order = fillTo(this.stage(), this.order(), rows, cols);
    if (order === this.order()) return;
    this.patch({ order, note: null });
    this.sounds.play('knife');
  }

  protected addRows(step: number) {
    this.fill((this.order().filled?.rows ?? 1) + step);
  }

  protected addCols(step: number) {
    const filled = this.order().filled;
    if (filled) this.fill(filled.rows, filled.cols + step);
  }

  /** The tray as the child has filled it goes into the oven, if it holds what was ordered. */
  protected bakeFilled() {
    const answer = answerFill(this.order());
    if (answer.same) {
      this.patch({ note: { key: 'sameShape' }, help: null });
      this.sounds.play('oops');
      return;
    }
    if (!answer.right) return this.slip(answer.state, answer.help);
    if (answer.state.secondWay) {
      const { counters } = this.round();
      this.scores.bake(answer.state.fact);
      return this.finishSecondWay(answer.state, { ...counters, rights: counters.rights + 1 });
    }
    this.bake(answer.state);
  }

  // ---- Naming pieces ----------------------------------------------------------------------

  protected selectPiece(index: number) {
    const order = this.order();
    if (order.phase !== 'pieces' || order.values[index] !== null || order.active === index) return;
    const next = { ...order, active: index };
    this.patch({ order: next, choices: this.choicesFor(next), help: null, note: null });
  }

  protected choose(value: number) {
    const round = this.round();
    const order = round.order;
    if (order.phase === 'ghost') {
      const answer = answerGhost(order, value);
      if (!answer.right) return this.slip(answer.state, answer.help);
      this.scores.bake(ghostFact(order)!);
      if (order.fact.bite) {
        this.patch({
          order: answer.state,
          counters: { ...round.counters, rights: round.counters.rights + 1 },
          choices: pieceChoices(order.fact.bite),
          note: null,
          help: null,
        });
        this.sounds.play('pop');
        this.focusChoices();
        return;
      }
      this.sounds.play('crunch');
      const counters = {
        ...round.counters,
        rights: round.counters.rights + 1,
        nibbles: round.counters.nibbles + 1,
      };
      if (answer.state.phase === 'baked') return this.finishSecondWay(answer.state, counters);
      this.patch({
        order: answer.state,
        counters,
        note: order.ghosts > 1 ? null : { key: 'ghostRight', values: { n: ghostLine(order) } },
        help: null,
        entry: '',
      });
      this.focusPad();
      return;
    }
    if (order.phase === 'bite') {
      const answer = answerBite(order, value);
      if (!answer.right) return this.slip(answer.state, answer.help);
      this.scores.bake(order.fact.bite!);
      this.sounds.play('crunch');
      this.patch({
        order: answer.state,
        counters: { ...round.counters, rights: round.counters.rights + 1 },
        note: null,
        help: null,
        entry: '',
      });
      this.focusPad();
      return;
    }
    if (order.phase !== 'pieces') return;
    const piece = this.pieces()[order.active];
    const answer = answerPiece(order, order.active, value);
    if (!answer.right) return this.slip(answer.state, answer.help);
    this.scores.bake(piece);
    const counters = {
      ...round.counters,
      rights: round.counters.rights + 1,
      twins: round.counters.twins + (answer.twins ? 1 : 0),
    };
    const values = { a: piece.rows, b: piece.cols, n: value };
    this.sounds.play(answer.twins ? 'boing' : 'pop');
    if (answer.state.phase === 'baked') return this.finishSecondWay(answer.state, counters);
    this.patch({
      order: answer.state,
      counters,
      choices: this.choicesFor(answer.state),
      note: { key: answer.twins ? 'twinRight' : 'pieceRight', values },
      help: null,
      entry: '',
    });
    if (answer.state.phase === 'total') this.focusPad();
  }

  /** The second way is done: the bonus, both ways side by side, and on to the next order. */
  private finishSecondWay(order: OrderState, counters: Counters) {
    const round = this.round();
    this.patch({
      order,
      counters: { ...counters, bakes: counters.bakes + 1 },
      score: round.score + POINTS.secondWay,
      gain: POINTS.secondWay,
      tags: [],
      reward: 'second',
      note: { key: this.anyShape() ? 'shapeDone' : 'secondWayDone' },
      help: null,
      entry: '',
    });
    this.sounds.play('ding', round.streak, 0.1);
    // A little longer than a plain bake: there are two sums to compare.
    this.timer = setTimeout(() => this.next(), ADVANCE_DELAY + 1500);
  }

  // ---- The total --------------------------------------------------------------------------

  protected type(digit: number) {
    if (this.phase() !== 'total') return;
    const entry = this.round().entry;
    if (entry.length >= 3) return;
    this.patch({ entry: entry === '0' ? String(digit) : entry + digit });
  }

  protected erase() {
    if (this.phase() !== 'total') return;
    this.patch({ entry: this.round().entry.slice(0, -1) });
  }

  protected submit() {
    const round = this.round();
    if (round.order.phase !== 'total' || !round.entry) return;
    const answer = answerTotal(round.order, Number(round.entry));
    if (!answer.right) {
      this.slip(answer.state, answer.help);
      this.patch({ entry: '' });
      // A memory slip hands the knife back.
      if (answer.state.phase === 'cut') {
        this.resetKnife();
        this.focusKnife();
      }
      return;
    }
    this.bake(answer.state);
  }

  private bake(order: OrderState) {
    this.oven.stop();
    const round = this.round();
    const stage = this.stage();
    const shown = shownFact(order);
    const firstTry = order.slips === 0;
    const trick = usedTrick(stage, order);
    // A memory answer is always a first try: a slip hands the knife back.
    const memory = order.memory;
    const perfect = this.timed() && this.ovenTotal() > 0 && !round.crispy;
    const golden = round.streak >= GOLDEN_STREAK && firstTry;
    const cake = this.cake();
    const gain =
      bakePoints({ firstTry, trick, memory, perfect, golden, cake }) + this.chain.add(perfect);
    const streak = firstTry ? round.streak + 1 : 0;
    const squares = this.scores.bake(shown, trick || memory);
    // Any number of trays holds 24 cookies, and nobody has to know 14 × 6 by heart: only the
    // facts of the times tables are kept to come back.
    const table = !this.anyShape() && !order.fact.bite && Math.max(shown.rows, shown.cols) <= 10;
    let orders = round.orders;
    let rehearsed = round.rehearsed;
    // On the master baker's level a tray that needed the knife is not known yet: it comes back.
    const known = stage.recall ? memory : firstTry;
    const fact = factText(order.fact);
    if (!table) {
      // Nothing to remember.
    } else if (known) {
      if (!rehearsed.includes(factKey(order.fact))) this.facts.known(fact);
    } else {
      this.facts.missed(fact);
      if (!rehearsed.includes(factKey(order.fact))) {
        orders = rehearse(orders, round.index, order.fact);
        rehearsed = [...rehearsed, factKey(order.fact)];
      }
    }
    const tags: BakeryMessageKey[] = [];
    if (firstTry) tags.push('rewardPerfect');
    if (memory) tags.push('memoryBonus');
    if (trick) tags.push('trickBonus');
    if (perfect) tags.push('perfectBonus');
    this.patch({
      order,
      orders,
      rehearsed,
      score: round.score + gain,
      gain,
      tags: tags.filter((tag) => tag !== 'rewardPerfect' || !firstTry || golden || cake),
      reward: cake ? 'cake' : golden ? 'golden' : firstTry ? 'perfect' : 'baked',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      firstTries: round.firstTries + (firstTry ? 1 : 0),
      fromMemory: memory ? [...round.fromMemory, round.index] : round.fromMemory,
      tricks: round.tricks + (trick ? 1 : 0),
      squares: round.squares + squares,
      counters: {
        ...round.counters,
        rights: round.counters.rights + 1,
        bakes: round.counters.bakes + 1,
      },
      note: { key: firstTry ? 'bakedFirst' : 'baked' },
      help: null,
      entry: '',
    });
    if (this.guidedBakes.add() >= GUIDED_BAKES) this.learning.set(false);
    this.sounds.play('oven');
    this.sounds.play('ding', streak, BELL_AFTER_DOOR);
    if (streak === GOLDEN_STREAK) {
      this.sounds.play('trumpet', 0, BELL_AFTER_DOOR + 0.3);
      this.showBanner('goldenBanner');
    }
    if (!stage.anotherWay || memory) this.timer = setTimeout(() => this.next(), ADVANCE_DELAY);
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.after-bake .primary')?.focus({
        preventScroll: true,
      }),
    );
  }

  /** "Can you cut it another way?" after a baked tray. */
  protected another() {
    clearTimeout(this.timer);
    const order = tryAnotherWay(this.stage(), this.order());
    if (order === this.order()) return;
    this.patch({
      order,
      note: this.anyShape() ? null : { key: 'statusCutAgain' },
      help: null,
      reward: null,
    });
    this.resetKnife();
    this.focusKnife();
  }

  /** On to the next order: once a tray is baked, or when the child gives up on a second way. */
  protected next() {
    clearTimeout(this.timer);
    const round = this.round();
    if ((round.order.phase !== 'baked' && !round.order.firstWay) || round.complete) return;
    if (round.index + 1 < ROUND_LENGTH) {
      const index = round.index + 1;
      this.patch({
        index,
        order: startOrder(this.stage(), round.orders[index]),
        choices: [],
        entry: '',
        crispy: false,
        reward: null,
        note: null,
        help: null,
      });
      if (index === ROUND_LENGTH - 1) {
        this.showBanner('cakeBanner');
        this.sounds.play('cake');
      }
      this.beginOrder();
      return;
    }
    this.patch({ complete: true, reward: null });
    const stars = this.stars();
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.treatAdded.set(result.treat);
    // The winner's fanfare by stars, then the new best and the treat once it has played.
    let after = this.music.win(stars) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.treat) this.sounds.play('treat', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  private slip(order: OrderState, help: Help | undefined) {
    const round = this.round();
    this.sounds.play('oops');
    this.patch({
      order,
      streak: 0,
      counters: {
        ...round.counters,
        wrongs: round.counters.wrongs + 1,
        pulses: round.counters.pulses + (help?.pulse ? 1 : 0),
      },
      pulse: help?.pulse ? { kind: help.pulse, piece: help.piece ?? 0 } : round.pulse,
      help: help ?? null,
      note: null,
    });
  }

  // ---- Board pointer: tap or drag the knife to a gap, tap a piece to name it ----------------

  protected pointerDown(event: PointerEvent, fromHandle = false) {
    const point = this.trayPoint(event);
    if (!point) return;
    this.pointer.set(point);
    const phase = this.phase();
    if (phase === 'fill') {
      event.preventDefault();
      this.drag = { pointer: event.pointerId, dir: null };
      (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
      this.fillAt(point);
      return;
    }
    if (phase === 'pieces') {
      const index = pieceAt(this.geometry(), point.x, point.y);
      if (index >= 0) this.selectPiece(index);
      return;
    }
    if (phase !== 'cut') return;
    const dirs = this.dirs();
    const dir = fromHandle ? this.knife().dir : dirs.length === 1 ? dirs[0] : null;
    const gap = nearestGap(this.geometry(), point.x, point.y, dir);
    if (!gap) return;
    event.preventDefault();
    this.drag = { pointer: event.pointerId, dir: gap.dir };
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    this.moveToFree(gap.dir, gap.at);
  }

  protected pointerMove(event: PointerEvent) {
    const point = this.trayPoint(event);
    if (!point) return;
    this.pointer.set(point);
    if (!this.drag || this.drag.pointer !== event.pointerId) return;
    if (this.phase() === 'fill') return this.fillAt(point);
    const gap = nearestGap(this.geometry(), point.x, point.y, this.drag.dir);
    if (gap) this.moveToFree(gap.dir, gap.at);
  }

  private fillAt({ x, y }: { x: number; y: number }) {
    const { rows, cols } = lineTo(this.geometry(), x, y);
    if (this.anyShape()) this.fill(rows, cols);
    else this.fill(rows);
  }

  /** A lifted finger takes its highlight with it; a mouse keeps it while it hovers. */
  protected pointerUp(event?: PointerEvent) {
    this.drag = null;
    if (!event || event.pointerType !== 'mouse') this.pointer.set(null);
  }

  protected pointerLeave() {
    if (!this.drag) this.pointer.set(null);
  }

  private moveToFree(dir: CutDir, at: number) {
    if (this.order().cuts.includes(at) && this.order().dir === dir) return;
    this.moveKnife(dir, at);
  }

  private trayPoint(event: PointerEvent) {
    const board = this.boardRef()?.nativeElement;
    if (!board) return null;
    const box = board.getBoundingClientRect();
    const fit = this.fit();
    return {
      x: (event.clientX - box.left - fit.x) / fit.scale,
      y: (event.clientY - box.top - fit.y) / fit.scale,
    };
  }

  /** Arrows move the knife (up and down between rows, left and right between columns). */
  protected knifeKey(event: KeyboardEvent) {
    const moves: Record<string, [CutDir, number]> = {
      ArrowUp: ['rows', -1],
      ArrowDown: ['rows', 1],
      ArrowLeft: ['cols', -1],
      ArrowRight: ['cols', 1],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      if (this.knife().dir !== move[0]) this.setKnifeDir(move[0]);
      else this.nudgeKnife(move[1], move[0]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.doCut();
    }
  }

  /** Keys: R and C pick the knife's direction, 1–4 pick a choice, digits type the total. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.started() ||
      this.coachOpen()
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    const phase = this.phase();
    const key = event.key.toLowerCase();
    if (phase === 'cut' && (key === 'r' || key === 'c')) {
      event.preventDefault();
      this.setKnifeDir(key === 'r' ? 'rows' : 'cols');
      return;
    }
    if (phase === 'fill') {
      const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[
        event.key
      ];
      if (step) {
        event.preventDefault();
        if (step[0]) this.addRows(step[0]);
        else if (this.anyShape()) this.addCols(step[1]);
      } else if (/^\d$/.test(key)) {
        // A number is a number of rows; 0 is ten.
        event.preventDefault();
        this.fill(Number(key) || FULL);
      } else if (key === 'enter' && !target?.closest('button, a')) {
        event.preventDefault();
        this.bakeFilled();
      }
      return;
    }
    if ((phase === 'pieces' || phase === 'ghost' || phase === 'bite') && /^[1-4]$/.test(key)) {
      const value = this.round().choices[Number(key) - 1];
      if (value !== undefined) {
        event.preventDefault();
        this.choose(value);
      }
      return;
    }
    if (phase !== 'total') return;
    if (/^\d$/.test(key)) {
      event.preventDefault();
      this.type(Number(key));
    } else if (key === 'backspace') {
      event.preventDefault();
      this.erase();
    } else if (key === 'enter' && !target?.closest('button, a')) {
      event.preventDefault();
      this.submit();
    }
  }

  // ---- Status and help text ---------------------------------------------------------------

  protected statusText() {
    const round = this.round();
    const order = round.order;
    if (round.note) {
      const note = this.t(round.note.key, round.note.values);
      // After the last piece, go straight on to the total.
      return order.phase === 'total' && ['pieceRight', 'twinRight'].includes(round.note.key)
        ? `${note} ${this.totalPrompt()}`
        : note;
    }
    switch (order.phase) {
      case 'fill': {
        const n = product(order.fact);
        if (!this.anyShape()) return this.t('statusFill', { n });
        return this.t(order.firstWay ? 'statusShapeAgain' : 'statusShape', { n });
      }
      case 'bite': {
        const { rows, cols } = order.fact.bite!;
        return this.t('statusBite', { a: rows, b: cols });
      }
      case 'cut':
        return this.t(
          order.firstWay
            ? 'statusCutAgain'
            : order.cuts.length
              ? this.cutMore()
              : this.guide()
                ? 'statusCutGuide'
                : this.ghostOffer()
                  ? ghostCount(this.stage(), order, this.ghostOffer()!) > 1
                    ? 'statusCutGhosts'
                    : 'statusCutGhost'
                  : 'statusCut',
        );
      case 'ghost': {
        const full = this.ghostTray()!;
        const key = order.fact.bite ? 'statusBiteFull' : 'statusPiece';
        return this.t(key, { a: full.rows, b: full.cols });
      }
      case 'pieces': {
        const piece = this.pieces()[order.active];
        return this.t('statusPiece', { a: piece.rows, b: piece.cols });
      }
      case 'total':
        return this.totalPrompt();
      default:
        return this.t('baked');
    }
  }

  protected totalPrompt() {
    const order = this.order();
    const shown = this.shown();
    const values = { a: shown.rows, b: shown.cols };
    if (order.memory) return this.t('statusMemory', values);
    if (order.fact.bite && order.ghostValue !== null)
      return this.t('statusTotalBite', { full: order.ghostValue, n: product(order.fact.bite) });
    if (order.ghost && order.ghostValue !== null)
      return this.t(TOTAL_GHOSTS[eatsHalf(order) ? 2 : order.ghosts > 1 ? 1 : 0], {
        ...values,
        full: order.ghostValue,
        g: order.ghosts,
        line: ghostLine(order),
      });
    return this.t(order.cuts.length ? 'statusTotal' : 'statusTotalRead', values);
  }

  /** What the order asks for, in words: its rows, or how many cookies. */
  protected orderText() {
    const { fact, phase } = this.order();
    const { rows, cols } = this.shown();
    if (phase === 'fill')
      return this.anyShape()
        ? this.t('shapeOrder', { n: product(fact) })
        : this.t('fillOrder', { n: product(fact), cols });
    return this.t(fact.bite && phase !== 'baked' ? 'biteOrder' : 'orderRows', { rows, cols });
  }

  /** The sum before the box the child types in. */
  protected answerSum() {
    const { fact, ghostValue } = this.order();
    const { rows, cols } = this.shown();
    return fact.bite ? `${ghostValue} − ${product(fact.bite)}` : `${rows} × ${cols}`;
  }

  /** Two sums for the same tray, or two trays with the same number of cookies. */
  protected readonly sameKey = computed<BakeryMessageKey>(() =>
    this.anyShape() ? 'sameCookies' : 'sameTotal',
  );

  /** The same as a sum, open or solved. */
  protected questionText() {
    const { fact, phase } = this.order();
    const { rows: a, cols: b } = this.shown();
    const n = this.shownProduct();
    const { bite } = fact;
    if (phase === 'fill')
      return this.t(this.anyShape() ? 'shapeQuestion' : 'fillQuestion', { b, n });
    if (phase === 'baked')
      return bite
        ? this.t('biteSolved', { full: product(fact), gone: product(bite), n })
        : this.t('questionSolved', { a, b, n });
    return bite
      ? this.t('biteQuestion', { a, b, c: bite.rows, d: bite.cols })
      : this.t('question', { a, b });
  }

  protected helpText() {
    const help = this.round().help;
    if (!help) return '';
    const values: Record<string, string | number> = { ...help.values };
    if (help.list) values['list'] = this.joinList(help.list.map(String));
    return this.t(help.key, values);
  }

  /** Bonus tag shown while cutting: the trick is worth extra. */
  protected pieceLabel(index: number) {
    const piece = this.pieces()[index];
    const value = this.order().values[index];
    return value === null || value === undefined
      ? this.t('pieceLabel', { a: piece.rows, b: piece.cols })
      : this.t('pieceNamed', { a: piece.rows, b: piece.cols, n: value });
  }

  /** The same without the word, where four pieces stand in one row. */
  protected pieceShort(index: number) {
    const { rows, cols } = this.pieces()[index];
    return this.order().values[index] ?? `${rows} × ${cols}`;
  }

  protected knifeText() {
    const knife = this.knife();
    const shown = this.shown();
    return knife.dir === 'rows'
      ? this.t('knifeAtRows', { n: knife.at, total: shown.rows })
      : this.t('knifeAtCols', { n: knife.at, total: shown.cols });
  }

  private joinList(items: readonly string[]) {
    if (items.length < 2) return items.join('');
    return `${items.slice(0, -1).join(', ')} ${this.t('and')} ${items.at(-1)}`;
  }

  // ---- Timer ------------------------------------------------------------------------------

  private beginOrder() {
    this.resetKnife();
    this.oven.start(
      ovenSeconds(
        this.pace(),
        this.order().fact,
        this.stage().cut,
        this.stage().recall,
        traySteps(this.stage()),
      ),
    );
    const { phase, fact } = this.order();
    if (phase === 'cut') this.focusKnife();
    else if (phase === 'fill') this.focus('.stepper .nudge:last-of-type');
    else if (phase === 'ghost') {
      this.patch({ choices: pieceChoices({ rows: fact.rows, cols: fact.cols }) });
      this.focusChoices();
    } else this.focusPad();
  }

  // ---- Helpers ----------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  /** After a quiet spell without a tap, the controls hop to show what to tap next. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to bake". The oven timer holds while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.oven.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.oven.release('coach');
    this.armIdle();
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.help')?.focus({ preventScroll: true }),
    );
  }

  private showBanner(key: BakeryMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private choicesFor(order: OrderState) {
    const piece = orderPieces(order)[order.active];
    return piece ? pieceChoices(piece) : [];
  }

  private freeGap(dir: CutDir, at: number) {
    const cuts = this.order().dir === dir ? this.order().cuts : [];
    const size = dir === 'rows' ? this.shown().rows : this.shown().cols;
    for (let offset = 0; offset < size; offset++)
      for (const candidate of [at + offset, at - offset])
        if (candidate >= 1 && candidate < size && !cuts.includes(candidate)) return candidate;
    return Math.max(1, Math.min(size - 1, at));
  }

  /**
   * The knife starts near the middle, next to the glowing gap rather than on it, so the child
   * sees the glow and moves the knife there.
   */
  private resetKnife() {
    const guide = this.guide();
    const order = this.order();
    const shown = this.shown();
    const dirs = this.dirs();
    const dir: CutDir =
      dirs.length === 1 ? dirs[0] : (guide?.dir ?? (shown.rows >= 2 ? 'rows' : 'cols'));
    const size = dir === 'rows' ? shown.rows : shown.cols;
    const avoid = guide?.dir === dir ? guide.gaps : [];
    let at = this.freeGap(dir, Math.floor(size / 2));
    if (avoid.includes(at)) {
      const other = [at - 1, at + 1, 1, size - 1].find(
        (gap) =>
          gap >= 1 &&
          gap < size &&
          !avoid.includes(gap) &&
          !(order.dir === dir && order.cuts.includes(gap)),
      );
      if (other !== undefined) at = other;
    }
    this.knife.set({ dir, at });
  }

  private focusKnife() {
    this.focus('.knife-handle');
  }
  private focusChoices() {
    this.focus('.choice');
  }
  private focusPad() {
    this.focus('.pad-key');
  }
  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    const stage = this.stage();
    this.facts.startRound();
    const orders = createRound(stage, dueTrays(this.facts.due()));
    return {
      orders,
      index: 0,
      order: startOrder(stage, orders[0]),
      choices: [],
      entry: '',
      score: 0,
      gain: 0,
      tags: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      firstTries: 0,
      fromMemory: [],
      tricks: 0,
      squares: 0,
      crispy: false,
      rehearsed: [],
      complete: false,
      counters: NO_COUNTERS,
      pulse: { kind: 'rows', piece: 0 },
      help: null,
      note: null,
    };
  }

  protected readonly orders = ORDERS;
  protected readonly FULL = FULL;
  /** The arrows on the grip: down where only rows are added, every way where columns are too. */
  protected readonly GRIP_DOWN = 'M12 4v16M7 9l5-5 5 5M7 15l5 5 5-5';
  protected readonly GRIP_ALL = 'M6 6l12 12M6 12V6h6M18 12v6h-6';
}
