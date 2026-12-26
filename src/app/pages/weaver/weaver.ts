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
import { MessageKey } from '../../core/messages';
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
import { WeaverBead } from './weaver-bead';
import { WeaverBasket } from './weaver-basket';
import { CLOTHS } from './weaver-beads';
import { WeaverBlanket } from './weaver-blanket';
import { WeaverDemo } from './weaver-demo';
import {
  allThreaded,
  CLASH_SECONDS,
  clothOf,
  looksOf,
  MISS_SECONDS,
  slotsOf,
  STAMP_SECONDS,
  stairsOf,
  THREAD_SECONDS,
  type WeaverFrame,
} from './weaver-frame';
import { GUIDE_KEY, GUIDED_RIBBONS, IDLE_GUIDE } from './weaver-guide';
import { WeaverHall } from './weaver-hall';
import { loomFor, placeRibbon, project } from './weaver-layout';
import { TOTAL_STAGES } from './weaver-levels';
import { weaverPosition, weaverStage, weaverStages } from './weaver-stages';
import {
  Answer,
  answersOf,
  clashes,
  createRound,
  GOLDEN_STREAK,
  isMastered,
  judgePiece,
  MAX_PIECE,
  parseWeaverPace,
  roundStars,
  Slip,
  slipOf,
  Task,
  tilesAt,
  trayOf,
  weavePoints,
  WEAVER_PACES,
  WeaverPace,
  windSeconds,
  withComeback,
} from './weaver-tasks';
import { WeaverMessageKey, weaverText } from './weaver-messages';
import { WeaverScene } from './weaver-scene';
import { WeaverScores } from './weaver-scores';
import { WeaverSigns } from './weaver-signs';
import { WeaverSounds } from './weaver-sounds';
import { WeaverStudio } from './weaver-studio';
import { WEAVER_MUSIC } from './weaver-music';

type RewardKind = 'done' | 'first' | 'stamp' | 'golden' | 'finale';

interface Round {
  /** The round's turns; a second chance joins them before the last one after a slip. */
  readonly tasks: readonly Task[];
  /** For each turn: null, or the place of the turn this one is the second chance for. */
  readonly comebackOf: readonly (number | null)[];
  readonly index: number;
  /** Beads threaded this turn. */
  readonly filled: number;
  /** The wrong bead has been found and taken off (mending). */
  readonly opened: boolean;
  /** Beads in the stamp frame, or tiles on the step being built. */
  readonly size: number;
  /** The child has used the buttons for `size` this turn, so the big button may hop. */
  readonly sized: boolean;
  readonly slips: number;
  /** While something flies, bounces or stamps. */
  readonly busy: boolean;
  readonly solved: boolean;
  readonly stamp: WeaverFrame['stamp'];
  readonly clash: readonly number[];
  readonly miss: WeaverFrame['miss'];
  /** The rule to think about after a slip. Cleared by the next try. */
  readonly help: WeaverMessageKey | null;
  /** The tiles each step adds are lit. */
  readonly light: boolean;
  /** The wind has carried the bonus thread off this turn. */
  readonly gone: boolean;
  readonly score: number;
  /** Points the last ribbon paid, and its bonus tags, for the reward card. */
  readonly gain: number;
  readonly tags: readonly WeaverMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each finished turn was right first time. */
  readonly results: readonly boolean[];
  /** Bonus threads kept. */
  readonly threads: number;
  readonly complete: boolean;
  /** Counters for the scene. */
  readonly misses: number;
  readonly songs: number;
}

/** What every turn starts with. */
const NEW_TURN = {
  filled: 0,
  opened: false,
  sized: false,
  slips: 0,
  busy: false,
  solved: false,
  stamp: 'none',
  clash: [],
  miss: null,
  help: null,
  light: false,
  gone: false,
  reward: null,
} as const;

const PACE_KEY = 'feenland.weaver-pace.v1';
/** How long the reward stays up, in ms; longer when the far part of a ribbon proves itself. */
const ADVANCE_PAUSE = 3400;
const PROOF_PAUSE = 5200;
const BANNER_TIME = 2600;
/** The band speeds up for the wind's last seconds (at most its last third). */
const HURRY_SECONDS = 5;
/** The most tiles a step can be built of. */
export const MOST_TILES = 16;

/** Where the stamp frame, or the step being built, starts. */
function startSize(task: Task): number {
  if (task.kind === 'piece') return 1;
  return task.kind === 'build' ? tilesAt(task, task.shown) : 0;
}

