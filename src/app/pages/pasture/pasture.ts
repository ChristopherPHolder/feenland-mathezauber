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
  DragonFace,
  Icon,
  LevelRow,
  PaceChooser,
  PlayBar,
  RewardBurst,
  TimeTrack,
} from '@feenland/ui';
import { dragonById, type Dragon } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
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
import { PastureAnswers } from './pasture-answers';
import { PastureDemo } from './pasture-demo';
import { castFor, dwellerOf } from './pasture-dragons';
import { MISS_SECONDS, moveInSeconds, type PastureFrame } from './pasture-frame';
import { closedFence, hillView, isBuilt, workFor, type Work } from './pasture-frames';
import { PastureFree } from './pasture-free';
import { GUIDE_KEY, GUIDED_DRAGONS, IDLE_GUIDE } from './pasture-guide';
import { PastureGrid, type Stroke } from './pasture-grid';
import { PastureHill } from './pasture-hill';
import { PastureIcon } from './pasture-icon';
import { PastureLabels } from './pasture-labels';
import { cellsBox, layoutFor } from './pasture-layout';
import { pasturePosition, pastureStage, pastureStages, TOTAL_STAGES } from './pasture-levels';
import { PastureMeadow } from './pasture-meadow';
import { pastureText, type PastureMessageKey } from './pasture-messages';
import { nameOf } from './pasture-names';
import { PastureOrder } from './pasture-order';
import { PastureScene } from './pasture-scene';
import { PastureScores } from './pasture-scores';
import { homeNumbers, rowOf, trimmed } from './pasture-shapes';
import { PASTURE_MUSIC } from './pasture-music';
import { PastureSounds } from './pasture-sounds';
import {
  answerOf,
  createRound,
  finished,
  helpFor,
  isMastered,
  isUnfinished,
  judge,
  MAX_COMEBACKS,
  parsePasturePace,
  PASTURE_PACES,
  pasturePoints,
  roundStars,
  sunSeconds,
  withComeback,
  type Answer,
  type Help,
  type PasturePace,
  type RoundPlan,
  type Task,
} from './pasture-tasks';
import { PastureWords } from './pasture-words';

type RewardKind = 'done' | 'first' | 'finale';

interface Round extends RoundPlan, Work {
  readonly index: number;
  /** Who comes, in which order; the last one has the big order. */
  readonly cast: readonly Dragon[];
  readonly slips: number;
  /** While the dragon shakes its head, or the last tile comes down. */
  readonly busy: boolean;
  /** The child has laid or built something since the last try. */
  readonly touched: boolean;
  /** The rule to think about after a slip, or a note that is no slip. Cleared by the next try. */
  readonly help: Help | 'cartEmpty' | null;
  /** The sun went down this turn: only the bonus spark is gone. */
  readonly gone: boolean;
  readonly score: number;
  /** What the last dragon brought, for the reward card. */
  readonly gain: number;
  readonly tags: readonly PastureMessageKey[];
  readonly reward: RewardKind | null;
  /** Whether each finished turn was right first time. */
  readonly results: readonly boolean[];
  /** Bonus sparks kept. */
  readonly sparks: number;
  readonly complete: boolean;
  /** Counter for the scene. */
  readonly misses: number;
}

const newTurn = (task: Task) =>
  ({
    ...workFor(task),
    slips: 0,
    busy: false,
    touched: false,
    help: null,
    gone: false,
    reward: null,
  }) as const;

const PACE_KEY = 'feenland.pasture-pace.v1';
/** From the last tile or piece to the question about it, in seconds. */
const SETTLE = 0.55;
/** How long the dragon plays in its new home before the next one comes, in ms. */
const PLAY_PAUSE = 4200;
const BANNER_TIME = 2600;
/** The band speeds up for the sun's last seconds (at most its last third). */
const HURRY_SECONDS = 5;

