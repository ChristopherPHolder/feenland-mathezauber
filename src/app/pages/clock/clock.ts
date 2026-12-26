import { type Random } from '../../core/random';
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
  NumberPad,
  PaceChooser,
  PlayBar,
  RewardBurst,
  RewardBurstKind,
  TimeTrack,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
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
import { ClockDemo } from './clock-demo';
import { ClockDial } from './clock-dial';
import { type ClockFilmKind, filmFor } from './clock-film';
import { ClockFrame, CRITTERS, LINE_FOOT } from './clock-frame';
import { GUIDE_KEY, GUIDED_TIMES } from './clock-guide';
import {
  candleRange,
  checkSet,
  checkTyped,
  CLOCK_PACES,
  ClockItem,
  ClockPace,
  clockPosition,
  clockStage,
  clockStages,
  createRound,
  EventId,
  EVENT_IDS,
  formatOf,
  GOLDEN_STREAK,
  isMastered,
  parseClockPace,
  roundStars,
  SetResult,
  shownTime,
  skyTime,
  startDial,
  timeChoices,
  TOTAL_STAGES,
  turnCandleSeconds,
  turnPoints,
  untilMinutes,
  withRepeat,
} from './clock-levels';
import { checkHours, checkMinutes, lengthChoices, lengthParts, lengthWords } from './clock-lengths';
import { clockText, ClockMessageKey, handParts } from './clock-messages';
import { ClockScene } from './clock-scene';
import { ClockScores, TOTAL_FRIENDS } from './clock-scores';
import { ClockSounds } from './clock-sounds';
import { ClockVisitors } from './clock-visitors';
import { checkVisit, inOrder, type Visit, visitText } from './clock-visits';
import {
  addMinutes,
  at,
  capitalized,
  digital,
  minuteOf,
  minutesBetween,
  nextFullHour,
  sameOnDial,
  wording,
  wrapDial,
} from './clock-time';
import { ClockHopLine } from './clock-hop-line';
import {
  hopAt,
  hopKind,
  hopLine,
  hopsDone,
  hopSize,
  openTargets,
  PlacedHop,
  tapHop,
} from './clock-hops';
import { saved } from '../../core/saved';
import { CLOCK_MUSIC } from './clock-music';

type Phase = 'play' | 'solved' | 'complete';

/** One line of Pip's day planner: an event, its time, and whether it rang on the first try. */
interface PlannerEntry {
  readonly event: EventId;
  readonly name: string;
  readonly text: string;
  readonly first: boolean;
}

interface Round {
  readonly items: readonly ClockItem[];
  /** Turns that count for stars: the round's own, without the times that came back. */
  readonly base: number;
  readonly index: number;
  readonly phase: Phase;
  /** Where the hands stand (minutes on the 12-hour face). */
  readonly dial: number;
  readonly slips: number;
  /** This turn is a missed time coming back. */
  readonly repeat: boolean;
  readonly repeats: number;
  readonly choices: readonly number[];
  readonly hours: string;
  readonly minutes: string;
  readonly field: 'hours' | 'minutes';
  readonly typed: string;
  readonly help: 'none' | 'hour' | 'fives';
  /** The hops placed on a "how long?" time line; the last may still wait for its size. */
  readonly hops: readonly PlacedHop[];
  /** Stops tapped by mistake for the hop being placed. */
  readonly hopTried: readonly number[];
  /** The visitors tapped so far on an "in order" turn, from the first of the day. */
  readonly placed: readonly EventId[];
  readonly candle: 'none' | 'lit' | 'out';
  readonly streak: number;
  readonly bestStreak: number;
  readonly golden: boolean;
  readonly firstTries: number;
  readonly rung: number;
  readonly planner: readonly PlannerEntry[];
  readonly score: number;
  readonly gain: number;
  readonly badges: readonly ClockMessageKey[];
  readonly newFriends: readonly EventId[];
  readonly arriving: EventId | null;
  readonly rings: number;
  readonly wobbles: number;
}

interface Status {
  readonly key: ClockMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly { key: ClockMessageKey; values?: Record<string, string | number> }[];
}

/** What went wrong, beyond the hands: it picks the rule the child is told. */
type Slip =
  | Exclude<SetResult, 'right'>
  | 'day'
  | 'until'
  | 'hop'
  | 'add'
  | 'length'
  | 'hundred'
  | 'end'
  | 'before'
  | 'off'
  | 'lone'
  | 'mirror'
  | 'visitHour'
  | 'visitMinutes';

const PACE_KEY = 'feenland.clock-pace.v1';
/** The bell swings and the creature flies up before the next time. */
const SOLVE_DELAY = 2600;
/** How long a child may wait before the next thing to tap hops again. */
const IDLE_MS = 6000;

