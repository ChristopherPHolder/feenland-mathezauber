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
import { FerryDemo } from './ferry-demo';
import { FerryDesk, type Move } from './ferry-desk';
import { aboardIn, boardSeconds, MISS_SECONDS, type FerryFrame } from './ferry-frame';
import { harbourView, NO_WORK, signText, type Work } from './ferry-frames';
import { GUIDE_KEY, GUIDED_CROWDS, IDLE_GUIDE } from './ferry-guide';
import { FerryLabels } from './ferry-labels';
import { ferrySize, layoutFor } from './ferry-layout';
import { ferryPosition, ferryStage, ferryStages, TOTAL_STAGES } from './ferry-levels';
import { ferryText, type FerryMessageKey } from './ferry-messages';
import { FERRY_MUSIC } from './ferry-music';
import { passengerOf } from './ferry-passengers';
import { FerryPortrait } from './ferry-penguin';
import { FerryScene } from './ferry-scene';
import { FerryScores } from './ferry-scores';
import { FerrySounds } from './ferry-sounds';
import {
  answerTo,
  asksOf,
  createRound,
  FERRY_PACES,
  ferryPoints,
  helpFor,
  isMastered,
  MOST_FERRIES,
  parseFerryPace,
  roundStars,
  tideSeconds,
  withComeback,
  type Ask,
  type FerryPace,
  type Help,
  type RoundPlan,
  type Task,
} from './ferry-tasks';
import { FerryWords } from './ferry-words';

type RewardKind = 'done' | 'first' | 'finale';

interface Round extends RoundPlan, Work {
  readonly index: number;
  readonly slips: number;
  /** While the penguins shake their heads, or the ferries line up. */
  readonly busy: boolean;
  /** Something did not work a moment ago, slip or not. */
  readonly oops: boolean;
  /** The ferry at the quay that was tapped last. */
  readonly called: number | null;
  /** The fleet: this turn has got stuck before. The first time costs nothing. */
  readonly stuck: boolean;
  /** The rule to think about. Cleared by the next move. */
  readonly help: Help | null;
  /** The tide is out this turn: only the bonus shell is gone. */
  readonly gone: boolean;
  /** How long the crowd takes to board once the turn is solved, in seconds. */
  readonly boarding: number;
  readonly score: number;
  /** What the last crowd brought, for the reward card. */
  readonly gain: number;
  readonly tags: readonly FerryMessageKey[];
  readonly reward: RewardKind | null;
  /** Whether each finished turn was right first time. */
  readonly results: readonly boolean[];
  /** Bonus shells kept. */
  readonly shells: number;
  readonly complete: boolean;
  /** Counter for the scene. */
  readonly misses: number;
}

const NEW_TURN = {
  ...NO_WORK,
  slips: 0,
  busy: false,
  oops: false,
  called: null,
  stuck: false,
  help: null,
  gone: false,
  boarding: 0,
  reward: null,
} as const;

const PACE_KEY = 'feenland.ferry-pace.v1';
/** From the first answer to the second question: the ferries line up. */
const LINE_UP = 0.8;
/** How long the ferries steam off before the next crowd comes, in ms. */
const SAIL_PAUSE = 4400;
const BANNER_TIME = 2600;
/** The band speeds up for the tide's last seconds (at most its last third). */
const HURRY_SECONDS = 5;

