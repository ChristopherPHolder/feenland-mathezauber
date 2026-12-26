import { DOCUMENT } from '@angular/common';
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
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { whenSceneShows } from '../../shared/three/scene-loading';
import { ChartChange, MeadowChart } from './meadow-chart';
import {
  advance,
  CountRules,
  CountState,
  crossingTime,
  MEADOW_PACES,
  MeadowPace,
  mothOut,
  parseMeadowPace,
  spotMoth,
  startCount,
  tapTally,
} from './meadow-count';
import { MeadowCritter } from './meadow-critter';
import { MeadowDemo } from './meadow-demo';
import { MeadowFrame, MeadowRoom } from './meadow-frame';
import {
  answerPoints,
  axisTop,
  chartMistakes,
  createRound,
  encoreQuestion,
  FIREFLY_STREAK,
  fromFewest,
  Help,
  isMastered,
  makeQuestions,
  meadowPosition,
  meadowStage,
  meadowStages,
  mixUp,
  POINTS,
  Question,
  questionHelp,
  roundStars,
  Sheet,
  Species,
  STICKERS,
  tallyGroups,
  Visitor,
} from './meadow-stages';
import { meadowLevels, TOTAL_STAGES } from './meadow-levels';
import { meadowText, MeadowMessageKey } from './meadow-messages';
import { MeadowScene } from './meadow-scene';
import { MeadowScores } from './meadow-scores';
import { MeadowSounds } from './meadow-sounds';
import { saved } from '../../core/saved';
import { MEADOW_MUSIC } from './meadow-music';

type Note = { readonly key: MeadowMessageKey; readonly values?: Record<string, string | number> };
type Phase = 'count' | 'chart' | 'ask' | 'page';
type Reward = 'right' | 'chart' | 'fireflies' | 'page';

interface Counters {
  readonly counted: number;
  readonly rights: number;
  readonly slips: number;
  readonly moth: number;
}

interface Round {
  readonly sheets: readonly Sheet[];
  readonly index: number;
  readonly phase: Phase;
  readonly count: CountState | null;
  /** The numbers on the chart: the child's tally after a count, Fern's numbers otherwise. */
  readonly values: readonly number[];
  /** The chart the child is drawing, or drew. */
  readonly drawn: readonly number[];
  readonly questions: readonly Question[];
  readonly question: number;
  /** The first question missed on this page: one more like it comes at the end of the page. */
  readonly missed: Question | null;
  /** This page already had its extra question. */
  readonly encored: boolean;
  readonly entry: string;
  /** From the fewest to the most: the ones tapped so far, all of them right. */
  readonly ordered: readonly number[];
  /** Slips on the current chart or question. */
  readonly slips: number;
  readonly help: Help | null;
  /** Chart rows the last check found off. */
  readonly wrong: readonly number[];
  readonly score: number;
  readonly gain: number;
  readonly badges: readonly MeadowMessageKey[];
  readonly reward: Reward | null;
  readonly streak: number;
  readonly bestStreak: number;
  readonly firstTries: number;
  readonly tries: number;
  readonly counted: number;
  readonly stickers: readonly Visitor[];
  readonly complete: boolean;
  readonly counters: Counters;
  readonly note: Note | null;
  /** The last chart the child made (or tally they kept), for Fern's notebook at the end. */
  readonly made: MadeChart | null;
}

interface MadeChart {
  readonly kinds: readonly Species[];
  readonly values: readonly number[];
  readonly chart: 'tally' | 'picture' | 'bar';
  readonly scale: number;
  readonly top: number;
}

const PACE_KEY = 'feenland.meadow-pace.v1';
const GUIDE_KEY = 'feenland.meadow-guided.v1';
/** Answers on a device before the "tap here next" hop only comes back when the child waits. */
const GUIDED_ANSWERS = 4;
const IDLE_GUIDE = 6000;
const TICK = 100;
/** How long the cheer shows before the next question. */
const NEXT_QUESTION = 1500;
/** The page card waits this long for a tap on Next page, then turns the page itself. */
const NEXT_PAGE = 5000;
const BANNER_TIME = 2600;
const NO_COUNTERS: Counters = { counted: 0, rights: 0, slips: 0, moth: 0 };
const CHART_KEYS: Record<'tally' | 'picture' | 'bar', MeadowMessageKey> = {
  tally: 'chartTally',
  picture: 'chartPicture',
  bar: 'chartBar',
};

