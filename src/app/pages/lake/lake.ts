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
import { FactMemory } from '../../core/facts/fact-memory';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { AnimalFace } from '../../shared/animals/animal-face';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { whenSceneShows } from '../../shared/three/scene-loading';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { other, ROCK, shapeOf, type Side } from './lake-board';
import { LakeDemo } from './lake-demo';
import { LakeDesk, signText } from './lake-desk';
import { FLIGHT, type LakeFrame } from './lake-frame';
import { LakeGoal } from './lake-goal';
import { GUIDE_KEY, GUIDED_LANTERNS, IDLE_GUIDE } from './lake-guide';
import { layoutFor, padBox } from './lake-layout';
import type { LakeSign } from './lake-levels';
import {
  allLit,
  fly,
  inDanger,
  isMastered,
  LAKE_PACES,
  LAKE_POINTS,
  type LakePace,
  type Match,
  matchOver,
  matchStars,
  nextLake,
  paceSeconds,
  parseLakePace,
  setLantern,
  startMatch,
  sumText,
  target,
} from './lake-match';
import { lakeText, type LakeMessageKey } from './lake-messages';
import { MINDS, type Rival, RIVALS, think } from './lake-mind';
import { LAKE_MUSIC } from './lake-music';
import { LakeScene } from './lake-scene';
import { ALL_LIGHTS, LakeScores } from './lake-scores';
import { LakeSounds } from './lake-sounds';
import { lakeStage, lakeStages } from './lake-stages';

/** Who plays the moons: one of the three on the far shore, or a friend beside the child. */
export type Opponent = Rival | 'friend';
const OPPONENTS: readonly Opponent[] = [...RIVALS, 'friend'];
const parseRival = (value: unknown): Rival => RIVALS.find((one) => one === value) ?? 'frog';

/** A sum that has just been worked out stays on the desk until the next turn. */
interface Solved {
  readonly side: Side;
  readonly stone: number;
  readonly waiting: number;
  readonly value: number;
}

const RIVAL_KEY = 'feenland.lake-opponent.v1';
const FRIEND_KEY = 'feenland.lake-friend';
const PACE_KEY = 'feenland.lake-pace.v1';
/** The rival's turn, in ms: it thinks, flies to a number, works the sum out, and goes. */
const THINK = 900;
const RECKON = 1000;
/** From a lantern on its pad to the next turn. */
const REST = FLIGHT * 1000 + 550;
/** The wind's words are read before the turn goes on. */
const WIND = 1700;
const BANNER_TIME = 2400;
const HURRY_SECONDS = 5;
const NO_ROCKS: readonly number[] = [];

/**
 * The Lantern Lake: a level is a match of up to three small lakes. Two fireflies sit on numbers;
 * each side moves its own and sets a lantern on a pad with what the two numbers make. A row of
 * lanterns wins the lake. The other side is a frog, an otter, an owl, or a friend on the same
 * screen; with a friend nobody is scored, as two children share one player.
 */
