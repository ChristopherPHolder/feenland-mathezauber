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
  type TimeTrackState,
} from '@feenland/ui';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { shuffle } from '../../core/random';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { FairAnswers } from './fair-answers';
import { balloonArt, LAMP_ART, PARK_ART } from './fair-art';
import { FairArt } from './fair-art-view';
import { FairBagMaker } from './fair-bag-maker';
import { FairDemo } from './fair-demo';
import {
  DRAW_DELAY,
  DRAW_SECONDS,
  drawSeconds,
  MISS_SECONDS,
  SHELVE_SECONDS,
  type FairFrame,
} from './fair-frame';
import {
  builtOf,
  emptyHand,
  shelfOf,
  stallKind,
  stallView,
  workFor,
  type Work,
} from './fair-frames';
import { GUIDE_KEY, GUIDED_GUESTS, IDLE_GUIDE } from './fair-guide';
import { FairLabels } from './fair-labels';
import { fieldSpot, placeBags, placeWheel, project, stallFor } from './fair-layout';
import { fairPosition, fairStage, fairStages, TOTAL_STAGES } from './fair-stages';
import { fairText, type FairMessageKey } from './fair-messages';
import { FairPark } from './fair-park';
import { FairPanorama } from './fair-panorama';
import { FairParts } from './fair-parts';
import { bagArt } from './fair-pictures';
import { FairScene } from './fair-scene';
import { FairScores, PARK_ORDER, partOfLevel } from './fair-scores';
import { FairSounds } from './fair-sounds';
import {
  allCombos,
  answerOf,
  createRound,
  drawFrom,
  drawsAtOnce,
  FAIR_PACES,
  fairPoints,
  helpFor,
  helpForOrder,
  inOrder,
  isBanned,
  isMastered,
  isRow,
  lanternSeconds,
  MAX_COMEBACKS,
  MOST_BALLS,
  mostDraws,
  newsOf,
  parseFairPace,
  roundStars,
  sameCombo,
  seated,
  withComeback,
  type Answer,
  type FairPace,
  type Help,
  type RoundPlan,
  type Task,
} from './fair-tasks';
import { bagSize, GUESTS, type Bag, type Guest } from './fair-things';
import { FairTryout } from './fair-tryout';
import { FairWish } from './fair-wish';
import { FairWords } from './fair-words';
import { FAIR_MUSIC } from './fair-music';

type RewardKind = 'done' | 'first' | 'ways' | 'finale';

interface Round extends RoundPlan, Work {
  readonly index: number;
  /** Who comes, in which order. */
  readonly guests: readonly Guest[];
  readonly slips: number;
  /** While something flies or wobbles. */
  readonly busy: boolean;
  /** The child has changed the bag, the wheel or the hand since the last try. */
  readonly touched: boolean;
  /** The rule to think about after a slip. Cleared by the next try. */
  readonly help: Help | null;
  /** The balls are being drawn, the wheel spins, the dice roll. */
  readonly drawing: boolean;
  /** The child asked for more draws, so the round waits for the button. */
  readonly staying: boolean;
  /** The lantern went out this turn: only the bonus spark is gone. */
  readonly gone: boolean;
  readonly score: number;
  /** What the last guest brought, for the reward card. */
  readonly gain: number;
  readonly tags: readonly FairMessageKey[];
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
    drawing: false,
    staying: false,
    gone: false,
    reward: null,
  }) as const;

/** The try-out stall on its button: a small bag. */
const TRYOUT_ART = bagArt({ red: 3, blue: 2, yellow: 1, green: 0 }, false, 1);

const PACE_KEY = 'feenland.fair-pace.v1';
/** How long the news of the draws stays up, in ms; the proof of a full shelf a little longer. */
const NEWS_PAUSE = 4600;
const PROOF_PAUSE = 5400;
const BANNER_TIME = 2600;
/** The band speeds up for the lantern's last seconds (at most its last third). */
const HURRY_SECONDS = 5;