const CLAIM_CHOICES: readonly { answer: number; sign: string; label: MeadowMessageKey }[] = [
  { answer: 1, sign: '✓', label: 'claimTrue' },
  { answer: 0, sign: '✗', label: 'claimFalse' },
];

@Component({
  selector: 'app-meadow',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    GameHeader,
    ThreeStage,
    NumberPad,
    RewardBurst,
    CoachDialog,
    MeadowChart,
    MeadowCritter,
    MeadowDemo,
    MeadowScene,
    PaceChooser,
    PlayBar,
  ],
  providers: [GameMusic, MeadowSounds],
  templateUrl: './meadow.html',
  styleUrls: ['./meadow.css', './meadow-play.css', './meadow-fit.css'],
  host: {
    '[class.showing]': 'playing()',
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class Meadow {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly sounds = inject(MeadowSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(MeadowScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  /** Swapped for a seeded random in tests and screenshots. */
  private random: () => number = Math.random;

  protected readonly total = TOTAL_STAGES;
  protected readonly stickers = STICKERS;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => meadowStage(this.params()?.get('id')) ?? meadowStage('meadow-1')!,
  );
  protected readonly levelId = computed(() => `meadow-${this.stage().stage}`);
  protected readonly position = computed(() => meadowPosition(this.stage()));
  protected readonly levelLinks = meadowStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `meadow-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = meadowStages[this.position()];
    return next ? ['/adventure', `meadow-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** A round is on: the meadow fills the screen. */
  protected readonly playing = computed(() => this.started() && !this.round().complete);
  /** What the bars and the controls cover of the meadow. */
  protected readonly room = signal<MeadowRoom>({ top: 0, right: 0, bottom: 0, left: 0 });
  protected readonly paces = MEADOW_PACES;
  protected readonly pace = saved(PACE_KEY, parseMeadowPace, { format: 'text' });
  /** The game clock in seconds, moved on by the ticker while a count runs. */
  protected readonly now = signal(0);
  protected readonly coachOpen = signal(false);
  protected readonly banner = signal<MeadowMessageKey | null>(null);
  protected readonly newBest = signal(false);
  /** The first answers on a device always show what to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_ANSWERS);
  private readonly idle = signal(false);

  protected readonly sheet = computed(() => this.round().sheets[this.round().index]);
  protected readonly plan = computed(() => this.sheet().plan);
  protected readonly phase = computed(() => this.round().phase);
  protected readonly kinds = computed(() => this.sheet().kinds);
  protected readonly names = computed(() => this.kinds().map((kind) => this.t(kind)));
  protected readonly top = computed(() => axisTop(this.plan(), this.round().values));
  protected readonly tally = computed(() => this.round().count?.tally ?? this.round().values);
  protected readonly fireflies = computed(() => this.round().streak >= FIREFLY_STREAK);
  protected readonly question = computed<Question | undefined>(
    () => this.round().questions[this.round().question],
  );
  protected readonly picking = computed(() => {
    const kind = this.question()?.kind;
    return kind === 'most' || kind === 'least' || kind === 'who' || kind === 'order';
  });
  private readonly typing = computed(() => !this.picking() && !this.judging());
  /** Something Fern says: true or not? */
  protected readonly judging = computed(() => this.question()?.kind === 'claim');
  protected readonly claimChoices = CLAIM_CHOICES;
  protected readonly example = computed(() => meadowLevels[this.position() - 1]?.example as string);
  /** The leaf stays on its bar until the first question of the page is answered. */
  protected readonly covered = computed(() => {
    const round = this.round();
    const question = this.question();
    if (round.phase !== 'ask' || question?.kind !== 'hidden' || round.reward) return -1;
    return question.a;
  });
  protected readonly mothFlying = computed(() => {
    const count = this.round().count;
    return this.phase() === 'count' && !!count && mothOut(count);
  });
  protected readonly stars = computed(() =>
    roundStars(this.round().firstTries, this.round().tries),
  );
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.round().firstTries, this.round().tries),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly tipKey = computed(() => `tip${this.stage().stage}` as MeadowMessageKey);
  /** The chart in the controls: the one being drawn, the one being read, or the tally. */
  protected readonly chartValues = computed(() =>
    this.phase() === 'chart' ? this.round().drawn : this.round().values,
  );
  protected readonly chartKind = computed(() =>
    this.phase() === 'chart' || this.plan().draw || !this.plan().count
      ? this.plan().chart
      : 'tally',
  );
  /** Which controls hop to say "tap one of these": while learning, or after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    switch (this.phase()) {
      case 'count':
        return 'tally';
      case 'chart':
        return 'chart';
      case 'ask':
        return this.round().reward ? null : this.typing() ? 'pad' : 'choices';
      default:
        return 'next';
    }
  });
  protected readonly frame = computed<MeadowFrame>(() => {
    const round = this.round();
    const phase = round.complete ? 'done' : round.phase;
    return {
      phase,
      clock: this.now(),
      running: this.ticking(),
      walkers: (round.count?.walkers ?? []).map((walker) => ({
        id: walker.id,
        kind: walker.kind,
        start: walker.start,
        duration: walker.duration,
        waits: walker.waits,
        counted: walker.counted,
      })),
      kinds: this.kinds(),
      values:
        phase === 'count'
          ? this.tally()
          : this.chartValues().map((value, index) => (index === this.covered() ? 0 : value)),
      chart: phase === 'count' ? 'tally' : this.chartKind(),
      scale: this.plan().scale,
      top: this.top(),
      highlight: round.help?.highlight ?? round.wrong,
      gap: !!round.help?.gap,
      covered: this.covered(),
      fireflies: this.fireflies(),
      counted: round.counters.counted,
      rights: round.counters.rights,
      slips: round.counters.slips,
      moth: round.counters.moth,
      room: this.room(),
    };
  });
  protected readonly loadWorld = earlyWorld<MeadowFrame>(() =>
    import('./meadow-world').then((m) => m.MeadowWorld),
  );
  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.reward || round.complete) return null;
    const cheers: Record<Reward, MeadowMessageKey> = {
      right: 'rewardRight',
      chart: 'rewardChart',
      fireflies: 'rewardFireflies',
      page: 'rewardPage',
    };
    const kind: RewardBurstKind =
      round.reward === 'page' ? 'big' : round.reward === 'fireflies' ? 'golden' : 'plain';
    return {
      kind,
      cheer: this.t(cheers[round.reward]),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
      badges: round.badges.map((key) => this.t(key)),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything while
   * the fireflies are lit or on the last page. Null once the round is done, for the fanfare.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const round = this.round();
    if (round.complete) return null;
    return this.fireflies() || round.index === round.sheets.length - 1 ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');
  private readonly ticking = signal(false);
  private ticker?: ReturnType<typeof setInterval>;
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  private clockBase = 0;
  private clockAt = 0;
  /** The round's first moment waits until the 3D scene is out from behind its loader. */
  private readonly whenSceneShows = whenSceneShows();

  constructor() {
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(MEADOW_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The camera frames the part of the meadow the bars and the controls leave free.
    effect((cleanup) => {
      const field = this.field()?.nativeElement;
      if (!field || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure(field));
      observer.observe(field);
      observer.observe(this.host.nativeElement);
      cleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  private measure(field: HTMLElement) {
    const page = this.host.nativeElement.getBoundingClientRect();
    const box = field.getBoundingClientRect();
    // On a phone held sideways the chart takes the meadow's place: the camera stays as it was.
    if (!box.width || !box.height) return;
    // In steps, so that a line more in the controls does not nudge the camera twice.
    const step = (size: number) => Math.max(0, Math.round(size / 8) * 8);
    const next = {
      top: step(box.top - page.top),
      right: step(page.right - box.right),
      bottom: step(page.bottom - box.bottom),
      left: step(box.left - page.left),
    };
    const now = this.room();
    if (
      next.top !== now.top ||
      next.right !== now.right ||
      next.bottom !== now.bottom ||
      next.left !== now.left
    )
      this.room.set(next);
  }

  protected t(key: MeadowMessageKey, values: Record<string, string | number> = {}) {
    return meadowText(this.i.locale(), key, values);
  }

  protected levelKey(stage: number) {
    return `meadow${stage}` as MessageKey;
  }

  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceWaits')
          : this.t('paceSeconds', { n: this.i.format(this.paceSeconds(option.id)) }),
    })),
  );

  protected paceSeconds(pace: MeadowPace) {
    return MEADOW_PACES.find((option) => option.id === pace)?.gap ?? 0;
  }

  protected selectPace(pace: MeadowPace) {
    this.pace.set(pace);
  }

  protected play() {
    this.stopTimers();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play(MEADOW_MUSIC, 1);
    this.sounds.play('start');
    this.startSheet(0);
    this.armIdle();
  }

  // ---- Sheets -------------------------------------------------------------------------------

  private startSheet(index: number) {
    const sheet = this.round().sheets[index];
    if (index > 0 && index === this.round().sheets.length - 1) this.sounds.play('last');
    if (sheet.plan.count) {
      this.clockBase = 0;
      this.now.set(0);
      this.patch({
        index,
        phase: 'count',
        count: startCount(sheet, 0),
        values: sheet.kinds.map(() => 0),
        drawn: sheet.kinds.map(() => 0),
        questions: [],
        question: 0,
        missed: null,
        encored: false,
        entry: '',
        ordered: [],
        slips: 0,
        help: null,
        wrong: [],
        reward: null,
        note: null,
      });
      this.startClock();
      this.focus('.tally-button');
    } else if (sheet.plan.fix) {
      this.patch({
        index,
        phase: 'chart',
        count: null,
        values: sheet.values,
        drawn: mixUp(sheet.values, sheet.plan, this.random),
        questions: [],
        question: 0,
        missed: null,
        encored: false,
        entry: '',
        ordered: [],
        slips: 0,
        help: null,
        wrong: [],
        reward: null,
        note: { key: 'fixIntro' },
      });
      this.focusChart();
    } else {
      this.patch({
        index,
        phase: 'ask',
        count: null,
        values: sheet.values,
        drawn: sheet.values,
        questions: makeQuestions(sheet.plan.questions, sheet.values, this.random),
        question: 0,
        missed: null,
        encored: false,
        entry: '',
        ordered: [],
        slips: 0,
        help: null,
        wrong: [],
        reward: null,
        note: { key: 'readIntro' },
      });
      this.focusAnswer();
    }
  }

  // ---- Counting -----------------------------------------------------------------------------

  private rules(): CountRules {
    const view = this.document.defaultView;
    const calm =
      this.document.documentElement.classList.contains('calm-motion') ||
      !!view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return { pace: this.pace(), calm };
  }

  private clock() {
    return this.ticking() ? this.clockBase + (Date.now() - this.clockAt) / 1000 : this.clockBase;
  }

  /** The creatures set off once the meadow is in view, not behind its loader. */
  private startClock() {
    if (this.ticking()) return;
    this.whenSceneShows(() => {
      this.clockAt = Date.now();
      this.ticking.set(true);
      clearInterval(this.ticker);
      this.ticker = setInterval(() => this.tick(), TICK);
    });
  }

  private stopClock() {
    this.whenSceneShows.cancel();
    if (!this.ticking()) return;
    this.clockBase = this.clock();
    this.ticking.set(false);
    clearInterval(this.ticker);
    this.ticker = undefined;
  }

  private tick() {
    const round = this.round();
    if (round.phase !== 'count' || !round.count) return this.stopClock();
    const now = this.clock();
    this.now.set(now);
    const before = round.count;
    const count = advance(before, this.sheet(), now, this.rules());
    if (count === before) return;
    if (count.moth === 'out' && before.moth === 'away') this.sounds.play('moth');
    this.round.update((r) => ({ ...r, count }));
    if (count.done) this.endCount(count);
  }

  /** A tap on a tally button. */
  protected tap(category: number) {
    const round = this.round();
    if (round.phase !== 'count' || !round.count) return;
    const now = this.clock();
    const result = tapTally(round.count, this.sheet(), category, now, this.rules());
    if (result.result === 'counted') {
      const n = result.state.tally[category];
      const fresh = this.scores.see(result.walker.kind);
      this.sounds.play(n % 5 === 0 ? 'bundle' : 'tick', n);
      this.patch({
        count: result.state,
        score: round.score + POINTS.counted,
        counted: round.counted + 1,
        stickers: fresh ? [...round.stickers, result.walker.kind] : round.stickers,
        counters: { ...round.counters, counted: round.counters.counted + 1 },
        note: { key: 'counted', values: { name: this.t(result.walker.kind), n } },
      });
      if (result.state.done) this.endCount(result.state);
      return;
    }
    this.sounds.play('oops');
    this.patch({
      count: result.state,
      counters:
        result.result === 'wrong'
          ? { ...round.counters, slips: round.counters.slips + 1 }
          : round.counters,
      note: { key: result.result === 'wrong' ? 'wrongTap' : 'emptyTap' },
    });
  }

  protected spot() {
    const round = this.round();
    if (!round.count) return;
    const count = spotMoth(round.count, this.clock());
    if (count === round.count) return;
    const fresh = this.scores.see('moth');
    this.sounds.play('moth');
    this.patch({
      count,
      score: round.score + POINTS.moth,
      stickers: fresh ? [...round.stickers, 'moth'] : round.stickers,
      counters: { ...round.counters, moth: round.counters.moth + 1 },
      note: { key: 'mothSpotted' },
    });
    this.focus('.tally-button');
  }

  private endCount(count: CountState) {
    this.stopClock();
    const plan = this.plan();
    const values = count.tally;
    const note: Note = !count.missed
      ? { key: 'allCounted' }
      : count.missed === 1
        ? { key: 'slippedOne' }
        : { key: 'slipped', values: { n: count.missed } };
    this.sounds.play('page');
    const made: MadeChart = {
      kinds: this.kinds(),
      values,
      chart: plan.draw ? plan.chart : 'tally',
      scale: plan.scale,
      top: axisTop(plan, values),
    };
    this.patch({ made });
    if (plan.fix) {
      // Fern draws this chart from the child's tally, with one mistake to find.
      const drawn = mixUp(values, plan, this.random);
      this.patch({ phase: 'chart', count, values, drawn, note: { key: 'fixIntro' } });
      this.focusChart();
    } else if (plan.draw) {
      this.patch({ phase: 'chart', count, values, drawn: values.map(() => 0), note });
      this.focusChart();
    } else {
      this.patch({
        phase: 'ask',
        count,
        values,
        drawn: values,
        questions: makeQuestions(plan.questions, values, this.random),
        question: 0,
        note,
      });
      this.focusAnswer();
    }
  }

  // ---- Drawing the chart --------------------------------------------------------------------

  protected setBar(change: ChartChange) {
    const round = this.round();
    if (round.phase !== 'chart') return;
    const drawn = round.drawn.map((value, i) => (i === change.index ? change.value : value));
    this.sounds.play('grow');
    this.patch({ drawn, wrong: round.wrong.filter((i) => i !== change.index) });
  }

  protected checkChart() {
    const round = this.round();
    if (round.phase !== 'chart' || round.reward) return;
    const mistakes = chartMistakes(round.drawn, round.values);
    if (mistakes.length && this.plan().fix) {
      // Finding Fern's mistake is the task: the help names the rule, never the row.
      this.sounds.play('oops');
      this.patch({
        slips: round.slips + 1,
        streak: 0,
        wrong: [],
        help: null,
        counters: { ...round.counters, slips: round.counters.slips + 1 },
        note: { key: round.slips ? 'fixWrongAgain' : 'fixWrong' },
      });
      return;
    }
    if (mistakes.length) {
      const first = mistakes[0];
      this.sounds.play('oops');
      this.patch({
        slips: round.slips + 1,
        streak: 0,
        wrong: mistakes,
        help: null,
        counters: { ...round.counters, slips: round.counters.slips + 1 },
        note: { key: 'chartWrong', values: { pa: this.plural(this.kinds()[first]) } },
      });
      return;
    }
    const firstTry = round.slips === 0;
    this.scoreRight(firstTry, true);
    this.timer = setTimeout(() => {
      const plan = this.plan();
      this.patch({
        phase: 'ask',
        questions: makeQuestions(plan.questions, this.round().values, this.random),
        question: 0,
        entry: '',
        ordered: [],
        slips: 0,
        reward: null,
        wrong: [],
        note: null,
      });
      this.focusAnswer();
    }, NEXT_QUESTION);
  }

  // ---- Fern's questions ---------------------------------------------------------------------

  protected type(digit: number) {
    if (this.phase() !== 'ask' || !this.typing() || this.round().reward) return;
    const entry = this.round().entry;
    if (entry.length >= 3) return;
    this.patch({ entry: entry === '0' ? String(digit) : entry + digit });
  }

  protected erase() {
    if (this.phase() !== 'ask') return;
    this.patch({ entry: this.round().entry.slice(0, -1) });
  }

  protected submit() {
    const round = this.round();
    if (round.phase !== 'ask' || !round.entry || !this.typing() || round.reward) return;
    this.answer(Number(round.entry));
  }

  protected pick(index: number) {
    if (this.phase() !== 'ask' || !this.picking() || this.round().reward) return;
    if (this.question()?.kind === 'order') this.place(index);
    else this.answer(index);
  }

  /** The next one from the fewest to the most. The right ones stay, whatever comes after. */
  private place(index: number) {
    const round = this.round();
    if (round.ordered.includes(index)) return;
    const order = fromFewest(round.values);
    if (order[round.ordered.length] !== index) return this.answer(-1);
    const ordered = [...round.ordered, index];
    this.patch({ ordered, help: null });
    if (ordered.length === order.length) return this.answer(order[0]);
    this.sounds.play('tick', ordered.length);
    this.patch({ note: { key: 'orderNext' } });
    this.focusAnswer();
  }

  protected judge(answer: number) {
    if (this.phase() !== 'ask' || !this.judging() || this.round().reward) return;
    this.answer(answer);
  }

  private answer(given: number) {
    const round = this.round();
    const question = this.question();
    if (!question) return;
    if (given !== question.answer) {
      this.sounds.play('oops');
      this.patch({
        slips: round.slips + 1,
        streak: 0,
        entry: '',
        help: questionHelp(question, this.chartKind(), given, round.values, this.plan().scale),
        missed: round.missed ?? (round.encored ? null : question),
        counters: { ...round.counters, slips: round.counters.slips + 1 },
        note: null,
      });
      return;
    }
    this.scoreRight(round.slips === 0, false);
    this.timer = setTimeout(() => this.nextQuestion(), NEXT_QUESTION);
  }

  /** A right chart or answer: points (doubled by the fireflies), the streak and the cheer. */
  private scoreRight(firstTry: boolean, chart: boolean) {
    const round = this.round();
    const doubled = this.fireflies() && firstTry;
    const gain = answerPoints(firstTry, this.fireflies(), chart);
    const streak = firstTry ? round.streak + 1 : round.streak;
    const lit = streak === FIREFLY_STREAK && round.streak < FIREFLY_STREAK;
    const badges: MeadowMessageKey[] = [];
    if (firstTry) badges.push('badgeFirst');
    if (doubled) badges.push('badgeDouble');
    this.patch({
      score: round.score + gain,
      gain,
      badges,
      reward: lit ? 'fireflies' : chart ? 'chart' : 'right',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      firstTries: round.firstTries + (firstTry ? 1 : 0),
      tries: round.tries + 1,
      help: null,
      wrong: [],
      entry: '',
      counters: { ...round.counters, rights: round.counters.rights + 1 },
      note: {
        key: chart
          ? this.plan().fix
            ? 'fixRight'
            : 'chartRight'
          : firstTry
            ? 'right'
            : 'rightAgain',
      },
    });
    if (this.guide.add() >= GUIDED_ANSWERS) this.learning.set(false);
    this.sounds.play('right', streak);
    if (lit) {
      this.sounds.play('fireflies');
      this.showBanner('firefliesBanner');
    }
  }

  private nextQuestion() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'ask') return;
    if (round.question + 1 < round.questions.length) {
      this.patch({
        question: round.question + 1,
        entry: '',
        ordered: [],
        slips: 0,
        help: null,
        reward: null,
        note: null,
      });
      this.focusAnswer();
      return;
    }
    // A missed question comes back once, as a new one of the same kind, right after the hint.
    if (round.missed && !round.encored) {
      this.patch({
        questions: [...round.questions, encoreQuestion(round.missed, round.values, this.random)],
        question: round.question + 1,
        missed: null,
        encored: true,
        entry: '',
        ordered: [],
        slips: 0,
        help: null,
        reward: null,
        note: { key: 'encore' },
      });
      this.focusAnswer();
      return;
    }
    // The page is done: a bonus, and Fern turns to the next page.
    this.sounds.play('chime');
    this.patch({
      phase: 'page',
      score: round.score + POINTS.page,
      gain: POINTS.page,
      badges: [],
      reward: 'page',
      help: null,
      note: null,
    });
    this.timer = setTimeout(() => this.nextPage(), NEXT_PAGE);
    this.focus('.next-page');
  }

  protected nextPage() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'page' || round.complete) return;
    if (round.index + 1 < round.sheets.length) {
      this.startSheet(round.index + 1);
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const best = this.scores.finish(this.levelId(), this.round().score);
    this.newBest.set(best);
    // The winner's fanfare by stars, then the new best once it has played.
    const ms = this.music.win(this.stars());
    if (best) this.sounds.play('best', 0, ms / 1000);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  private pageCheer() {
    return this.round().index + 1 < this.round().sheets.length
      ? this.t('nextPage')
      : this.t('done');
  }

  // ---- Text ---------------------------------------------------------------------------------

  protected plural(kind: Visitor) {
    return this.t(`${kind}s` as MeadowMessageKey);
  }

  private of(kind: Species) {
    return this.t(`${kind}sOf` as MeadowMessageKey);
  }

  protected questionText() {
    const question = this.question();
    if (!question) return '';
    const kinds = this.kinds();
    const a = kinds[question.a];
    const b = kinds[question.b];
    const c = kinds[question.c ?? -1];
    const values = {
      a: a ? this.of(a) : '',
      b: b ? this.of(b) : '',
      c: c ? this.of(c) : '',
      pa: a ? this.plural(a) : '',
      pb: b ? this.plural(b) : '',
      pc: c ? this.plural(c) : '',
      n: question.n === undefined ? '' : this.i.format(question.n),
    };
    const keys: Record<Question['kind'], MeadowMessageKey> = {
      howMany: 'qHowMany',
      most: 'qMost',
      least: 'qLeast',
      more: 'qMore',
      pair: 'qPair',
      total: 'qTotal',
      together: 'qTogether',
      fewer: 'qFewer',
      order: 'qOrder',
      who: 'qWho',
      claim: question.b < 0 ? 'qClaimNumber' : 'qClaimMore',
      past: 'qPast',
      hidden: 'qHidden',
      times: 'qTimes',
      even: 'qEven',
    };
    return this.t(keys[question.kind], values);
  }

  protected statusText() {
    const round = this.round();
    if (round.note) return this.t(round.note.key, round.note.values);
    switch (round.phase) {
      case 'count':
        return this.t(this.pace() === 'off' ? 'statusCountWait' : 'statusCount');
      case 'chart':
        return this.t(
          this.plan().chart === 'bar'
            ? 'drawBar'
            : this.plan().scale > 1
              ? 'drawPicture2'
              : 'drawPicture',
        );
      default:
        return '';
    }
  }

  protected helpText() {
    const help = this.round().help;
    const question = this.question();
    if (!help || !question) return '';
    const name = (index: number | undefined) => {
      const kind = this.kinds()[index ?? -1];
      return kind ? this.plural(kind) : '';
    };
    return this.t(help.key, {
      pa: name(question.a),
      pb: name(question.b),
      pc: name(question.c),
      px: name(help.forgot),
      n: question.n === undefined ? this.plan().scale : this.i.format(question.n),
    });
  }

  protected tallyLabel(index: number) {
    return this.t('tallyButton', { name: this.names()[index], n: this.tally()[index] ?? 0 });
  }

  protected marks(n: number) {
    return tallyGroups(n);
  }

  protected chartName() {
    return this.t(CHART_KEYS[this.chartKind()]);
  }

  // ---- Keys ---------------------------------------------------------------------------------

  /** Keys: 1–4 tap the tally buttons (or pick a creature), M spots the moth, digits answer. */
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!this.started() || this.coachOpen() || this.round().complete) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select, dialog, [role="slider"]')) return;
    const key = event.key.toLowerCase();
    const phase = this.phase();
    if (phase === 'count') {
      if (/^[1-5]$/.test(key) && Number(key) <= this.kinds().length) {
        event.preventDefault();
        this.tap(Number(key) - 1);
      } else if (key === 'm' && this.mothFlying()) {
        event.preventDefault();
        this.spot();
      }
      return;
    }
    if (phase !== 'ask' || this.round().reward) return;
    if (this.picking()) {
      if (/^[1-5]$/.test(key) && Number(key) <= this.kinds().length) {
        event.preventDefault();
        this.pick(Number(key) - 1);
      }
      return;
    }
    if (this.judging()) {
      const choice = CLAIM_CHOICES[Number(key) - 1];
      if (choice) {
        event.preventDefault();
        this.judge(choice.answer);
      }
      return;
    }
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

  protected visibilityChanged() {
    if (this.document.hidden) this.stopClock();
    else if (this.started() && this.phase() === 'count' && !this.coachOpen()) this.startClock();
  }

  // ---- Coach --------------------------------------------------------------------------------

  /** Opens "how to count". The creatures wait while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.stopClock();
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    if (this.phase() === 'count' && !this.document.hidden) this.startClock();
    this.armIdle();
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.help')?.focus({ preventScroll: true }),
    );
  }

  // ---- Helpers ------------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  private showBanner(key: MeadowMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private stopTimers() {
    this.whenSceneShows.cancel();
    clearTimeout(this.timer);
    clearTimeout(this.idleTimer);
    clearTimeout(this.bannerTimer);
    clearInterval(this.ticker);
    this.ticker = undefined;
    this.ticking.set(false);
  }

  private focusChart() {
    this.focus(this.plan().chart === 'bar' ? '.track' : '.tool:not([disabled])');
  }

  private focusAnswer() {
    this.focus(this.typing() ? 'ui-number-pad .key' : '.choice');
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  protected crossing() {
    return crossingTime(this.rules());
  }

  private fresh(): Round {
    const sheets = createRound(this.stage(), this.random);
    return {
      sheets,
      index: 0,
      phase: 'count',
      count: null,
      values: [],
      drawn: [],
      questions: [],
      question: 0,
      missed: null,
      encored: false,
      entry: '',
      ordered: [],
      slips: 0,
      help: null,
      wrong: [],
      score: 0,
      gain: 0,
      badges: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      firstTries: 0,
      tries: 0,
      counted: 0,
      stickers: [],
      complete: false,
      counters: NO_COUNTERS,
      note: null,
      made: null,
    };
  }
}
