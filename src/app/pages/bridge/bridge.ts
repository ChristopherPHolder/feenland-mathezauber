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
import { saved } from '../../core/saved';
import { ANIMAL_NAMES } from '../../shared/animals/animal-names';
import { AnimalFace } from '../../shared/animals/animal-face';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { BridgeBody } from './bridge-body';
import { BridgeCut } from './bridge-cut';
import { BridgeDemo } from './bridge-demo';
import {
  BridgeFrame,
  CROSS_SECONDS,
  GNAW_SECONDS,
  LANDS_SECONDS,
  LANTERN_COLORS,
  FALL_SECONDS,
  SCROLL_SECONDS,
  SHOW_MISS_SECONDS,
} from './bridge-frame';
import { BRIDGE_FRIENDS, bridgeFriend } from './bridge-friends';
import { GUIDE_KEY, GUIDED_GAPS, IDLE_GUIDE } from './bridge-guide';
import { overlayFor, rulerHeight, signHeight } from './bridge-layout';
import {
  amountsFor,
  amountText,
  BRIDGE_PACES,
  bridgePosition,
  bridgeStage,
  bridgeStages,
  BodyPart,
  BridgePace,
  cloudSeconds,
  createRound,
  GOLDEN_STREAK,
  isMastered,
  judge,
  LengthUnit,
  LogChoice,
  logRulerOf,
  mendPoints,
  parseBridgePace,
  roundStars,
  Rule,
  Ruler,
  RULERS,
  Slip,
  slipOf,
  startCut,
  Task,
  TOTAL_STAGES,
  Verdict,
  wholeGap,
  withComeback,
} from './bridge-levels';
import { bridgeText, BridgeMessageKey } from './bridge-messages';
import { BridgeRuler, RULER_CAP } from './bridge-ruler';
import { BridgeScene } from './bridge-scene';
import { BridgeScores } from './bridge-scores';
import { BridgeSounds } from './bridge-sounds';
import { BRIDGE_MUSIC } from './bridge-music';

type RewardKind = 'fit' | 'first' | 'golden' | 'finale';

interface Counters {
  readonly cuts: number;
  readonly fits: number;
  readonly misses: number;
}

interface Round {
  /** The round's gaps; a second chance joins them before the last one when a gap is missed. */
  readonly tasks: readonly Task[];
  /** For each gap: null, or the place of the gap this one is the second chance for. */
  readonly comebackOf: readonly (number | null)[];
  readonly index: number;
  /** Where the cut mark is on this gap's log, in steps. */
  readonly cut: number;
  /** The child moved the mark since the last log came, so Chomp may hop. */
  readonly moved: boolean;
  /** Logs already tried on this gap, where the child picks one. */
  readonly struck: readonly number[];
  /** Logs picked so far where two of them go into the gap together. */
  readonly picked: readonly number[];
  /** Pieces that did not fit this gap. */
  readonly slips: number;
  /** The piece on its way, or lying where it landed. */
  readonly attempt: { readonly piece: number; readonly verdict: Verdict } | null;
  /** From the tap on Chomp until the piece has landed and a miss has dropped away. */
  readonly busy: boolean;
  readonly mended: boolean;
  /** How the last piece missed, for the hint. Cleared by the next cut. */
  readonly miss: 'short' | 'long' | null;
  readonly slip: Slip;
  /** The rain cloud got here before this gap was mended. */
  readonly raining: boolean;
  readonly score: number;
  /** Points the last gap paid, and its bonus tags, for the reward card. */
  readonly gain: number;
  readonly tags: readonly BridgeMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each mended gap was cut right first time. */
  readonly results: readonly boolean[];
  readonly complete: boolean;
  readonly counters: Counters;
}

const PACE_KEY = 'feenland.bridge-pace.v1';
/** How long the reward stays up after the hedgehogs have crossed, in ms. */
const ADVANCE_PAUSE = 1600;
const BANNER_TIME = 2600;
/** The band speeds up for the cloud's last seconds (at most its last third). */
const HURRY_SECONDS = 5;
/** What the child uses first on a fresh log. */
const FIRST_CONTROL = 'app-bridge-cut input, .chomp, .pick-log';
/** The sign stays this far inside the scene's edges, in pixels. */
const SIGN_MARGIN = 62;
const NO_COUNTERS: Counters = { cuts: 0, fits: 0, misses: 0 };

