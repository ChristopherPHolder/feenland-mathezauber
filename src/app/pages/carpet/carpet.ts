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
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { CarpetDemo } from './carpet-demo';
import { designOf, everydayDesign } from './carpet-designs';
import { CarpetDesk, type Move } from './carpet-desk';
import { flightSeconds, MISS_SECONDS, type CarpetFrame } from './carpet-frame';
import { loomView, nearestLine, NO_WORK, type Work } from './carpet-frames';
import { GUIDE_KEY, GUIDED_CARPETS, IDLE_GUIDE } from './carpet-guide';
import { CarpetLabels } from './carpet-labels';
import { foldX, layoutFor, pieceBox } from './carpet-layout';
import { carpetPosition, carpetStage, carpetStages, TOTAL_STAGES } from './carpet-levels';
import { carpetText, type CarpetMessageKey } from './carpet-messages';
import { CARPET_MUSIC } from './carpet-music';
import { CarpetPicture } from './carpet-picture';
import { CarpetScene } from './carpet-scene';
import { CarpetScores } from './carpet-scores';
import { CarpetSounds } from './carpet-sounds';
import {
  askOf,
  asksOf,
  candleSeconds,
  CARPET_PACES,
  carpetPoints,
  chunksFor,
  createRound,
  foldLines,
  helpFor,
  isMastered,
  isRight,
  parseCarpetPace,
  roundStars,
  withComeback,
  type Answers,
  type Ask,
  type CarpetPace,
  type Help,
  type RoundPlan,
  type Task,
} from './carpet-tasks';
import { CarpetWords } from './carpet-words';
import type { CarpetState } from './carpet-world';

type RewardKind = 'done' | 'first' | 'finale';

interface Round extends RoundPlan, Work {
  readonly index: number;
  readonly slips: number;
  /** While Nella shakes her head. */
  readonly busy: boolean;
  /** The rule to think about. Cleared by the next move. */
  readonly help: Help | null;
  /** The candle is out this turn: only its bonus is gone. */
  readonly gone: boolean;
  readonly score: number;
  /** What the last carpet brought, for the reward card. */
  readonly gain: number;
  readonly tags: readonly CarpetMessageKey[];
  readonly reward: RewardKind | null;
  /** Whether each finished turn was right first time. */
  readonly results: readonly boolean[];
  /** Candles that still burnt. */
  readonly candles: number;
  readonly complete: boolean;
  /** Counter for the scene. */
  readonly misses: number;
}

const NEW_TURN = {
  ...NO_WORK,
  slips: 0,
  busy: false,
  help: null,
  gone: false,
  reward: null,
} as const;

const PACE_KEY = 'feenland.carpet-pace.v1';
/** How long the lit tower shines before the next carpet is hung up, in ms. */
const SHINE = 4000;
const BANNER_TIME = 2600;
/** The band speeds up for the candle's last seconds (at most its last third). */
const HURRY_SECONDS = 5;

/** A sum stays on one line. */
const unbroken = (sum: string) => sum.replaceAll(' ', '\u00a0');

