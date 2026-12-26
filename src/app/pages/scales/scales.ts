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
  TimeTrack,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { ScalesItem } from './scales-art';
import { ScalesFacts, ScalesPans, ScalesSorter } from './scales-choices';
import { ScalesDemo, DemoKind } from './scales-demo';
import { DISHES, PanThing, ScalesFrame } from './scales-frame';
import { GUIDE_KEY, GUIDED_LINES, IDLE_GUIDE } from './scales-guide';
import {
  cookPoints,
  HEARTY_STREAK,
  isMastered,
  ItemId,
  Load,
  Side,
  MAX_PIECES,
  parseScalesPace,
  ROUND_LENGTH,
  roundStars,
  SCALES_PACES,
  ScalesPace,
  scalesPosition,
  scalesStage,
  scalesStages,
  soupSeconds,
  Task,
  TOTAL_STAGES,
  createRound,
  jugAnswer,
  orderAnswer,
} from './scales-levels';
import {
  addWeight,
  answerCompare,
  canPour,
  chooseThing,
  checkPour,
  emptyPot,
  eraseDigit,
  layWeight,
  LineState,
  lineTilt,
  Pick,
  pieces,
  pour,
  poured,
  removeWeight,
  startLine,
  submitEntry,
  togglePan,
  typed,
  typeDigit,
  usedFewest,
  weigh,
  weighedEnough,
} from './scales-line';
import { Dial, formatAmount, formatNumber, sum, unitSymbol, Unit } from './scales-math';
import { scalesText, ScalesMessageKey } from './scales-messages';
import { ScalesScene } from './scales-scene';
import { ScalesScores } from './scales-scores';
import { ScalesSounds } from './scales-sounds';
import { addSameSides, bringBack, feastAt, LineKind, startPlan } from './scales-round';
import { saved } from '../../core/saved';
import { SCALES_MUSIC } from './scales-music';

type RewardKind = 'cooked' | 'first' | 'hearty' | 'feast';

interface Counters {
  readonly cooks: number;
  readonly slips: number;
  readonly adds: number;
  readonly pours: number;
}

interface Round {
  readonly tasks: readonly Task[];
  /** Which lines are recipe lines and which came back after a slip; see `scales-round`. */
  readonly kinds: readonly LineKind[];
  /** Slips this round that read "=" as "the answer comes next". */
  readonly sameAs: number;
  /** The child had three stars here already, so the feast is the level's harder dish. */
  readonly master: boolean;
  readonly index: number;
  readonly line: LineState;
  readonly score: number;
  /** Points the last line paid, and its bonus tags, for the reward card. */
  readonly gain: number;
  readonly tags: readonly ScalesMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each cooked line went right first time, for the recipe card at the end. */
  readonly results: readonly boolean[];
  readonly fewest: number;
  /** The soup bubbled over on this line. */
  readonly bubbled: boolean;
  readonly complete: boolean;
  readonly counters: Counters;
}

const PACE_KEY = 'feenland.scales-pace.v1';
const ADVANCE_DELAY = 4200;
/** When a weight lands from Bramble's hand, and when cooked food lands in the pot, in seconds. */
const WEIGHT_LANDS = 0.32;
const FOOD_LANDS = 0.9;
/** The soup blubs every second once this few seconds are left on the timer. */
const BLUB_SECONDS = 8;
const BANNER_TIME = 2600;
/** The band speeds up for the soup timer's last seconds (at most its last third). */
const HURRY_MS = 5000;
/** The splash lands in the pot before the pans chime, in seconds. */
const CHIME_AFTER_SPLASH = 0.25;
/** The film each level shows, by level. */
const DEMO_KINDS: readonly DemoKind[] = [
  'compare',
  'balance',
  'balance',
  'dial',
  'balance',
  'dial',
  'balance',
  'missing',
  'missing',
  'pour',
  'pour',
  'balance',
  'balance',
  'balance',
  'missing',
  'order',
  'parts',
  'trade',
  'jug',
  'either',
];
/** Pumpkins and honey jars share a pan with up to twelve others, so they are drawn smaller. */
const TRADE_SIZE = 0.53;
const NO_COUNTERS: Counters = { cooks: 0, slips: 0, adds: 0, pours: 0 };

