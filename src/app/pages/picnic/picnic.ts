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
  StackedFraction,
  TimeTrack,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import type { HeroWords } from '../../core/players/hero-words';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { piecePaths, foodBox } from './food-geometry';
import { equalSizes, frac, Fraction, fractionOfSet } from './fractions';
import { PicnicCutter } from './picnic-cutter';
import { PicnicDeal } from './picnic-deal';
import { DemoCard, PicnicDemo } from './picnic-demo';
import { AnimalFace } from '../../shared/animals/animal-face';
import { TimeChain } from '../../shared/time-chain';
import { PicnicFood } from './picnic-food';
import { PicnicMeasure } from './picnic-measure';
import { FoodOnBlanket, PicnicFrame } from './picnic-frame';
import { FRIENDS, FriendKind, guestsFor } from './picnic-friends';
import {
  antSeconds,
  bigger,
  createRound,
  cutTicks,
  Drawing,
  Food,
  GOLDEN_STREAK,
  isMastered,
  MEASURES,
  revisit,
  parsePicnicPace,
  PICNIC_PACES,
  PicnicPace,
  picnicPosition,
  picnicStage,
  picnicStages,
  ROUND_LENGTH,
  roundFood,
  roundStars,
  SHARES,
  sharePoints,
  type DealTask,
  type MeasureTask,
  onePlate,
  type PartsTask,
  Task,
  taskFriends,
  TOTAL_STAGES,
} from './picnic-levels';
import { fractionWords, picnicText, PicnicMessageKey } from './picnic-messages';
import { PicnicScene } from './picnic-scene';
import { PicnicScores } from './picnic-scores';
import { PicnicSounds } from './picnic-sounds';
import {
  blanketBoxes,
  closeView,
  flatBlankets,
  type Laid,
  layFlat,
  layOnFood,
  pairView,
} from './picnic-view';
import { type CloseUp, isFood } from './picnic-close-up';
import { layTable, planTable, tableBoxes, type TablePlan } from './picnic-table';
import { answerPlace, flatVessel, vesselView, written } from './picnic-vessels';
import {
  answerCompare,
  answerDeal,
  answerFair,
  answerMeasure,
  answerName,
  answerParts,
  answerPick,
  basketLeft,
  canDeal,
  clearCuts,
  cutSizes,
  deal,
  fractionKey,
  Help,
  measureAnswer,
  share,
  Side,
  startTask,
  Step,
  TaskState,
  toggleCut,
} from './picnic-task';
import { saved } from '../../core/saved';
import { PICNIC_MUSIC } from './picnic-music';

type Values = Record<string, string | number>;
type Note = {
  readonly key: PicnicMessageKey;
  readonly values?: Values;
  readonly fractions?: Fractions;
};
type Fractions = Partial<Record<'f' | 'g', Fraction>>;
/** A line of text with stacked fractions in it. */
export type Segment =
  | { readonly text: string }
  /** `after` is the full stop or comma that must stay on the fraction's line. */
  | { readonly fraction: Fraction; readonly words: string; readonly after: string };
type RewardKind = 'yum' | 'first' | 'golden' | 'cake';

interface Size {
  readonly width: number;
  readonly height: number;
}

interface Counters {
  readonly rights: number;
  readonly wrongs: number;
  readonly cuts: number;
  readonly deals: number;
}

interface Round {
  readonly tasks: readonly Task[];
  readonly index: number;
  /** Shares that are a second helping of one the child slipped on. */
  readonly echoes: readonly number[];
  readonly state: TaskState;
  readonly score: number;
  readonly gain: number;
  readonly tags: readonly PicnicMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  readonly firstTries: number;
  /** Shares made before the ants arrived. */
  readonly crumbs: number;
  /** The ants reached the blanket on this share. */
  readonly antsCame: boolean;
  /** Berries on each plate before the last handful, so only the new ones drop in. */
  readonly dealtBefore: number;
  /** The child's end to "More friends, so each slice is …". */
  readonly more: 'bigger' | 'smaller' | null;
  /** Goes up after each uneven share, to shake the food. */
  readonly wobble: number;
  readonly complete: boolean;
  readonly counters: Counters;
  readonly help: Help | null;
  readonly note: Note | null;
}

const PACE_KEY = 'feenland.picnic-pace.v1';
/** Shares made on a device before the "tap here next" hop waits for an idle child. */
const GUIDED_SHARES = 3;
/** How long a child may wait before the next controls hop again. */
const IDLE_GUIDE = 6000;
const ADVANCE_DELAY = 3800;
const BANNER_TIME = 2600;
/** The band speeds up while the ants are nearly there (at most the timer's last third). */
const HURRY_MS = 5000;
/** The slices land on the plates before the heart chimes, in seconds. */
const HEART_AFTER_SHARE = 0.2;
const NO_COUNTERS: Counters = { rights: 0, wrongs: 0, cuts: 0, deals: 0 };