@Component({
  selector: 'app-carpet',
  imports: [
    CoachDialog,
    CollectionRow,
    CarpetDemo,
    CarpetDesk,
    CarpetLabels,
    CarpetPicture,
    CarpetScene,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, CarpetSounds],
  templateUrl: './carpet.html',
  styleUrls: ['./carpet.css', './carpet-play.css', './carpet-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class FlyingCarpets {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(CarpetSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(CarpetScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly words = computed(() => new CarpetWords(this.i.locale(), this.i.t('divide')));

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => carpetStage(this.params()?.get('id')) ?? carpetStages[0]!,
  );
  protected readonly levelId = computed(() => `carpet-${this.stage().stage}`);
  protected readonly position = computed(() => carpetPosition(this.stage()));
  protected readonly levelLinks = carpetStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `carpet-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = carpetStages[this.position()];
    return next ? ['/adventure', `carpet-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseCarpetPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly candle = countdown(() => {
    this.patch({ gone: true });
    this.sounds.play('out');
  });
  protected readonly secondsLeft = this.candle.secondsLeft;
  protected readonly candleTotal = this.candle.total;
  protected readonly candleShare = this.candle.share;
  protected readonly inTime = computed(() => this.round().tags.includes('candleTag'));
  protected readonly banner = signal<CarpetMessageKey | null>(null);
  protected readonly newBest = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few carpets on a device always show where to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_CARPETS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed<Task>(() => this.round().tasks[this.round().index]!);
  /** The question of the moment; the last one stays while the carpet flies. */
  protected readonly ask = computed<Ask>(() => askOf(this.task(), this.round().answered));
  /** The answer is typed on the pad. */
  protected readonly typing = computed(
    () => !this.round().solved && !['fold', 'pair', 'chunk'].includes(this.ask()),
  );
  /** Where the fold is held right now. */
  protected readonly line = computed(() => nearestLine(this.task(), this.round().hold));
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  /** This turn is a second chance at a kind of question that took two tries or more. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  /** The special carpet of this level. */
  protected readonly design = computed(() => designOf(this.stage().stage));

  /** Turns right first time; a second chance won stands in for the turn it came back for. */
  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  protected readonly stars = computed(() =>
    roundStars(this.firstTries(), this.stage().turns.length),
  );
  /** For the play history: the round's own turns; a second chance does not count again. */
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
  /** One tower per carpet; second chances join before the last one. */
  protected readonly turnSlots = computed(() => {
    const { tasks, comebackOf, results } = this.round();
    return tasks.map((_, index) => {
      const of = comebackOf[index]!;
      const finale = index === tasks.length - 1;
      return {
        index,
        finale,
        comeback: of !== null,
        done: index < results.length,
        first: results[index] === true,
        key: finale ? 'finale' : of !== null ? `back${of}` : `turn${index}`,
      };
    });
  });

  protected readonly locked = computed(() => this.round().busy || this.round().solved);

  /** Which control hops to say "use me next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const { solved, busy } = this.round();
    return solved ? 'next' : busy ? null : 'desk';
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private readonly scene = viewChild<ThreeStage<CarpetFrame>>('scene');
  private readonly desk = viewChild(CarpetDesk);
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  private readonly work = computed(() => loomView(this.task(), this.round(), this.words().times));
  /** The candle runs in this turn: its track stays until the next carpet. */
  protected readonly showsTrack = computed(() => this.timed() && this.candleTotal() > 0);
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.work().loom, this.showsTrack());
  });

  protected readonly frame = computed<CarpetFrame>(() => {
    const round = this.round();
    const finale = this.finale();
    return {
      ...this.work(),
      turn: round.index,
      design: finale ? this.design() : everydayDesign(this.stage().stage, round.index),
      mood: round.solved ? 'happy' : round.busy ? 'oops' : 'wait',
      misses: round.misses,
      towers: round.tasks.length,
      lit: round.results.length,
      special: finale,
      candle: this.showsTrack() ? (round.gone ? 0 : this.candleShare()) : null,
    };
  });
  protected readonly view = computed<CarpetState>(() => ({
    frame: this.frame(),
    timed: this.showsTrack(),
  }));
  protected readonly loadWorld = earlyWorld<CarpetState>(() =>
    import('./carpet-world').then((m) => m.CarpetWorld),
  );

  /** The carpet itself is the slider while the child looks for the place to fold it. */
  protected readonly folding = computed(() => {
    if (this.ask() !== 'fold' || this.round().solved) return null;
    const task = this.task();
    const at = this.layout();
    const frame = this.work();
    const whole = { ...task, c: 0, r: 0, column: 0, row: 0 };
    const box = pieceBox(at, whole, { cut: false, pieces: frame.pieces });
    const lines = foldLines(task);
    const line = this.line();
    return { box, lines, line, index: lines.indexOf(line), x: foldX(at, line, frame) - box.x };
  });

  /** What hangs on the frame, for a screen reader. */
  protected readonly sceneText = computed(() => this.words().scene(this.task(), this.frame()));

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.solved || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, CarpetMessageKey> = {
      done: 'rewardDone',
      first: 'rewardFirst',
      finale: 'rewardFinale',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });
  /** The card comes when the tower shines, so it hides nothing of the flight. */
  protected readonly rewardWait = computed(() => (this.scene()?.ready() ? flightSeconds : 0));

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for the
   * last carpet. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.finale() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private advanceTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** It was time for the next carpet while the film was open: it comes when that is closed. */
  private nextAfterCoach = false;

  constructor() {
    // The candle's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.candle, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(CARPET_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons and numbers over the frame follow the scene's size, like the camera does.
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

  protected t(key: CarpetMessageKey, values: Record<string, string | number> = {}) {
    return carpetText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `carpet${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as CarpetMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    CARPET_PACES.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: candleSeconds(option.id, this.round().tasks[0]!) }),
    })),
  );

  protected selectPace(pace: CarpetPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.candle.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.nextAfterCoach = false;
    this.candle.stop();
    this.candle.release('miss');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(CARPET_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- The child's moves --------------------------------------------------------------------------

  protected onMove(move: Move) {
    if (this.locked()) return;
    if (move.do === 'answer') this.answer(move.value);
    else {
      const lines = foldLines(this.task());
      this.holdAt(lines[lines.indexOf(this.line()) + move.by]);
    }
  }

  private answer(value: number) {
    const task = this.task();
    const ask = this.ask();
    const before = this.round().answered;
    if (!isRight(task, ask, before, value)) {
      this.missed(helpFor(task, ask, before, value));
      return;
    }
    const answered: Answers = { ...before, [ask]: value };
    if (asksOf(task).at(-1) === ask) {
      this.solve({ answered });
      return;
    }
    const folds = ['fold', 'pair', 'chunk', 'more', 'together', 'half'].includes(ask);
    this.sounds.play(folds ? 'fold' : 'piece', Object.keys(answered).length);
    this.patch({ answered, help: null });
    this.focus('.tools button');
  }

  // ---- The fold follows the finger ------------------------------------------------------------------

  private holdAt(line: number | undefined) {
    if (line === undefined || line === this.line() || this.locked()) return;
    this.sounds.play('slide', line);
    this.patch({ hold: line, help: null });
  }
  private dragging = false;
  private toFinger(event: PointerEvent) {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    if (!box.width) return;
    const { strips } = this.task();
    this.holdAt(nearestLine(this.task(), ((event.clientX - box.left) / box.width) * strips));
  }
  protected grab(event: PointerEvent) {
    if (this.locked() || event.button > 0) return;
    this.dragging = true;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.toFinger(event);
  }
  protected drag(event: PointerEvent) {
    if (this.dragging) this.toFinger(event);
  }
  protected release() {
    this.dragging = false;
  }
  protected slideTo(event: Event) {
    this.holdAt(foldLines(this.task())[(event.target as HTMLInputElement).valueAsNumber]);
  }

  // ---- Right and wrong ----------------------------------------------------------------------------

  private missed(help: Help) {
    // The candle waits while Nella shakes her head.
    this.candle.hold('miss');
    this.sounds.play('miss');
    const { slips, misses } = this.round();
    this.patch({ busy: true, help, slips: slips + 1, misses: misses + 1 });
    this.later(MISS_SECONDS, () => {
      this.patch({ busy: false });
      this.candle.release('miss');
      this.focus('.tools button');
    });
  }

  private solve(work: Partial<Work>) {
    const round = this.round();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.candleTotal() > 0 && !round.gone;
    this.candle.stop();
    this.candle.release('miss');
    this.banner.set(null);
    const finale = this.finale();
    const gain = carpetPoints({ firstTry, inTime, finale }) + this.chain.add(inTime);
    const tags: CarpetMessageKey[] = [];
    if (firstTry) tags.push(this.comeback() ? 'comebackTag' : 'firstTryTag');
    if (inTime) tags.push('candleTag');
    const plan = firstTry ? round : withComeback(round, round.index);
    this.patch({
      ...work,
      tasks: plan.tasks,
      recipes: plan.recipes,
      comebackOf: plan.comebackOf,
      busy: false,
      solved: true,
      help: null,
      score: round.score + gain,
      gain,
      tags,
      reward: finale ? 'finale' : firstTry ? 'first' : 'done',
      results: [...round.results, firstTry],
      candles: round.candles + (inTime ? 1 : 0),
    });
    if (this.guide.add() >= GUIDED_CARPETS) this.learning.set(false);
    const wait = this.rewardWait();
    if (wait) this.sounds.play('fly', this.firstTries());
    this.sounds.play('tower', this.round().results.length, wait);
    this.advanceIn(wait * 1000 + SHINE);
    this.focus('.after .primary');
  }

  private advanceIn(ms: number) {
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => {
      // Never under the open film: the next carpet comes when it is closed.
      if (this.coachOpen()) this.nextAfterCoach = true;
      else this.next();
    }, ms);
  }

  protected next() {
    clearTimeout(this.advanceTimer);
    const round = this.round();
    if (!round.solved || round.complete) return;
    if (round.index + 1 < round.tasks.length) {
      const index = round.index + 1;
      this.patch({ ...NEW_TURN, index });
      if (index === round.tasks.length - 1) {
        this.showBanner('finaleBanner');
        this.sounds.play('finale');
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      this.beginTurn();
      this.focus('.tools button');
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.position(), round.score);
    this.newBest.set(result.best);
    // The winner's fanfare by stars, then the new best and the new carpet in the collection.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** The last key was part of a number, so the next Enter belongs to it. */
  private typedByKey = false;
  /** Keys: a number is that answer, the arrows move the fold, Enter folds, sends or goes on. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    const { key } = event;
    const folds = this.ask() === 'fold' && !this.locked();
    // The fold itself is a slider, which knows the arrows.
    if (target?.closest('input, textarea, select') && !(folds && key === 'Enter')) return;
    if (key === 'Enter') {
      const typing = this.typing() && !this.locked();
      // On a button Enter presses that button. Only right after typing on the keyboard does it
      // send the number, as the focus still rests on the pad then.
      const sends = typing && this.typedByKey && target?.closest('app-carpet-desk');
      if (!sends && target?.closest('button, a')) return;
      if (!typing && !folds && !this.round().solved) return;
      event.preventDefault();
      if (typing) this.desk()?.submit();
      else if (folds) this.answer(this.line());
      else this.next();
      return;
    }
    this.typedByKey = key === 'Backspace' || /^\d$/.test(key);
    if (this.locked()) return;
    if (folds && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      event.preventDefault();
      this.onMove({ do: 'slide', by: key === 'ArrowLeft' ? -1 : 1 });
    } else if (key === 'Backspace') {
      event.preventDefault();
      this.desk()?.erase();
    } else if (/^\d$/.test(key)) {
      event.preventDefault();
      this.digit(Number(key));
    }
  }
  private digit(digit: number) {
    const ask = this.ask();
    const task = this.task();
    if (ask === 'pair') {
      if (task.pairs?.[digit - 1]) this.answer(digit - 1);
    } else if (ask === 'chunk') {
      if (chunksFor(task).includes(digit * 10)) this.answer(digit * 10);
    } else if (ask !== 'fold') this.desk()?.type(digit);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** The question; then praise. */
  protected readonly statusText = computed(() => {
    const round = this.round();
    const task = this.task();
    if (!round.solved) {
      const text = this.words().question(task, this.ask(), round.answered);
      const lead = this.comeback() && this.ask() === asksOf(task)[0];
      return lead ? `${this.t('comebackLead')} ${text}` : text;
    }
    const praise: CarpetMessageKey =
      round.slips === 0
        ? this.comeback()
          ? 'statusBackWon'
          : 'statusFirst'
        : round.comebackOf.includes(round.index)
          ? 'statusBack'
          : 'statusDone';
    return `${this.t(praise)} ${unbroken(this.words().equation(task, round.answered))}`;
  });

  /** After a slip the rule that helps, never the answer. */
  protected readonly hintText = computed(() => {
    const { help, solved } = this.round();
    return help && !solved ? this.t(help) : '';
  });

  // ---- The collection -----------------------------------------------------------------------------

  /** One carpet per level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const mine = this.scores.carpets();
    return carpetStages.map(({ stage }, index) => {
      const design = designOf(stage);
      const have = mine.includes(design);
      return {
        design: have ? design : null,
        position: index + 1,
        label: have ? this.t(design) : this.t('albumFree', { n: index + 1 }),
      };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTurn() {
    this.candle.start(candleSeconds(this.pace(), this.task()));
  }

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a tap, the desk hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The candle waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.candle.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.candle.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.nextAfterCoach) return;
    this.nextAfterCoach = false;
    this.next();
  }

  private showBanner(key: CarpetMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.advanceTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    return {
      ...NEW_TURN,
      ...createRound(this.stage()),
      index: 0,
      score: 0,
      gain: 0,
      tags: [],
      results: [],
      candles: 0,
      complete: false,
      misses: 0,
    };
  }
}