@Component({
  selector: 'app-clock',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    NumberPad,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    ClockScene,
    ClockDial,
    ClockDemo,
    ClockHopLine,
    ClockVisitors,
    TimeTrack,
  ],
  providers: [GameMusic, ClockSounds],
  templateUrl: './clock.html',
  styleUrls: ['./clock.css', './clock-play.css', './clock-candle.css', './clock-compact.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Clock {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(ClockSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(ClockScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  /** Swapped out by tests for a seeded source. */
  random: Random = Math.random;

  protected readonly total = TOTAL_STAGES;
  protected readonly stage = computed(
    () => clockStage(this.params()?.get('id')) ?? clockStage('clock-1')!,
  );
  protected readonly levelId = computed(() => `clock-${this.stage().stage}`);
  protected readonly position = computed(() => clockPosition(this.stage()));
  protected readonly levelLinks = clockStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `clock-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = clockStages[this.position()];
    return next ? ['/adventure', `clock-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = CLOCK_PACES;
  protected readonly pace = saved(PACE_KEY, parseClockPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly candle = countdown(() => {
    this.round.update((round) => ({ ...round, candle: 'out' }));
    this.status.set({ key: 'candleGone' });
    this.sounds.play('puff');
  });
  /** How far the candle has burnt down in this turn, 0 to 1. */
  protected readonly secondsLeft = this.candle.secondsLeft;
  protected readonly burn = computed(() => (this.candle.total() ? 1 - this.candle.share() : 0));
  protected readonly status = signal<Status | null>(null);
  protected readonly newBest = signal(false);
  protected readonly coaching = signal(false);
  private readonly guidedTimes = guideCounter(GUIDE_KEY);
  protected readonly guided = signal(this.guidedTimes.count() < GUIDED_TIMES);
  protected readonly idle = signal(false);
  protected readonly guide = computed(
    () => this.playing() && !this.coaching() && (this.guided() || this.idle()),
  );

  protected readonly item = computed(() => this.round().items[this.round().index]);
  protected readonly task = computed(() => this.item().task);
  protected readonly later = computed(
    () => this.item().task === 'set' && this.item().hours !== undefined,
  );
  /** What the pad types: a time, hours and minutes of a length, or plain minutes. */
  protected readonly padKind = computed<'time' | 'split' | 'minutes' | null>(() => {
    const { task, ask } = this.item();
    if (task === 'type') return 'time';
    if (task === 'until') return 'minutes';
    return task !== 'length' || ask === 'words' ? null : ask === 'hours' ? 'split' : 'minutes';
  });
  /** Which controls are on: the pad serves every turn that types. */
  protected readonly control = computed(() =>
    this.item().ask === 'words' ? 'pick' : this.item().task,
  );
  /** Rings every visitor, until one was tapped by mistake or only one is left. */
  protected readonly guideVisitors = computed(
    () => this.guide() && this.round().slips === 0 && this.round().placed.length < 2,
  );
  /** The hands can be moved: to set a time, or to try out a length on the clock. */
  protected readonly winds = computed(() => this.task() === 'set' || this.task() === 'length');
  protected readonly midnight = computed(() => this.item().event === 'midnight');
  protected readonly playing = computed(() => this.started() && this.round().phase === 'play');
  /** The film on the level card is about its first kind of turn; "?" shows this very turn's. */
  protected readonly introFilm = computed<ClockFilmKind>(() => filmFor(this.stage().modes[0]));
  protected readonly turnFilm = computed<ClockFilmKind>(() => filmFor(this.item()));
  /** The film's usual numbers are on this very turn: it shows other ones instead. */
  protected readonly demoClash = computed(() => {
    const { task, time, start, length, before, off, lone, mirror } = this.item();
    if (lone) return sameOnDial(time, at(3)) || sameOnDial(time, at(3, 30));
    if (mirror) return sameOnDial(time, at(4, 10));
    if (before) return sameOnDial(time, at(3, 35));
    if (off) return sameOnDial(time, at(3, 5));
    if (length !== undefined) return length === 90;
    if (task === 'until') return sameOnDial(time, 4 * 60 + 15) && sameOnDial(start!, 3 * 60 + 40);
    return sameOnDial(time, 135);
  });
  protected readonly stars = computed(() => roundStars(this.round().firstTries, this.round().base));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.round().firstTries, this.round().base),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly starSlots = [1, 2, 3];
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly friendSlots = [...EVENT_IDS, 'midnight' as const];
  protected readonly totalFriends = TOTAL_FRIENDS;
  protected readonly turnSlots = computed(() =>
    this.round().items.map((item, index) => ({ index, midnight: item.event === 'midnight' })),
  );

  /** The hands on the face: the child's while setting, the time to read otherwise. */
  protected readonly faceDial = computed(() => {
    const item = this.item();
    if (!this.started() && item.task === 'set') return startDial(item);
    return this.ownDial() ? this.round().dial : wrapDial(shownTime(item));
  });
  /** The face follows the round's own hands, not the time of the turn. */
  private readonly ownDial = computed(() => this.winds() || this.task() === 'order');
  /** The visitor tapped last, whose time the clock and the sky show. */
  private readonly lastVisit = computed<Visit | undefined>(() => {
    const last = this.round().placed.at(-1);
    return this.item().visits?.find((visit) => visit.friend === last);
  });
  protected readonly frame = computed<ClockFrame>(() => {
    const round = this.round();
    const item = this.item();
    const dial = this.faceDial();
    const sky =
      item.task === 'set'
        ? skyTime(item, dial)
        : item.task === 'order'
          ? (this.lastVisit()?.time ?? startDial(item))
          : shownTime(item);
    // On an "in order" turn the roof must not give away who comes last.
    const waiting = this.lastVisit()?.friend ?? item.visits?.[0]!.friend ?? item.event;
    return {
      turn: round.index,
      dial,
      sky,
      help: round.help,
      golden: round.golden,
      midnight: this.midnight(),
      event: waiting,
      friends: this.scores.friends(),
      arriving: round.arriving,
      lights: round.rung,
      rings: round.rings,
      wobbles: round.wobbles,
      complete: round.phase === 'complete',
      candle: this.candleBurn(),
      solved: round.phase === 'solved',
      foot: item.task === 'until' ? LINE_FOOT : 0,
      timed: this.timed(),
      lone: !!item.lone && round.phase === 'play',
      mirror: !!item.mirror && round.phase === 'play',
    };
  });
  /** How far the candle has burnt (0 … 1, 1 once out), or -1 with no candle. */
  protected readonly candleBurn = computed(() => {
    const candle = this.round().candle;
    if (candle === 'none') return -1;
    return candle === 'out' ? 1 : this.burn();
  });
  protected readonly outcomeFrame = computed<ClockFrame>(() => ({
    ...this.frame(),
    dial: 0,
    sky: 23 * 60 + 59,
    help: 'none',
    arriving: null,
    complete: true,
    candle: -1,
    foot: 0,
    lone: false,
    mirror: false,
  }));
  protected readonly loadWorld = earlyWorld<ClockFrame>(() =>
    import('./clock-world').then((m) => m.ClockWorld),
  );

  /** What the event card says about the time. */
  protected readonly cardTime = computed(() => {
    const item = this.item();
    if (item.task === 'until')
      return this.t(item.back ? 'agoAsk' : 'untilAsk', {
        start: this.write(item.start!, item),
        end: this.write(item.time, item),
      });
    if (item.visits)
      return this.t(
        (['visitsFirst', 'visitsNext', 'visitsLast'] as const)[
          Math.min(this.round().placed.length, 2)
        ],
      );
    if (item.before)
      return this.t('beforeAsk', { start: this.write(item.start!, item), n: item.length! });
    if (item.off) return this.t(item.off < 0 ? 'slowAsk' : 'fastAsk', { n: Math.abs(item.off) });
    if (item.length !== undefined)
      return item.task === 'set'
        ? this.t('endAsk', { start: this.write(item.start!, item), n: item.length })
        : this.t('lastsAsk', { time: this.lengthText(item, 'asked') });
    if (this.later())
      return this.t(item.hours === 1 ? 'laterOne' : 'laterMany', {
        start: this.write(item.start!, item),
        n: item.hours!,
      });
    if (item.task === 'set') return this.write(item.time, item, true);
    return this.t('readAsk');
  });
  protected readonly stepText = computed(() => {
    const task = this.task();
    const { ask, length, before, off, lone, mirror } = this.item();
    if (before) return this.t('stepBefore');
    if (off) return this.t('stepOff');
    if (lone) return this.t('stepLone');
    if (mirror) return this.t('stepMirror');
    if (task === 'order') return this.t('stepVisits');
    if (ask)
      return this.t(ask === 'words' ? 'stepWords' : ask === 'hours' ? 'stepHours' : 'stepMinutes');
    if (length !== undefined) return this.t('stepEnd');
    if (this.later()) return this.t('stepLater');
    if (this.item().back) return this.t('stepAgo');
    return this.t(
      task === 'set'
        ? 'stepSet'
        : task === 'pick'
          ? 'stepPick'
          : task === 'type'
            ? 'stepType'
            : 'stepUntil',
    );
  });
  /** What a screen reader hears when a turn begins; the tower and the card show it. */
  protected readonly isScene = computed(() =>
    ['sceneSet', 'readAsk', 'untilAsk', 'agoAsk', 'lastsAsk', 'visitsFirst'].includes(
      this.status()?.key ?? '',
    ),
  );
  /** The hands' position, worded for screen readers and the slider value. */
  protected readonly handsText = computed(() => this.describeHands(this.faceDial()));
  /** The "how long?" time line the child hops along, or null on other turns. */
  protected readonly hopLine = computed(() => {
    const item = this.item();
    if (item.task !== 'until') return null;
    return hopLine(item.start ?? item.time, item.time, item.back ? 'back' : 'on');
  });
  /** The hop waiting for the child to type its size, if any. */
  protected readonly pendingHop = computed(() => {
    const hop = this.round().hops.at(-1);
    return hop && hop.size === null ? hop : null;
  });
  protected readonly allHopsDone = computed(() => {
    const line = this.hopLine();
    return !!line && hopsDone(line, this.round().hops);
  });
  /** The stops the child may tap: none while a hop waits for its size. */
  protected readonly openStops = computed(() => {
    const line = this.hopLine();
    if (!line || this.pendingHop() || !this.playing()) return [];
    return openTargets(line, this.round().hops.length);
  });
  /**
   * The guide rings the stops while there is a real choice between them and none was tapped by
   * mistake; never the last stop left on its own.
   */
  protected readonly guideStops = computed(
    () => this.guide() && this.openStops().length > 1 && guideMayRingChoices(this.round().hopTried),
  );
  /** The pad's halo: not while the guide points at the time line. */
  protected readonly guidePad = computed(
    () => this.guide() && !this.guideStops() && (this.task() !== 'until' || !this.lineChoice()),
  );
  /** On a "how long?" turn, the next thing is a tap on the line rather than typing. */
  private readonly lineChoice = computed(() => this.openStops().length > 0 && !this.pendingHop());
  /** The sum of the child's own hops, written out once every hop is sized: "20 + 60 + 15 =". */
  protected readonly hopSum = computed(() =>
    this.allHopsDone()
      ? this.round()
          .hops.map((hop) => hop.size)
          .join(' + ') + ' ='
      : '',
  );
  protected readonly writeTime = (time: number) => this.write(time, this.item());
  protected readonly hopToText = (time: number) =>
    this.t('hopTo', { time: this.write(time, this.item()) });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'solved') return null;
    const kind: RewardBurstKind = this.midnight() ? 'big' : round.golden ? 'golden' : 'plain';
    const cheer: ClockMessageKey = this.midnight()
      ? 'rewardMidnight'
      : round.golden
        ? 'rewardGolden'
        : round.slips === 0
          ? 'rewardFirst'
          : 'rewardRing';
    return {
      kind,
      cheer: this.t(cheer),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
      badges: round.badges.map((key) => this.t(key)),
    };
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The last quarter: the tune hurries.
    this.music.follow(this.candle, { hurry: (total) => total * 0.25 });
    effect(() => {
      if (this.started()) this.p.explore('tens');
      // The level picker: the clock tower tune, calm.
      else untracked(() => this.music.play(CLOCK_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: ClockMessageKey, values: Record<string, string | number> = {}) {
    return clockText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `clock${stage}` as MessageKey;
  }
  protected eventName(event: EventId) {
    return this.t(`ev_${event}` as ClockMessageKey);
  }
  protected friendName(event: EventId) {
    return this.t(`fr_${event}` as ClockMessageKey);
  }
  protected critter(event: EventId) {
    return CRITTERS[event];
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
  protected paceSeconds(pace: ClockPace) {
    const [low, high] = candleRange(pace, this.stage());
    return low === high ? this.i.format(low) : `${this.i.format(low)}–${this.i.format(high)}`;
  }
  /** A time written the way this turn shows times: words, digital or 24-hour digital. */
  protected write(time: number, item: ClockItem, sentence = false) {
    if (item.show === 'words') {
      const said = wording(this.i.locale(), time);
      return sentence ? capitalized(said) : said;
    }
    return digital(time, formatOf(item));
  }
  protected choiceText(choice: number) {
    const item = this.item();
    return capitalized(
      item.task === 'length' ? lengthWords(this.i.locale(), choice) : this.write(choice, item),
    );
  }
  /** A length as the card asks it, or the way the child has to say it. */
  private lengthText(item: ClockItem, side: 'asked' | 'answer') {
    const { hours, minutes } = lengthParts(item.length!);
    const split = `${hours} h ${minutes} ${this.t('minutesUnit')}`;
    const plain = this.t('minutesLong', { n: item.length! });
    if (item.ask === 'minutes') return side === 'asked' ? split : plain;
    if (side === 'asked') return plain;
    return item.ask === 'words' ? lengthWords(this.i.locale(), item.length!) : split;
  }
  protected turnTitle(item: ClockItem) {
    if (item.visits) return this.t('visitsName');
    if (item.off) return this.t('offName');
    if (item.before) return this.eventName(item.event);
    // "The market lasts 45 minutes", not "The market opens".
    if (item.length !== undefined && (item.event === 'market' || item.event === 'school'))
      return this.t(`long_${item.event}`);
    return this.eventName(item.event);
  }
  /** Pip asks about the visitors: their own faces would give away who comes last. */
  protected readonly cardFace = computed<EventId>(() =>
    this.item().visits ? 'midnight' : this.item().event,
  );
  protected typedDisplay() {
    const round = this.round();
    return { hours: round.hours || '–', minutes: round.minutes.padEnd(2, '–') };
  }
  protected newFriendNames() {
    return this.round()
      .newFriends.map((event) => this.friendName(event))
      .join(', ');
  }

  protected selectPace(pace: ClockPace) {
    this.pace.set(pace);
    if (!this.started()) return;
    if (pace === 'off') {
      this.candle.clear();
      if (this.round().candle === 'lit') this.round.update((r) => ({ ...r, candle: 'none' }));
    }
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play(CLOCK_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
  }

  private beginTurn() {
    this.mood();
    this.announce();
    this.startCandle();
    if (this.round().golden && this.round().index > 0) this.sounds.play('golden');
    this.armIdle();
    this.focusControls();
  }

  /** At the start of a turn: what the hands show, as sentences for screen readers. */
  private announce() {
    const item = this.item();
    if (item.visits) {
      this.status.set({ key: 'visitsFirst' });
      return;
    }
    if (item.task === 'length') {
      this.status.set({ key: 'lastsAsk', values: { time: this.lengthText(item, 'asked') } });
      return;
    }
    if (item.task === 'set') {
      this.status.set({ key: 'sceneSet', values: { now: digital(this.round().dial) } });
      return;
    }
    this.status.set({
      key: item.task === 'until' ? (item.back ? 'agoAsk' : 'untilAsk') : 'readAsk',
      values:
        item.task === 'until'
          ? { start: this.write(item.start!, item), end: this.write(item.time, item) }
          : {},
      extras: handParts(wrapDial(shownTime(item))).slice(0, item.lone ? 1 : undefined),
    });
  }

  private describeHands(dial: number) {
    return handParts(dial)
      .map((part) => this.t(part.key, part.values))
      .join(' ');
  }

  // ---- Setting the hands -------------------------------------------------------------------

  protected setDial(dial: number) {
    if (!this.playing() || !this.winds()) return;
    const next = wrapDial(dial);
    if (next === this.round().dial) return;
    this.round.update((round) => ({ ...round, dial: next }));
    this.sounds.play(next % 10 ? 'tock' : 'tick');
    this.armIdle();
  }
  protected moveHour(hours: number) {
    this.setDial(this.round().dial + hours * 60);
  }
  protected moveMinute(minutes: number) {
    this.setDial(this.round().dial + minutes);
  }

  protected ring() {
    if (!this.playing() || this.task() !== 'set') return;
    const result = checkSet(this.item(), this.round().dial);
    if (result === 'right') this.solve();
    else {
      const { before, off, length } = this.item();
      this.miss(before ? 'before' : off ? 'off' : length === undefined ? result : 'end');
    }
  }

  // ---- Reading the clock -------------------------------------------------------------------

  protected pick(time: number) {
    if (this.playing() && this.task() === 'length') {
      if (time === this.item().length) this.solve();
      else this.miss('length');
      return;
    }
    if (!this.playing() || this.task() !== 'pick') return;
    const item = this.item();
    const right = item.show === 'digital24' ? time === item.time : sameOnDial(time, item.time);
    if (right) {
      this.solve();
      return;
    }
    if (item.lone || item.mirror) {
      this.miss(item.lone ? 'lone' : 'mirror');
      return;
    }
    const pickedHour =
      item.show === 'digital24' ? Math.floor(time / 60) : Math.floor(wrapDial(time) / 60);
    const wantHour =
      item.show === 'digital24' ? Math.floor(item.time / 60) : Math.floor(wrapDial(item.time) / 60);
    const sameMinutes = minuteOf(time) === minuteOf(item.time);
    this.miss(
      item.show === 'digital24' && sameMinutes && pickedHour % 12 === wantHour % 12
        ? 'day'
        : sameMinutes
          ? 'hour'
          : 'minute',
    );
  }

  protected typeDigit(digit: number) {
    if (!this.playing()) return;
    this.sounds.play('key');
    const kind = this.padKind();
    if (kind === 'minutes') {
      this.round.update((round) =>
        round.typed.length >= 3
          ? round
          : { ...round, typed: (round.typed + digit).replace(/^0+(?=\d)/, '') },
      );
      return;
    }
    if (!kind) return;
    const split = kind === 'split';
    const twentyFour = formatOf(this.item()) === '24';
    this.round.update((round) => {
      if (round.field === 'hours') {
        const hours = round.hours + digit;
        if (hours.length > 2 || Number(hours) > (twentyFour ? 23 : 12)) return round;
        // Move on once the hour cannot grow: 3 is 3 o'clock on the 12-hour clock, 1 may be 12.
        // A length has one digit of hours.
        const done = split || hours.length === 2 || Number(hours) * 10 > (twentyFour ? 23 : 12);
        return { ...round, hours, field: done ? 'minutes' : 'hours' };
      }
      if (round.minutes.length >= 2) return round;
      if (round.minutes.length === 0 && digit > 5) return round;
      return { ...round, minutes: round.minutes + digit };
    });
  }

  protected eraseDigit() {
    if (!this.playing()) return;
    this.round.update((round) => {
      if (this.padKind() === 'minutes') return { ...round, typed: round.typed.slice(0, -1) };
      if (round.minutes) return { ...round, minutes: round.minutes.slice(0, -1) };
      return { ...round, field: 'hours', hours: round.hours.slice(0, -1) };
    });
  }

  protected submitTyped() {
    if (!this.playing()) return;
    const round = this.round();
    const item = this.item();
    if (item.task === 'until') {
      if (!round.typed) return;
      if (this.pendingHop()) {
        this.sizeHop(Number(round.typed));
        return;
      }
      if (Number(round.typed) === untilMinutes(item)) this.solve();
      else this.miss(this.allHopsDone() ? 'add' : 'until');
      return;
    }
    if (this.padKind() === 'minutes') {
      if (round.typed) this.answerLength(checkMinutes(item.length!, Number(round.typed)));
      return;
    }
    if (!this.padKind()) return;
    if (round.field === 'hours') {
      if (round.hours) this.round.update((r) => ({ ...r, field: 'minutes' }));
      return;
    }
    if (this.padKind() === 'split') {
      if (round.minutes)
        this.answerLength(checkHours(item.length!, Number(round.hours), Number(round.minutes)));
      return;
    }
    if (round.minutes.length < 2) return;
    const result = checkTyped(item, Number(round.hours), Number(round.minutes));
    if (result === 'right') this.solve();
    else this.miss(result);
  }

  private answerLength(result: ReturnType<typeof checkMinutes>) {
    if (result === 'right') this.solve();
    else this.miss(result === 'hundred' ? 'hundred' : 'length');
  }

  // ---- Visitors in order -------------------------------------------------------------------

  /** A tap on a visitor: the first who is still to come is placed, and the day moves on. */
  protected tapVisitor(friend: EventId) {
    const round = this.round();
    const { visits } = this.item();
    if (!visits || !this.playing() || round.placed.includes(friend)) return;
    const result = checkVisit(visits, round.placed, friend);
    if (result !== 'right') {
      this.miss(result === 'hour' ? 'visitHour' : 'visitMinutes');
      return;
    }
    const visit = visits.find((other) => other.friend === friend)!;
    const placed = [...round.placed, friend];
    this.round.set({ ...round, placed, dial: wrapDial(visit.time) });
    if (placed.length === visits.length) {
      this.solve();
      return;
    }
    this.status.set({
      key: 'visitRight',
      values: { name: capitalized(this.friendName(friend)), time: this.visitTime(visit) },
    });
    this.sounds.play('tick');
    this.sounds.play('chime', placed.length, 0.1);
    this.armIdle();
  }

  private visitTime(visit: Visit) {
    const { time, part } = visitText(this.i.locale(), visit);
    return part ? `${time} ${part}` : time;
  }

  /** What the pad has so far, as the screen reader hears it: "3:0" or "35". */
  protected typedValue() {
    const round = this.round();
    if (this.padKind() === 'minutes') return round.typed;
    return round.field === 'minutes' ? `${round.hours}:${round.minutes}` : round.hours;
  }

  // ---- Building the hops -------------------------------------------------------------------

  /** A tap on a stop of the time line: the next hop lands there, or the rule says where. */
  protected tapStop(time: number) {
    const line = this.hopLine();
    if (!line || !this.playing() || this.pendingHop()) return;
    const round = this.round();
    const result = tapHop(line, round.hops.length, time);
    if (result === 'behind') return;
    this.armIdle();
    if (result !== 'right') {
      this.round.set({ ...round, hopTried: [...round.hopTried, time] });
      this.status.set({
        key:
          result === 'hourByHour'
            ? 'hopHourByHour'
            : line.way === 'back'
              ? 'hopBackFullHour'
              : 'hopFullHour',
      });
      this.sounds.play('tock');
      return;
    }
    this.round.set({
      ...round,
      hops: [...round.hops, { to: time, size: null }],
      hopTried: [],
      typed: '',
    });
    this.status.set({ key: 'hopAsk', values: { time: this.write(time, this.item()) } });
    this.sounds.play('tick');
    this.focusPad();
  }

  /** The size typed for the hop just placed. A wrong size is a slip, told by its rule. */
  private sizeHop(size: number) {
    const line = this.hopLine()!;
    const round = this.round();
    const index = round.hops.length - 1;
    if (size !== hopSize(line, index)) {
      this.miss('hop');
      return;
    }
    const hops = round.hops.map((hop, at) => (at === index ? { ...hop, size } : hop));
    this.round.set({ ...round, hops, typed: '' });
    const done = hopsDone(line, hops);
    this.status.set(done ? { key: 'hopsAdd' } : { key: 'hopRight', values: { n: size } });
    this.sounds.play('chime', index, 0);
    this.armIdle();
  }

  // ---- Right and wrong ---------------------------------------------------------------------

  private miss(result: Slip) {
    const round = this.round();
    const item = this.item();
    const reading = item.task === 'pick' || item.task === 'type';
    const queued =
      round.slips === 0 && !round.repeat
        ? withRepeat(round.items, round.index, round.repeats)
        : null;
    const help: Round['help'] =
      result === 'hour' || result === 'both' || result === 'lone'
        ? 'hour'
        : result === 'minute'
          ? 'fives'
          : 'none';
    this.round.set({
      ...round,
      items: queued ?? round.items,
      repeats: round.repeats + (queued ? 1 : 0),
      slips: round.slips + 1,
      streak: 0,
      golden: false,
      help,
      hours: '',
      minutes: '',
      field: 'hours',
      typed: '',
      wobbles: round.wobbles + 1,
    });
    const key = this.missKey(result, item, reading);
    const extras = queued ? [{ key: 'comeBack' as const }] : [];
    this.status.set({ key, values: this.missValues(result, item), extras });
    this.sounds.play('slip');
    this.mood();
    this.armIdle();
  }

  private missValues(result: string, item: ClockItem): Record<string, string> {
    const write = (time: number) => this.write(time, item);
    const line = this.hopLine();
    if (result === 'hop' && line) {
      const index = this.round().hops.length - 1;
      return { from: write(hopAt(line, index)), to: write(line.stops[index + 1]) };
    }
    const start = item.start ?? item.time;
    if (item.back)
      return {
        end: write(item.time),
        hour: write(addMinutes(item.time, -minuteOf(item.time))),
      };
    return { start: write(start), hour: write(nextFullHour(start)) };
  }

  private missKey(result: Slip, item: ClockItem, reading: boolean): ClockMessageKey {
    if (result === 'length') return 'wrongLength';
    if (result === 'hundred') return 'wrongHundred';
    if (result === 'end') return 'wrongEnd';
    if (result === 'before') return 'wrongBefore';
    if (result === 'off') return item.off! < 0 ? 'wrongSlow' : 'wrongFast';
    if (result === 'lone') return 'wrongLone';
    if (result === 'mirror') return 'wrongMirror';
    if (result === 'visitHour') return 'wrongVisitHour';
    if (result === 'visitMinutes') return 'wrongVisitMinutes';
    if (result === 'hop') {
      const line = this.hopLine()!;
      if (hopKind(line, this.round().hops.length - 1) === 'hour') return 'hopHour';
      return line.way === 'back' ? 'hopCountBack' : 'hopCount';
    }
    if (result === 'add') return 'hopAdd';
    if (result === 'until') return item.back ? 'wrongAgo' : 'wrongUntil';
    if (result === 'day') return 'readDay';
    if (this.later() && result !== 'minute') return 'wrongLater';
    if (reading) return result === 'minute' ? 'readMinute' : 'readHour';
    if (result === 'minute') return item.step === 1 ? 'wrongMinuteOne' : 'wrongMinute';
    if (result === 'both') return 'wrongBoth';
    // The classic slip at half past (and German "halb") or "to" the hour: the hour after.
    const dialHour = Math.floor(this.round().dial / 60) % 12;
    const wantHour = Math.floor(wrapDial(item.time) / 60) % 12;
    const minute = minuteOf(item.time);
    if (minute < 30 || dialHour !== (wantHour + 1) % 12) return 'wrongHour';
    return minute === 30 ? 'wrongHalf' : 'wrongTo';
  }

  private solve() {
    this.candle.stop();
    this.stopIdle();
    this.guided.set(this.guidedTimes.add() < GUIDED_TIMES);
    const round = this.round();
    const item = this.item();
    const firstTry = round.slips === 0;
    const candle = round.candle === 'lit';
    const gain =
      turnPoints({
        firstTry,
        candle,
        golden: round.golden,
        midnight: this.midnight(),
        repeat: round.repeat,
      }) + (round.repeat ? 0 : this.chain.add(candle));
    const streak = firstTry && !round.repeat ? round.streak + 1 : round.repeat ? round.streak : 0;
    const fresh = this.scores.befriend(item.event);
    const badges = (
      [
        [firstTry && !round.repeat, 'badgeFirst'],
        [candle && !round.repeat, 'badgeCandle'],
        [fresh, 'badgeFriend'],
      ] as const
    )
      .filter(([earned]) => earned)
      .map(([, key]) => key);
    const planner = round.repeat
      ? round.planner
      : [
          ...round.planner,
          {
            event: item.event,
            name: this.turnTitle(item),
            text: this.plannerText(item),
            first: firstTry,
          },
        ];
    this.round.set({
      ...round,
      phase: 'solved',
      // The stopwatch ends on the length, so the hands show it once more.
      dial:
        item.task === 'length'
          ? wrapDial(item.length!)
          : this.ownDial()
            ? round.dial
            : wrapDial(item.time),
      help: 'none',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      firstTries: round.firstTries + (firstTry && !round.repeat ? 1 : 0),
      rung: round.rung + 1,
      planner,
      score: round.score + gain,
      gain,
      badges,
      newFriends: fresh ? [...round.newFriends, item.event] : round.newFriends,
      arriving: item.event,
      rings: round.rings + 1,
    });
    const extras: Status['extras'] = [
      ...(firstTry && !round.repeat ? [{ key: 'firstTryBonus' as const }] : []),
      ...(candle && !round.repeat ? [{ key: 'candleBonus' as const }] : []),
      ...(streak === GOLDEN_STREAK ? [{ key: 'goldenStart' as const }] : []),
      ...(fresh
        ? [
            {
              key: 'newFriend' as const,
              values: { name: capitalized(this.friendName(item.event)) },
            },
          ]
        : []),
    ];
    this.status.set({ ...this.rightStatus(item), extras });
    this.sounds.play('bell');
    this.sounds.play('hoot', 0, 0.7);
    this.sounds.play('chime', streak, 0.15);
    if (fresh) this.sounds.play('flutter');
    this.mood();
    this.timer = setTimeout(() => this.advance(), SOLVE_DELAY);
  }

  private rightStatus(item: ClockItem): Status {
    if (item.visits) {
      const [a, b, c] = inOrder(item.visits).map(({ friend }) => this.friendName(friend));
      return { key: 'rightVisits', values: { a, b, c } };
    }
    if (item.task === 'length') {
      const time =
        item.ask === 'minutes' ? this.lengthText(item, 'asked') : this.lengthText(item, 'answer');
      return { key: 'rightLength', values: { n: item.length!, time } };
    }
    if (item.task === 'until') {
      const time = `${untilMinutes(item)} ${this.t('minutesUnit')}`;
      return { key: item.back ? 'rightAgo' : 'rightUntil', values: { time } };
    }
    const time = this.write(item.time, item);
    if (item.before) return { key: 'rightBefore', values: { time } };
    if (item.length !== undefined) return { key: 'rightEnd', values: { time } };
    return { key: 'right', values: { event: this.eventName(item.event), time } };
  }

  private plannerText(item: ClockItem) {
    const format = formatOf(item);
    if (item.visits)
      return inOrder(item.visits)
        .map(({ time }) => digital(time, '24'))
        .join(' · ');
    if (item.task === 'length') {
      const { hours, minutes } = lengthParts(item.length!);
      const unit = this.t('minutesUnit');
      return `${item.length} ${unit} = ${hours} h ${minutes} ${unit}`;
    }
    if (item.before) return `${digital(item.time)} → ${digital(item.start!)}`;
    if (item.task === 'until')
      return `${digital(item.start!, format)} → ${digital(item.time, format)} · ${minutesBetween(item.start!, item.time)} ${this.t('minutesUnit')}`;
    return digital(item.time, format === '24' ? '24' : '12');
  }

  /** Moves on to the next time now instead of waiting. */
  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'solved') return;
    if (round.index + 1 < round.items.length) {
      this.round.set(this.turnState(round, round.index + 1));
      this.beginTurn();
      return;
    }
    this.finish(round);
  }

  private finish(round: Round) {
    this.round.set({ ...round, phase: 'complete', arriving: null });
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.levelId(), round.score));
    const fanfare = this.music.win(this.stars());
    if (this.newBest()) this.sounds.play('best', 0, fanfare / 1000 + 0.2);
    this.status.set(null);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- The candle --------------------------------------------------------------------------

  private startCandle() {
    // A time that comes back pays no candle bonus, so none is lit.
    const seconds = this.round().repeat ? 0 : turnCandleSeconds(this.pace(), this.item());
    this.round.update((round) => ({ ...round, candle: seconds ? 'lit' : 'none' }));
    this.candle.start(seconds);
  }

  /** The band plays everything on a golden streak and for the last time of the day. */
  private mood() {
    const round = this.round();
    if (round.phase === 'complete') return;
    this.music.intensity(
      round.streak >= GOLDEN_STREAK || round.index === round.items.length - 1 ? 2 : 1,
    );
  }

  private stopTimers() {
    this.stopIdle();
    clearTimeout(this.timer);
    this.candle.stop();
  }

  /** Digits type on the pad; Enter rings the bell or confirms the typed time. */
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!this.playing() || this.coaching()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('textarea, select, input')) return;
    const task = this.task();
    const pad = this.padKind() !== null;
    if (pad && /^\d$/.test(event.key)) {
      event.preventDefault();
      this.typeDigit(Number(event.key));
    } else if (pad && event.key === 'Backspace') {
      event.preventDefault();
      this.eraseDigit();
    } else if (event.key === 'Enter' && !target?.closest('button, a')) {
      event.preventDefault();
      if (task === 'set') this.ring();
      else if (pad) this.submitTyped();
    }
  }

  protected openHelp() {
    if (this.coaching()) return;
    this.stopIdle();
    this.candle.hold('coach');
    this.music.pause();
    this.coaching.set(true);
  }

  protected closeHelp() {
    this.coaching.set(false);
    this.music.resume();
    this.candle.release('coach');
    if (this.round().phase !== 'play') return;
    this.armIdle();
    this.focusControls();
  }

  private armIdle() {
    this.stopIdle();
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  private stopIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }

  protected statusText() {
    const status = this.status();
    if (!status) return '';
    return [
      this.t(status.key, status.values),
      ...(status.extras ?? []).map((extra) => this.t(extra.key, extra.values)),
    ].join(' ');
  }

  private focusPad() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('ui-number-pad .key')
        ?.focus({ preventScroll: true }),
    );
  }

  private focusControls() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.hand-button, .choice, .visitor, ui-number-pad .key')
        ?.focus({ preventScroll: true }),
    );
  }

  private turnState(round: Round, index: number): Round {
    const item = round.items[index];
    return {
      ...round,
      index,
      phase: 'play',
      dial: startDial(item),
      slips: 0,
      repeat: index >= round.base - 1 && index < round.items.length - 1,
      choices:
        item.task === 'pick'
          ? timeChoices(item, this.random)
          : item.ask === 'words'
            ? lengthChoices(item.length!, this.random)
            : [],
      hours: '',
      minutes: '',
      field: 'hours',
      typed: '',
      help: 'none',
      hops: [],
      hopTried: [],
      placed: [],
      candle: 'none',
      golden: round.streak >= GOLDEN_STREAK,
      gain: 0,
      badges: [],
      arriving: null,
    };
  }

  private fresh(): Round {
    const items = createRound(this.stage(), this.random);
    const base: Round = {
      items,
      base: items.length,
      index: 0,
      phase: 'play',
      dial: 0,
      slips: 0,
      repeat: false,
      repeats: 0,
      choices: [],
      hours: '',
      minutes: '',
      field: 'hours',
      typed: '',
      help: 'none',
      hops: [],
      hopTried: [],
      placed: [],
      candle: 'none',
      streak: 0,
      bestStreak: 0,
      golden: false,
      firstTries: 0,
      rung: 0,
      planner: [],
      score: 0,
      gain: 0,
      badges: [],
      newFriends: [],
      arriving: null,
      rings: 0,
      wobbles: 0,
    };
    return this.turnState(base, 0);
  }
}