@Component({
  selector: 'app-weaver',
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
    PaceChooser,
    PlayBar,
    WeaverBasket,
    WeaverBead,
    WeaverBlanket,
    WeaverDemo,
    WeaverHall,
    WeaverScene,
    WeaverSigns,
    WeaverStudio,
    TimeTrack,
  ],
  providers: [GameMusic, WeaverSounds],
  templateUrl: './weaver.html',
  styleUrls: ['./weaver.css', './weaver-play.css', './weaver-play-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Weaver {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(WeaverSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(WeaverScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => weaverStage(this.params()?.get('id')) ?? weaverStages[0],
  );
  protected readonly levelId = computed(() => `weaver-${this.stage().stage}`);
  protected readonly position = computed(() => weaverPosition(this.stage()));
  protected readonly levelLinks = weaverStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `weaver-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = weaverStages[this.position()];
    return next ? ['/adventure', `weaver-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** What the start screen shows: the level, the festival hall or the child's own loom. */
  protected readonly place = linkedSignal<'level' | 'hall' | 'studio'>(() => {
    this.stage();
    return 'level';
  });
  protected readonly paces = WEAVER_PACES;
  protected readonly pace = saved(PACE_KEY, parseWeaverPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly wind = countdown(() => {
    this.patch({ gone: true });
    this.sounds.play('gust');
  });
  protected readonly secondsLeft = this.wind.secondsLeft;
  protected readonly windTotal = this.wind.total;
  protected readonly windShare = this.wind.share;
  protected readonly banner = signal<WeaverMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly blanketHung = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few ribbons on a device always show what to use next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_RIBBONS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().index]);
  protected readonly finale = computed(() => this.round().index === this.round().tasks.length - 1);
  protected readonly golden = computed(() => this.round().streak >= GOLDEN_STREAK);
  /** This turn is a second chance at a kind of turn that took two tries or more. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  /** Turns right first time; a second chance won stands in for the turn it came back for. */
  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  protected readonly stars = computed(() => roundStars(this.firstTries()));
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
  protected readonly color = computed(() => (this.stage().stage - 1) % CLOTHS.length);
  /** One HUD slot per turn; second chances join before the last, the festival ribbon. */
  protected readonly turnSlots = computed(() => {
    const { tasks, comebackOf } = this.round();
    return tasks.map((_, index) => {
      const of = comebackOf[index];
      const finale = index === tasks.length - 1;
      return {
        index,
        finale,
        comeback: of !== null,
        key: finale ? 'festival' : of !== null ? `back${of}` : `turn${index}`,
      };
    });
  });

  protected readonly locked = computed(() => this.round().busy || this.round().solved);
  /** What the child works with now: the basket, the frame, the tower, or the ribbon itself. */
  protected readonly tool = computed<'basket' | 'frame' | 'tower' | 'ribbon'>(() => {
    const { kind } = this.task();
    if (kind === 'piece') return 'frame';
    if (kind === 'build') return 'tower';
    return kind === 'mend' && !this.round().opened ? 'ribbon' : 'basket';
  });
  protected readonly tray = computed(() => trayOf(this.task(), this.round().filled));
  protected readonly smallest = computed(() => (this.tool() === 'tower' ? 0 : 1));
  protected readonly biggest = computed(() => (this.tool() === 'tower' ? MOST_TILES : MAX_PIECE));

  /** Which control hops to say "use me next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    const round = this.round();
    if (round.solved) return 'next';
    if (round.busy) return null;
    const tool = this.tool();
    if (tool === 'frame' || tool === 'tower') return round.sized ? 'go' : 'size';
    return tool;
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private readonly scene = viewChild<ThreeStage<WeaverFrame>>('scene');
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  protected readonly frame = computed<WeaverFrame>(() => {
    const round = this.round();
    const task = this.task();
    const ribbon = slotsOf(task, round);
    const tower = stairsOf(task, round);
    return {
      ...looksOf(task),
      turn: round.index,
      slots: ribbon.slots,
      gapAfter: ribbon.gapAfter ?? tower.gapAfter,
      stairs: tower.stairs,
      piece: task.kind === 'piece' ? round.size : 0,
      light: round.light,
      stamp: round.stamp === 'none' && task.kind === 'piece' ? 'choose' : round.stamp,
      clash: round.clash,
      color: this.color(),
      cloth: clothOf(round.tasks, round.index, round.solved),
      solved: round.solved,
      golden: this.golden(),
      finale: this.finale(),
      finished: round.complete,
      timer: this.timed() && this.windTotal() && !round.solved ? this.windShare() : null,
      gone: round.gone && !round.solved && this.timed(),
      mood: round.solved ? 'happy' : round.help ? 'oops' : 'wait',
      miss: round.miss,
      misses: round.misses,
      songs: round.songs,
    };
  });
  protected readonly loadWorld = earlyWorld<WeaverFrame>(() =>
    import('./weaver-world').then((m) => m.WeaverWorld),
  );

  protected readonly loom = computed(() => loomFor(this.size().width, this.size().height));
  /** Buttons over the beads that a finger may touch, in pixels. */
  protected readonly beadButtons = computed(() => {
    const frame = this.frame();
    const { kind } = this.task();
    const { opened, solved } = this.round();
    const loom = this.loom();
    const ribbon = placeRibbon(loom, frame.slots.length, frame);
    const mending = kind === 'mend' && !opened && !solved;
    const framing = kind === 'piece' && !solved;
    const size = Math.max(44, ribbon.pitch * loom.scale);
    return frame.slots.flatMap((slot, index) => {
      if (!mending && !(framing && index < MAX_PIECE)) return [];
      if (slot.bead === null) return [];
      const { x, y } = ribbon.spots[index];
      const label = this.t('pegBead', { n: slot.place, bead: this.t(slot.bead) });
      return [{ index, ...project(loom, x, y), size, label }];
    });
  });
  /** The bead to count, shown beside the question. */
  protected readonly askedBead = computed(() => {
    const task = this.task();
    return task.kind === 'count' ? task.bead : null;
  });

  /** The ribbon or the staircase in words, for a screen reader. */
  protected readonly sceneText = computed(() => {
    const frame = this.frame();
    const task = this.task();
    if (frame.stairs.length) {
      const steps = frame.stairs
        .map((stair) => this.t('srStep', { n: stair.step, tiles: stair.tiles ?? '?' }))
        .join(', ');
      return this.t('srStairs', { steps });
    }
    const words = frame.slots.map(
      (slot) => slot.number ?? (slot.bead ? this.t(slot.bead) : this.t('srEmpty')),
    );
    if (frame.mirror) words.splice(words.length / 2, 0, this.t('srMirror'));
    if (frame.pair) {
      const half = words.length / 2;
      const beads = [words.slice(0, half), words.slice(half)].map((row) => row.join(', '));
      const both = this.t('srPair', { above: beads[0], below: beads[1] });
      return frame.gapAfter === null ? both : `${both} ${this.t('srBothRoll')}`;
    }
    const lines = [this.t('srRibbon', { beads: words.join(', ') })];
    if ((task.kind === 'place' || task.kind === 'count') && frame.gapAfter !== null)
      lines[0] = `${this.t('srRibbon', { beads: words.slice(0, frame.gapAfter).join(', ') })} ${this.t('srGap', { n: task.target })}`;
    if (task.kind === 'count') lines.push(this.t('srCount', { bead: this.t(task.bead) }));
    if (frame.swap) {
      const [a, b] = frame.swap;
      lines.push(this.t('srSwap', { a: this.t(a), b: this.t(b) }));
    }
    return lines.join(' ');
  });
  /** A ribbon of beads can be played; numbers and stairs have no tune. */
  protected readonly playable = computed(
    () => this.frame().slots.length > 0 && this.task().kind !== 'rule',
  );

  protected readonly question = computed(() => {
    const task = this.task();
    switch (task.kind) {
      case 'next':
        return this.t('askNext');
      case 'holes':
        return this.t('askHoles');
      case 'twin':
        return this.t('askTwin');
      case 'bunch':
        return this.t('askBunch');
      case 'count':
        return this.t('askCount', { n: task.target });
      case 'meet':
        return this.t('askMeet', { a: task.top, b: task.bottom });
      case 'mend':
        return this.t(this.round().opened ? 'askMendFix' : 'askMend');
      case 'piece':
        return this.t('askPiece');
      case 'mirror':
        return this.t(task.swap ? 'askSwap' : 'askMirror');
      case 'build':
        return this.t('askBuild', { n: task.shown + 1 });
      case 'tall':
        return this.t('askTall', { n: task.target });
      case 'rule':
        return this.t('askRule');
      case 'place':
        return this.t('askPlace', { n: task.target });
    }
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.solved || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, WeaverMessageKey> = {
      done: 'rewardDone',
      first: 'rewardFirst',
      stamp: 'rewardStamp',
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

  /** The finished blanket, row by row. */
  protected readonly blanket = computed(() => {
    const { tasks } = this.round();
    return clothOf(tasks, tasks.length - 1, true);
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything for the
   * golden shuttle or the festival ribbon. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.golden() || this.finale() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private advanceTimer?: ReturnType<typeof setTimeout>;
  /** The pause after a finished ribbon ran out while the film was open. */
  private nextAfterCoach = false;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The wind's last seconds: the band hurries and the timer ticks the last three.
    this.music.follow(this.wind, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(WEAVER_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons and numbers over the beads follow the scene's size, like the camera does.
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

  protected t(key: WeaverMessageKey, values: Record<string, string | number> = {}) {
    return weaverText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `weaver${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as WeaverMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: windSeconds(option.id, this.stage().turns[0].kind) }),
    })),
  );

  protected selectPace(pace: WeaverPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.wind.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.wind.stop();
    this.wind.release('miss');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.blanketHung.set(false);
    this.place.set('level');
    this.started.set(true);
    this.music.play(WEAVER_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- Threading ------------------------------------------------------------------------------

  /** A bead or number from the basket. */
  protected choose(answer: Answer) {
    if (this.locked() || this.tool() !== 'basket') return;
    const round = this.round();
    const task = this.task();
    const right = answersOf(task)[round.filled];
    if (answer !== right) {
      const slot = this.frame().slots.findIndex((peg) => peg.peg === 'next');
      this.missed(this.helpAfter(slipOf(task, round.filled, answer)), { what: answer, slot });
      return;
    }
    if (typeof answer === 'number') this.sounds.number(answer, THREAD_SECONDS);
    else this.sounds.bead(answer, THREAD_SECONDS);
    const filled = round.filled + 1;
    const done = allThreaded(task, filled);
    this.patch({ filled, busy: done, miss: null, help: null });
    if (done) {
      this.wind.hold('miss');
      this.later(THREAD_SECONDS + 0.12, () => this.solve());
    }
  }

  /** A finger on a bead of the ribbon: the wrong one to mend, or the frame's last one. */
  protected touchBead(index: number) {
    if (this.locked()) return;
    const task = this.task();
    if (task.kind === 'piece') {
      this.setSize(index + 1);
      return;
    }
    if (task.kind !== 'mend' || this.round().opened) return;
    if (index === task.at) {
      this.sounds.play('found');
      this.patch({ opened: true, miss: null, help: null });
      this.focus('app-weaver-basket button');
      return;
    }
    this.missed('helpFits', { what: null, slot: index });
  }

  // ---- The frame and the tower ------------------------------------------------------------------

  protected setSize(value: number) {
    const round = this.round();
    if (this.locked()) return;
    const size = Math.max(this.smallest(), Math.min(this.biggest(), value));
    this.patch({ sized: true });
    if (size === round.size) return;
    this.sounds.play('size', size);
    this.patch({ size, help: null });
  }

  /** The big button beside the frame or the tower. */
  protected go() {
    if (this.locked()) return;
    const task = this.task();
    if (task.kind === 'piece') this.stampPiece(task);
    else if (task.kind === 'build') this.weaveStep(task);
  }

  private stampPiece(task: Extract<Task, { kind: 'piece' }>) {
    const { size } = this.round();
    const verdict = judgePiece(task, size);
    if (verdict === 'twice') {
      // It weaves the ribbon, so it is no slip; but the smallest piece is asked for.
      this.sounds.play('tap');
      this.patch({ help: 'helpTwice', sized: false });
      return;
    }
    if (verdict === 'wrong') {
      this.sounds.play('clash', 0, 0.3);
      this.missed('helpClash', null, CLASH_SECONDS, {
        stamp: 'clash',
        clash: clashes(task, size).slice(0, 4),
      });
      return;
    }
    const pegs = this.frame().slots.length;
    const copies = Math.ceil(pegs / size);
    this.wind.hold('miss');
    this.patch({ busy: true, stamp: 'stamping', help: null, miss: null });
    for (let copy = 0; copy < copies; copy++)
      this.sounds.play('stamp', copy, (copy + 0.62) * STAMP_SECONDS);
    this.later(copies * STAMP_SECONDS + 0.25, () => this.solve());
  }

  private weaveStep(task: Extract<Task, { kind: 'build' }>) {
    const { size } = this.round();
    if (size === tilesAt(task, task.shown + 1)) {
      this.solve();
      return;
    }
    const same = size === tilesAt(task, task.shown);
    const help = same ? 'helpSameStep' : task.grow ? 'helpGrowing' : 'helpGrow';
    this.missed(help, { what: null, slot: -1 });
  }

  // ---- Right and wrong ----------------------------------------------------------------------------

  private missed(
    help: WeaverMessageKey,
    miss: WeaverFrame['miss'],
    seconds = MISS_SECONDS,
    more: Partial<Round> = {},
  ) {
    const round = this.round();
    const slips = round.slips + 1;
    // The wind waits while the bead bounces off.
    this.wind.hold('miss');
    if (!more.stamp) this.sounds.play('miss');
    this.patch({
      busy: true,
      miss,
      help,
      slips,
      streak: 0,
      sized: false,
      misses: round.misses + 1,
      ...more,
    });
    this.later(seconds, () => {
      this.patch({ busy: false, stamp: 'none', clash: [], miss: null });
      this.wind.release('miss');
      // From the second slip on the ribbon plays itself, or the new tiles of each step light up.
      if (slips >= 2) {
        this.patch({ light: true });
        this.listen();
      }
    });
  }

  private helpAfter(slip: Slip | null): WeaverMessageKey {
    const task = this.task();
    switch (task.kind) {
      case 'next':
        return slip === 'again' ? 'helpAgain' : slip === 'restart' ? 'helpRestart' : 'helpNext';
      case 'mend':
        return 'helpMend';
      case 'holes':
        return 'helpHoles';
      case 'twin':
        return slip === 'echo' ? 'helpEcho' : 'helpTwin';
      case 'bunch':
        return 'helpBunch';
      case 'count':
        return slip === 'seen' ? 'helpSeen' : 'helpCount';
      case 'meet':
        return slip === 'oneRibbon' ? 'helpOneRibbon' : 'helpMeet';
      case 'mirror':
        if (slip === 'plain') return 'helpSwap';
        return slip === 'copy' ? 'helpCopy' : 'helpMirror';
      case 'tall':
        if (task.grow) return 'helpGrowing';
        return slip === 'oneJump'
          ? 'helpJumps'
          : slip === 'proportion'
            ? 'helpProportion'
            : 'helpGrow';
      case 'rule':
        if (task.op === 'turns') return slip === 'sameJump' ? 'helpOtherJump' : 'helpTurns';
        if (task.op === 'grow') return 'helpGrowing';
        return task.op === 'add' ? 'helpAdd' : slip === 'addAgain' ? 'helpAddAgain' : 'helpTimes';
      case 'place':
        return slip === 'neighbour' ? 'helpNeighbour' : 'helpPlace';
      case 'piece':
      case 'build':
        return 'helpGrow';
    }
  }

  private solve() {
    const round = this.round();
    const task = this.task();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.windTotal() > 0 && !round.gone;
    this.wind.stop();
    this.wind.release('miss');
    const golden = round.streak >= GOLDEN_STREAK && firstTry;
    const finale = this.finale();
    const gain = weavePoints({ firstTry, inTime, golden, finale }) + this.chain.add(inTime);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: WeaverMessageKey[] = [];
    if (firstTry && this.comeback()) tags.push('comebackTag');
    else if (firstTry && (golden || finale || task.kind === 'piece')) tags.push('firstTryTag');
    if (inTime) tags.push('threadTag');
    // A turn that took two tries or more comes back once more, before the festival ribbon.
    const plan = firstTry ? round : withComeback(this.stage(), round, round.index);
    this.patch({
      tasks: plan.tasks,
      comebackOf: plan.comebackOf,
      busy: false,
      solved: true,
      stamp: 'none',
      clash: [],
      miss: null,
      help: null,
      light: false,
      score: round.score + gain,
      gain,
      tags,
      reward: finale
        ? 'finale'
        : golden
          ? 'golden'
          : task.kind === 'piece'
            ? 'stamp'
            : firstTry
              ? 'first'
              : 'done',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      threads: round.threads + (inTime ? 1 : 0),
    });
    if (this.guide.add() >= GUIDED_RIBBONS) this.learning.set(false);
    this.sounds.play('weave', streak);
    if (streak === GOLDEN_STREAK) this.sounds.play('golden', 0, 0.8);
    const proof = ['place', 'tall', 'count', 'meet'].includes(task.kind);
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(
      () => {
        // Never under the open film: the next ribbon comes when it is closed.
        if (this.coachOpen()) this.nextAfterCoach = true;
        else this.next();
      },
      proof ? PROOF_PAUSE : ADVANCE_PAUSE,
    );
    this.focus('.after .primary');
  }

  protected next() {
    clearTimeout(this.advanceTimer);
    const round = this.round();
    if (!round.solved || round.complete) return;
    if (round.index + 1 < round.tasks.length) {
      const index = round.index + 1;
      this.patch({ ...NEW_TURN, index, size: startSize(round.tasks[index]) });
      if (index === round.tasks.length - 1) {
        this.showBanner('finaleBanner');
        this.sounds.play('finale');
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      else if (round.streak === GOLDEN_STREAK) this.showBanner('goldenBanner');
      this.beginTurn();
      this.focus('app-weaver-basket button, .go, .bead-button');
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score, this.blanket());
    this.newBest.set(result.best);
    this.blanketHung.set(result.first);
    // The winner's fanfare by stars, then the new best and the blanket on its hook.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('hang', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Plays the ribbon up to its first empty peg, or with a rest for every hole. */
  protected listen() {
    const { slots, stairs } = this.frame();
    if (!slots.length && !stairs.length) return;
    const holes = this.task().kind === 'holes';
    const end = holes ? -1 : slots.findIndex((slot) => slot.peg !== 'full');
    const beads = slots.slice(0, end < 0 ? slots.length : end).map((slot) => slot.bead);
    if (this.playable()) this.sounds.song(beads);
    this.patch({ songs: this.round().songs + 1 });
  }

  /**
   * Keys: a digit picks that bead from the basket, the arrows change the frame or the tower,
   * Enter stamps, weaves or goes on.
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
    if (target?.closest('input, textarea, select')) return;
    const { key } = event;
    if (key === 'Enter') {
      if (event.repeat || target?.closest('button, a')) return;
      event.preventDefault();
      if (this.round().solved) this.next();
      else this.go();
    } else if (/^[1-4]$/.test(key) && this.tool() === 'basket') {
      const answer = this.tray()[Number(key) - 1];
      if (answer === undefined || event.repeat) return;
      event.preventDefault();
      this.choose(answer);
    } else if (this.tool() === 'frame' || this.tool() === 'tower') {
      const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[key];
      if (!by) return;
      event.preventDefault();
      this.setSize(this.round().size + by);
    }
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected statusText() {
    const round = this.round();
    if (round.solved) {
      if (round.slips === 0) return this.t(this.comeback() ? 'statusBackWon' : 'statusFirst');
      return this.t(round.comebackOf.includes(round.index) ? 'statusBack' : 'statusDone');
    }
    if (round.stamp === 'stamping') return this.t('statusStamping');
    if (round.opened && !round.help) return this.t('statusOpened');
    return this.comeback() ? `${this.t('comebackLead')} ${this.question()}` : this.question();
  }

  /** After something that did not fit: the rule that helps. Never the answer. */
  protected readonly hintText = computed(() => {
    const { help, solved } = this.round();
    const task = this.task();
    if (!help || solved) return '';
    return this.t(help, { n: 'target' in task ? task.target : 0 });
  });

  // ---- The wind -----------------------------------------------------------------------------------

  private beginTurn() {
    this.wind.start(windSeconds(this.pace(), this.task().kind));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  protected visit(place: 'level' | 'hall' | 'studio') {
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

  /** Opens "how to weave". The wind holds its breath while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.wind.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.wind.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.nextAfterCoach) return;
    this.nextAfterCoach = false;
    this.next();
  }

  private showBanner(key: WeaverMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  /** Whether the 3D world is drawing, so the reward card can wait for the shuttle. */
  protected sceneReady() {
    return this.scene()?.ready() ?? false;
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
    const tasks = createRound(this.stage());
    return {
      ...NEW_TURN,
      tasks,
      comebackOf: tasks.map(() => null),
      index: 0,
      size: startSize(tasks[0]),
      score: 0,
      gain: 0,
      tags: [],
      streak: 0,
      bestStreak: 0,
      results: [],
      threads: 0,
      complete: false,
      misses: 0,
      songs: 0,
    };
  }
}