@Component({
  selector: 'app-ferry',
  imports: [
    CoachDialog,
    CollectionRow,
    FerryDemo,
    FerryDesk,
    FerryLabels,
    FerryPortrait,
    FerryScene,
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
  providers: [GameMusic, FerrySounds],
  templateUrl: './ferry.html',
  styleUrls: ['./ferry.css', './ferry-play.css', './ferry-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class PenguinFerry {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(FerrySounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(FerryScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly words = computed(() => new FerryWords(this.i.locale()));

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => ferryStage(this.params()?.get('id')) ?? ferryStages[0]!,
  );
  protected readonly levelId = computed(() => `ferry-${this.stage().stage}`);
  protected readonly position = computed(() => ferryPosition(this.stage()));
  protected readonly levelLinks = ferryStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `ferry-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = ferryStages[this.position()];
    return next ? ['/adventure', `ferry-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseFerryPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly tide = countdown(() => {
    this.patch({ gone: true });
    this.sounds.play('ebb');
  });
  protected readonly secondsLeft = this.tide.secondsLeft;
  protected readonly tideTotal = this.tide.total;
  protected readonly tideShare = this.tide.share;
  protected readonly inTime = computed(() => this.round().tags.includes('shellTag'));
  protected readonly banner = signal<FerryMessageKey | null>(null);
  protected readonly newBest = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few crowds on a device always show where to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_CROWDS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed<Task>(() => this.round().tasks[this.round().index]!);
  /** The question of the moment; the last one stays while the crowd boards. */
  protected readonly ask = computed<Ask>(() => {
    const { answered } = this.round();
    const asks = asksOf(this.task());
    return asks.find((ask) => answered[ask] === undefined) ?? asks.at(-1)!;
  });
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  /** This turn is a second chance at a kind of question that took two tries or more. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  protected readonly passenger = computed(() => passengerOf(this.stage().stage));
  protected readonly passengerName = computed(() => this.t(this.passenger()));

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
  /** One floe per crowd; second chances join before the last one. */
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
  private readonly scene = viewChild<ThreeStage<FerryFrame>>('scene');
  private readonly desk = viewChild(FerryDesk);
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  private readonly view = computed(() => harbourView(this.task(), this.round()));
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.view().harbour);
  });
  /** The ice lies beside the water; the reward card comes there. */
  protected readonly wide = computed(() => this.layout().wide);

  protected readonly frame = computed<FerryFrame>(() => {
    const round = this.round();
    return {
      ...this.view(),
      turn: round.index,
      called: round.called,
      mood: round.solved ? 'happy' : round.oops ? 'oops' : 'wait',
      misses: round.misses,
      passenger: this.finale() ? this.passenger() : null,
      tide:
        this.timed() && this.tideTotal() && !round.solved
          ? round.gone
            ? 0
            : this.tideShare()
          : null,
    };
  });
  protected readonly loadWorld = earlyWorld<FerryFrame>(() =>
    import('./ferry-world').then((m) => m.FerryWorld),
  );
  protected readonly sign = computed(() =>
    signText(this.task(), this.frame(), this.round().solved),
  );
  protected readonly sum = computed(() =>
    this.round().solved ? this.words().equation(this.task(), this.round().sent) : '',
  );

  /** The ferries at the quay can be tapped themselves, where they are what is asked for. */
  protected readonly berthTaps = computed(() => {
    const { moored, harbour } = this.view();
    if (!moored || this.round().solved || !['call', 'ferry', 'send'].includes(this.ask()))
      return [];
    const { berths } = this.layout();
    return harbour.berths.map((seats, berth) => {
      const { x, y, q } = berths[berth]!;
      const { width, height } = ferrySize(seats);
      return {
        berth,
        seats,
        x: x - (width * q) / 2,
        y: y - (height * q) / 2,
        width: width * q,
        height: height * q,
      };
    });
  });

  /** What is in the harbour, for a screen reader. */
  protected readonly sceneText = computed(() =>
    this.words().scene(this.frame(), this.task().kind !== 'crowd' || this.round().solved),
  );

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.solved || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, FerryMessageKey> = {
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
  /** The card comes when everybody sits, so it hides nothing of the way there. */
  protected readonly rewardWait = computed(() =>
    this.scene()?.ready() ? this.round().boarding : 0,
  );

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for the
   * last crowd. Null once the round is done: the fanfare's turn.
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
  /** It was time for the next crowd while the film was open: it comes when that is closed. */
  private nextAfterCoach = false;

  constructor() {
    // The tide's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.tide, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(FERRY_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons and numbers over the harbour follow the scene's size, like the camera does.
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

  protected t(key: FerryMessageKey, values: Record<string, string | number> = {}) {
    return ferryText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `ferry${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as FerryMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    FERRY_PACES.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: tideSeconds(option.id, this.round().tasks[0]!) }),
    })),
  );

  protected selectPace(pace: FerryPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.tide.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.nextAfterCoach = false;
    this.tide.stop();
    this.tide.release('miss');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(FERRY_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- The child's moves --------------------------------------------------------------------------

  protected onMove(move: Move) {
    if (this.locked()) return;
    if (move.do === 'answer') this.answer(move.value);
    else if (move.do === 'send') this.send(move.berth);
    else this.fetchBack();
  }
  /** A tap on a ferry at the quay is the same as its button at the desk. */
  protected tapBerth(berth: number, seats: number) {
    this.onMove(this.ask() === 'ferry' ? { do: 'answer', value: seats } : { do: 'send', berth });
  }

  private answer(value: number) {
    const task = this.task();
    const ask = this.ask();
    const berth = ask === 'ferry' && 'boats' in task ? task.boats.indexOf(value) : null;
    if (value !== answerTo(task, ask)) {
      this.patch({ called: berth });
      this.missed(helpFor(task, ask, value));
      return;
    }
    const answered = { ...this.round().answered, [ask]: value };
    if (asksOf(task).at(-1) === ask) {
      this.solve({ answered });
      return;
    }
    this.sounds.play('lineup', this.view().harbour.room);
    this.patch({ answered, help: null, busy: true });
    this.later(LINE_UP, () => {
      this.patch({ busy: false });
      this.focus('.tools button');
    });
  }

  private send(berth: number) {
    const task = this.task();
    const { sent, stuck } = this.round();
    const boats = this.view().harbour.berths;
    const seats = boats[berth];
    if (!seats || (task.kind !== 'board' && task.kind !== 'fleet')) return;
    const left = task.n - sent.reduce((sum, one) => sum + one, 0);
    const docks = task.kind === 'fleet' ? task.docks : undefined;
    const most = docks ?? MOST_FERRIES;
    this.patch({ called: berth });
    if (sent.length >= most) {
      this.refused(docks ? 'helpDocks' : 'helpStuck');
      return;
    }
    if (seats > left) {
      if (task.kind === 'board') this.missed('helpEmptySeats');
      else this.refused('helpEmptySeats');
      return;
    }
    const now = { sent: [...sent, seats], help: null, oops: false };
    if (seats === left && (!docks || now.sent.length === docks)) {
      this.solve(now);
      return;
    }
    this.sounds.play('send', now.sent.length);
    this.patch(now);
    if (task.kind !== 'fleet') return;
    const rest = left - seats;
    const full = now.sent.length === most;
    if (!full && boats.some((one) => one <= rest)) return;
    const help: Help = !rest ? 'helpDockFree' : full && docks ? 'helpDocks' : 'helpStuck';
    // Nobody can sail now, but somebody still stands there, or a landing place is empty. Trying
    // is part of it, so the first time in a turn is free.
    if (stuck) this.missed(help);
    else this.patch({ stuck: true, help });
  }

  private fetchBack() {
    const { sent } = this.round();
    if (!sent.length) return;
    this.sounds.play('back', sent.length);
    this.patch({ sent: sent.slice(0, -1), help: null, called: null });
    if (sent.length === 1) this.focus('.tools button');
  }

  // ---- Right and wrong ----------------------------------------------------------------------------

  /** The ferry shakes its head: it cannot sail like that. No slip, everything stays as it was. */
  private refused(help: Help) {
    this.sounds.play('miss');
    this.patch({ help, oops: true, busy: true, misses: this.round().misses + 1 });
    this.later(MISS_SECONDS, () => {
      this.patch({ busy: false, oops: false });
      this.focus('.tools button');
    });
  }

  private missed(help: Help) {
    // The tide waits while the penguins shake their heads.
    this.tide.hold('miss');
    this.sounds.play('miss');
    const { slips, misses } = this.round();
    this.patch({ busy: true, oops: true, help, slips: slips + 1, misses: misses + 1 });
    this.later(MISS_SECONDS, () => {
      this.patch({ busy: false, oops: false });
      this.tide.release('miss');
      this.focus('.tools button');
    });
  }

  private solve(work: Partial<Work>) {
    const round = this.round();
    const task = this.task();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.tideTotal() > 0 && !round.gone;
    this.tide.stop();
    this.tide.release('miss');
    this.banner.set(null);
    const finale = this.finale();
    const gain = ferryPoints({ firstTry, inTime, finale }) + this.chain.add(inTime);
    const tags: FerryMessageKey[] = [];
    if (firstTry) tags.push(this.comeback() ? 'comebackTag' : 'firstTryTag');
    if (inTime) tags.push('shellTag');
    // Who boards now: the last ferry of a fleet, or everybody at once.
    const before = this.view();
    const after = harbourView(task, { ...round, ...work, solved: true });
    const boarding =
      aboardIn(after) > aboardIn(before)
        ? boardSeconds(after, task.kind === 'fleet' ? after.convoy.length - 1 : 0)
        : 0;
    const plan = firstTry ? round : withComeback(round, round.index);
    this.patch({
      ...work,
      tasks: plan.tasks,
      recipes: plan.recipes,
      comebackOf: plan.comebackOf,
      busy: false,
      oops: false,
      solved: true,
      help: null,
      boarding,
      score: round.score + gain,
      gain,
      tags,
      reward: finale ? 'finale' : firstTry ? 'first' : 'done',
      results: [...round.results, firstTry],
      shells: round.shells + (inTime ? 1 : 0),
    });
    if (this.guide.add() >= GUIDED_CROWDS) this.learning.set(false);
    const wait = this.rewardWait();
    if (wait) this.sounds.play('sail', task.kind === 'fleet' ? 1 : after.convoy.length);
    this.sounds.play('home', this.firstTries(), wait);
    this.advanceIn(wait * 1000 + SAIL_PAUSE);
    this.focus('.after .primary');
  }

  private advanceIn(ms: number) {
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => {
      // Never under the open film: the next crowd comes when it is closed.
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
    // The winner's fanfare by stars, then the new best and the new face in the album.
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
  /** Keys: a number is that answer or that ferry, Backspace fetches one back, Enter goes on. */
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
    if (target?.closest('input, textarea, select')) return;
    const { key } = event;
    if (key === 'Enter') {
      const typing = this.ask() === 'count' && !this.locked();
      // On a button Enter presses that button. Only right after typing on the keyboard does it
      // send the number, as the focus still rests on the pad then.
      const sends = typing && this.typedByKey && target?.closest('app-ferry-desk');
      if (!sends && target?.closest('button, a')) return;
      if (!typing && !this.round().solved) return;
      event.preventDefault();
      if (typing) this.desk()?.submit();
      else this.next();
      return;
    }
    this.typedByKey = key === 'Backspace' || /^\d$/.test(key);
    if (this.locked()) return;
    if (key === 'Backspace') {
      event.preventDefault();
      if (this.ask() === 'count') this.desk()?.erase();
      else if (this.ask() === 'send') this.fetchBack();
    } else if (/^\d$/.test(key)) {
      event.preventDefault();
      this.digit(Number(key));
    }
  }
  private digit(digit: number) {
    const ask = this.ask();
    if (ask === 'count') {
      this.desk()?.type(digit);
      return;
    }
    if (ask === 'wait') {
      this.answer(digit);
      return;
    }
    // Nobody ever sends no ferry, so 0 stands for ten.
    const value = digit || 10;
    if (ask === 'ferry' || ask === 'send' || ask === 'call') {
      const berth = this.view().harbour.berths.indexOf(value);
      if (berth >= 0) this.tapBerth(berth, value);
    } else this.answer(value);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** The question; then praise and who has to wait. */
  protected readonly statusText = computed(() => {
    const round = this.round();
    const task = this.task();
    if (!round.solved) {
      const text = this.words().question(task, this.ask());
      const lead = this.comeback() && this.ask() === asksOf(task)[0];
      return lead ? `${this.t('comebackLead')} ${text}` : text;
    }
    const praise: FerryMessageKey =
      round.slips === 0
        ? this.comeback()
          ? 'statusBackWon'
          : 'statusFirst'
        : round.comebackOf.includes(round.index)
          ? 'statusBack'
          : 'statusDone';
    return `${this.t(praise)} ${this.words().proof(task)}`;
  });

  /** After a slip the rule that helps, never the answer. */
  protected readonly hintText = computed(() => {
    const { help, solved } = this.round();
    return help && !solved ? this.t(help) : '';
  });

  // ---- The album ------------------------------------------------------------------------------------

  /** One floe per level: who came home there, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const home = this.scores.passengers();
    return ferryStages.map(({ stage }, index) => {
      const who = passengerOf(stage);
      const there = home.includes(who);
      return {
        who: there ? who : null,
        position: index + 1,
        label: there ? this.t(who) : this.t('albumFree', { n: index + 1 }),
      };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTurn() {
    this.tide.start(tideSeconds(this.pace(), this.task()));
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

  /** Opens "how to play". The tide waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.tide.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.tide.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.nextAfterCoach) return;
    this.nextAfterCoach = false;
    this.next();
  }

  private showBanner(key: FerryMessageKey) {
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
      shells: 0,
      complete: false,
      misses: 0,
    };
  }
}