/** Fills "{f}" and "{g}" with stacked fractions and the other "{x}" with values. */
export function segments(
  template: string,
  values: Values,
  fractions: Fractions,
  words: (f: Fraction) => string,
): Segment[] {
  const filled = template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name === 'f' || name === 'g' ? match : name in values ? String(values[name]) : match,
  );
  return filled
    .split(/(\{[fg]\}[.,!?]*)/)
    .filter((part) => part !== '')
    .map((part) => {
      const [, name, after = ''] = /^\{([fg])\}(.*)$/.exec(part) ?? [];
      const fraction = name === 'f' || name === 'g' ? fractions[name] : undefined;
      return fraction ? { fraction, words: words(fraction), after } : { text: part };
    });
}

@Component({
  selector: 'app-picnic',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    NgTemplateOutlet,
    RouterLink,
    Icon,
    StackedFraction,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    PicnicScene,
    PicnicCutter,
    PicnicDeal,
    PicnicDemo,
    AnimalFace,
    PicnicFood,
    PicnicMeasure,
    PaceChooser,
    PlayBar,
    TimeTrack,
  ],
  providers: [GameMusic, PicnicSounds],
  templateUrl: './picnic.html',
  styleUrls: [
    './picnic.css',
    './picnic-play.css',
    './picnic-work.css',
    './picnic-low.css',
    './picnic-pair.css',
  ],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Picnic {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly player = inject(Hero).words;
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(PicnicSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PicnicScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly guide = guideCounter('feenland.picnic-guided.v1');

  protected readonly total = TOTAL_STAGES;
  protected readonly shares = SHARES;
  protected readonly slots = Array.from({ length: ROUND_LENGTH }, (_, index) => index);
  protected readonly starSlots = [1, 2, 3];
  protected readonly friends = FRIENDS;
  protected readonly stage = computed(
    () => picnicStage(this.params()?.get('id')) ?? picnicStage('picnic-1')!,
  );
  protected readonly levelId = computed(() => `picnic-${this.stage().stage}`);
  protected readonly position = computed(() => picnicPosition(this.stage()));
  protected readonly levelLinks = picnicStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `picnic-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = picnicStages[this.position()];
    return next ? ['/adventure', `picnic-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = PICNIC_PACES;
  protected readonly pace = saved(PACE_KEY, parsePicnicPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  /** The ants walking to the blanket: when they arrive, the crumb bonus is gone. */
  private readonly ants = countdown(() => {
    this.round.update((round) => ({
      ...round,
      antsCame: true,
      note: round.help ? round.note : { key: 'antsCame' },
    }));
    this.sounds.play('ants');
  });
  /** Seconds of the whole walk (0 with no ants), and whole seconds left before they arrive. */
  protected readonly antTotal = this.ants.total;
  protected readonly secondsLeft = this.ants.secondsLeft;
  protected readonly banner = signal<PicnicMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newFriend = signal<FriendKind | null>(null);
  protected readonly coachOpen = signal(false);
  /** The first few shares on a device always show what to tap next. */
  private readonly learning = signal(this.guide.count() < GUIDED_SHARES);
  private readonly idle = signal(false);

  protected readonly state = computed(() => this.round().state);
  protected readonly task = computed(() => this.state().task);
  protected readonly phase = computed(() => this.state().phase);
  private readonly served = computed(() => this.phase() === 'done');
  protected readonly cake = computed(() => this.round().index === ROUND_LENGTH - 1);
  protected readonly secondHelping = computed(() =>
    this.round().echoes.includes(this.round().index),
  );
  /** The header line: the level's name on the card and the outcome, only its number in play. */
  protected readonly detail = computed(() => {
    const level = this.t('level', { n: this.position(), total: this.total });
    return this.started() && !this.round().complete
      ? level
      : `${level} · ${this.i.t(this.levelKey(this.stage().stage))}`;
  });
  protected readonly golden = computed(
    () => this.round().streak >= GOLDEN_STREAK && this.state().slips === 0,
  );
  protected readonly guests = computed(() =>
    guestsFor(this.round().index, this.stage().stage, Math.min(10, taskFriends(this.task()))),
  );
  /** The friend a naming share is about: the first at the blanket. */
  protected readonly hero = computed(() => this.guests()[0]);
  protected readonly heroName = computed(() => this.t(this.hero()));
  /** The friend who puts pieces to the hero's. */
  protected readonly otherName = computed(() => this.t(this.guests()[1] ?? this.hero()));
  protected readonly stars = computed(() => roundStars(this.round().firstTries));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.round().firstTries, ROUND_LENGTH),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly antShare = computed(() => (this.antTotal() ? 1 - this.ants.share() : 0));

  /** The film on the level card and in the ? dialog, with numbers that are never the share. */
  protected readonly demoCard = computed<DemoCard>(() => {
    const task = this.started() ? this.task() : this.round().tasks[0];
    switch (task.kind) {
      case 'cut':
      case 'fair': {
        const parts = task.kind === 'cut' ? task.parts : task.sizes.length;
        return {
          kind: 'cut',
          food: task.food === 'pie' ? 'bar' : 'pie',
          parts: parts === 4 ? 3 : parts === 2 ? 2 : 4,
        };
      }
      case 'name':
      case 'pick': {
        const share = task.share.n === 1 && task.share.d === 4 ? frac(1, 3) : frac(1, 4);
        return {
          kind: 'name',
          food: 'pie',
          share,
          others: share.d === 3 ? [frac(1, 4), frac(1, 2)] : [frac(1, 3), frac(1, 2)],
        };
      }
      case 'compare':
        if (task.left.n > 1 && !task.same)
          return { kind: 'compare', food: 'pie', left: frac(1, 3), right: frac(2, 3) };
        return { kind: 'compare', food: 'pie', left: frac(1, 2), right: frac(1, 5) };
      case 'parts': {
        // Thirds never come up in these shares.
        if (task.op === 'take') {
          const [first, second] = [frac(2, 3), frac(1, 3)];
          return { kind: 'parts', food: 'pie', first, second, share: frac(1, 3), take: true };
        }
        const [first, second] = [frac(1, 3), task.op === 'join' ? frac(1, 3) : null];
        return { kind: 'parts', food: 'pie', first, second, share: frac(2, 3) };
      }
      case 'measure':
        // One tenth is never asked of a litre, and one half of a metre never either.
        return task.unit === 'metre'
          ? { kind: 'measure', unit: 'litre', share: frac(1, 10), answer: 100, others: [10, 900] }
          : { kind: 'measure', unit: 'metre', share: frac(1, 2), answer: 50, others: [20, 100] };
      case 'deal':
        // Two berries on a plate are never asked with thirds.
        if (task.whole) return { kind: 'deal', total: 6, plates: 3, others: [3, 4], whole: true };
        return { kind: 'deal', total: 6, plates: task.share.d === 2 ? 3 : 2, others: [2, 4] };
    }
  });

  /** Which controls hop to say "tap one of these": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const phase = this.phase();
    if (phase === 'done') return 'next';
    const kind = this.task().kind;
    if (kind === 'cut') return 'cut';
    if (kind === 'deal' && phase !== 'answer') return 'deal';
    // After a slip the halo would ring only the choices left, which can be just the answer.
    return this.state().tried.length ? null : 'choices';
  });

  // ---- What the work area shows ---------------------------------------------------------------

  protected readonly ask = computed<Segment[]>(() => {
    const task = this.task();
    const phase = this.phase();
    switch (task.kind) {
      case 'cut': {
        const keys: Record<Food, PicnicMessageKey> = {
          pie: 'askCutPie',
          bar: 'askCutBar',
          ribbon: 'askCutRibbon',
          cake: 'askCutCake',
        };
        return this.line(keys[task.food], { n: task.parts });
      }
      case 'fair':
        return this.line('askFair', { n: task.sizes.length });
      case 'name':
        return this.line('askName', { name: this.heroName() });
      case 'pick':
        return this.line('askPick', {}, { f: task.share });
      case 'compare':
        return this.line(task.same ? 'askCompareSame' : 'askCompare');
      case 'deal':
        if (task.whole)
          return this.line('askWhole', { n: task.share.n * onePlate(task) }, { f: task.share });
        return phase === 'work'
          ? this.line('askDeal', { total: task.total, n: task.share.d })
          : this.line('askDealAnswer', { total: task.total }, { f: task.share });
      case 'parts':
        if (task.op === 'take')
          return this.line(
            'askTake',
            { name: this.heroName() },
            { f: task.first, g: task.second! },
          );
        return task.second
          ? this.line(
              'askJoin',
              { name: this.heroName(), other: this.otherName() },
              { f: task.first, g: task.second },
            )
          : this.line('askRest', {}, { f: task.first });
      case 'measure':
        return this.line(MEASURE_KEYS[task.unit].ask, {}, { f: task.share });
    }
  });

  protected readonly status = computed<Segment[]>(() => {
    const round = this.round();
    if (round.note) return this.line(round.note.key, round.note.values, round.note.fractions);
    const task = this.task();
    switch (task.kind) {
      case 'cut': {
        const pieces = cutSizes(this.state()).length;
        const cut = this.state().cuts.length > task.preset.length;
        return cut ? this.line('statusCutMore', { n: pieces }) : this.line('statusCut');
      }
      case 'fair':
        return this.line('statusFair');
      case 'name':
        return this.line('statusName');
      case 'pick':
        return this.line('statusPick');
      case 'compare':
        return this.line('statusCompare');
      case 'deal':
        if (task.whole) return this.line('statusMeasure');
        return this.line(this.phase() === 'work' ? 'statusDeal' : 'statusDealAnswer');
      case 'parts':
        return this.line('statusName');
      case 'measure':
        return this.line('statusMeasure');
    }
  });

  protected readonly helpLine = computed<Segment[]>(() => {
    const help = this.round().help;
    if (!help) return [];
    const task = this.task();
    return task.kind === 'measure'
      ? this.line(help.key, { n: task.share.d }, { f: task.share })
      : this.line(help.key, { name: this.heroName() });
  });

  /** The smallest and biggest piece side by side, after an uneven cut. */
  protected readonly helpPieces = computed(() => {
    const help = this.round().help;
    if (!help || (help.key !== 'helpSame' && help.key !== 'helpFair')) return null;
    const task = this.task();
    const food: Food = task.kind === 'cut' || task.kind === 'fair' ? task.food : 'pie';
    const box = foodBox(food);
    return {
      food,
      box: `0 0 ${box.width} ${box.height}`,
      round: roundFood(food),
      pieces: help.pieces.map((size) => piecePaths(food, [size, 1 - size])[0].d),
    };
  });

  /** The smallest and the biggest piece, marked on the food after an uneven share. */
  protected readonly marked = computed(() => {
    const help = this.round().help;
    return help && (help.key === 'helpSame' || help.key === 'helpFair') ? help.at : null;
  });

  protected readonly pieceCount = computed(() => cutSizes(this.state()).length);
  protected readonly ticks = computed(() => {
    const task = this.task();
    return task.kind === 'cut' ? cutTicks(task) : 0;
  });
  protected readonly markLabels = computed(() =>
    Array.from({ length: Math.max(0, this.ticks() - 1) }, (_, index) =>
      this.t('cutMark', { n: index + 1 }),
    ),
  );

  protected foodName(food: Food): PicnicMessageKey {
    return foodKey(food);
  }

  /** A drawn food's description for screen readers. */
  protected drawingLabel(drawing: {
    food: Food;
    sizes: readonly number[];
    shaded: readonly boolean[];
  }) {
    const equal = drawing.sizes.every((size) => Math.abs(size - drawing.sizes[0]) < 1e-9);
    const food = this.t(foodKey(drawing.food));
    const values = { food, d: drawing.sizes.length, k: drawing.shaded.filter(Boolean).length };
    return equal ? this.t('drawingLabel', values) : this.t('drawingUneven', values);
  }

  protected plateLabel(index: number, plate: Drawing) {
    const equal = plate.sizes.every((size) => Math.abs(size - plate.sizes[0]) < 1e-9);
    const values = { d: plate.sizes.length, k: plate.shaded.filter(Boolean).length };
    return `${this.t('plateLabel', { n: index + 1 })}: ${this.t(equal ? 'plateEqual' : 'plateUneven', values)}`;
  }

  /** What is asked lies on the blanket itself; only plates to pick from lie on the card. */
  protected readonly onBlanket = computed(() => this.task().kind !== 'pick');
  /**
   * What the camera is close to. A food goes to the plates once it is shared, with everybody in
   * the picture; blankets, plates of berries and measures stay close, to look at the answer.
   */
  private readonly closeUp = computed<CloseUp | null>(() => {
    const task = this.task();
    if (this.round().complete) return null;
    switch (task.kind) {
      case 'pick':
        return null;
      case 'compare':
        return 'pair';
      case 'deal':
        return 'deal';
      case 'measure':
        return task.unit === 'metre' ? 'ribbon' : task.unit;
      default:
        return this.served() ? null : task.food;
    }
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at a default size. */
  private readonly size = signal<Size>({ width: 0, height: 0 });
  /** What lies over the food on the blanket, exactly on it: the cut marks, or its description. */
  protected readonly laid = computed<Laid | null>(() => {
    const food = this.closeUp();
    if (!food || !isFood(food)) return null;
    const { width, height } = this.size();
    const board = this.task().kind === 'cut';
    const timed = this.trackShows();
    return this.in3d()
      ? layOnFood(closeView(food, this.guests().length, width, height, timed), food, board)
      : layFlat(food, board, width, height, timed);
  });
  /** A comparison is answered on its two blankets in the scene. */
  protected readonly pair = computed(() => this.closeUp() === 'pair');
  /** A jug or a clock: what is written on it, and the drawing's place without 3D. */
  protected readonly vessel = computed(() => {
    const task = this.task();
    const closeUp = this.closeUp();
    if (task.kind !== 'measure' || (closeUp !== 'litre' && closeUp !== 'hour')) return null;
    const { width, height } = this.size();
    const timed = this.trackShows();
    const label = this.measureLabel(task);
    if (!this.in3d())
      return { label, unit: closeUp, share: task.share, flat: flatVessel(width, height, timed) };
    const view = vesselView(closeUp, width, height, timed);
    const answer = `${this.i.format(measureAnswer(task))} ${this.measureSign(task)}`;
    return {
      label,
      unit: closeUp,
      share: task.share,
      flat: null,
      words: written(view, closeUp),
      answer: this.served() ? { text: answer, ...answerPlace(view, closeUp, task.share) } : null,
    };
  });
  private readonly blanketPlaces = computed(() => {
    const { width, height } = this.size();
    const timed = this.trackShows();
    return this.in3d()
      ? blanketBoxes(pairView(width, height, timed))
      : flatBlankets(width, height, timed);
  });
  protected readonly in3d = computed(() => !!this.scene()?.ready());
  protected readonly trackShows = computed(
    () => this.timed() && !!this.antTotal() && (this.phase() !== 'done' || !this.round().antsCame),
  );
  /** Where a point of the window is on the food's cutting board. */
  protected readonly locate = (x: number, y: number) => {
    const box = this.board()?.nativeElement.getBoundingClientRect();
    return this.laid()!.locate(x - (box?.left ?? 0), y - (box?.top ?? 0));
  };

  /** What a child reads on the food: its description, and what the 3D picture leaves out. */
  protected readonly shownFood = computed(() => {
    const task = this.task();
    const plain = { shaded: [], second: [], gone: [], covered: false } as const;
    if (task.kind === 'fair') {
      const drawing = { ...plain, food: task.food, sizes: task.sizes };
      return { ...drawing, label: this.drawingLabel(drawing) };
    }
    if (task.kind === 'name') {
      const sizes = equalSizes(task.share.d);
      const shaded = sizes.map((_, i) => i < task.share.n);
      const drawing = { ...plain, food: task.food, sizes, shaded };
      return { ...drawing, label: this.drawingLabel(drawing) };
    }
    if (task.kind === 'parts')
      return {
        ...partsPieces(task),
        food: task.food,
        covered: task.covered,
        label: this.partsLabel(task),
      };
    if (task.kind === 'measure' && task.unit === 'metre') {
      const sizes = equalSizes(task.share.d);
      const shaded = sizes.map((_, i) => i < task.share.n);
      return { ...plain, food: 'ribbon', sizes, shaded, label: this.measureLabel(task) } as const;
    }
    return null;
  });
  private partsLabel(task: PartsTask) {
    const values = { food: this.t(foodKey(task.food)), d: task.share.d, k: task.first.n };
    if (task.covered && !this.served()) return this.t('coveredLabel');
    return task.second
      ? this.t(task.op === 'take' ? 'drawingTake' : 'drawingJoin', {
          ...values,
          m: task.second.n,
        })
      : this.t('drawingRest', values);
  }
  protected measureLabel(task: MeasureTask) {
    return this.t(MEASURE_KEYS[task.unit].drawing, { d: task.share.d, k: task.share.n });
  }
  protected readonly measureAnswer = measureAnswer;
  protected measureSign(task: MeasureTask) {
    return MEASURES[task.unit].sign;
  }

  /** The two blankets of a comparison, left and right. */
  protected readonly blankets = computed(() => {
    const task = this.task();
    if (task.kind !== 'compare') return [];
    const units = task.left.n === 1 && task.right.n === 1;
    const places = this.blanketPlaces();
    return (['left', 'right'] as const).map((side, index) => {
      const f = task[side];
      const sizes = equalSizes(f.d);
      const drawing = { food: task.food, sizes, shaded: sizes.map((_, i) => i < f.n) };
      return {
        side,
        place: places[index],
        fraction: f,
        words: this.words(f),
        drawing,
        friends: units ? guestsFor(side === 'left' ? 1 : 7, this.stage().stage, f.d) : [],
        // Read before the fraction's own words, which end the button's name.
        lead: units
          ? this.t('blanketLabel', { n: f.d }).replace('{f}', '').trim()
          : `${this.drawingLabel(drawing)}:`,
      };
    });
  });

  /** The tallest the scene has been at this width: the card grows and shrinks during a share. */
  private readonly room = linkedSignal<Size, Size>({
    source: this.size,
    computation: (size, before) =>
      before?.value.width === size.width && before.value.height > size.height ? before.value : size,
  });
  /** How the plates of a deal stand. It is planned for all the room, so no plate moves later. */
  private readonly tablePlan = computed<TablePlan | null>(() => {
    if (this.closeUp() !== 'deal') return null;
    const { width, height } = this.room();
    return planTable(this.guests().length, width, height);
  });
  /** Where the plates and the basket of a deal are on the scene. */
  protected readonly dealPlaces = computed(() => {
    const plan = this.tablePlan();
    if (!plan) return null;
    const { width, height } = this.size();
    return tableBoxes(layTable(this.guests().length, plan, width, height, this.trackShows()));
  });
  protected readonly dealPlates = computed(() => {
    const task = this.task();
    if (task.kind !== 'deal') return null;
    const dealt = this.state().dealt;
    const later = laterPlates(task);
    const filled = filledPlates(this.state());
    const guests = this.guests();
    const plateLabels = guests.map((guest, index) =>
      index >= guests.length - later
        ? this.t('laterBerries', { n: dealt })
        : this.t('plateBerries', { name: this.t(guest), n: index < filled ? dealt : 0 }),
    );
    const left = basketLeft(this.state());
    return {
      total: task.total,
      dealt,
      filled,
      before: this.round().dealtBefore,
      guests,
      later,
      basketLabel: left ? this.t('basketLabel', { n: left }) : this.t('basketEmpty'),
      plateLabels,
      handfuls: task.handfuls.map((handful) => ({
        handful,
        ok: canDeal(this.state(), handful),
      })),
    };
  });

  protected readonly frame = computed<PicnicFrame>(() => {
    const round = this.round();
    const state = round.state;
    const task = state.task;
    const served = state.phase === 'done';
    let foods: FoodOnBlanket[] = [];
    let berries: PicnicFrame['berries'] = null;
    let sides: PicnicFrame['sides'] = null;
    let measure: PicnicFrame['measure'] = null;
    switch (task.kind) {
      case 'cut':
        foods = [
          {
            food: task.food,
            sizes: cutSizes(state).map((size) => size / cutTicks(task)),
            shaded: [],
            covered: false,
          },
        ];
        break;
      case 'fair':
        foods = [{ food: task.food, sizes: task.sizes, shaded: [], covered: false }];
        break;
      case 'name': {
        const sizes = equalSizes(task.share.d);
        foods = [
          { food: task.food, sizes, shaded: sizes.map((_, i) => i < task.share.n), covered: false },
        ];
        break;
      }
      case 'pick': {
        const sizes = served ? equalSizes(task.share.d) : [1];
        foods = [
          {
            food: task.plates[0].food,
            sizes,
            shaded: sizes.map((_, i) => served && i < task.share.n),
            covered: false,
          },
        ];
        break;
      }
      case 'compare':
        foods = [task.left, task.right].map((f) => {
          const sizes = equalSizes(f.d);
          return {
            food: task.food,
            sizes,
            shaded: sizes.map((_, i) => i < f.n),
            covered: task.covered && !served,
          };
        });
        if (task.left.n === 1 && task.right.n === 1)
          sides = this.blankets().map((blanket) => blanket.friends);
        break;
      case 'deal': {
        const filled = filledPlates(state);
        berries = {
          basket: basketLeft(state),
          plates: Array.from({ length: task.share.d }, (_, i) => (i < filled ? state.dealt : 0)),
          later: laterPlates(task),
        };
        break;
      }
      case 'parts':
        foods = [{ food: task.food, ...partsPieces(task), covered: task.covered && !served }];
        break;
      case 'measure':
        if (task.unit === 'metre') {
          const sizes = equalSizes(task.share.d);
          const shaded = sizes.map((_, i) => i < task.share.n);
          foods = [{ food: 'ribbon', sizes, shaded, covered: false }];
        } else measure = { unit: task.unit, share: task.share };
        break;
    }
    return {
      share: round.index,
      kind: task.kind,
      close: this.closeUp(),
      table: this.tablePlan(),
      timed: this.trackShows(),
      foods,
      berries,
      measure,
      guests: this.guests(),
      named: task.kind === 'name' && !served,
      sides,
      ants: this.timed() && this.antTotal() && !round.complete ? this.antShare() : null,
      crumbGone: round.antsCame,
      golden: this.golden() || (served && round.reward === 'golden'),
      cake: this.cake(),
      served,
      joined: this.scores.joined(),
      finished: round.complete,
      ...round.counters,
    };
  });
  protected readonly loadWorld = earlyWorld<PicnicFrame>(() =>
    import('./picnic-world').then((m) => m.PicnicWorld),
  );

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.state.phase !== 'done' || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, PicnicMessageKey> = {
      yum: 'rewardYum',
      first: 'rewardFirst',
      golden: 'rewardGolden',
      cake: 'rewardCake',
    };
    return {
      kind: (round.reward === 'cake'
        ? 'big'
        : round.reward === 'golden'
          ? 'golden'
          : 'plain') as RewardBurstKind,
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
  private readonly scene = viewChild<ThreeStage<PicnicFrame>>('scene');
  private readonly board = viewChild<ElementRef<HTMLElement>>('board');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The ants' last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.ants, {
      hurry: (total) => Math.min(HURRY_MS / 1000, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    // The marks on the food follow the scene's size, like the camera does.
    effect((onCleanup) => {
      const box = this.board()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        // Hidden for a moment: keep the last size.
        if (width && height) this.size.set({ width, height });
      });
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(PICNIC_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.bannerTimer);
      clearTimeout(this.idleTimer);
    });
  }

  protected t(key: PicnicMessageKey, values: Values = {}) {
    return picnicText(this.i.locale(), this.player(), key, values);
  }
  protected words(f: Fraction) {
    return fractionWords(this.i.locale(), f);
  }
  private line(key: PicnicMessageKey, values: Values = {}, fractions: Fractions = {}) {
    return segments(
      picnicTranslationsFor(this.i.locale(), this.player(), key),
      values,
      fractions,
      (f) => this.words(f),
    );
  }
  protected levelKey(stage: number) {
    return `picnic${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PicnicMessageKey;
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

  protected paceSeconds(pace: PicnicPace) {
    return antSeconds(pace, this.round().tasks[0]);
  }
  protected isText(segment: Segment): segment is { text: string } {
    return 'text' in segment;
  }
  protected tried(key: string) {
    return this.state().tried.includes(key);
  }
  protected fractionKey(f: Fraction) {
    return fractionKey(f);
  }

  protected selectPace(pace: PicnicPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.ants.clear();
  }

  protected play() {
    this.chain.reset();
    clearTimeout(this.timer);
    this.ants.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newFriend.set(null);
    this.started.set(true);
    this.music.play(PICNIC_MUSIC, 1);
    this.sounds.play('start');
    this.beginShare();
    this.armIdle();
  }

  // ---- Cutting --------------------------------------------------------------------------------

  protected cutAt(mark: number) {
    const round = this.round();
    const state = toggleCut(round.state, mark);
    if (state === round.state) return;
    const added = state.cuts.length > round.state.cuts.length;
    this.sounds.play(added ? 'snip' : 'unsnip');
    const help = round.help;
    this.patch({
      state,
      note: null,
      // The marks were about the pieces as they were; a new cut makes new pieces.
      help: help?.key === 'helpSame' ? { ...help, at: null } : help,
      counters: added ? { ...round.counters, cuts: round.counters.cuts + 1 } : round.counters,
    });
  }

  protected startOver() {
    const state = clearCuts(this.round().state);
    if (state !== this.round().state) this.patch({ state, note: null, help: null });
  }

  protected shareCut() {
    const step = share(this.round().state);
    if (step.state === this.round().state && !step.right) return;
    if (!step.right && step.help?.key === 'helpSame')
      this.patch({ wobble: this.round().wobble + 1 });
    this.settle(step);
  }

  // ---- Answers --------------------------------------------------------------------------------

  protected answerFair(fair: boolean) {
    this.settle(answerFair(this.round().state, fair));
  }

  protected answerName(f: Fraction) {
    this.settle(answerName(this.round().state, f));
  }

  protected answerPick(index: number) {
    this.settle(answerPick(this.round().state, index));
  }

  protected answerCompare(side: Side) {
    this.settle(answerCompare(this.round().state, side));
  }

  /** "More friends, so each slice is …": the child finishes the thought. */
  protected finishThought(answer: 'bigger' | 'smaller') {
    this.patch({ more: answer });
    if (answer === 'smaller') this.sounds.play('heart', 0);
  }

  protected dealHandful(handful: number) {
    const round = this.round();
    const state = deal(round.state, handful);
    if (state === round.state) return;
    this.sounds.play('deal', handful);
    this.patch({
      state,
      dealtBefore: round.state.dealt,
      counters: { ...round.counters, deals: round.counters.deals + 1 },
      note: state.phase === 'answer' ? { key: 'dealtAll' } : null,
      help: null,
    });
    if (state.phase === 'answer') this.focus('.choices .choice');
  }

  protected answerDeal(value: number) {
    this.settle(answerDeal(this.round().state, value));
  }

  protected answerParts(f: Fraction) {
    this.settle(answerParts(this.round().state, f));
  }

  protected answerMeasure(value: number) {
    this.settle(answerMeasure(this.round().state, value));
  }

  private settle(step: Step) {
    if (step.right) this.win(step.state);
    else if (step.state !== this.round().state) this.slip(step.state, step.help);
  }

  private win(state: TaskState) {
    this.ants.stop();
    const round = this.round();
    const firstTry = state.slips === 0;
    const crumb = this.timed() && this.antTotal() > 0 && !round.antsCame;
    const golden = round.streak >= GOLDEN_STREAK && firstTry;
    const cake = this.cake();
    const gain = sharePoints({ firstTry, crumb, golden, cake }) + this.chain.add(crumb);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: PicnicMessageKey[] = [];
    if (firstTry && (golden || cake)) tags.push('firstBonus');
    if (crumb) tags.push('crumbBonus');
    this.patch({
      state,
      score: round.score + gain,
      gain,
      tags,
      reward: cake ? 'cake' : golden ? 'golden' : firstTry ? 'first' : 'yum',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      firstTries: round.firstTries + (firstTry ? 1 : 0),
      crumbs: round.crumbs + (crumb ? 1 : 0),
      counters: { ...round.counters, rights: round.counters.rights + 1 },
      note: this.rightNote(state.task),
      help: null,
      more: null,
    });
    this.scores.shared();
    if (this.guide.add() >= GUIDED_SHARES) this.learning.set(false);
    this.sounds.play('share');
    this.sounds.play('munch');
    this.sounds.play('heart', streak, HEART_AFTER_SHARE);
    if (streak === GOLDEN_STREAK) {
      this.sounds.play('trumpet', 0, HEART_AFTER_SHARE + 0.3);
      this.showBanner('goldenBanner');
    }
    this.timer = setTimeout(() => this.next(), ADVANCE_DELAY);
    this.focus('.after .primary');
  }

  private rightNote(task: Task): Note {
    switch (task.kind) {
      case 'cut':
        return { key: 'rightCut', fractions: { f: frac(1, task.parts) } };
      case 'fair':
        return { key: task.fair ? 'rightFair' : 'rightUnfair' };
      case 'parts': {
        const whole = task.share.n === task.share.d;
        const key = task.op !== 'join' ? 'rightRest' : whole ? 'rightJoinWhole' : 'rightJoin';
        return { key, fractions: { f: task.share } };
      }
      case 'measure':
        return {
          key: MEASURE_KEYS[task.unit].right,
          values: { n: this.i.format(measureAnswer(task)) },
          fractions: { f: task.share },
        };
      case 'name':
        if (task.share.n === task.share.d)
          return { key: 'rightWhole', fractions: { f: task.share } };
        return {
          key: 'rightName',
          values: { name: this.heroName() },
          fractions: { f: task.share },
        };
      case 'pick':
        return { key: 'rightPick', fractions: { f: task.share } };
      case 'compare': {
        const side = bigger(task);
        if (side === 'same')
          return { key: 'rightSame', fractions: { f: task.left, g: task.right } };
        const [big, small] = side === 'left' ? [task.left, task.right] : [task.right, task.left];
        const units = big.n === 1 && small.n === 1;
        return { key: units ? 'rightFewer' : 'rightMore', fractions: { f: big, g: small } };
      }
      case 'deal':
        return {
          key: 'rightDeal',
          values: { total: task.total, n: fractionOfSet(task.share, task.total) ?? 0 },
          fractions: { f: task.share },
        };
    }
  }

  private slip(state: TaskState, help: Help | undefined) {
    const round = this.round();
    this.sounds.play('oops');
    // The first slip on a share brings a share like it back later in the round.
    const again = state.slips === 1 ? revisit(round.tasks, round.index, round.echoes) : null;
    this.patch({
      state,
      ...(again?.at != null ? { tasks: again.tasks, echoes: [...round.echoes, again.at] } : {}),
      streak: 0,
      counters: { ...round.counters, wrongs: round.counters.wrongs + 1 },
      help: help ?? null,
      note: null,
      more: null,
    });
  }

  protected next() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.state.phase !== 'done' || round.complete) return;
    if (round.index + 1 < ROUND_LENGTH) {
      const index = round.index + 1;
      this.patch({
        index,
        state: startTask(round.tasks[index]),
        reward: null,
        antsCame: false,
        dealtBefore: 0,
        note: null,
        help: null,
        more: null,
      });
      if (index === ROUND_LENGTH - 1) {
        this.showBanner('cakeBanner');
        this.sounds.play('cake');
      }
      this.beginShare();
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newFriend.set(result.friend);
    // The winner's fanfare by stars, then the new best and the new friend once it has played.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.friend) this.sounds.play('friend', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys -----------------------------------------------------------------------------------

  /** Keys: 1–4 pick an answer, plate or blanket; the rest is ordinary buttons. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    if (!/^[1-4]$/.test(event.key)) return;
    const choices = this.host.nativeElement.querySelectorAll<HTMLButtonElement>(
      '.choices .choice:not([disabled])',
    );
    const all = this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.choices .choice');
    const button = all[Number(event.key) - 1];
    if (button && [...choices].includes(button)) {
      event.preventDefault();
      button.click();
    }
  }

  // ---- The ants (the timer) -------------------------------------------------------------------

  private beginShare() {
    this.ants.start(antSeconds(this.pace(), this.task(), this.cake()));
    const kind = this.task().kind;
    this.focus(kind === 'cut' ? '.mark' : kind === 'deal' ? '.handful' : '.choices .choice');
  }

  // ---- Helpers --------------------------------------------------------------------------------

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

  /** Opens "how to share". The ants wait while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.ants.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.ants.release('coach');
    this.armIdle();
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.help')?.focus({ preventScroll: true }),
    );
  }

  private showBanner(key: PicnicMessageKey) {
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

  private fresh(): Round {
    const tasks = createRound(this.stage());
    return {
      tasks,
      index: 0,
      echoes: [],
      state: startTask(tasks[0]),
      score: 0,
      gain: 0,
      tags: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      firstTries: 0,
      crumbs: 0,
      antsCame: false,
      dealtBefore: 0,
      more: null,
      wobble: 0,
      complete: false,
      counters: NO_COUNTERS,
      help: null,
      note: null,
    };
  }
}

/** The words of each measure. */
const MEASURE_KEYS = {
  litre: { ask: 'askLitre', right: 'rightLitre', drawing: 'drawingLitre' },
  hour: { ask: 'askHour', right: 'rightHour', drawing: 'drawingHour' },
  metre: { ask: 'askMetre', right: 'rightMetre', drawing: 'drawingMetre' },
} as const;

/** The plates of a deal that are kept for later, the last ones. */
const laterPlates = ({ share, whole }: DealTask) =>
  whole || share.n === 1 ? 0 : share.d - share.n;
/** The plates with berries on them: all, or only the known ones until the whole is found. */
const filledPlates = ({ task, phase }: TaskState) =>
  task.kind === 'deal' ? (task.whole && phase !== 'done' ? task.share.n : task.share.d) : 0;

/** The pieces of a parts task: eaten ones gone, or each friend's in its own colour. */
function partsPieces({ op, share, first, second }: PartsTask) {
  const sizes = equalSizes(share.d);
  const mine = sizes.map((_, i) => i < first.n);
  if (!second) return { sizes, shaded: mine.map(() => false), second: [], gone: mine };
  if (op === 'take')
    return {
      sizes,
      shaded: sizes.map((_, i) => i < share.n),
      second: mine.map((there, i) => there && i >= share.n),
      gone: mine.map((there) => !there),
    };
  const theirs = sizes.map((_, i) => i >= first.n && i < first.n + second.n);
  return { sizes, shaded: mine, second: theirs, gone: [] };
}

const foodKey = (food: Food): PicnicMessageKey =>
  food === 'pie'
    ? 'foodPie'
    : food === 'bar'
      ? 'foodBar'
      : food === 'ribbon'
        ? 'foodRibbon'
        : 'foodCake';

/** The raw template for a key, with its placeholders still in. */
function picnicTranslationsFor(
  locale: Parameters<typeof picnicText>[0],
  hero: HeroWords,
  key: PicnicMessageKey,
) {
  return picnicText(locale, hero, key);
}
