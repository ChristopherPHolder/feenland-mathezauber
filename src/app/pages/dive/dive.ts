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
import { DiveDemo, demoOf } from './dive-demo';
import { CREATURE_IDS, creatureOf, passerBy } from './dive-creatures';
import { DivePicture } from './dive-creature';
import { DiveDesk, type Move } from './dive-desk';
import { diveSeconds, gathers, MISS_SECONDS, type DiveFrame } from './dive-frame';
import { diveView } from './dive-frames';
import { GUIDE_KEY, GUIDED_DIVES, IDLE_GUIDE } from './dive-guide';
import { DiveLabels } from './dive-labels';
import { boatPlace, depthAt, layoutFor } from './dive-layout';
import { divePosition, diveStage, diveStages, TOTAL_STAGES } from './dive-levels';
import { diveText, type DiveMessageKey } from './dive-messages';
import { DIVE_MUSIC } from './dive-music';
import { DiveScene } from './dive-scene';
import { DiveScores } from './dive-scores';
import { DiveSounds } from './dive-sounds';
import {
  bubbleSeconds,
  createRound,
  DIVE_PACES,
  divePoints,
  guestsOf,
  helpFor,
  holdStep,
  isMastered,
  isRight,
  nearestHold,
  parseDivePace,
  roundStars,
  showsMore,
  startWork,
  withComeback,
  type DivePace,
  type Help,
  type RoundPlan,
  type Task,
  type Work,
} from './dive-tasks';
import { DiveWords } from './dive-words';
import type { DiveState } from './dive-world';

type RewardKind = 'done' | 'first' | 'finale';

interface Round extends RoundPlan, Work {
  readonly index: number;
  readonly slips: number;
  /** While Okta shakes her head. */
  readonly busy: boolean;
  /** The rule to think about. Cleared by the next move. */
  readonly help: Help | null;
  /** The bubble is out this turn: only its bonus is gone. */
  readonly gone: boolean;
  readonly score: number;
  /** What the last dive brought, for the reward card. */
  readonly gain: number;
  readonly tags: readonly DiveMessageKey[];
  readonly reward: RewardKind | null;
  /** Whether each finished turn was right first time. */
  readonly results: readonly boolean[];
  /** Bubbles that still burnt. */
  readonly bubbles: number;
  readonly complete: boolean;
  /** Counter for the scene. */
  readonly misses: number;
}

const NEW_TURN = {
  slips: 0,
  busy: false,
  help: null,
  gone: false,
  reward: null,
} as const;

const PACE_KEY = 'feenland.dive-pace.v1';
/** How long the animal can be looked at before the next dive, in ms. */
const SHINE = 4000;
const BANNER_TIME = 2600;
/** The animal has the picture to itself for a moment, in seconds. */
const LOOK = 0.6;
/** The band speeds up for the bubble's last seconds (at most its last third). */
const HURRY_SECONDS = 5;