@Component({
  selector: 'app-scales',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    ScalesScene,
    ScalesDemo,
    ScalesItem,
    ScalesFacts,
    ScalesPans,
    ScalesSorter,
    PaceChooser,
    PlayBar,
    TimeTrack,
  ],
  providers: [GameMusic, ScalesSounds],
  templateUrl: './scales.html',
  styleUrls: ['./scales.css', './scales-play.css', './scales-play-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Scales {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(ScalesSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(ScalesScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  protected readonly dishColors = DISHES;
  protected readonly stage = computed(
    () => scalesStage(this.params()?.get('id')) ?? scalesStage('scales-1')!,
  );
  protected readonly levelId = computed(() => `scales-${this.stage().stage}`);
  protected readonly position = computed(() => scalesPosition(this.stage()));
  protected readonly levelLinks = scalesStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `scales-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = scalesStages[this.position()];
    return next ? ['/adventure', `scales-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = SCALES_PACES;
  protected readonly pace = saved(PACE_KEY, parseScalesPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly soup = countdown(() => {
    this.patch({ bubbled: true });
    this.sounds.play('bubble');
  });
  protected readonly secondsLeft = this.soup.secondsLeft;
  protected readonly soupTotal = this.soup.total;
  protected readonly banner = signal<ScalesMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly dishAdded = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few lines on a device always show what to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_LINES);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly line = computed(() => this.round().line);
  protected readonly task = computed(() => this.line().task);
  protected readonly feast = computed(() => this.round().index === feastAt(this.round()));
  /** One HUD slot per line: the recipe lines, any that came back, and the feast dish last. */
  protected readonly lineSlots = computed(() => {
    const round = this.round();
    return round.kinds.map((kind, index) => ({
      index,
      kind: index === feastAt(round) ? ('feast' as const) : kind,
    }));
  });
  /** Where this line came from, for the line count over the controls. */
  protected readonly lineKind = computed(() => this.round().kinds[this.round().index]);
  /** "Line 3 of 6": the recipe lines and any that came back, the feast aside. */
  protected readonly lineTotal = computed(() => feastAt(this.round()));
  protected readonly golden = computed(() => this.round().streak >= HEARTY_STREAK);
  protected readonly stars = computed(() => roundStars(this.firstTries()));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.firstTries(), ROUND_LENGTH),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  /** Recipe lines cooked right first time. Lines that came back are practice, not stars. */
  protected readonly firstTries = computed(() => {
    const round = this.round();
    return round.results.filter((first, index) => first && round.kinds[index] === 'line').length;
  });
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly soupShare = this.soup.share;

  /** The film on the level card and in the ? dialog: what this level's lines mostly ask. */
  protected readonly demoKind = computed<DemoKind>(() => DEMO_KINDS[this.stage().stage - 1]);
  protected readonly demoDeka = computed(() => {
    const stage = this.stage().stage;
    return stage < 13 || stage > 15 ? null : stage === 14 ? 'fill' : 'lay';
  });
  /** Which controls hop to say "tap one of these": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const line = this.line();
    if (line.done) return 'next';
    switch (line.task.kind) {
      case 'compare':
        return 'pick';
      case 'balance':
        return pieces(line) ? 'weigh' : 'weights';
      case 'order':
        return weighedEnough(line) ? 'pick' : 'weights';
      case 'pour':
        return 'jugs';
      default:
        return line.entry ? 'check' : 'pad';
    }
  });

  protected readonly unit = computed<Unit>(() => this.task().unit);
  protected readonly unitText = computed(() => unitSymbol(this.unit()));
  protected readonly claimTask = computed(() => {
    const task = this.task();
    return task.kind === 'compare' && task.ask === 'claim';
  });
  protected readonly maxPieces = MAX_PIECES;

  protected amount(value: number, unit: Unit = this.unit()) {
    // Honey jars have a name, not a number: every one of them is just one more.
    const trade = this.trade();
    if (trade && unit === 'thing') return this.t(trade.at(-1)!.as);
    return formatAmount(value, unit, this.i.locale(), (n) =>
      this.t(value === 1 ? 'blocksOne' : 'blocksMany', { n }),
    );
  }

  /** Without weights: what each big thing weighs in smaller ones. */
  protected readonly trade = computed(() => {
    const task = this.task();
    return task.kind === 'balance' ? (task.trade ?? null) : null;
  });
  protected readonly smallThing = computed(() => this.trade()?.at(-1)?.as ?? null);
  /** The things to sort by weight, or the weights that may lie on either pan. */
  protected readonly orderTask = computed(() => {
    const task = this.task();
    return task.kind === 'order' ? task : null;
  });
  protected readonly eitherTask = computed(() => {
    const task = this.task();
    return task.kind === 'balance' && task.either ? task : null;
  });
  /** On this line the weights are written as parts of a kilogram: ¼, ½ and 1 kg. */
  private readonly weightUnit = computed<Unit>(() => {
    const task = this.task();
    return task.kind === 'balance' && task.parts === 'weights' ? 'part' : task.unit;
  });
  private foodUnit(task: Task): Unit {
    return task.kind === 'balance' && task.parts === 'food' ? 'part' : task.unit;
  }
  protected readonly hasPieces = computed(() => pieces(this.line()) > 0);

  /** What the child adds to the pan, biggest first. */
  protected readonly sizes = computed(() => {
    const task = this.task();
    return task.kind === 'balance' ? task.sizes : [];
  });
  protected readonly jugs = computed(() => {
    const task = this.task();
    return task.kind === 'pour' ? task.jugs : [];
  });

  /** The recipe card over the board: what goes in and how much. */
  protected readonly recipe = computed(() => {
    const task = this.task();
    switch (task.kind) {
      case 'balance':
        return task.equation || task.trade
          ? null
          : { item: task.item, amount: this.amount(task.need, this.foodUnit(task)) };
      case 'dial':
        return { item: task.item, amount: '?' };
      case 'pour':
        return { item: task.item, amount: this.amount(task.target) };
      default:
        return null;
    }
  });

  /** "7 + □ = 4 + 5", with the gap filled once the line is cooked. */
  protected readonly equation = computed(() => {
    const task = this.task();
    const line = this.line();
    if (task.kind !== 'missing' && !(task.kind === 'balance' && task.equation)) return null;
    // Dekagrams keep their unit, since 1 kg can stand on the other side: 72 dag + □ = 1 kg.
    const written = (amount: number) =>
      task.unit === 'dag' ? this.amount(amount) : formatNumber(amount, this.i.locale());
    const gap = line.done ? written(task.kind === 'missing' ? task.answer : task.need) : '□';
    const side = (loads: readonly Load[], mine: boolean) => {
      const sacks = loads.filter((load) => load.kind === 'sack');
      const parts = loads
        .filter((load) => load.kind !== 'sack')
        .map((load) => (load.kind === 'mystery' ? gap : written(load.amount)));
      // Twice the recipe is written as a sum: the book doubles such numbers a chapter later.
      if (task.unit === 'dag') parts.unshift(...sacks.map((sack) => written(sack.amount)));
      else if (sacks.length) parts.unshift(`${sacks.length} × ${written(sacks[0].amount)}`);
      if (mine) parts.push(gap);
      return parts.join(' + ');
    };
    const balance = task.kind === 'balance';
    return `${side(task.left, balance && task.side === 'left')} = ${side(task.right, balance && task.side === 'right')}`;
  });

  /** Once an equation is cooked, what each side weighs: "9 kg = 9 kg", so = reads as "the same". */
  protected readonly equationTotals = computed(() => {
    const task = this.task();
    if (!this.line().done || !this.equation()) return null;
    if (task.kind !== 'missing' && task.kind !== 'balance') return null;
    const loads = (side: Side) => (side === 'left' ? task.left : task.right);
    const box = task.kind === 'missing' ? task.answer : 0;
    const weight = (side: Side) =>
      sum(loads(side).map((load) => (load.kind === 'mystery' ? box : load.amount))) +
      (task.kind === 'balance' && task.side === side ? task.need : 0);
    const left = weight('left');
    return left === weight('right') ? this.amount(left) : null;
  });

  protected readonly question = computed(() => {
    const task = this.task();
    switch (task.kind) {
      case 'compare':
        return task.ask === 'claim'
          ? this.claim(
              task.claim === 'left' ? task.left.item : task.right.item,
              task.claim === 'left' ? task.right.item : task.left.item,
            )
          : this.t(task.ask === 'heavier' ? 'askHeavier' : 'askLighter');
      case 'balance':
        return this.t(
          task.equation
            ? 'askEquation'
            : task.trade
              ? 'askTrade'
              : task.either
                ? 'askEither'
                : 'askBalance',
        );
      case 'order':
        return this.t(task.ask === 'heaviest' ? 'askHeaviest' : 'askLightest');
      case 'jug':
        return this.t(task.target === null ? 'askJug' : 'askJugMore');
      case 'missing':
        return this.t('askMissing');
      case 'dial':
        return this.t('askDial');
      case 'pour':
        return this.t('askPour');
    }
  });

  private claim(a: ItemId, b: ItemId) {
    const sentence = this.t('claim', { a: this.the(a), b: this.the(b) });
    return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }
  private the(item: ItemId) {
    return this.t(`the${item.charAt(0).toUpperCase()}${item.slice(1)}` as ScalesMessageKey);
  }

  protected readonly compareItems = computed(() => {
    const task = this.task();
    return task.kind === 'compare' ? [task.left.item, task.right.item] : [];
  });

  protected readonly frame = computed<ScalesFrame>(() => {
    const round = this.round();
    const line = round.line;
    const task = line.task;
    const timer = this.timed() && this.soupTotal() ? this.soupShare() : null;
    const cooked = round.index + (line.done ? 1 : 0);
    return {
      line: round.index,
      mode:
        task.kind === 'dial' || task.kind === 'pour' || task.kind === 'jug' ? task.kind : 'balance',
      left: this.pan('left'),
      right: this.pan('right'),
      tilt: lineTilt(line),
      held: line.held,
      dial:
        task.kind === 'dial'
          ? {
              dial: task.dial,
              value: task.amount,
              labels: this.dialLabels(task.dial),
              unit: unitSymbol(task.unit),
              item: task.item,
            }
          : null,
      pot:
        task.kind === 'pour'
          ? {
              capacity: task.capacity,
              target: task.target,
              filled: poured(line),
              line: this.amount(task.target),
              item: task.item,
              jugs: task.jugs.map((jug) => ({ amount: jug, label: this.amount(jug) })),
              marks: null,
              lastJug: line.placed.at(-1) ?? 0,
            }
          : task.kind === 'jug'
            ? {
                capacity: task.dial.max,
                target: task.target,
                // Once the line is cooked the jug is filled up to it.
                filled: line.done ? (task.target ?? task.amount) : task.amount,
                line: '',
                item: task.item,
                jugs: [],
                marks: {
                  dial: task.dial,
                  labels: this.dialLabels(task.dial),
                  unit: unitSymbol(task.unit),
                },
                lastJug: 0,
              }
            : null,
      soup: cooked / round.tasks.length,
      soupColor: DISHES[this.stage().stage - 1].color,
      timer: line.done ? null : timer,
      bubbling: round.bubbled && !line.done,
      golden: this.golden(),
      feast: this.feast(),
      dishes: this.scores.table(),
      dish: this.taskItem(task),
      // One bowl per recipe line on the table; lines that came back top up the pot only.
      bowls: round.tasks
        .slice(0, cooked)
        .filter((_, index) => round.kinds[index] === 'line')
        .map((cookedTask) => this.taskItem(cookedTask)),
      finished: round.complete,
      mood: line.done ? 'happy' : line.verdict ? 'oops' : 'wait',
      ...round.counters,
    };
  });
  protected readonly loadWorld = earlyWorld<ScalesFrame>(() =>
    import('./scales-world').then((m) => m.ScalesWorld),
  );

  private dialLabels(dial: Dial) {
    return Array.from({ length: dial.max / dial.label + 1 }, (_, index) =>
      formatNumber(index * dial.label, this.i.locale()),
    );
  }

  /** What lies on one pan, worded for the world and the flat picture. */
  private pan(side: 'left' | 'right'): PanThing[] {
    const line = this.line();
    const task = line.task;
    if (task.kind === 'dial' || task.kind === 'pour' || task.kind === 'jug') return [];
    if (task.kind === 'order') {
      const at = line.pans[side === 'left' ? 0 : 1];
      return at === null
        ? []
        : [{ kind: 'item', item: task.things[at].item, size: 1, label: '', added: true }];
    }
    const loads: readonly Load[] = side === 'left' ? [task.left].flat() : [task.right].flat();
    const biggest = Math.max(
      1,
      ...(task.kind === 'balance' ? task.sizes : []),
      ...loads.map((load) => (load.kind === 'item' ? 0 : load.amount)),
      // A wild guess for a box stays as big as the biggest weight, not a tower.
      line.guess ?? 0,
    );
    const weight = (amount: number, added: boolean): PanThing => ({
      kind: 'weight',
      item: null,
      size: Math.sqrt(amount / biggest),
      label: this.amount(amount, this.weightUnit()),
      added,
    });
    const small = (item: ItemId, added: boolean): PanThing => ({
      kind: 'item',
      item,
      size: TRADE_SIZE,
      label: '',
      added,
    });
    const things = loads.map((load): PanThing => {
      switch (load.kind) {
        case 'item': {
          if (task.kind === 'balance' && task.trade) return small(load.item, false);
          const labelled =
            (task.kind === 'compare' && task.labelled) ||
            (task.kind === 'balance' && !task.equation);
          return {
            kind: 'item',
            item: load.item,
            size: 1,
            label: labelled ? this.amount(load.amount, this.foodUnit(task)) : '',
            added: false,
          };
        }
        case 'weight':
          return weight(load.amount, false);
        case 'mystery':
          return line.guess !== null
            ? weight(line.guess, true)
            : { kind: 'mystery', item: null, size: 1, label: '?', added: false };
        case 'sack':
          return {
            kind: 'sack',
            item: null,
            size: 1,
            label: this.amount(load.amount, task.unit),
            added: false,
          };
      }
    });
    if (task.kind === 'balance') {
      const added = task.side === side ? line.placed : line.across;
      things.push(
        ...added.map((amount) =>
          task.trade ? small(task.trade.at(-1)!.as, true) : weight(amount, true),
        ),
      );
    }
    return things;
  }

  /** What a screen reader hears about the scale or the pot. */
  protected readonly sceneText = computed(() => {
    const frame = this.frame();
    const line = this.line();
    const task = line.task;
    if (task.kind === 'dial') {
      const dial = task.dial;
      const from = Math.floor(task.amount / dial.label) * dial.label;
      return this.t('dialSr', {
        max: this.amount(dial.max, task.unit),
        label: this.amount(dial.label, task.unit),
        n: (task.amount - from) / dial.step,
        from: this.amount(from, task.unit),
      });
    }
    if (task.kind === 'jug') {
      const { max, label, step } = task.dial;
      const from = Math.floor(task.amount / label) * label;
      const read = this.t('jugSr', {
        max: this.amount(max, task.unit),
        label: this.amount(label, task.unit),
        n: (task.amount - from) / step,
        from: this.amount(from, task.unit),
      });
      if (task.target === null) return read;
      return `${read} ${this.t('jugLineSr', { n: (task.target - task.amount) / step })}`;
    }
    if (task.kind === 'pour') {
      const filled = poured(line);
      return this.t(
        !filled
          ? 'potEmpty'
          : filled === task.target
            ? 'potOn'
            : filled > task.target
              ? 'potOver'
              : 'potBelow',
      );
    }
    const list = (things: readonly PanThing[]) =>
      things.length
        ? things
            .map((thing) =>
              thing.kind === 'item'
                ? `${this.t(thing.item!)}${thing.label ? ` ${thing.label}` : ''}`
                : thing.kind === 'mystery'
                  ? this.t('box')
                  : thing.kind === 'sack'
                    ? this.t('sack', { w: thing.label })
                    : thing.label,
            )
            .join(', ')
        : this.t('panNothing');
    const state = frame.held
      ? 'scaleHeld'
      : frame.tilt > 0
        ? 'scaleLeft'
        : frame.tilt < 0
          ? 'scaleRight'
          : 'scaleLevel';
    return `${this.t('panSr', { left: list(frame.left), right: list(frame.right) })} ${this.t(state)}`;
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.line.done || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, ScalesMessageKey> = {
      cooked: 'rewardCooked',
      first: 'rewardFirst',
      hearty: 'rewardHearty',
      feast: 'rewardFeast',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /** The finished recipe card: one line per task, ticked, with a star for a first try. */
  protected readonly recipeLines = computed(() =>
    this.round().tasks.map((task, index) => ({
      item: this.taskItem(task),
      text: this.taskText(task),
      first: this.round().results[index] ?? false,
      again: this.round().kinds[index] !== 'line',
    })),
  );

  private taskItem(task: Task): ItemId {
    switch (task.kind) {
      case 'compare':
        return task.left.amount > task.right.amount ? task.left.item : task.right.item;
      case 'missing':
        return 'salt';
      case 'order':
        return task.things[orderAnswer(task)].item;
      default:
        return task.item;
    }
  }

  private taskText(task: Task): string {
    switch (task.kind) {
      case 'compare':
        return this.t(this.taskItem(task));
      case 'order':
        return this.t(this.taskItem(task));
      case 'jug':
        return `${this.t(task.item)} · ${this.amount(jugAnswer(task), task.unit)}`;
      case 'balance':
        if (task.trade)
          return `${this.t(task.item)} = ${task.need} × ${this.t(task.trade.at(-1)!.as)}`;
        if (task.parts)
          return `${this.t(task.item)} · ${this.amount(task.need, this.foodUnit(task))}`;
        return task.equation
          ? `${this.t('salt')} · ${this.amount(task.need)}`
          : `${this.t(task.item)} · ${this.amount(task.need)}`;
      case 'missing':
        return `${this.t('salt')} · ${this.amount(task.answer)}`;
      case 'dial':
        return `${this.t(task.item)} · ${this.amount(task.amount)}`;
      case 'pour':
        return `${this.t(task.item)} · ${this.amount(task.target)}`;
    }
  }

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for a
   * hearty streak or the feast. Null once the round is done, when the fanfare has the stage.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.golden() || this.feast() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly scene = viewChild<ThreeStage<ScalesFrame>>('scene');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The soup's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.soup, {
      hurry: (total) => Math.min(HURRY_MS / 1000, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(SCALES_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The soup blubs louder and faster as it nears the boil.
    effect(() => {
      const seconds = this.secondsLeft();
      if (seconds <= 0 || seconds > BLUB_SECONDS) return;
      untracked(() => {
        this.sounds.play('blub');
        if (seconds <= 4) this.sounds.play('blub', 0, 0.45);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.bannerTimer);
      clearTimeout(this.idleTimer);
    });
  }

  protected t(key: ScalesMessageKey, values: Record<string, string | number> = {}) {
    return scalesText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `scales${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as ScalesMessageKey;
  }
  protected dishKey(index: number) {
    return `dish${index + 1}` as ScalesMessageKey;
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

  protected paceSeconds(pace: ScalesPace) {
    return soupSeconds(pace, 'balance');
  }

  protected selectPace(pace: ScalesPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.soup.clear();
  }

  protected play() {
    this.chain.reset();
    clearTimeout(this.timer);
    this.soup.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.dishAdded.set(false);
    this.started.set(true);
    this.music.play(SCALES_MUSIC, 1);
    this.sounds.play('start');
    this.beginLine();
    this.armIdle();
  }

  // ---- Weights ------------------------------------------------------------------------------

  protected add(size: number) {
    const round = this.round();
    const line = addWeight(round.line, size);
    if (line === round.line) return;
    const biggest = Math.max(...this.sizes());
    // Bramble's hand sets the weight down a moment later; the clink comes when it lands.
    this.sounds.play('clunk', size / biggest, this.scene()?.ready() ? WEIGHT_LANDS : 0);
    this.patch({ line, counters: { ...round.counters, adds: round.counters.adds + 1 } });
  }

  protected remove(index: number) {
    const line = removeWeight(this.line(), index);
    if (line === this.line()) return;
    this.sounds.play('lift');
    this.patch({ line });
    this.focus('.weight-button');
  }

  /** Lays one of the few weights on a pan, moves it over or takes it off. */
  protected lay(size: number, side: Side) {
    const round = this.round();
    const line = layWeight(round.line, size, side);
    if (line === round.line) return;
    this.weightMoved(line, pieces(line) >= pieces(round.line), size / this.sizes()[0]);
  }

  /** Puts one of the things to sort on a pan, or takes it off. */
  protected putOnPan(index: number) {
    const round = this.round();
    const line = togglePan(round.line, index);
    if (line === round.line) return;
    this.weightMoved(line, line.pans.includes(index), 0.6);
    // The beam swings as soon as both pans are full.
    if (line.weighings.length > round.line.weighings.length) this.sounds.play('creak');
  }

  private weightMoved(line: LineState, landed: boolean, size: number) {
    const { counters } = this.round();
    if (landed) this.sounds.play('clunk', size, this.scene()?.ready() ? WEIGHT_LANDS : 0);
    else this.sounds.play('lift');
    this.patch({ line, counters: { ...counters, adds: counters.adds + (landed ? 1 : 0) } });
  }

  protected choose(index: number) {
    const line = chooseThing(this.line(), index);
    if (line === this.line()) return;
    this.settle(line);
  }

  protected weighIt() {
    const line = weigh(this.line());
    if (line === this.line()) return;
    this.settle(line);
  }

  // ---- Jugs ---------------------------------------------------------------------------------

  protected pourJug(jug: number) {
    const round = this.round();
    const line = pour(round.line, jug);
    if (line === round.line) return;
    this.sounds.play('pour');
    this.patch({ line, counters: { ...round.counters, pours: round.counters.pours + 1 } });
  }

  protected canPourJug(jug: number) {
    return canPour(this.line(), jug);
  }

  protected empty() {
    const line = emptyPot(this.line());
    if (line === this.line()) return;
    this.sounds.play('splash');
    this.patch({ line });
  }

  protected donePouring() {
    const line = checkPour(this.line());
    if (line === this.line()) return;
    this.settle(line);
  }

  // ---- Typing -------------------------------------------------------------------------------

  protected type(digit: number) {
    const line = typeDigit(this.line(), digit);
    if (line !== this.line()) this.patch({ line });
  }

  protected erase() {
    const line = eraseDigit(this.line());
    if (line !== this.line()) this.patch({ line });
  }

  protected submit() {
    const line = submitEntry(this.line());
    if (line === this.line()) return;
    this.settle(line);
  }

  // ---- Heavier or lighter -------------------------------------------------------------------

  protected pick(choice: Pick) {
    const line = answerCompare(this.line(), choice);
    if (line === this.line()) return;
    this.settle(line);
  }

  // ---- Cooking ------------------------------------------------------------------------------

  /** After a check: cook a finished line, or let the beam (or pot) show what is off. */
  private settle(line: LineState) {
    if (line.done) {
      this.cook(line);
      return;
    }
    const round = this.round();
    this.sounds.play(
      line.verdict === 'leftDown' || line.verdict === 'rightDown' ? 'creak' : 'oops',
    );
    const sameAs = round.sameAs + (line.mistake === 'sameAs' ? 1 : 0);
    // A second "=" slip this round: one more line with weights on both sides comes next.
    const plan = sameAs === 2 && round.sameAs < 2 ? addSameSides(round, round.index) : round;
    this.patch({
      line,
      streak: 0,
      sameAs,
      tasks: plan.tasks,
      kinds: plan.kinds,
      counters: { ...round.counters, slips: round.counters.slips + 1 },
    });
    this.focusAfterSlip(line);
  }

  private cook(line: LineState) {
    this.soup.stop();
    const round = this.round();
    const firstTry = line.slips === 0;
    const fewest = usedFewest(line);
    const inTime = this.timed() && this.soupTotal() > 0 && !round.bubbled;
    const hearty = round.streak >= HEARTY_STREAK && firstTry;
    const feast = this.feast();
    const gain = cookPoints({ firstTry, fewest, inTime, hearty, feast }) + this.chain.add(inTime);
    const streak = firstTry ? round.streak + 1 : 0;
    // A line that went wrong, or bubbled over, comes back later with new numbers.
    const plan = !firstTry || round.bubbled ? bringBack(round, this.stage(), round.index) : round;
    const comesBack = plan.tasks.length > round.tasks.length;
    const tags: ScalesMessageKey[] = [];
    if (firstTry && (hearty || feast)) tags.push('firstTryTag');
    if (fewest) {
      tags.push(
        line.task.kind === 'pour'
          ? 'fewestPour'
          : line.task.kind === 'order'
            ? 'fewestWeighings'
            : 'fewestBonus',
      );
    }
    if (inTime) tags.push('inTimeBonus');
    if (comesBack) tags.push('againTag');
    this.patch({
      line,
      tasks: plan.tasks,
      kinds: plan.kinds,
      score: round.score + gain,
      gain,
      tags,
      reward: feast ? 'feast' : hearty ? 'hearty' : firstTry ? 'first' : 'cooked',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      fewest: round.fewest + (fewest ? 1 : 0),
      counters: { ...round.counters, cooks: round.counters.cooks + 1 },
    });
    if (this.guide.add() >= GUIDED_LINES) this.learning.set(false);
    if (this.frame().mode === 'balance') this.sounds.play('thud');
    this.sounds.play('level', streak);
    // The food flies into the pot, splashes, and Bramble sniffs it.
    this.sounds.play('splash', 0, FOOD_LANDS);
    this.sounds.play('mmm', streak, FOOD_LANDS + 0.2);
    if (streak === HEARTY_STREAK) {
      this.sounds.play('trumpet', 0, CHIME_AFTER_SPLASH + 0.3);
      this.showBanner('heartyBanner');
    }
    this.timer = setTimeout(() => this.next(), ADVANCE_DELAY);
    this.focus('.after-cook .primary');
  }

  protected next() {
    clearTimeout(this.timer);
    const round = this.round();
    if (!round.line.done || round.complete) return;
    if (round.index + 1 < round.tasks.length) {
      const index = round.index + 1;
      this.patch({
        index,
        line: startLine(round.tasks[index]),
        bubbled: false,
        reward: null,
      });
      if (index === feastAt(round)) {
        this.showBanner(round.master ? 'masterBanner' : 'feastBanner');
        this.sounds.play('feast');
      }
      this.beginLine();
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.dishAdded.set(result.dish);
    // The winner's fanfare by stars, then the new best and the new dish once it has played.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.dish) this.sounds.play('dish', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Keys: digits and Backspace type, Enter checks; A and B pick the left or right thing. */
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
    if (!typed(this.task())) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      this.type(Number(event.key));
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.erase();
    } else if (event.key === 'Enter' && !target?.closest('button, a')) {
      event.preventDefault();
      this.submit();
    }
  }

  // ---- Status and help text -----------------------------------------------------------------

  protected statusText() {
    const line = this.line();
    if (line.done) return this.t(line.slips === 0 ? 'statusCookedFirst' : 'statusCooked');
    if (this.round().bubbled && !line.verdict) return this.t('bubbled');
    if (line.task.kind === 'order' && !line.verdict && !line.pans.includes(null))
      return this.t(weighedEnough(line) ? 'statusKnow' : 'statusSwap');
    if (line.task.kind === 'balance' && line.held && pieces(line)) return this.t('statusHeld');
    if (line.task.kind === 'pour' && line.placed.length && !line.verdict)
      return this.t('statusPoured');
    if (line.entry) return this.t('statusTyped');
    return this.question();
  }

  protected helpText() {
    const line = this.line();
    const task = line.task;
    switch (line.mistake) {
      case 'sameAs': {
        if (task.kind !== 'missing') return this.t('helpSameAsPan');
        const boxes = [...task.left, ...task.right].filter((load) => load.kind === 'mystery');
        return this.t(boxes.length > 1 ? 'helpSameAsBoxes' : 'helpSameAs');
      }
      case 'eachMark':
        return this.t('helpEachMark');
      case 'nearMark':
        return this.t(task.kind === 'jug' ? 'helpNearJug' : 'helpNearMark');
      case 'wholeJug':
        return this.t('helpWholeJug');
    }
    switch (line.verdict) {
      case 'leftDown':
      case 'rightDown': {
        const side = this.t(line.verdict === 'leftDown' ? 'helpLeftDown' : 'helpRightDown');
        if (task.kind === 'balance' && (task.trade || task.either))
          return `${side} ${this.t(task.trade ? 'helpTrade' : 'helpEither')}`;
        if (task.kind === 'missing' && line.guess !== null)
          return `${this.t('helpGuess', { w: this.amount(line.guess) })} ${side}`;
        return side;
      }
      case 'misread':
        return this.t('helpMisread');
      case 'over':
        return this.t('helpOver');
      case 'under':
        return this.t('helpUnder');
      case 'wrongPick':
        if (task.kind === 'order')
          return this.t(task.ask === 'heaviest' ? 'helpHeaviest' : 'helpLightest');
        if (task.kind !== 'compare') return '';
        if (task.labelled) return this.t('helpLabelled');
        return this.t(
          task.ask === 'heavier'
            ? 'helpHeavier'
            : task.ask === 'lighter'
              ? 'helpLighter'
              : 'helpClaim',
        );
      default:
        return '';
    }
  }

  protected weightLabel(amount: number) {
    return this.amount(amount, this.weightUnit());
  }
  /** On the pan's list six kinds of dekagram weights only fit without their unit. */
  protected chipLabel(amount: number) {
    return this.unit() === 'dag' ? formatNumber(amount, this.i.locale()) : this.weightLabel(amount);
  }

  protected placedTotal() {
    return sum(this.line().placed);
  }

  // ---- Soup timer ---------------------------------------------------------------------------

  private beginLine() {
    this.soup.start(soupSeconds(this.pace(), this.task().kind));
    const kind = this.task().kind;
    this.focus(
      kind === 'balance'
        ? this.eitherTask()
          ? '.lay'
          : '.weight-button'
        : kind === 'order'
          ? '.put'
          : kind === 'pour'
            ? '.jug-button'
            : kind === 'compare'
              ? '.pick'
              : '.pad-key',
    );
  }

  // ---- Helpers ------------------------------------------------------------------------------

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

  /** Opens "how to cook". The soup timer holds while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.soup.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.soup.release('coach');
    this.armIdle();
    this.focus('.help');
  }

  private showBanner(key: ScalesMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private focusAfterSlip(line: LineState) {
    if (typed(line.task)) this.focus('.pad-key');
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
    // Three stars here before: the feast is the level's harder dish, where it has one.
    const master =
      !!stage.master && untracked(() => this.p.progress().stars?.[`scales-${stage.stage}`]) === 3;
    const tasks = createRound(stage, Math.random, master);
    return {
      ...startPlan(tasks),
      sameAs: 0,
      master,
      index: 0,
      line: startLine(tasks[0]),
      score: 0,
      gain: 0,
      tags: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      results: [],
      fewest: 0,
      bubbled: false,
      complete: false,
      counters: NO_COUNTERS,
    };
  }
}