/** The rules with one hint of their own, whatever the slip was. */
const OWN_HELP = {
  half: 'helpHalf',
  broken: 'helpBroken',
  middle: 'helpMiddle',
  equal: 'helpEqual',
  fish: 'helpFish',
  pair: 'helpPair',
} as const satisfies Partial<Record<Rule, BridgeMessageKey>>;

/** The units a ruler's lengths are read out in, biggest first. */
function rulerUnits(ruler: Ruler): readonly LengthUnit[] {
  return ruler.step === 1 ? ['cm', 'mm'] : ruler.step >= 100 ? ['m', 'cm'] : ['cm'];
}

@Component({
  selector: 'app-bridge',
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
    BridgeScene,
    BridgeDemo,
    BridgeRuler,
    BridgeCut,
    BridgeBody,
    AnimalFace,
    PaceChooser,
    PlayBar,
    TimeTrack,
  ],
  providers: [GameMusic, BridgeSounds],
  templateUrl: './bridge.html',
  styleUrls: ['./bridge.css', './bridge-play.css', './bridge-play-motion.css', './bridge-logs.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Bridge {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(BridgeSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(BridgeScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly lanternColors = LANTERN_COLORS;
  protected readonly stage = computed(
    () => bridgeStage(this.params()?.get('id')) ?? bridgeStage('bridge-1')!,
  );
  protected readonly levelId = computed(() => `bridge-${this.stage().stage}`);
  protected readonly position = computed(() => bridgePosition(this.stage()));
  protected readonly levelLinks = bridgeStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `bridge-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = bridgeStages[this.position()];
    return next ? ['/adventure', `bridge-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = BRIDGE_PACES;
  protected readonly pace = saved(PACE_KEY, parseBridgePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly cloud = countdown(() => {
    this.patch({ raining: true });
    this.sounds.play('rain');
  });
  protected readonly secondsLeft = this.cloud.secondsLeft;
  protected readonly cloudTotal = this.cloud.total;
  protected readonly cloudShare = this.cloud.share;
  protected readonly banner = signal<BridgeMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly lanternAdded = signal(false);
  /** The bridge is rolling on to the next gap: its ruler and sign wait until it stands. */
  protected readonly scrolling = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few gaps on a device always show what to use next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_GAPS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().index]);
  protected readonly ruler = computed(() => RULERS[this.task().ruler]);
  /** The ruler under the log: a broken one starts at this number, not at 0. */
  protected readonly logMarks = computed(() => {
    const first = this.task().logFrom ?? 0;
    return { ruler: logRulerOf(this.task()), first, last: first + this.ruler().span };
  });
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  protected readonly golden = computed(() => this.round().streak >= GOLDEN_STREAK);
  /** This gap is a second chance at a kind of gap that took two cuts or more. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  /** Gaps cut right first time; a second chance won stands in for the gap it came back for. */
  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  protected readonly stars = computed(() => roundStars(this.firstTries()));
  /** For the play history: the round's own gaps; a gap that came back does not count again. */
  private readonly counts = computed(() => {
    const { results, comebackOf } = this.round();
    const own = results.filter((_, index) => comebackOf[index] === null);
    return roundCounts(own.filter(Boolean).length, own.length);
  });
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...this.counts(),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  /** One HUD slot per gap; second chances join before the last, the long gap at the lodge. */
  protected readonly gapSlots = computed(() => {
    const { tasks, comebackOf } = this.round();
    return tasks.map((_, index) => {
      const of = comebackOf[index];
      const finale = index === tasks.length - 1;
      // A second chance keeps its own element when another joins, so only the new one pops in.
      return {
        index,
        finale,
        comeback: of !== null,
        key: finale ? 'lodge' : of !== null ? `back${of}` : `gap${index}`,
      };
    });
  });

  /** Chomp is open: a log lies ready and the mark is not at its very start. */
  protected readonly canChomp = computed(() => {
    const round = this.round();
    return !round.busy && !round.mended && round.cut > 0 && !this.logs();
  });
  /** The logs to pick from, where there is nothing to cut. */
  protected readonly logs = computed(() => {
    const { logs } = this.task();
    if (!logs) return null;
    const { struck, picked } = this.round();
    return logs.map((log) => ({
      log,
      text: amountText(log.parts),
      struck: struck.includes(log.steps),
      picked: picked.includes(log.steps),
    }));
  });
  /** Two logs go into this gap, one after the other. */
  protected readonly pairs = computed(() => !!this.task().pick);
  protected readonly locked = computed(() => this.round().busy || this.round().mended);

  /** Which control hops to say "use me next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const round = this.round();
    if (round.mended) return 'next';
    if (round.busy) return null;
    if (this.logs()) return 'logs';
    return round.moved ? 'chomp' : 'cut';
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private readonly scene = viewChild<ThreeStage<BridgeFrame>>('scene');
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  private readonly size = signal({ width: 0, height: 0 });
  protected readonly overlay = computed(() => {
    const task = this.task();
    return overlayFor(
      {
        span: this.ruler().span,
        gapAt: task.gapAt,
        placed: task.placed,
        length: task.length,
        after: task.after,
      },
      this.size().width,
      this.size().height,
      this.timed(),
    );
  });
  protected readonly rulerPx = computed(() => rulerHeight(this.size().width || 800));
  protected readonly signPx = computed(() => signHeight(this.size().width || 800));
  /** The gap's own ruler, sign and label wait while the gap is mended or the bridge rolls on. */
  protected readonly tellAway = computed(() => this.round().mended || this.scrolling());

  /** The ruler under the log: always there. */
  protected readonly logRuler = computed(() => {
    const overlay = this.overlay();
    const round = this.round();
    const task = this.task();
    const unitRule = task.rule === 'dm' || task.rule === 'm' || task.rule === 'mm';
    return {
      left: overlay.log.zero - RULER_CAP,
      top: overlay.log.top,
      step: overlay.log.step,
      // After a slip with units, the decimetre or metre flags pulse.
      flags: !!round.miss && !!this.ruler().band && (round.slip === 'unit' || unitRule),
    };
  });

  /**
   * The stretch of the log the cut would take, from the log's end to the mark: the length the
   * child is choosing, shown as a length. Away while a piece is cut, flies or lies in the gap.
   */
  protected readonly cutLength = computed(() => {
    const log = this.overlay().log;
    return {
      left: log.zero,
      width: this.round().cut * log.step,
      top: log.logTop,
      height: log.logBottom - log.logTop,
    };
  });

  /** The ruler lying across the gap; on a by-eye gap it only comes once the gap is mended. */
  protected readonly gapRuler = computed(() => {
    const task = this.task();
    const round = this.round();
    const tell = task.tell;
    const reveal = tell.kind === 'eye' && round.mended;
    if (tell.kind !== 'ruler' && !reveal) return null;
    const ruler = this.ruler();
    const overlay = this.overlay();
    const from = tell.kind === 'ruler' ? tell.from : 0;
    const last = Math.min(
      ruler.span - (task.gapAt - from),
      from + task.length + Math.max(1, Math.round(ruler.span / 10)),
    );
    return {
      last,
      step: overlay.gap.step,
      left: overlay.gap.post - from * overlay.gap.step - RULER_CAP,
      top: overlay.gap.deck - this.rulerPx(),
      // From the second piece that did not fit: hops over every step of the gap, to count.
      hops:
        tell.kind === 'ruler' && round.slips >= 2 && !round.mended
          ? { from, to: from + task.length }
          : null,
      // The far mark was read off a ruler that does not start at 0: the gap's start pulses.
      pulse: round.slip === 'endMark' && !round.mended ? from : null,
      away: !reveal && this.tellAway(),
      reveal,
    };
  });

  /** The sign over the gap, and the label on a piece that already lies in it. */
  protected readonly sign = computed(() => {
    const tell = this.task().tell;
    if (tell.kind !== 'sign' && tell.kind !== 'rest' && tell.kind !== 'equal') return null;
    const overlay = this.overlay();
    const width = this.size().width || 800;
    return {
      text: amountText(tell.kind === 'sign' ? tell.parts : tell.whole),
      x: Math.min(width - SIGN_MARGIN, Math.max(SIGN_MARGIN, overlay.sign.x)),
      top: overlay.sign.y - this.signPx(),
    };
  });
  /** A bracket from end to end of the gap: the sign means all of it, not only the open part. */
  protected readonly wholeSpan = computed(() => {
    const task = this.task();
    if (task.tell.kind !== 'rest' && task.tell.kind !== 'equal') return null;
    const { gap, sign } = this.overlay();
    return { left: gap.post, width: wholeGap(task) * gap.step, top: sign.y };
  });
  /** Hands and fingers in a row across the gap. */
  protected readonly bodyRow = computed(() => {
    const task = this.task();
    if (task.tell.kind !== 'body') return null;
    const { gap, sign } = this.overlay();
    // As tall as an open hand is wide, if there is so much room under the scene's top.
    const hand = (100 / this.ruler().step) * gap.step;
    return {
      parts: task.tell.parts,
      step: gap.step,
      left: gap.post,
      bottom: gap.deck,
      height: Math.max(
        this.rulerPx(),
        Math.min(hand * 0.56, gap.deck - sign.y + this.signPx() * 0.7),
      ),
    };
  });
  /** The labels on the pieces that lie in the gap: their lengths, or "=" on equal ones. */
  protected readonly pieceChips = computed(() => {
    const { tell, placed, length, after = 0 } = this.task();
    const { gap } = this.overlay();
    const chip = (text: string, from: number, to: number) => ({
      text,
      x: gap.post + ((from + to) / 2) * gap.step,
      bottom: gap.deck,
    });
    if (tell.kind === 'equal')
      return Array.from({ length: tell.pieces - 1 }, (_, index) =>
        chip('=', index * length, (index + 1) * length),
      );
    if (tell.kind !== 'rest') return [];
    const chips = [chip(amountText(tell.piece), 0, placed)];
    if (tell.last)
      chips.push(chip(amountText(tell.last), placed + length, placed + length + after));
    return chips;
  });

  protected readonly frame = computed<BridgeFrame>(() => {
    const round = this.round();
    const task = this.task();
    return {
      gap: round.index,
      gaps: round.tasks.length,
      span: this.ruler().span,
      gapAt: task.gapAt,
      placed: task.placed,
      pieces: task.tell.kind === 'equal' ? task.tell.pieces - 1 : undefined,
      after: task.after,
      length: task.length,
      cut: round.cut,
      attempt: round.attempt,
      signpost: ['sign', 'rest', 'equal'].includes(task.tell.kind),
      friend: this.friend(),
      mended: round.mended,
      golden: this.golden(),
      finale: this.finale(),
      timed: this.timed(),
      timer: this.timed() && this.cloudTotal() && !round.mended ? this.cloudShare() : null,
      // Switched off, the clock takes its rain along.
      raining: this.timed() && round.raining && !round.mended,
      lanterns: this.scores.lit(),
      finished: round.complete,
      mood: round.mended ? 'happy' : round.miss ? 'oops' : 'wait',
      ...round.counters,
    };
  });
  /** Who leads the way on this level, and lights the lantern once it is finished. */
  protected readonly friend = computed(() => bridgeFriend(this.stage().stage));
  protected animalName(kind = this.friend()) {
    return ANIMAL_NAMES[this.i.locale()][kind];
  }
  /** The friends in the order of the levels: who has come over, and who still waits. */
  protected readonly friends = computed(() => {
    const lit = this.scores.lit();
    return bridgeStages.map(({ stage }) => {
      const kind = BRIDGE_FRIENDS[stage - 1];
      const here = lit[stage - 1];
      return {
        stage,
        kind,
        here,
        glow: LANTERN_COLORS[stage - 1],
        text: this.t(here ? 'friendHere' : 'friendWaiting', { name: this.animalName(kind) }),
      };
    });
  });
  protected readonly loadWorld = earlyWorld<BridgeFrame>(() =>
    import('./bridge-world').then((m) => m.BridgeWorld),
  );

  /** A length in the units the log's ruler counts, like "7 cm" or "1 m 30 cm". */
  protected lengthText(steps: number, ruler: Ruler = this.ruler()): string {
    const units = rulerUnits(ruler);
    return steps === 0
      ? amountText([{ value: 0, unit: units[units.length - 1] }])
      : amountText(amountsFor(ruler, steps, units));
  }

  /** Where the cut mark is, as the ruler under the log says it. */
  protected readonly cutText = computed(() =>
    this.lengthText(this.round().cut + this.logMarks().first),
  );

  private bodyText(parts: readonly BodyPart[]): string {
    const key = ({ measure, count }: BodyPart): BridgeMessageKey =>
      measure === 'fish'
        ? count === 1
          ? 'oneFish'
          : 'fish'
        : measure === 'step'
          ? 'oneStep'
          : measure === 'hand'
            ? count === 1
              ? 'oneHand'
              : 'hands'
            : count === 1
              ? 'oneFinger'
              : 'fingers';
    return parts
      .map((part) => {
        const each = part.each ? amountText([{ value: part.each / 10, unit: 'cm' }]) : '';
        return this.t(key(part), { n: part.count, w: each });
      })
      .join(' + ');
  }

  /** What a screen reader hears about the gap. */
  protected readonly sceneText = computed(() => {
    const task = this.task();
    const tell = task.tell;
    const band = this.ruler().band;
    const flags = task.logFrom
      ? ` ${this.t('srBroken', { from: this.lengthText(task.logFrom) })}`
      : band
        ? ` ${this.t('srFlags', { unit: band.unit })}`
        : '';
    switch (tell.kind) {
      case 'ruler':
        return (
          this.t('srRuler', {
            from: this.lengthText(tell.from),
            to: this.lengthText(tell.from + task.length),
          }) + flags
        );
      case 'sign':
        return this.t('srSign', { w: amountText(tell.parts) }) + flags;
      case 'rest':
        return (
          (tell.last
            ? this.t('srMiddle', {
                whole: amountText(tell.whole),
                piece: amountText(tell.piece),
                last: amountText(tell.last),
              })
            : this.t('srRest', {
                whole: amountText(tell.whole),
                piece: amountText(tell.piece),
              })) + flags
        );
      case 'equal':
        return this.t('srEqual', { whole: amountText(tell.whole), n: tell.pieces }) + flags;
      case 'body':
        return this.t('srBody', { list: this.bodyText(tell.parts) }) + flags;
      case 'eye':
        return this.t('srEye', { at: this.lengthText(task.gapAt) });
    }
  });

  protected readonly question = computed(() => {
    if (this.pairs()) return this.t('askPair');
    if (this.logs()) return this.t('askLogs');
    const { rule, tell } = this.task();
    if (rule === 'broken') return this.t('askBroken');
    switch (tell.kind) {
      case 'ruler':
        return this.t('askRuler');
      case 'sign':
        return this.t('askSign');
      case 'rest':
        return this.t(tell.last ? 'askMiddle' : 'askRest');
      case 'equal':
        return this.t('askEqual', { n: tell.pieces });
      case 'body':
        return this.t(rule === 'step' ? 'askStep' : rule === 'fish' ? 'askFish' : 'askBody');
      case 'eye':
        return this.t('askEye');
    }
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.mended || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, BridgeMessageKey> = {
      fit: 'rewardFit',
      first: 'rewardFirst',
      golden: 'rewardGolden',
      finale: 'rewardFinale',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /** The finished bridge: one line per gap with its length, starred for a first try. */
  protected readonly gapLines = computed(() => {
    const { tasks, comebackOf, results } = this.round();
    const text = (task: Task) => this.lengthText(task.length, RULERS[task.ruler]);
    return tasks.flatMap((task, index) => {
      // A second chance is told on the line of the gap it came back for.
      if (comebackOf[index] !== null) return [];
      const back = comebackOf.indexOf(index);
      const won = back >= 0 && !!results[back];
      return [
        {
          text: text(task),
          first: results[index] ?? false,
          back: back >= 0 ? { text: text(tasks[back]), won } : null,
          clean: !!results[index] || won,
        },
      ];
    });
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for
   * golden teeth or the last gap. Null once the round is done, when the fanfare has the stage.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.golden() || this.finale() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Whether the gap being cut for was still dry when the fitting piece was cut. */
  private inTime = false;
  private landTimer?: ReturnType<typeof setTimeout>;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private advanceTimer?: ReturnType<typeof setTimeout>;
  private scrollTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The cloud's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.cloud, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(BRIDGE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The DOM rulers and the sign follow the scene's size, like the camera does.
    effect((onCleanup) => {
      const box = this.sceneBox()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry)
          this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: BridgeMessageKey, values: Record<string, string | number> = {}) {
    return bridgeText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `bridge${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as BridgeMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: cloudSeconds(option.id, this.round().tasks[0].rule) }),
    })),
  );

  protected selectPace(pace: BridgePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.cloud.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.cloud.stop();
    this.cloud.release('cut');
    this.scrolling.set(false);
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.lanternAdded.set(false);
    this.started.set(true);
    this.music.play(BRIDGE_MUSIC, 1);
    this.sounds.play('start');
    this.beginGap();
    this.armIdle();
  }

  // ---- The cut mark ---------------------------------------------------------------------------

  /** Moves the cut mark to a step on the ruler. */
  protected setCut(value: number) {
    const round = this.round();
    if (round.busy || round.mended) return;
    const span = this.ruler().span;
    const cut = Math.max(0, Math.min(span, Math.round(value)));
    if (cut === round.cut) return;
    this.sounds.play('slide', cut / span);
    this.patch({ cut, moved: true });
  }

  protected nudge(by: number) {
    if (this.logs()) return;
    this.setCut(this.round().cut + by);
  }

  // ---- Chomp ----------------------------------------------------------------------------------

  /** Benno cuts the length the child picked. */
  protected pickLog(log: LogChoice) {
    const round = this.round();
    if (round.busy || round.mended || round.struck.includes(log.steps)) return;
    if (!this.pairs()) {
      this.patch({ cut: log.steps });
      this.cut();
      return;
    }
    // Two logs go in together: the first is laid along the ruler and waits for the second.
    const picked = round.picked.includes(log.steps)
      ? round.picked.filter((steps) => steps !== log.steps)
      : [...round.picked, log.steps];
    const cut = picked.reduce((sum, steps) => sum + steps, 0);
    this.sounds.play('slide', cut / this.ruler().span);
    this.patch({ picked, cut, moved: true, miss: null, slip: null });
    if (picked.length === this.task().pick) this.cut();
  }

  /** Benno gnaws the log through at the mark and tosses the piece at the gap. */
  protected chomp() {
    if (this.canChomp()) this.cut();
  }

  private cut() {
    const round = this.round();
    const verdict = judge(this.task(), round.cut);
    if (verdict === 'fit') {
      this.inTime = this.timed() && this.cloudTotal() > 0 && !round.raining;
      this.cloud.stop();
    } else {
      // The cloud waits while the piece flies and drops away.
      this.cloud.hold('cut');
    }
    this.sounds.play('gnaw');
    this.sounds.play('crack', 0, GNAW_SECONDS);
    this.sounds.play('toss', 0, GNAW_SECONDS);
    this.patch({
      attempt: { piece: round.cut, verdict },
      busy: true,
      miss: null,
      slip: null,
      counters: { ...round.counters, cuts: round.counters.cuts + 1 },
    });
    clearTimeout(this.landTimer);
    this.landTimer = setTimeout(() => this.land(), LANDS_SECONDS * 1000);
  }

  /** The piece reaches the bridge. */
  private land() {
    const attempt = this.round().attempt;
    if (!attempt || !this.round().busy) return;
    if (attempt.verdict === 'fit') this.mend(attempt.piece);
    else this.missed(attempt.verdict, attempt.piece);
  }

  private mend(piece: number) {
    const round = this.round();
    const task = this.task();
    const firstTry = round.slips === 0;
    const exact = task.tolerance > 0 && piece === task.length;
    const inTime = this.inTime;
    const golden = round.streak >= GOLDEN_STREAK && firstTry;
    const finale = this.finale();
    const gain = mendPoints({ firstTry, exact, inTime, golden, finale }) + this.chain.add(inTime);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: BridgeMessageKey[] = [];
    if (firstTry && this.comeback()) tags.push('comebackTag');
    else if (firstTry && (golden || finale)) tags.push('firstTryTag');
    // A gap that took two cuts or more comes back once more, before the lodge.
    const plan = firstTry ? round : withComeback(this.stage(), round, round.index);
    if (exact) tags.push('exactTag');
    if (inTime) tags.push('inTimeBonus');
    this.patch({
      tasks: plan.tasks,
      comebackOf: plan.comebackOf,
      busy: false,
      mended: true,
      miss: null,
      slip: null,
      score: round.score + gain,
      gain,
      tags,
      reward: finale ? 'finale' : golden ? 'golden' : firstTry ? 'first' : 'fit',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      counters: { ...round.counters, fits: round.counters.fits + 1 },
    });
    if (this.guide.add() >= GUIDED_GAPS) this.learning.set(false);
    this.sounds.play('fit', streak);
    this.sounds.play('patter', 0, 0.3);
    // The golden chip lights now; the banner waits for the next gap, clear of the reward card.
    if (streak === GOLDEN_STREAK) this.sounds.play('golden', 0, 0.45);
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => this.next(), CROSS_SECONDS * 1000 + ADVANCE_PAUSE);
    this.focus('.after-mend .primary');
  }

  private missed(verdict: Verdict, piece: number) {
    const round = this.round();
    this.patch({
      miss: verdict === 'long' ? 'long' : 'short',
      slip: slipOf(this.task(), piece),
      slips: round.slips + 1,
      struck: this.logs() && !this.pairs() ? [...round.struck, piece] : [],
      streak: 0,
      moved: false,
      counters: { ...round.counters, misses: round.counters.misses + 1 },
    });
    if (verdict === 'long') this.sounds.play('knock');
    this.sounds.play('oops', 0, verdict === 'long' ? 0.15 : 0);
    // It lies there for a moment, then drops into the river.
    this.sounds.play('splash', 0, SHOW_MISS_SECONDS + FALL_SECONDS / 2);
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.retry(), (SHOW_MISS_SECONDS + FALL_SECONDS) * 1000);
  }

  /** A fresh log lies on the bench; the cut mark stays where it was. */
  private retry() {
    if (!this.round().busy) return;
    // Where there are logs to pick from, Benno goes back to the end of the bench.
    this.patch({ attempt: null, busy: false, ...(this.logs() ? { cut: 0, picked: [] } : {}) });
    this.cloud.release('cut');
    this.focus(FIRST_CONTROL);
  }

  protected next() {
    clearTimeout(this.advanceTimer);
    const round = this.round();
    if (!round.mended || round.complete) return;
    if (round.index + 1 < round.tasks.length) {
      const index = round.index + 1;
      this.patch({
        index,
        cut: startCut(round.tasks[index]),
        moved: false,
        struck: [],
        picked: [],
        slips: 0,
        attempt: null,
        busy: false,
        mended: false,
        miss: null,
        slip: null,
        raining: false,
        reward: null,
      });
      if (index === round.tasks.length - 1) {
        this.showBanner('finaleBanner');
        this.sounds.play('finale');
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      else if (round.streak === GOLDEN_STREAK) this.showBanner('goldenBanner');
      // The bridge rolls on; the new gap's ruler or sign and the cloud come once it stands.
      this.scrolling.set(true);
      clearTimeout(this.scrollTimer);
      this.scrollTimer = setTimeout(() => {
        this.scrolling.set(false);
        this.beginGap();
      }, SCROLL_SECONDS * 1000);
      this.focus(FIRST_CONTROL);
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.lanternAdded.set(result.lantern);
    // The winner's fanfare by stars, then the new best and the new lantern once it has played.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.lantern) this.sounds.play('lantern', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /**
   * Keys: Enter chomps (or goes on once the gap is mended); the arrow keys move the cut mark
   * when the slider itself does not have the focus.
   */
  protected onKey(event: KeyboardEvent) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    const slider = target?.closest('input[type="range"]');
    if (target?.closest('input, textarea, select') && !slider) return;
    if (event.key === 'Enter') {
      if (event.repeat || target?.closest('button, a')) return;
      event.preventDefault();
      if (this.round().mended) this.next();
      else this.chomp();
    } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !slider) {
      event.preventDefault();
      this.nudge(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (/^[1-9]$/.test(event.key)) {
      const choice = this.logs()?.[Number(event.key) - 1];
      if (choice) this.pickLog(choice.log);
    }
  }

  // ---- Status and help text -------------------------------------------------------------------

  protected statusText() {
    const round = this.round();
    if (round.mended) {
      if (round.slips === 0) return this.t(this.comeback() ? 'statusBackWon' : 'statusFitFirst');
      return this.t(round.comebackOf.includes(round.index) ? 'statusFitBack' : 'statusFit');
    }
    if (round.busy && !round.miss) return this.t('statusGnaw');
    if (this.timed() && round.raining && !round.miss) return this.t('rained');
    return this.comeback() ? `${this.t('comebackLead')} ${this.question()}` : this.question();
  }

  /** After a piece that did not fit: what happened, and the rule that helps. Never a length. */
  protected readonly hintText = computed(() => {
    const round = this.round();
    if (!round.miss || round.mended) return '';
    return `${this.t(round.miss === 'short' ? 'helpShort' : 'helpLong')} ${this.t(this.ruleKey())}`;
  });

  private ruleKey(): BridgeMessageKey {
    const task = this.task();
    // First the units, and after a second slip that both pieces fill the gap.
    if (task.tell.kind === 'rest' && this.round().slips > 1) return 'helpRest';
    // The sign's own big unit: a level about something else may write "2 dm 3 cm" on it too.
    const big = task.tell.kind === 'sign' ? task.tell.parts[0].unit : task.rule;
    const unitKey = (): BridgeMessageKey =>
      task.rule === 'dm' || (task.rule !== 'm' && task.rule !== 'mm' && big === 'dm')
        ? 'helpDm'
        : task.rule === 'm'
          ? 'helpM'
          : 'helpMm';
    const bodyKey = task.rule === 'step' ? 'helpStep' : 'helpHand';
    switch (this.round().slip) {
      case 'endMark':
        return 'helpZero';
      case 'whole':
        return task.rule === 'middle' || task.rule === 'equal' ? OWN_HELP[task.rule] : 'helpRest';
      case 'unit':
        if (task.rule === 'fish') return 'helpFish';
        return task.tell.kind === 'body' ? bodyKey : unitKey();
    }
    switch (task.rule) {
      case 'read':
        return 'helpRead';
      case 'marks':
        return 'helpMarks';
      case 'zero':
        return 'helpZero';
      case 'dm':
      case 'm':
        return unitKey();
      case 'mm':
        return task.tell.kind === 'ruler' ? 'helpFine' : 'helpMm';
      case 'rest':
        return 'helpRest';
      case 'hand':
      case 'step':
        return bodyKey;
      case 'eye':
        return 'helpEye';
      default:
        return OWN_HELP[task.rule];
    }
  }

  // ---- Rain cloud -----------------------------------------------------------------------------

  private beginGap() {
    this.cloud.start(cloudSeconds(this.pace(), this.task().rule));
  }

  // ---- Helpers --------------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  /** After a quiet spell without a tap, the control to use next hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to mend the bridge". The rain cloud holds while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.cloud.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.cloud.release('coach');
    this.armIdle();
    this.focus('.help');
  }

  private showBanner(key: BridgeMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  /** Whether the 3D world is drawing, so the reward card can wait for the landing's dust. */
  protected sceneReady() {
    return this.scene()?.ready() ?? false;
  }

  private stopTimers() {
    clearTimeout(this.landTimer);
    clearTimeout(this.retryTimer);
    clearTimeout(this.advanceTimer);
    clearTimeout(this.scrollTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(
          selector
            .split(',')
            .map((part) => `${part.trim()}:not([disabled])`)
            .join(', '),
        )
        ?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    const tasks = createRound(this.stage());
    return {
      tasks,
      comebackOf: tasks.map(() => null),
      index: 0,
      cut: startCut(tasks[0]),
      moved: false,
      struck: [],
      picked: [],
      slips: 0,
      attempt: null,
      busy: false,
      mended: false,
      miss: null,
      slip: null,
      raining: false,
      score: 0,
      gain: 0,
      tags: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      results: [],
      complete: false,
      counters: NO_COUNTERS,
    };
  }
}