@Component({
  selector: 'app-dive',
  imports: [
    CoachDialog,
    CollectionRow,
    DiveDemo,
    DiveDesk,
    DiveLabels,
    DivePicture,
    DiveScene,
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
  providers: [GameMusic, DiveSounds],
  templateUrl: './dive.html',
  styleUrls: ['./dive.css', './dive-play.css', './dive-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class DeepDive {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(DiveSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(DiveScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly words = computed(() => {
    const locale = this.i.locale();
    return new DiveWords(locale, (n) => this.i.format(n));
  });

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => diveStage(this.params()?.get('id')) ?? diveStages[0]!);
  protected readonly levelId = computed(() => `dive-${this.stage().stage}`);
  protected readonly position = computed(() => divePosition(this.stage()));
  protected readonly levelLinks = diveStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `dive-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = diveStages[this.position()];
    return next ? ['/adventure', `dive-${next.stage}`] : null;
  });

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseDivePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly bubble = countdown(() => {
    this.patch({ gone: true });
    this.sounds.play('out');
  });
  protected readonly secondsLeft = this.bubble.secondsLeft;
  protected readonly bubbleTotal = this.bubble.total;
  protected readonly bubbleShare = this.bubble.share;
  protected readonly inTime = computed(() => this.round().tags.includes('bubbleTag'));
  protected readonly banner = signal<DiveMessageKey | null>(null);
  protected readonly newBest = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few dives on a device always show where to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_DIVES);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed<Task>(() => this.round().tasks[this.round().index]!);
  protected readonly kind = computed(() => this.task().kind);
  /** The answer is typed on the pad. */
  protected readonly typing = computed(
    () => !this.round().solved && ['read', 'map', 'way'].includes(this.kind()),
  );
  /** The child holds the boat itself. */
  protected readonly steers = computed(
    () => !this.round().solved && (this.kind() === 'steer' || this.kind() === 'guess'),
  );
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  /** This turn is a second chance at a kind of question that took two tries or more. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  /** The animal at the end of this level, and the one of this dive. */
  protected readonly special = computed(() => creatureOf(this.stage().stage));
  private readonly creature = computed(() =>
    this.finale() ? this.special() : passerBy(this.stage().stage, this.round().index),
  );
  /** Four others for a dive about who lives where. */
  protected readonly crew = computed(() => {
    const others = CREATURE_IDS.filter((id) => id !== this.special());
    const from = this.stage().stage + this.round().index * 4;
    return [0, 1, 2, 3].map((n) => others[(from + n) % others.length]!);
  });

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
  /** One porthole per dive; second chances join before the last one. */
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
  private readonly scene = viewChild<ThreeStage<DiveFrame>>('scene');
  private readonly desk = viewChild(DiveDesk);
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  /** The bubble rises in this turn: its track stays until the next dive. */
  protected readonly showsTrack = computed(() => this.timed() && this.bubbleTotal() > 0);
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.showsTrack());
  });

  protected readonly frame = computed<DiveFrame>(() => {
    const round = this.round();
    const { write, metres } = this.words();
    return {
      ...diveView(this.task(), round, {
        write,
        metres,
        creature: this.creature(),
        crew: this.crew(),
      }),
      turn: round.index,
      mood: round.solved ? 'happy' : round.busy ? 'oops' : 'wait',
      misses: round.misses,
      special: this.finale(),
    };
  });
  protected readonly view = computed<DiveState>(() => ({
    frame: this.frame(),
    timed: this.showsTrack(),
    ...this.whale(),
  }));
  /** The whale brings the bubble: how far she has come, and whether it has popped. */
  protected readonly whale = computed(() => {
    const { solved, gone } = this.round();
    const away = !this.showsTrack() || solved;
    return { whale: away ? null : gone ? 1 : 1 - this.bubbleShare(), popped: gone && !away };
  });
  protected readonly loadWorld = earlyWorld<DiveState>(() =>
    import('./dive-world').then((m) => m.DiveWorld),
  );

  /** The water itself is the slider while the child steers: up and down along the rope. */
  protected readonly steering = computed(() => {
    if (!this.steers()) return null;
    const at = this.layout();
    const task = this.task();
    const { from, to } = task.rope;
    const step = holdStep(task);
    const { hold } = this.round();
    const boat = boatPlace(at, { kind: task.kind, rope: task.rope, boat: hold });
    const edge = at.unit * 0.7;
    const top = at.rope.top - edge;
    const total = Math.round((to - from) / step);
    const index = Math.round((hold - from) / step);
    return {
      top,
      height: at.rope.bottom + edge - top,
      x: boat.x + at.unit * 2.1,
      y: boat.y - top,
      total,
      index,
      text:
        task.kind === 'guess'
          ? this.t('steerFree', { n: Math.round((index / total) * 100) })
          : this.t('steerMark', { n: index, total }),
    };
  });

  /** What can be seen in the water, for a screen reader. */
  protected readonly sceneText = computed(() => this.words().scene(this.task(), this.frame()));

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.solved || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, DiveMessageKey> = {
      done: 'rewardDone',
      first: 'rewardFirst',
      finale: 'rewardFinale',
    };
    return {
      kind: round.reward,
      up: this.low(),
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });
  /** The card comes when the light has found the animal, so it hides nothing of the dive. */
  protected readonly rewardWait = computed(() => (this.scene()?.ready() ? diveSeconds + LOOK : 0));
  /** The boat is in the lower half of the picture. */
  private readonly low = computed(() => {
    const { boat, rope } = this.frame();
    return boat !== null && boat > (rope.from + rope.to) / 2;
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for the
   * last dive. Null once the round is done: the fanfare's turn.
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
  /** It was time for the next dive while the film was open: it comes when that is closed. */
  private nextAfterCoach = false;

  constructor() {
    // The bubble's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.bubble, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(DIVE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The numbers over the water follow the scene's size, like the camera does.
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

  protected t(key: DiveMessageKey, values: Record<string, string | number> = {}) {
    return diveText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `dive${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as DiveMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    DIVE_PACES.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: bubbleSeconds(option.id, this.round().tasks[0]!) }),
    })),
  );

  protected selectPace(pace: DivePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.bubble.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.nextAfterCoach = false;
    this.bubble.stop();
    this.bubble.release('miss');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(DIVE_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- The child's moves --------------------------------------------------------------------------

  protected onMove(move: Move) {
    if (this.locked()) return;
    switch (move.do) {
      case 'answer':
        return this.answer(move.value);
      case 'stop':
        return this.answer(this.round().hold);
      case 'steer':
        return this.holdAt(this.round().hold + move.by * holdStep(this.task()));
      case 'pump':
        return this.pump(move.by);
    }
  }

  private answer(value: number) {
    const task = this.task();
    const round = this.round();
    if (!isRight(task, round, value)) {
      this.missed(helpFor(task, round, value), showsMore(task) ? { middle: true } : {});
      return;
    }
    if (!gathers(task.kind)) {
      this.solve({});
      return;
    }
    const placed = [...round.placed, value];
    this.sounds.play('place', placed.length);
    // The last one of an order has only one place left, so it swims there by itself. When all
    // guests are at their station, the others go home too.
    const all = task.kind === 'order' ? task.depths!.length - 1 : guestsOf(task).length;
    if (placed.length >= all) {
      this.solve({ placed: task.depths!.map((_, n) => n) });
      return;
    }
    this.patch({ placed, help: null });
    this.focus('.tools button');
  }

  /** One stroke of a pump. It costs air; when that is used up, the boat starts again. */
  private pump(by: number) {
    const task = this.task();
    const round = this.round();
    const hold = round.hold + by;
    if (hold < 0 || hold > task.sea) return;
    const strokes = round.strokes + 1;
    this.sounds.play('pump', Math.round(Math.log10(Math.abs(by))) + (by < 0 ? 10 : 0));
    this.patch({ hold, strokes, help: null });
    if (hold === task.at) this.solve({});
    else if (strokes >= task.air!) this.missed(helpFor(task, round, hold), {}, startWork(task));
  }

  // ---- The boat follows the finger ------------------------------------------------------------------

  private holdAt(depth: number) {
    const task = this.task();
    const hold = nearestHold(task, depth);
    if (this.locked() || !this.steers() || Math.abs(hold - this.round().hold) < 1e-6) return;
    const { from, to } = task.rope;
    this.sounds.play('step', Math.round(((hold - from) / (to - from)) * 20));
    this.patch({ hold, help: null });
  }
  private dragging = false;
  private toFinger(event: PointerEvent) {
    const at = this.layout();
    const box = (event.currentTarget as Element).getBoundingClientRect();
    if (!box.height) return;
    const y = event.clientY - box.top + this.steering()!.top;
    this.holdAt(depthAt(at, this.task().rope, y));
  }
  protected grab(event: PointerEvent) {
    if (this.locked() || event.button > 0) return;
    this.dragging = true;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.toFinger(event);
  }
  protected drag(event: PointerEvent) {
    if (this.dragging && this.steering()) this.toFinger(event);
  }
  protected release() {
    this.dragging = false;
  }
  protected slideTo(event: Event) {
    const { rope } = this.task();
    this.holdAt(
      rope.from + (event.target as HTMLInputElement).valueAsNumber * holdStep(this.task()),
    );
  }

  // ---- Right and wrong ----------------------------------------------------------------------------

  /** `now` changes with the slip, `then` when Okta is ready again. */
  private missed(help: Help, now: Partial<Work>, then: Partial<Work> = {}) {
    // The bubble waits while Okta shakes her head.
    this.bubble.hold('miss');
    this.sounds.play('miss');
    const { slips, misses } = this.round();
    this.patch({ ...now, busy: true, help, slips: slips + 1, misses: misses + 1 });
    this.later(MISS_SECONDS, () => {
      this.patch({ ...then, busy: false });
      this.bubble.release('miss');
      this.focus('.tools button');
    });
  }

  private solve(work: Partial<Work>) {
    const round = this.round();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.bubbleTotal() > 0 && !round.gone;
    this.bubble.stop();
    this.bubble.release('miss');
    this.banner.set(null);
    const finale = this.finale();
    const gain = divePoints({ firstTry, inTime, finale }) + this.chain.add(inTime);
    const tags: DiveMessageKey[] = [];
    if (firstTry) tags.push(this.comeback() ? 'comebackTag' : 'firstTryTag');
    if (inTime) tags.push('bubbleTag');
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
      bubbles: round.bubbles + (inTime ? 1 : 0),
    });
    if (this.guide.add() >= GUIDED_DIVES) this.learning.set(false);
    const wait = this.rewardWait();
    if (wait) this.sounds.play('dive', this.firstTries());
    this.sounds.play('found', this.round().results.length, wait ? diveSeconds : 0);
    this.advanceIn(wait * 1000 + SHINE);
    this.focus('.after .primary');
  }

  private advanceIn(ms: number) {
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => {
      // Never under the open film: the next dive comes when it is closed.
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
      this.patch({ ...NEW_TURN, ...startWork(round.tasks[index]!), index });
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
    const result = this.scores.finish(this.stage().stage, round.score);
    this.newBest.set(result.best);
    // The winner's fanfare by stars, then the new best and the new animal in the logbook.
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
  /** Keys: a number is that answer, the arrows steer, Enter stops, sends or goes on. */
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
    const { key } = event;
    const steers = this.steers() && !this.locked();
    // Down is deeper, on the slider too, which would count the other way round.
    const by = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[key];
    if (by && this.steers()) {
      event.preventDefault();
      if (steers) this.onMove({ do: 'steer', by });
      return;
    }
    if (event.repeat) return;
    if (target?.closest('input, textarea, select') && !(steers && key === 'Enter')) return;
    if (key === 'Enter') {
      const typing = this.typing() && !this.locked();
      // On a button Enter presses that button. Only right after typing on the keyboard does it
      // send the number, as the focus still rests on the pad then.
      const sends = typing && this.typedByKey && target?.closest('app-dive-desk');
      if (!sends && target?.closest('button, a')) return;
      if (!typing && !steers && !this.round().solved) return;
      event.preventDefault();
      if (typing) this.desk()?.submit();
      else if (steers) this.onMove({ do: 'stop' });
      else this.next();
      return;
    }
    this.typedByKey = key === 'Backspace' || /^\d$/.test(key);
    if (this.locked()) return;
    if (key === 'Backspace') {
      event.preventDefault();
      this.desk()?.erase();
    } else if (/^\d$/.test(key)) {
      event.preventDefault();
      this.digit(Number(key));
    }
  }
  private digit(digit: number) {
    const { kind, stations, depths } = this.task();
    if (this.typing()) this.desk()?.type(digit);
    else if (kind === 'near' && stations![digit - 1] !== undefined)
      this.answer(stations![digit - 1]!);
    else if (gathers(kind) && depths![digit - 1] !== undefined) {
      if (!this.round().placed.includes(digit - 1)) this.answer(digit - 1);
    }
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** The question; then praise. */
  protected readonly statusText = computed(() => {
    const round = this.round();
    const task = this.task();
    if (!round.solved) {
      const text = this.words().question(task, round);
      return this.comeback() && !round.placed.length ? `${this.t('comebackLead')} ${text}` : text;
    }
    const praise: DiveMessageKey =
      round.slips === 0
        ? this.comeback()
          ? 'statusBackWon'
          : 'statusFirst'
        : round.comebackOf.includes(round.index)
          ? 'statusBack'
          : 'statusDone';
    return `${this.t(praise)} ${this.words().outcome(task, round)}`;
  });

  /** After a slip the rule that helps, never the answer. */
  protected readonly hintText = computed(() => {
    const { help, solved } = this.round();
    return help && !solved ? this.t(help) : '';
  });

  /** The numbers of the finished dive in one line. */
  protected readonly sumText = computed(() =>
    this.round().solved ? this.words().sum(this.task()) : null,
  );

  // ---- The collection -----------------------------------------------------------------------------

  /** One animal per level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const mine = this.scores.creatures();
    return diveStages.map(({ stage }, index) => {
      const creature = creatureOf(stage);
      const position = index + 1;
      return {
        creature: mine.includes(creature) ? creature : null,
        position,
        label: mine.includes(creature) ? this.t(creature) : this.t('albumFree', { n: position }),
      };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTurn() {
    this.bubble.start(bubbleSeconds(this.pace(), this.task()));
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

  /** Opens "how to play". The bubble waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.bubble.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.bubble.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.nextAfterCoach) return;
    this.nextAfterCoach = false;
    this.next();
  }

  private showBanner(key: DiveMessageKey) {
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
    const plan = createRound(this.stage());
    return {
      ...NEW_TURN,
      ...startWork(plan.tasks[0]!),
      ...plan,
      index: 0,
      score: 0,
      gain: 0,
      tags: [],
      results: [],
      bubbles: 0,
      complete: false,
      misses: 0,
    };
  }
}