@Component({
  selector: 'app-fair',
  imports: [
    CoachDialog,
    CollectionRow,
    FairAnswers,
    FairArt,
    FairBagMaker,
    FairDemo,
    FairLabels,
    FairPanorama,
    FairPark,
    FairParts,
    FairScene,
    FairTryout,
    FairWish,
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
  providers: [GameMusic, FairSounds],
  templateUrl: './fair.html',
  styleUrls: ['./fair.css', './fair-play.css', './fair-play-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Fair {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(FairSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(FairScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly words = computed(() => new FairWords(this.i.locale()));

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly lampArt = LAMP_ART;
  protected readonly balloonArt = balloonArt;
  protected readonly parkArt = PARK_ART;
  /** In the order of the levels that light them. */
  protected readonly parts = PARK_ORDER;
  protected readonly tryoutArt = TRYOUT_ART;
  protected readonly mostBalls = MOST_BALLS;
  protected readonly stage = computed(() => fairStage(this.params()?.get('id')) ?? fairStages[0]);
  protected readonly levelId = computed(() => `fair-${this.stage().stage}`);
  protected readonly part = computed(() => partOfLevel(this.levelId()));
  protected readonly position = computed(() => fairPosition(this.stage()));
  protected readonly levelLinks = fairStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `fair-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = fairStages[this.position()];
    return next ? ['/adventure', `fair-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** What the start screen shows: the level, the whole fair or the try-out stall. */
  protected readonly place = linkedSignal<'level' | 'park' | 'tryout'>(() => {
    this.stage();
    return 'level';
  });
  protected readonly pace = saved(PACE_KEY, parseFairPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly lantern = countdown(() => {
    this.patch({ gone: true });
    this.sounds.play('out');
  });
  protected readonly secondsLeft = this.lantern.secondsLeft;
  protected readonly lanternTotal = this.lantern.total;
  protected readonly lanternShare = this.lantern.share;
  /** The time track over the stall: until the guest is served, and until the bonus is paid. */
  protected readonly track = computed<TimeTrackState | null>(() => {
    const { gone, solved, complete } = this.round();
    if (!this.timed() || !this.lanternTotal() || complete) return null;
    if (solved) return gone ? null : 'won';
    return gone ? 'over' : 'running';
  });
  protected readonly banner = signal<FairMessageKey | null>(null);
  protected readonly newBest = signal(false);
  /** This round has just switched a part of the fair on. */
  protected readonly newPart = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few guests on a device always show what to use next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_GUESTS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().index]);
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  /** This turn is a second chance at a kind of turn that took two tries or more. */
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
  /** One balloon per guest; second chances join before the last, the big wish. */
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
        key: finale ? 'finale' : of !== null ? `back${of}` : `turn${index}`,
      };
    });
  });

  protected readonly locked = computed(() => this.round().busy || this.round().solved);
  /** What the child works with now. */
  protected readonly tool = computed<'answers' | 'bag' | 'wheel' | 'parts'>(() => {
    const { kind } = this.task();
    if (kind === 'fill') return 'bag';
    if (kind === 'wheel') return 'wheel';
    return kind === 'ways' ? 'parts' : 'answers';
  });
  /** The thing in the hand is whole, and not the one that has just been put away. */
  protected readonly wholeHand = computed(() => {
    const { hand, touched } = this.round();
    return touched && !!hand && hand.every((choice) => choice !== null);
  });

  /** Which control hops to say "use me next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const round = this.round();
    if (round.solved) return round.drawing ? null : 'next';
    if (round.busy) return null;
    const tool = this.tool();
    if (tool === 'answers') return 'answers';
    if (tool === 'parts') return this.wholeHand() ? 'go' : 'tools';
    return round.touched ? 'go' : 'tools';
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private readonly scene = viewChild<ThreeStage<FairFrame>>('scene');
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  protected readonly frame = computed<FairFrame>(() => {
    const round = this.round();
    return {
      ...stallView(this.task(), round),
      turn: round.index,
      guests: round.guests.slice(0, round.index + 1).map((guest, n) => ({
        guest,
        has: n >= round.results.length ? 'question' : round.results[n] ? 'balloon' : 'lamp',
      })),
      places: this.stage().turns.length + MAX_COMEBACKS,
      lit: this.scores.lit(),
      finale: this.finale(),
      timed: this.timed(),
      timer:
        this.timed() && this.lanternTotal() && !round.solved
          ? round.gone
            ? 0
            : this.lanternShare()
          : null,
      gone: round.gone && !round.solved,
      mood: round.solved ? 'happy' : round.help ? 'oops' : 'wait',
      misses: round.misses,
    };
  });
  protected readonly loadWorld = earlyWorld<FairFrame>(() =>
    import('./fair-world').then((m) => m.FairWorld),
  );

  /** Buttons over the wheel's fields, in pixels. */
  protected readonly fields = computed(() => {
    const task = this.task();
    const round = this.round();
    if (task.kind !== 'wheel' || round.solved) return [];
    const { width, height } = this.size();
    const stall = stallFor(width, height, this.timed());
    const wheel = placeWheel(stall);
    const count = round.fields.length;
    // As wide as the slice is where its symbol sits.
    const size = Math.max(
      44,
      Math.min(74, 2 * Math.sin(Math.PI / count) * 0.7 * wheel.r * stall.scale),
    );
    return round.fields.map((kind, index) => {
      const spot = fieldSpot(wheel, index, count);
      return {
        index,
        ...project(stall, spot.x, spot.y),
        size,
        fixed: task.fixed[index],
        label: this.words().field(index, kind),
      };
    });
  });
  /** The two bags can be tapped themselves; the buttons under them say the same. */
  protected readonly bagTaps = computed(() => {
    const { kind } = this.task();
    if ((kind !== 'bags' && kind !== 'which') || this.round().solved) return [];
    const { width, height } = this.size();
    const stall = stallFor(width, height, this.timed());
    return placeBags(stall, 2).map(({ x, y, r }, n) => ({
      side: n ? ('right' as const) : ('left' as const),
      ...project(stall, x, y),
      size: r * 2 * stall.scale,
    }));
  });

  /** What is on the counter, for a screen reader. */
  protected readonly sceneText = computed(() => {
    const task = this.task();
    const round = this.round();
    const words = this.words();
    const said: string[] = [];
    if (
      task.kind === 'word' ||
      task.kind === 'more' ||
      task.kind === 'pair' ||
      task.kind === 'sure'
    )
      said.push(this.t('srBag', { list: words.counts(task.bag) }));
    if (task.kind === 'fill') {
      const { order } = task;
      const list = words.counts(round.bag);
      if (order.is === 'like')
        said.push(
          this.t('srBagLeft', { list: words.counts(order.model) }),
          this.t('srBagRight', { list }),
        );
      else said.push(this.t('srBag', { list }));
    }
    if (task.kind === 'which') said.push(this.t('srDrawn', { list: words.balls(task.drawn) }));
    if (task.kind === 'bags' || task.kind === 'which')
      said.push(
        this.t('srBagLeft', { list: words.counts(task.bags[0]) }),
        this.t('srBagRight', { list: words.counts(task.bags[1]) }),
      );
    if (task.kind === 'spin') said.push(this.t('srSteps', { list: words.steps(task) }));
    if (task.kind === 'wheel')
      said.push(this.t('srWheel', { list: words.counts(builtOf(task, round)) }));
    if (task.kind === 'ways' || task.kind === 'count')
      said.push(
        this.t('srMenu', {
          list: task.parts.map((row) => row.map((part) => words.part(part)).join(', ')).join('; '),
        }),
      );
    if (task.kind === 'ways') {
      const shelf = shelfOf(task, round).map((combo) => words.combo(task, combo));
      said.push(this.t('srShelf', { list: shelf.join('; ') || this.t('srEmpty') }));
    }
    const { tally } = this.frame();
    if (tally && !round.drawing)
      said.push(this.t('srBars', { list: tally.bars.map((bar) => words.bar(bar)).join(', ') }));
    return said.join(' ');
  });

  /** How far a build is: balls against the order, or what is still to find. */
  protected readonly buildCount = computed(() => {
    const task = this.task();
    const round = this.round();
    if (task.kind === 'fill') {
      const n = bagSize(round.bag);
      return task.size === null
        ? this.t('inBag', { n })
        : this.t('bagCount', { n, total: task.size });
    }
    if (task.kind !== 'ways') return '';
    const found = task.given.length + round.found.length;
    return task.open
      ? this.t('found', { n: found })
      : this.t('missing', { n: allCombos(task).length - found });
  });

  /** The same, short enough for the button. */
  protected readonly ballsText = computed(() => {
    const task = this.task();
    const n = bagSize(this.round().bag);
    return task.kind === 'fill' && task.size !== null ? `${n}/${task.size}` : `${n}`;
  });

  /** "10 more" after the draws, until the bars are full. */
  protected readonly moreDraws = computed(() => {
    const round = this.round();
    const task = this.task();
    const n = drawsAtOnce(task);
    if (!round.solved || round.drawing || !n || !round.draws.length) return null;
    if (round.draws.length + n > mostDraws(task)) return null;
    const key =
      stallKind(task) === 'wheel'
        ? 'drawMoreWheel'
        : stallKind(task) === 'dice'
          ? 'drawMoreDice'
          : 'drawMoreBag';
    return { text: this.t('drawMore', { n }), label: this.t(key, { n }) };
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.solved || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, FairMessageKey> = {
      done: 'rewardDone',
      first: 'rewardFirst',
      ways: 'rewardWays',
      finale: 'rewardFinale',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for the
   * big wish. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.finale() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private drawTimer?: ReturnType<typeof setTimeout>;
  private advanceTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** Time ran out for the next guest while the film was open: it goes on when that is closed. */
  private nextAfterCoach = false;

  constructor() {
    // The lantern's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.lantern, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(FAIR_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons and numbers over the stall follow the scene's size, like the camera does.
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

  protected t(key: FairMessageKey, values: Record<string, string | number> = {}) {
    return fairText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `fair${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as FairMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    FAIR_PACES.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', {
              n: lanternSeconds(option.id, this.round().tasks[0]),
            }),
    })),
  );

  protected selectPace(pace: FairPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.lantern.clear();
      if (this.round().gone) this.patch({ gone: false });
    }
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.nextAfterCoach = false;
    this.lantern.stop();
    this.lantern.release('miss');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newPart.set(false);
    this.banner.set(null);
    this.place.set('level');
    this.started.set(true);
    this.music.play(FAIR_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- Predicting -------------------------------------------------------------------------------

  protected choose(answer: Answer) {
    if (this.locked() || this.tool() !== 'answers') return;
    const task = this.task();
    if (answer === answerOf(task)) this.solve();
    else this.missed(helpFor(task, answer));
  }

  // ---- Building ---------------------------------------------------------------------------------

  protected setBag(bag: Bag) {
    if (this.locked()) return;
    this.sounds.play('put', bagSize(bag));
    this.patch({ bag, touched: true, help: null });
  }

  /** A finger on a field of the wheel: the next colour. */
  protected paint(index: number) {
    const task = this.task();
    if (task.kind !== 'wheel' || this.locked() || task.fixed[index]) return;
    const { fields } = this.round();
    const next = task.paints[(task.paints.indexOf(fields[index]) + 1) % task.paints.length];
    this.sounds.play('put', task.paints.indexOf(next) + 1);
    this.patch({
      fields: fields.map((kind, n) => (n === index ? next : kind)),
      touched: true,
      help: null,
    });
  }

  protected take({ row, choice }: { row: number; choice: number }) {
    const task = this.task();
    const { hand } = this.round();
    if (task.kind !== 'ways' || !hand || this.locked()) return;
    let next: (number | null)[] = [...hand];
    if (!isRow(task)) next[row] = choice;
    else {
      const hook = next.indexOf(choice);
      // A second tap takes the lantern down, or the guest out of the boat; those after it move up.
      if (hook >= 0) next = [...next.filter((_, n) => n !== hook), null];
      else if (next.includes(null)) next[next.indexOf(null)] = choice;
      else next[next.length - 1] = choice;
    }
    this.sounds.play('put', choice + 1);
    this.patch({ hand: next, touched: true, help: null, twin: null });
  }

  /** The big button: the bag or wheel is ready, or the thing in the hand goes onto the shelf. */
  protected go() {
    if (this.locked()) return;
    const task = this.task();
    const round = this.round();
    if (task.kind === 'fill') {
      if (task.size !== null && bagSize(round.bag) !== task.size) {
        // Nearly there: the order also says how many. That is no slip.
        this.sounds.play('tap');
        this.patch({ help: 'helpSize', touched: false });
        return;
      }
      const help = bagSize(round.bag) ? helpForOrder(task.order, round.bag) : 'helpSize';
      if (help === 'helpSize') this.patch({ help, touched: false });
      else if (help) this.missed(help);
      else this.solve();
    } else if (task.kind === 'wheel') {
      const help = helpForOrder(task.order, builtOf(task, round), true);
      if (help) this.missed(help);
      else this.solve();
    } else if (task.kind === 'ways' && this.wholeHand()) this.shelve(task);
  }

  private shelve(task: Extract<Task, { kind: 'ways' }>) {
    const round = this.round();
    const combo = seated(task, round.hand as readonly number[]);
    if (isBanned(task, combo)) {
      this.missed('helpBan');
      return;
    }
    const twin = shelfOf(task, round).findIndex((other) => sameCombo(other, combo));
    if (twin >= 0) {
      this.sounds.play('twin');
      const help =
        task.what === 'lanterns'
          ? 'helpTwinRow'
          : task.what === 'boats'
            ? 'helpTwinBoat'
            : 'helpTwin';
      this.missed(help, { twin }, false);
      return;
    }
    const found = [...round.found, combo];
    const done = !task.open && task.given.length + found.length === allCombos(task).length;
    this.sounds.play('shelve', found.length);
    this.patch({
      found,
      // The parts stay in the hand, so only one of them has to change; a row or boat starts empty.
      hand: isRow(task) ? emptyHand(task) : round.hand,
      touched: false,
      help: null,
      busy: done,
    });
    if (done) {
      this.lantern.hold('miss');
      this.later(SHELVE_SECONDS + 0.1, () => this.solve());
    }
  }

  /** "That's all!", when nothing shows how many there are. */
  protected thatsAll() {
    const task = this.task();
    if (task.kind !== 'ways' || !task.open || this.locked()) return;
    const found = task.given.length + this.round().found.length;
    if (found === allCombos(task).length) this.solve();
    else this.missed(task.what === 'boats' ? 'helpMissingBoat' : 'helpMissing');
  }

  // ---- Right and wrong ----------------------------------------------------------------------------

  private missed(help: Help, more: Partial<Round> = {}, sound = true) {
    const round = this.round();
    const slips = round.slips + 1;
    // The lantern waits while the guest shakes its head.
    this.lantern.hold('miss');
    if (sound) this.sounds.play('miss');
    this.patch({
      busy: true,
      help,
      slips,
      touched: false,
      misses: round.misses + 1,
      ...more,
    });
    this.later(MISS_SECONDS, () => {
      // From the second slip on the balls lie in order, so they can be counted.
      this.patch({ busy: false, twin: null, sorted: slips >= 2 });
      this.lantern.release('miss');
      this.focus('.tools button');
    });
  }

  private solve() {
    const round = this.round();
    const task = this.task();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.lanternTotal() > 0 && !round.gone;
    this.lantern.stop();
    this.lantern.release('miss');
    this.banner.set(null);
    const finale = this.finale();
    const ordered = task.kind === 'ways' && inOrder(round.found);
    const gain = fairPoints({ firstTry, inTime, ordered, finale }) + this.chain.add(inTime);
    const tags: FairMessageKey[] = [];
    if (firstTry) tags.push(this.comeback() ? 'comebackTag' : 'firstTryTag');
    if (ordered) tags.push('orderTag');
    if (inTime) tags.push('sparkTag');
    const plan = firstTry ? round : withComeback(round, round.index);
    this.patch({
      tasks: plan.tasks,
      recipes: plan.recipes,
      comebackOf: plan.comebackOf,
      busy: false,
      solved: true,
      twin: null,
      help: null,
      drawing: drawsAtOnce(task) > 0,
      draws: drawFrom(task, drawsAtOnce(task), round.fields, builtOf(task, round)),
      shown: 0,
      score: round.score + gain,
      gain,
      tags,
      reward: finale ? 'finale' : task.kind === 'ways' ? 'ways' : firstTry ? 'first' : 'done',
      results: [...round.results, firstTry],
      sparks: round.sparks + (inTime ? 1 : 0),
    });
    if (this.guide.add() >= GUIDED_GUESTS) this.learning.set(false);
    this.sounds.play('served', this.firstTries());
    if (drawsAtOnce(task)) this.runDraws(DRAW_DELAY);
    else this.advanceIn(PROOF_PAUSE);
    this.focus('.after .primary');
  }

  // ---- The draws ------------------------------------------------------------------------------------

  /** Shows the draws one by one. They were made at once, and nothing about them is ever changed. */
  private runDraws(wait: number) {
    clearTimeout(this.drawTimer);
    const task = this.task();
    const kind = stallKind(task);
    const seconds = task.kind === 'sure' ? DRAW_SECONDS.sure : drawSeconds(kind);
    const step = () => {
      // Under the open film nothing is drawn: the child would miss it.
      if (this.coachOpen()) {
        this.drawTimer = setTimeout(step, 300);
        return;
      }
      const round = this.round();
      const shown = round.shown + 1;
      const draw = round.draws[shown - 1];
      if (!draw) return;
      const last = shown === round.draws.length;
      this.round.update((now) => ({ ...now, shown, reward: null, drawing: !last }));
      if (kind === 'dice') this.sounds.play('roll');
      else if (kind === 'wheel') this.sounds.play('spin', 0.3);
      if (draw.kinds.length)
        this.sounds.drawn(draw.kinds[draw.bars[0] ?? 0] ?? draw.kinds[0], 0.12);
      if (!last) {
        // The more there are, the quicker they come.
        const speed = round.staying ? 0.6 : 1;
        this.drawTimer = setTimeout(step, seconds * speed * 1000);
      } else if (!round.staying) this.advanceIn(NEWS_PAUSE);
      if (last) this.armIdle();
    };
    this.drawTimer = setTimeout(step, wait * 1000);
  }

  /** Ten more: only to look. They bring nothing and change nothing. */
  protected drawAgain() {
    if (!this.moreDraws()) return;
    const round = this.round();
    const task = this.task();
    clearTimeout(this.advanceTimer);
    this.nextAfterCoach = false;
    this.sounds.play('tap');
    this.patch({
      draws: [
        ...round.draws,
        ...drawFrom(task, drawsAtOnce(task), round.fields, builtOf(task, round)),
      ],
      drawing: true,
      staying: true,
    });
    this.runDraws(0.1);
  }

  private advanceIn(ms: number) {
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => {
      // Never under the open film: the next guest comes when it is closed.
      if (this.coachOpen()) this.nextAfterCoach = true;
      else this.next();
    }, ms);
  }

  protected next() {
    clearTimeout(this.advanceTimer);
    clearTimeout(this.drawTimer);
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
      this.focus('.tools button, .field');
      return;
    }
    this.patch({ complete: true, reward: null, drawing: false });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newPart.set(result.first);
    // The winner's fanfare by stars, then the new best and the lights that come on.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('light', 0, after);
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
      const buttons =
        this.host.nativeElement.querySelectorAll<HTMLButtonElement>('app-fair-answers button');
      const button = buttons[Number(event.key) - 1];
      if (!button) return;
      event.preventDefault();
      button.click();
    }
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly question = computed(() => {
    const text = this.words().question(this.task());
    return this.comeback() ? `${this.t('comebackLead')} ${text}` : text;
  });

  /** The question; then praise, what is being drawn, and what the draws say. */
  protected readonly statusText = computed(() => {
    const round = this.round();
    const task = this.task();
    if (!round.solved) return this.question();
    if (round.drawing && round.shown > 0) {
      if (task.kind === 'sure') return this.t('worstLuck');
      const kind = stallKind(task);
      return this.t(kind === 'wheel' ? 'spinning' : kind === 'dice' ? 'rolling' : 'drawing', {
        n: drawsAtOnce(task),
      });
    }
    if (task.kind === 'which' || (task.kind === 'sure' && !round.drawing))
      return this.words().proof(task);
    if (!round.drawing && round.draws.length) {
      const news = newsOf(task, round.draws, builtOf(task, round));
      if (news) return this.words().news(news);
    }
    if (task.kind === 'ways' || task.kind === 'count')
      return this.words().waysProof(allCombos(task).length);
    if (round.slips === 0) return this.t(this.comeback() ? 'statusBackWon' : 'statusFirst');
    return this.t(round.comebackOf.includes(round.index) ? 'statusBack' : 'statusDone');
  });

  /** After a slip the rule that helps, never the answer; after dice or a spin, what there was to count. */
  protected readonly hintText = computed(() => {
    const { help, solved, drawing } = this.round();
    const task = this.task();
    if (solved)
      return !drawing && ['dice', 'faces', 'spin'].includes(task.kind)
        ? this.words().proof(task)
        : '';
    return help ? this.t(help) : '';
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTurn() {
    this.lantern.start(lanternSeconds(this.pace(), this.task()));
  }

  protected visit(place: 'level' | 'park' | 'tryout') {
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

  /** Opens "how to play". The lantern waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.lantern.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.lantern.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.nextAfterCoach) return;
    this.nextAfterCoach = false;
    this.next();
  }

  private showBanner(key: FairMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  /** Whether the 3D world is drawing, so the reward card can wait for the guest's cheer. */
  protected sceneReady() {
    return this.scene()?.ready() ?? false;
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.drawTimer);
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
    return {
      ...newTurn(plan.tasks[0]),
      ...plan,
      index: 0,
      guests: shuffle(Math.random, GUESTS),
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