@Component({
  selector: 'app-pasture',
  imports: [
    CoachDialog,
    CollectionRow,
    DragonFace,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PastureAnswers,
    PastureDemo,
    PastureFree,
    PastureGrid,
    PastureHill,
    PastureIcon,
    PastureLabels,
    PastureMeadow,
    PastureOrder,
    PastureScene,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, PastureSounds],
  templateUrl: './pasture.html',
  styleUrls: ['./pasture.css', './pasture-play.css', './pasture-play-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Pasture {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(PastureSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PastureScores);
  private readonly hatchery = inject(HatcheryStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly words = computed(() => new PastureWords(this.i.locale()));

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => pastureStage(this.params()?.get('id')) ?? pastureStages[0],
  );
  protected readonly levelId = computed(() => `pasture-${this.stage().stage}`);
  protected readonly position = computed(() => pasturePosition(this.stage()));
  protected readonly levelLinks = pastureStages.map((stage, index) => ({
    stage: stage.stage,
    id: `pasture-${stage.stage}`,
    position: index + 1,
    route: ['/adventure', `pasture-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = pastureStages[this.position()];
    return next ? ['/adventure', `pasture-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** What the start screen shows: the level, the whole hillside or a plot to build on freely. */
  protected readonly place = linkedSignal<'level' | 'hill' | 'free'>(() => {
    this.stage();
    return 'level';
  });
  protected readonly pace = saved(PACE_KEY, parsePasturePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly sun = countdown(() => {
    this.patch({ gone: true });
    this.sounds.play('dusk');
  });
  protected readonly secondsLeft = this.sun.secondsLeft;
  protected readonly sunTotal = this.sun.total;
  protected readonly sunShare = this.sun.share;
  protected readonly banner = signal<PastureMessageKey | null>(null);
  protected readonly newBest = signal(false);
  /** This round has just put a meadow on a free plot of the hillside. */
  protected readonly newMeadow = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few dragons on a device always show what to use next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_DRAGONS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().index]);
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  protected readonly dragon = computed(() => this.dragonAt(this.round().index));
  protected readonly dragonName = computed(() =>
    nameOf(this.dragon(), this.hatchery, this.i.locale()),
  );
  /** This turn is a second chance at a kind of order that took two tries or more. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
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
  /** One plot per dragon; second chances join before the last, the big order. */
  protected readonly turnSlots = computed(() => {
    const { tasks, comebackOf, results } = this.round();
    return tasks.map((_, index) => {
      const of = comebackOf[index];
      const finale = index === tasks.length - 1;
      return {
        index,
        finale,
        comeback: of !== null,
        done: index < results.length,
        first: results[index] === true,
        dragon: this.dragonAt(index),
        key: finale ? 'finale' : of !== null ? `back${of}` : `turn${index}`,
      };
    });
  });

  protected readonly locked = computed(() => this.round().busy || this.round().solved);
  /** What the child works with now. */
  protected readonly tool = computed<'answers' | 'grass' | 'fence'>(() => {
    const task = this.task();
    if (this.round().asking) return 'answers';
    if (task.kind === 'lay') return 'grass';
    return task.kind === 'fence' ? 'fence' : 'answers';
  });
  /** What can be tapped on the hill itself. */
  protected readonly plot = computed(() => {
    const task = this.task();
    if (this.round().solved || this.tool() === 'answers') return null;
    if (task.kind === 'lay')
      return {
        mode: task.brush === 'row' ? ('row' as const) : ('cell' as const),
        cells: task.plot,
      };
    return task.kind === 'fence' ? { mode: 'edge' as const, cells: task.cells } : null;
  });
  protected readonly tapKey = computed<PastureMessageKey>(() => {
    const mode = this.plot()?.mode;
    if (mode === 'edge') return 'tapFence';
    if (mode === 'row') return 'tapRows';
    // With nothing in the cart, a tile has to come up before it can go anywhere.
    return this.cart() === 0 ? 'tapMove' : 'tapGrass';
  });
  /** Tiles left in the cart, where there are only so many. */
  protected readonly cart = computed(() => {
    const task = this.task();
    return task.kind === 'lay' && task.stock !== null
      ? task.stock - this.round().laid.length
      : null;
  });

  /** Whether the dragon asks "how many?" once the grass is down, so no button is needed. */
  protected readonly asks = computed(() => {
    const task = this.task();
    return task.kind === 'lay' && task.ask !== null;
  });

  /** Which control hops to say "use me next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const round = this.round();
    if (round.solved) return 'next';
    if (round.busy) return null;
    if (this.tool() === 'answers') return 'answers';
    const task = this.task();
    // Once as many tiles lie there as were asked for, the button; before that, the ground.
    return this.tool() === 'grass' &&
      round.touched &&
      task.kind === 'lay' &&
      round.laid.length === task.order.tiles
      ? 'go'
      : 'plot';
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private readonly scene = viewChild<ThreeStage<PastureFrame>>('scene');
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  /** The dragon and its order stand beside the plot; the reward card comes there too. */
  protected readonly wide = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.task().grid, this.timed()).wide;
  });

  protected readonly frame = computed<PastureFrame>(() => {
    const round = this.round();
    const who = this.dragon();
    return {
      ...hillView(this.task(), round),
      turn: round.index,
      dragon: { who, stage: this.hatchery.stage(who) },
      finale: this.finale(),
      mood: round.solved ? 'happy' : round.slips && round.busy ? 'oops' : 'wait',
      sun:
        this.timed() && this.sunTotal() && !round.solved
          ? round.gone
            ? 0
            : this.sunShare()
          : null,
      timed: this.timed(),
      misses: round.misses,
    };
  });
  protected readonly loadWorld = earlyWorld<PastureFrame>(() =>
    import('./pasture-world').then((m) => m.PastureWorld),
  );

  /** The two meadows can be tapped themselves; the buttons under them say the same. */
  protected readonly meadowTaps = computed(() => {
    const task = this.task();
    if (task.kind !== 'compare' || this.round().solved) return [];
    const { width, height } = this.size();
    const at = layoutFor(width, height, task.grid, this.timed());
    return (['left', 'right'] as const).map((side) => ({ side, ...cellsBox(at, task[side]) }));
  });

  /** What is on the hill, for a screen reader. */
  protected readonly sceneText = computed(() => {
    const { laid } = this.round();
    return this.words().scene(this.task(), laid, this.frame().fence);
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.solved || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, PastureMessageKey> = {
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
  /** The card comes when the dragon is in, so it hides nothing of the way there. */
  protected readonly rewardWait = computed(() =>
    this.scene()?.ready() ? moveInSeconds(this.newPieces()) : 0,
  );

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for the
   * big order. Null once the round is done: the fanfare's turn.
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
  /** Time ran out for the next dragon while the film was open: it goes on when that is closed. */
  private nextAfterCoach = false;

  constructor() {
    // The sun's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.sun, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(PASTURE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons and numbers over the hill follow the scene's size, like the camera does.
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

  protected t(key: PastureMessageKey, values: Record<string, string | number> = {}) {
    return pastureText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `pasture${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PastureMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    PASTURE_PACES.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: sunSeconds(option.id, this.round().tasks[0]) }),
    })),
  );

  protected selectPace(pace: PasturePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.sun.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.nextAfterCoach = false;
    this.sun.stop();
    this.sun.release('miss');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newMeadow.set(false);
    this.banner.set(null);
    this.place.set('level');
    this.started.set(true);
    this.music.play(PASTURE_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- Laying grass and building the fence --------------------------------------------------------

  protected stroke({ id, on }: Stroke) {
    if (this.locked() || this.round().asking) return;
    const task = this.task();
    if (task.kind === 'lay') this.layGrass(task, id, on);
    else if (task.kind === 'fence') {
      const { fence } = this.round();
      const next = on ? [...fence, id] : fence.filter((edge) => edge !== id);
      this.sounds.play(on ? 'knock' : 'pull', next.length);
      this.changed({ fence: next });
    }
  }
  private layGrass(task: Extract<Task, { kind: 'lay' }>, id: number, on: boolean) {
    const { laid, help } = this.round();
    const cells =
      task.brush === 'row' ? task.plot.filter((cell) => rowOf(task.grid, cell) === id) : [id];
    const rest = laid.filter((cell) => !cells.includes(cell));
    if (on && task.stock !== null && rest.length + cells.length > task.stock) {
      // Every tile is on the hill already: one has to be picked up first. That is no slip.
      if (help !== 'cartEmpty') {
        this.sounds.play('empty');
        this.patch({ help: 'cartEmpty' });
      }
      return;
    }
    const next = on ? [...rest, ...cells].sort((a, b) => a - b) : rest;
    this.sounds.play(on ? (task.brush === 'row' ? 'roll' : 'lay') : 'lift', next.length);
    this.changed({ laid: next });
  }
  /** Takes the change over; when that completes the grass or the fence, the dragon asks. */
  private changed(change: Partial<Work>) {
    const task = this.task();
    this.patch({ ...change, touched: true, help: null });
    if (!(task.kind === 'fence' || (task.kind === 'lay' && task.ask))) return;
    if (!isBuilt(task, this.round())) return;
    this.patch({ busy: true });
    this.later(SETTLE, () => {
      this.patch({ busy: false, asking: true });
      this.focus('.tools button');
    });
  }

  /** The big button: the meadow is ready. */
  protected go() {
    const task = this.task();
    if (this.locked() || this.tool() !== 'grass' || task.kind !== 'lay' || task.ask) return;
    const help = judge(task, this.round().laid);
    if (!help) this.solve();
    else if (isUnfinished(help)) {
      this.sounds.play('tap');
      this.patch({ help });
    } else this.missed(help);
  }

  protected choose(answer: Answer) {
    if (this.locked() || this.tool() !== 'answers') return;
    const task = this.task();
    if (answer === answerOf(task)) this.solve();
    else this.missed(helpFor(task, answer));
  }

  // ---- Right and wrong ----------------------------------------------------------------------------

  private missed(help: Help) {
    const round = this.round();
    // The sun waits while the dragon shakes its head.
    this.sun.hold('miss');
    this.sounds.play('miss');
    this.patch({
      busy: true,
      help,
      slips: round.slips + 1,
      touched: false,
      misses: round.misses + 1,
    });
    this.later(MISS_SECONDS, () => {
      this.patch({ busy: false });
      this.sun.release('miss');
      this.focus('.tools button');
    });
  }

  /** How much of the fence builds itself when the order is done. */
  private newPieces(): number {
    const task = this.task();
    const { laid } = this.round();
    if (task.kind === 'compare' || task.kind === 'fence') return 0;
    if (task.kind === 'lay' && task.counts) return 0;
    const standing = task.kind === 'count' ? task.standing.length : 0;
    return closedFence(task, finished(task, laid)).length - standing;
  }

  private solve() {
    const round = this.round();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.sunTotal() > 0 && !round.gone;
    this.sun.stop();
    this.sun.release('miss');
    this.banner.set(null);
    const finale = this.finale();
    const gain = pasturePoints({ firstTry, inTime, finale }) + this.chain.add(inTime);
    const tags: PastureMessageKey[] = [];
    if (firstTry) tags.push(this.comeback() ? 'comebackTag' : 'firstTryTag');
    if (inTime) tags.push('sparkTag');
    const plan = firstTry ? round : withComeback(round, round.index);
    this.patch({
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
      sparks: round.sparks + (inTime ? 1 : 0),
    });
    if (this.guide.add() >= GUIDED_DRAGONS) this.learning.set(false);
    this.sounds.play('home', this.firstTries());
    this.advanceIn(moveInSeconds(this.newPieces()) * 1000 + PLAY_PAUSE);
    this.focus('.after .primary');
  }

  private advanceIn(ms: number) {
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => {
      // Never under the open film: the next dragon comes when it is closed.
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
      this.patch({ ...newTurn(round.tasks[index]), index });
      if (index === round.tasks.length - 1) {
        this.showBanner('finaleBanner');
        this.sounds.play('finale');
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      this.beginTurn();
      this.focus('app-pasture-grid button[tabindex="0"], .tools button');
      return;
    }
    const task = this.task();
    const home = trimmed(task.grid, finished(task, round.laid));
    // A meadow with slanted corners fills its ground, so its halves keep their numbers.
    const halves = task.kind === 'count' ? task.halves : undefined;
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score, {
      cols: home.grid.cols,
      rows: home.grid.rows,
      cells: home.cells,
      ...(halves ? { halves } : {}),
      dragon: this.dragon().id,
    });
    this.newBest.set(result.best);
    this.newMeadow.set(result.first);
    // The winner's fanfare by stars, then the new best and the new meadow on the hill.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('meadow', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Keys: a digit picks that answer; Enter is the big button, or goes on. */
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
    if (event.key === 'Enter') {
      if (target?.closest('button, a')) return;
      event.preventDefault();
      if (this.round().solved) this.next();
      else this.go();
    } else if (/^[1-4]$/.test(event.key) && this.tool() === 'answers' && !this.locked()) {
      const buttons = this.host.nativeElement.querySelectorAll<HTMLButtonElement>(
        'app-pasture-answers button',
      );
      const button = buttons[Number(event.key) - 1];
      if (!button) return;
      event.preventDefault();
      button.click();
    }
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** The order; then praise and what there is to see in the meadow. */
  protected readonly statusText = computed(() => {
    const round = this.round();
    const task = this.task();
    if (!round.solved) {
      const text = this.words().question(task, this.dragonName(), round.asking);
      return this.comeback() && !round.asking ? `${this.t('comebackLead')} ${text}` : text;
    }
    const praise: PastureMessageKey =
      round.slips === 0
        ? this.comeback()
          ? 'statusBackWon'
          : 'statusFirst'
        : round.comebackOf.includes(round.index)
          ? 'statusBack'
          : 'statusDone';
    return `${this.t(praise)} ${this.words().proof(task, finished(task, round.laid))}`;
  });

  /** After a slip the rule that helps, never the answer; once it is done, what the dragon does. */
  protected readonly hintText = computed(() => {
    const { help, solved } = this.round();
    const { fun } = this.frame();
    if (solved) return fun ? this.words().play(fun, this.dragonName()) : '';
    return help ? this.t(help) : '';
  });

  // ---- The hillside ----------------------------------------------------------------------------------

  /** One small picture per level: its meadow, or the number of a plot that is still free. */
  protected readonly homes = computed(() => {
    const meadows = this.scores.meadows();
    return this.levelLinks.map(({ id, position }) => {
      const meadow = meadows[id];
      const who = meadow && dwellerOf(meadow.dragon);
      return {
        id,
        position,
        built: who ? { meadow, who, stage: this.hatchery.stage(who) } : null,
        label: who
          ? this.t('plotHome', {
              name: nameOf(who, this.hatchery, this.i.locale()),
              ...homeNumbers(meadow),
            })
          : this.t('plotFree', { n: position }),
      };
    });
  });
  protected readonly lastHome = computed(() => {
    const meadow = this.scores.meadows()[this.levelId()];
    if (!meadow) return null;
    const who = this.dragon();
    return { meadow, who, stage: this.hatchery.stage(who) };
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The big order always goes to the last of the cast, also when second chances join before it. */
  private dragonAt(index: number): Dragon {
    const { cast, tasks } = this.round();
    return index === tasks.length - 1 ? cast[cast.length - 1] : cast[index];
  }

  private beginTurn() {
    this.sun.start(sunSeconds(this.pace(), this.task()));
  }

  protected visit(place: 'level' | 'hill' | 'free') {
    this.sounds.unlock();
    this.place.set(place);
    this.focus(place === 'level' ? '.start-dock .button' : '.back');
  }

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a tap, the control to use next hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The sun waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sun.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.sun.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.nextAfterCoach) return;
    this.nextAfterCoach = false;
    this.next();
  }

  private showBanner(key: PastureMessageKey) {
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
    const plan = createRound(this.stage());
    const own = untracked(() => this.hatchery.hatchery().hatched)
      .map((id) => dragonById(id))
      .filter((dragon) => dragon !== undefined);
    return {
      ...newTurn(plan.tasks[0]),
      ...plan,
      index: 0,
      cast: castFor(own, plan.tasks.length + MAX_COMEBACKS, Math.random),
      score: 0,
      gain: 0,
      tags: [],
      results: [],
      sparks: 0,
      complete: false,
      misses: 0,
    };
  }
}