@Component({
  selector: 'app-lake',
  imports: [
    AnimalFace,
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LakeDemo,
    LakeDesk,
    LakeGoal,
    LakeScene,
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
  providers: [GameMusic, LakeSounds],
  templateUrl: './lake.html',
  styleUrls: ['./lake.css', './lake-play.css', './lake-motion.css'],
})
export class LanternLake {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly facts = inject(FactMemory);
  protected readonly sounds = inject(LakeSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(LakeScores);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  private readonly whenSceneShows = whenSceneShows();

  protected readonly total = lakeStages.length;
  protected readonly allLights = ALL_LIGHTS;
  protected readonly rivals = RIVALS;
  protected readonly starSlots = [1, 2, 3];
  protected readonly sides: readonly Side[] = [0, 1];
  protected readonly stage = computed(() => lakeStage(this.params()?.get('id')) ?? lakeStages[0]!);
  protected readonly levelId = computed(() => `lake-${this.stage().stage}`);
  protected readonly levelLinks = lakeStages.map(({ stage }, index) => ({
    stage,
    place: index + 1,
    id: `lake-${stage}`,
    route: ['/adventure', `lake-${stage}`],
  }));
  /** Which level it is, counted from 1. Its address keeps an older number. */
  protected readonly place = computed(() => lakeStages.indexOf(this.stage()) + 1);
  protected readonly nextLink = computed(() => this.levelLinks[this.place()]?.route ?? null);

  private readonly rival = saved(RIVAL_KEY, parseRival, { format: 'text' });
  /** A friend is here only today: tomorrow the child would play both sides alone, for nothing. */
  private readonly friend = saved(FRIEND_KEY, (value) => value === true, { area: 'session' });
  protected readonly opponent = computed<Opponent>(() => (this.friend() ? 'friend' : this.rival()));
  /** Two children on one screen: nothing is counted for either. */
  protected readonly friends = computed(() => this.opponent() === 'friend');
  protected readonly pace = saved(PACE_KEY, parseLakePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off' && !this.friends());

  protected readonly match = linkedSignal<Match>(() => startMatch(this.stage()));
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** The match is over and its card is up. */
  protected readonly complete = signal(false);
  /** Nobody can tap: a lantern is on its way, the wind blows, or the lake is won. */
  private readonly busy = signal(false);
  protected readonly solved = signal<Solved | null>(null);
  protected readonly note = signal<LakeMessageKey | null>(null);
  protected readonly banner = signal(false);
  protected readonly newBest = signal(false);
  protected readonly newLight = signal(false);
  protected readonly gain = signal(0);
  /** The lantern went down while the candle burned: how much of it was left. */
  protected readonly spark = signal<number | null>(null);
  private readonly candle = countdown(() => this.sounds.play('out'));
  protected readonly secondsLeft = this.candle.secondsLeft;
  protected readonly candleTotal = this.candle.total;
  protected readonly candleShare = this.candle.share;

  protected readonly coachOpen = signal(false);
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_LANTERNS);
  private readonly idle = signal(false);

  protected readonly turn = computed(() => this.match().lake.turn);
  /** The child, or one of the two children, may tap. */
  protected readonly open = computed(
    () =>
      this.started() &&
      !this.complete() &&
      !this.busy() &&
      !this.match().end &&
      (this.friends() || this.turn() === 0),
  );
  protected readonly stars = computed(() => {
    const { results, wins } = this.match();
    return matchStars(results, wins[0] > wins[1]);
  });
  protected readonly firstTries = computed(() => this.match().results.filter(Boolean).length);
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.match().results, this.stars()),
    ...roundCounts(this.firstTries(), this.match().results.length),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  /** Between the child's turns the next candle stands ready, not lit yet. */
  protected readonly candleSeconds = computed(() =>
    this.candleTotal() ? this.secondsLeft() : paceSeconds(this.pace()),
  );
  /** The next candle stands on the track while the rival plays; none is needed on a full lake. */
  protected readonly track = computed(() => {
    if (!this.timed() || this.complete()) return null;
    const won = this.spark();
    if (won !== null) return { share: won, state: 'won' as const };
    if (this.match().end) return null;
    if (!this.candleTotal()) return { share: 1, state: 'running' as const };
    const share = this.candleShare();
    return { share, state: share > 0 ? ('running' as const) : ('over' as const) };
  });
  /** The longest row of numbers of this level: the desk keeps room for it on every lake. */
  protected readonly most = computed(() =>
    Math.max(...this.stage().plans.flatMap(({ stones }) => stones.map((row) => row.length))),
  );
  /** One place per lake of the match: who won it. */
  protected readonly lakeSlots = computed(() => this.stage().plans.map((_, index) => index));
  /** Who won each lake so far, in order. */
  protected readonly history = signal<readonly (Side | null)[]>([]);

  // ---- The desk ------------------------------------------------------------------------------

  /** Whose colours the desk wears: the last sum stays up until the next turn starts. */
  protected readonly deskSide = computed(() => this.solved()?.side ?? this.turn());
  protected readonly plan = computed(() => this.match().lake.plan);
  protected readonly stones = computed(() => this.plan().stones[this.deskSide()]);
  protected readonly picked = computed(() => this.solved()?.stone ?? this.match().picked);
  protected readonly from = computed(() => this.match().lake.at[this.deskSide()]);
  protected readonly waiting = computed(
    () => this.solved()?.waiting ?? this.match().lake.at[other(this.deskSide())],
  );
  protected readonly signText = computed(() => {
    const { sign } = this.plan();
    return signText(this.i, sign);
  });
  protected readonly flyLabel = computed(() => (stone: number) => this.t('flyTo', { n: stone }));
  protected readonly demoSign = computed<LakeSign>(() => this.stage().plans[0]!.sign);

  /** "Use this next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.complete() || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    if (this.match().end) return 'next';
    if (!this.open()) return null;
    return this.match().picked === null || allLit(this.match()) ? 'desk' : 'lake';
  });

  // ---- The scene and the pads over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  protected readonly size = signal({ width: 0, height: 0 });
  /** The lake being played: one level may have different ones. */
  protected readonly board = computed(() => this.match().lake.stage);
  /** What wins here. */
  protected readonly shape = computed(() => this.board().shape ?? 'row');
  protected readonly goalText = computed(() =>
    this.t(({ row: 'goal', corner: 'goalCorner', square: 'goalSquare' } as const)[this.shape()], {
      n: this.board().need,
    }),
  );
  private readonly at = computed(() => {
    const { cols, rows } = this.board();
    return layoutFor(this.size().width, this.size().height, { cols, rows }, this.timed());
  });
  protected readonly pads = computed(() => {
    const { lake, struck, end } = this.match();
    const line = end && end.winner !== null ? end.line : [];
    const at = this.at();
    return lake.pads.flatMap((value, pad) => {
      if (value === ROCK) return [];
      const owner = lake.owners[pad]!;
      const box = padBox(at, pad, owner !== null);
      return {
        pad,
        value,
        owner,
        struck: struck.includes(pad),
        rise: line.indexOf(pad),
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        labelX: box.label.x - box.x,
        labelY: box.label.y - box.y,
        label: this.t(owner === null ? 'pad' : owner === 0 ? 'padSun' : 'padMoon', { n: value }),
      };
    });
  });
  protected readonly numberSize = computed(() => Math.max(15, this.at().scale * 0.33));

  protected readonly frame = computed<LakeFrame>(() => {
    const match = this.match();
    const { lake, end } = match;
    const perch = (side: Side) => {
      const stones = lake.plan.stones[side];
      const stone = lake.turn === side && match.picked !== null ? match.picked : lake.at[side];
      return stone === null ? null : stones.indexOf(stone) / Math.max(1, stones.length - 1);
    };
    const opponent = this.opponent();
    const winner = end?.winner ?? null;
    return {
      lake: match.index,
      cols: lake.stage.cols,
      rows: lake.stage.rows,
      owners: lake.owners,
      rocks: lake.stage.rocks ?? NO_ROCKS,
      turn: lake.turn,
      perch: [perch(0), perch(1)],
      flying: match.picked !== null,
      last: match.last,
      placed: match.placed,
      slips: match.slips,
      slipPad: match.slipPad,
      line: end && end.winner !== null ? end.line : null,
      winner,
      guest: opponent === 'friend' ? 'bunny' : opponent,
      mood:
        winner !== null
          ? winner === 1 || opponent === 'friend'
            ? 'happy'
            : 'glum'
          : this.started() && lake.turn === 1 && !this.friends() && !end
            ? 'think'
            : 'wait',
      timed: this.timed(),
      candle: this.timed() && this.candleTotal() > 0 ? this.candleShare() : null,
    };
  });
  protected readonly loadWorld = earlyWorld<LakeFrame>(() =>
    import('./lake-world').then((m) => m.LakeWorld),
  );

  /** How hard the band plays; null once the match is done: the fanfare's turn. */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.complete()) return null;
    const match = this.match();
    return inDanger(match, 0) || inDanger(match, 1) ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timers: ReturnType<typeof setTimeout>[] = [];
  private bannerTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  /** What was due while the film was open: it goes on when that is closed. */
  private waitingStep: (() => void) | null = null;

  constructor() {
    // Play together leads here for two.
    if (this.route.snapshot?.queryParamMap.get('with') === 'friend') this.friend.set(true);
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
        if (level === 0) this.music.play(LAKE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Another level while a match is on: nothing of the old one may still happen.
    effect(() => {
      this.stage();
      untracked(() => {
        this.stopTimers();
        this.complete.set(false);
        this.solved.set(null);
        this.note.set(null);
      });
    });
    // The pads over the lake follow the scene's size, like the camera does.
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

  protected t(key: LakeMessageKey, values: Record<string, string | number> = {}) {
    return lakeText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `lake${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as LakeMessageKey;
  }
  protected chooseOpponent(who: Opponent) {
    this.friend.set(who === 'friend');
    if (who !== 'friend') this.rival.set(who);
  }

  protected readonly opponentOptions = computed(() =>
    OPPONENTS.map((id) => ({
      id,
      title: this.t(id),
      detail: this.t(`${id}Help`),
    })),
  );
  protected readonly paceOptions = computed(() =>
    LAKE_PACES.map(({ id, label, seconds }) => ({
      id,
      title: this.t(label),
      detail: seconds ? this.t('paceSeconds', { n: seconds }) : this.t('paceUnlimited'),
    })),
  );
  /** Who plays a side, at the start of a sentence. */
  protected readonly names = computed<readonly [string, string]>(() => {
    const opponent = this.opponent();
    return opponent === 'friend'
      ? [this.t('sun'), this.t('moon')]
      : [
          this.t('you'),
          this.t(({ frog: 'theFrog', otter: 'theOtter', owl: 'theOwl' } as const)[opponent]),
        ];
  });

  protected selectPace(pace: LakePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.candle.clear();
  }

  // ---- A match ----------------------------------------------------------------------------------

  protected play() {
    this.stopTimers();
    this.candle.clear();
    this.match.set(startMatch(this.stage()));
    this.history.set([]);
    this.solved.set(null);
    this.note.set(null);
    this.newBest.set(false);
    this.newLight.set(false);
    this.complete.set(false);
    this.busy.set(true);
    this.levelCompletion.reset();
    this.facts.startRound();
    this.started.set(true);
    this.music.play(LAKE_MUSIC, 1);
    this.sounds.play('start');
    this.whenSceneShows(() => {
      this.showBanner();
      this.beginTurn();
      this.focus('app-lake-desk .stone');
    });
  }

  /** Back to the level's card, to choose who plays. */
  protected change() {
    this.stopTimers();
    this.candle.clear();
    this.started.set(false);
    this.complete.set(false);
    this.match.set(startMatch(this.stage()));
    this.solved.set(null);
    this.focus('.start-dock .button');
  }

  private beginTurn() {
    const match = this.match();
    this.solved.set(null);
    this.spark.set(null);
    this.note.set(null);
    if (match.windy) {
      // Nothing fitted: the other firefly is blown on before the turn begins.
      this.busy.set(true);
      this.note.set('wind');
      this.sounds.play('wind');
      this.match.set({ ...match, windy: false });
      this.later(WIND, () => this.beginTurn());
      return;
    }
    if (this.turn() === 1 && !this.friends()) {
      this.busy.set(true);
      this.later(THINK, () => this.rivalFlies());
      return;
    }
    this.busy.set(false);
    if (this.opponent() === 'frog' && inDanger(match, 0)) this.note.set('danger');
    this.candle.start(this.timed() ? paceSeconds(this.pace()) : 0);
    this.armIdle();
  }

  private rivalFlies() {
    const rival = this.opponent();
    if (rival === 'friend') return;
    const move = think(this.match().lake, MINDS[rival]);
    this.match.update((match) => fly(match, move.stone));
    this.sounds.play('hop', this.stoneIndex(move.stone));
    this.later(RECKON, () => this.settle(move.pad));
  }

  /** The child sends the firefly to a number. */
  protected flyTo(stone: number) {
    if (!this.open()) return;
    this.match.update((match) => fly(match, stone));
    this.sounds.play('hop', this.stoneIndex(stone));
    this.note.set(allLit(this.match()) ? 'lit' : null);
    this.armIdle();
  }

  /** The child taps a pad. */
  protected tapPad(pad: number) {
    if (!this.open()) return;
    const match = this.match();
    if (match.lake.owners[pad] !== null) return;
    if (match.picked === null) {
      this.note.set('flyFirst');
      this.idle.set(true);
      this.sounds.play('tap');
      return;
    }
    this.settle(pad);
  }

  /** A lantern goes down on a pad, the rival's or a child's. */
  private settle(pad: number) {
    const before = this.match();
    const side = this.turn();
    const counts = side === 0 && !this.friends();
    const rival = this.opponent();
    const inTime = counts && this.timed() && this.candleTotal() > 0 && this.candleShare() > 0;
    const { match, attempt } = setLantern(before, pad, {
      counts,
      inTime,
      prize: rival === 'friend' ? 0 : LAKE_POINTS[rival],
    });
    if (attempt === 'none') return;
    this.match.set(match);
    if (attempt === 'wrong') {
      this.sounds.play('slip');
      if (counts && !before.slipped) this.facts.missed(sumText(before));
      this.note.set(this.hintFor(before));
      this.armIdle();
      return;
    }
    if (counts && !before.slipped) this.facts.known(sumText(before));
    this.spark.set(inTime ? this.candleShare() : null);
    this.candle.clear();
    this.busy.set(true);
    this.note.set(null);
    this.solved.set({
      side,
      stone: before.picked!,
      waiting: before.lake.at[other(side)]!,
      value: target(before)!,
    });
    this.gain.set(match.score - before.score);
    this.sounds.play(side === 0 ? 'sun' : 'moon', match.placed);
    if (side === 0 || this.friends()) {
      if (this.guide.add() >= GUIDED_LANTERNS) this.learning.set(false);
    }
    if (match.end) this.lakeEnds(match);
    else this.later(REST, () => this.beginTurn());
  }

  private lakeEnds(match: Match) {
    const winner = match.end!.winner;
    this.history.update((all) => [...all, winner]);
    this.later(REST + 200, () => {
      if (winner === null) this.sounds.play('tie');
      else this.sounds.play(winner === 0 || this.friends() ? 'row' : 'lost', match.stage.need);
      this.armIdle();
      this.focus('.after .primary');
    });
  }

  /** After a lake: the next one, or the end of the match. */
  protected goOn() {
    const match = this.match();
    if (!match.end || this.complete()) return;
    this.stopTimers();
    if (!matchOver(match)) {
      this.spark.set(null);
      const goal = this.goalText();
      this.match.set(nextLake(match));
      this.solved.set(null);
      this.note.set(null);
      this.busy.set(true);
      this.sounds.play('start');
      // One lake of a level may be won in another way than the one before.
      if (this.goalText() !== goal) this.showBanner();
      this.later(700, () => this.beginTurn());
      this.focus('app-lake-desk .stone');
      return;
    }
    this.complete.set(true);
    const [suns, moons] = match.wins;
    if (this.friends()) this.music.win(3);
    else {
      this.levelCompletion.record();
      const rival = this.opponent() as Rival;
      const result = this.scores.finish(this.levelId(), match.score, suns > moons ? rival : null);
      this.newBest.set(result.best);
      this.newLight.set(result.light);
      const after = suns < moons ? this.music.nearly() : this.music.win(this.stars());
      if (result.light) this.sounds.play('light', 0, after / 1000);
    }
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Words ------------------------------------------------------------------------------------

  /** The rule that helps with this sum, never what it makes. */
  private hintFor({ lake, picked }: Match): LakeMessageKey {
    const { sign } = lake.plan;
    if (sign === '÷') return 'hintShare';
    const waits = lake.at[other(lake.turn)] ?? 0;
    const small = Math.min(picked ?? 0, waits);
    const big = Math.max(picked ?? 0, waits);
    if (sign === '×') return big > 10 && big % 10 === 0 ? 'hintTimesTens' : 'hintTimes';
    if (sign === '−' && small > 9) return 'hintTensBack';
    if (sign === '−') return big > 10 && big % 10 < small && small < 10 ? 'hintBack' : 'hintMinus';
    if (big > 9) return small < 10 && (big % 10) + small > 10 ? 'hintCross' : 'hintTens';
    return small + big > 10 ? 'hintTen' : 'hintPlus';
  }

  /** What to do now, or what has just happened. */
  protected readonly statusText = computed(() => {
    const match = this.match();
    const { end } = match;
    const [, name] = this.names();
    if (end && end.winner === null) return this.t('lakeTie');
    if (end && end.winner !== null) {
      const form = this.t(
        ({ row: 'formRow', corner: 'formCorner', square: 'formSquare' } as const)[
          shapeOf(end.line)
        ],
      );
      return this.friends()
        ? this.t(end.winner === 0 ? 'lakeSun' : 'lakeMoon', { form })
        : this.t(end.winner === 0 ? 'lakeWon' : 'lakeLost', { form, name });
    }
    if (!this.friends() && this.deskSide() === 1) return this.t('thinks', { name });
    if (match.picked !== null || this.solved()) return this.t('place');
    if (this.friends()) return this.t(this.turn() === 0 ? 'pickSun' : 'pickMoon');
    return this.t('pick');
  });
  protected readonly lastLake = computed(() => matchOver(this.match()));
  protected readonly childWon = computed(
    () => this.match().end !== null && this.match().end?.winner === 0 && !this.friends(),
  );
  protected readonly resultText = computed(() => {
    const [suns, moons] = this.match().wins;
    if (suns === moons) return this.t('matchTie');
    if (this.friends()) return this.t(suns > moons ? 'matchSun' : 'matchMoon');
    return this.t(suns > moons ? 'matchWon' : 'matchLost', { name: this.names()[1] });
  });
  protected readonly helpText = computed(() => {
    if (this.friends()) return this.t('matchAgain');
    const [suns, moons] = this.match().wins;
    if (this.stars() === 3) return this.t('threeStars');
    if (this.stars() === 1) return this.t('oneStar');
    return this.t(suns > moons ? 'twoStarsWon' : 'twoStarsRight');
  });

  /** The lights in the child's sky: one spot per level with up to three lights. */
  protected readonly lights = computed(() => {
    const lights = this.scores.lights();
    return this.levelLinks.map(({ id, place }) => {
      const beaten = lights[id] ?? [];
      return {
        id,
        place,
        beaten,
        label: beaten.length
          ? this.t('lightSpot', {
              n: place,
              who: beaten.map((rival) => this.t(rival)).join(', '),
            })
          : this.t('lightNone', { n: place }),
      };
    });
  });

  // ---- Helpers ----------------------------------------------------------------------------------

  /** The arrow keys walk over the pads. */
  protected onPadKey(event: KeyboardEvent, pad: number) {
    const { cols } = this.board();
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[event.key];
    if (step === undefined) return;
    let to = pad + step;
    while (this.board().rocks?.includes(to)) to += step;
    const next = this.host.nativeElement.querySelector<HTMLElement>(`[data-pad="${to}"]`);
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
  }

  private stoneIndex(stone: number) {
    return this.plan().stones[this.turn()].indexOf(stone);
  }

  private later(ms: number, then: () => void) {
    this.timers.push(
      setTimeout(() => {
        // Never under the open film: it goes on when that is closed.
        if (this.coachOpen()) this.waitingStep = then;
        else then();
      }, ms),
    );
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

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
    const step = this.waitingStep;
    this.waitingStep = null;
    step?.();
  }

  private showBanner() {
    clearTimeout(this.bannerTimer);
    this.banner.set(true);
    this.bannerTimer = setTimeout(() => this.banner.set(false), BANNER_TIME);
  }

  private stopTimers() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
    this.waitingStep = null;
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
    this.banner.set(false);
    this.whenSceneShows.cancel();
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }),
    );
  }
}
