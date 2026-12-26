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
import { MotionPreference } from '../../core/motion';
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
import { RobotCard, RobotPart } from './robots-art';
import { demoOf, RobotsDemo } from './robots-demo';
import { RobotsBench } from './robots-desk';
import { partPull, type PullPoint } from './robots-drag';
import { type Lying, PARTY, type RobotsFrame, SHOW } from './robots-frame';
import {
  type Advice,
  adviceFor,
  CLEAN_POINTS,
  CLOCK_POINTS,
  clockSeconds,
  DONE_POINTS,
  flip,
  freeCells,
  freeOf,
  freeTakes,
  hiccup,
  isDone,
  NEAT_POINTS,
  parseRobotsPace,
  pieceAt,
  placedOf,
  plain,
  put,
  type RobotPlay,
  ROBOTS_PACES,
  type RobotsPace,
  snap,
  spotFor,
  starsFor,
  startPlay,
  takeOut,
  turn,
} from './robots-game';
import { GUIDE_KEY, GUIDED_TASKS, IDLE_GUIDE } from './robots-guide';
import { cellSpot, robotLayout } from './robots-layout';
import { TOTAL_STAGES } from './robots-cards';
import { robotLook } from './robots-looks';
import { robotsText, type RobotsMessageKey } from './robots-messages';
import { ROBOTS_MUSIC } from './robots-music';
import { type Cell, extentOf, type Part, poseCells } from './robots-parts';
import { RobotsScene } from './robots-scene';
import { RobotsScores } from './robots-scores';
import { RobotsSounds } from './robots-sounds';
import { inTwo } from './robots-solver';
import { openRound, robotsStage, robotsStages, type RobotTask } from './robots-stages';
import type { RobotsState } from './robots-world';

interface Round {
  /** A number of its own for every robot. */
  readonly number: number;
  readonly tasks: readonly RobotTask[];
  readonly at: number;
  readonly play: RobotPlay;
  /** The child fills the belly, or the robot shows what it can do. */
  readonly phase: 'play' | 'done' | 'party';
  readonly held: number | null;
  /** The part in the hand did not fit the way it lies. */
  readonly stuck: boolean;
  /** What was said last, until the next move. */
  readonly said: RobotsMessageKey | null;
  /** What the lamp shines on. */
  readonly advice: Advice | null;
  /** The lamp was pressed at this robot, and it has shown where a part goes. */
  readonly lamp: boolean;
  readonly shown: boolean;
  readonly hiccups: number;
  /** For every robot awake: did the child do it alone? */
  readonly clean: readonly boolean[];
  /** The alarm clock was faster: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly neat: number;
  readonly score: number;
  readonly complete: boolean;
}
/** A part on the finger: where it is, and how big. */
interface Pulled {
  readonly piece: number;
  readonly x: number;
  readonly y: number;
}

const PACE_KEY = 'feenland.robots-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the clock rings (at most the last third). */
const HURRY_SECONDS = 6;
/** So far above a finger a part hangs, in squares: the child wants to see it. */
const LIFTED = 1.1;

let naps = 0;

/** What a new robot says before anybody has taken a part. */
function asks({ belly, pieces, spare }: RobotTask): RobotsMessageKey {
  if (spare) return spare > 1 ? 'spareTwo' : 'spareOne';
  if (belly.mirror) return 'takeMirror';
  if (belly.sockets?.length) return 'takeSocket';
  if (pieces.some(({ rusty }) => rusty)) return 'takeRusty';
  return inTwo(belly) ? 'takeTwo' : 'take';
}

@Component({
  selector: 'app-robots',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RobotCard,
    RobotPart,
    RobotsBench,
    RobotsDemo,
    RobotsScene,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, RobotsSounds],
  templateUrl: './robots.html',
  styleUrls: ['./robots.css', './robots-play.css', './robots-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class SleepyRobots {
  /** Robots awake before the clock rings, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly motion = inject(MotionPreference);
  protected readonly sounds = inject(RobotsSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(RobotsScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => robotsStage(this.params()?.get('id')) ?? robotsStages[0]!,
  );
  /** The number in the level's id, and its place in the list: newer levels stand between older ones. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => robotsStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `robots-${this.number()}`);
  protected readonly levelLinks = robotsStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `robots-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseRobotsPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly alarm = countdown(() => this.ring());
  protected readonly secondsLeft = this.alarm.secondsLeft;
  protected readonly timeShare = this.alarm.share;
  protected readonly banner = signal<RobotsMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newRobot = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first robots of a device the parts hop: "take one of us". */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TASKS);
  /** The child has waited a while without a move, or tapped a square with nothing in hand. */
  private readonly idle = signal(false);
  private readonly nudged = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed(() => starsFor(this.round().clean));

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { clean } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(clean.filter(Boolean).length, clean.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The robots of the round, for the row in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, at, clean } = this.round();
    return tasks.map((_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      now: n === at && n >= clean.length,
    }));
  });
  protected readonly benchCalls = computed(
    () => !this.locked() && this.round().held === null && (this.nudged() || this.learning()),
  );
  /** The largest bench of the round: the desk keeps one height from the first robot to the last. */
  protected readonly many = computed(() =>
    Math.max(...this.round().tasks.map(({ pieces }) => pieces.length)),
  );

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  protected readonly layout = computed(() =>
    robotLayout(this.size().width, this.size().height, this.task().belly, { timed: this.timed() }),
  );

  /** The part on the finger, and the square under a mouse or in the focus. */
  protected readonly pulled = signal<Pulled | null>(null);
  private readonly hover = signal<Cell | null>(null);
  private readonly lying = computed<readonly Lying[]>(() => {
    const { play } = this.round();
    return play.order.map((piece) => ({ piece, ...placedOf(play, piece)! }));
  });
  /** Where the part in the hand would go. */
  private readonly preview = computed<Lying | null>(() => {
    const { play, held, phase } = this.round();
    if (held === null || phase !== 'play') return null;
    const pulled = this.pulled();
    const hover = this.hover();
    const at = pulled ? this.spotUnder(pulled) : hover && spotFor(play, held, hover);
    if (!at) return null;
    return { piece: held, ...play.task.pieces[held]!, pose: play.poses[held]!, at };
  });

  protected readonly frame = computed<RobotsFrame>(() => {
    const { number, play, phase, hiccups, late, advice, at, tasks } = this.round();
    const { belly, robot, pieces } = play.task;
    const calm = phase === 'play' ? advice : null;
    return {
      game: number,
      robot,
      belly,
      lying: this.lying(),
      preview: this.preview(),
      corner: calm?.kind === 'corner' ? calm.cell : null,
      wrong: calm?.kind === 'wrong' ? calm.piece : null,
      hint: calm?.kind === 'next' ? { ...calm, part: pieces[calm.piece]!.part } : null,
      hiccups,
      near: this.timed() && phase === 'play' ? (late ? 1 : 1 - this.timeShare()) : null,
      friends: tasks.filter((_, n) => n !== at).map((one) => one.robot),
      mood: phase === 'play' ? 'sleep' : phase === 'done' ? 'awake' : 'party',
    };
  });
  protected readonly view = computed<RobotsState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<RobotsState>(() =>
    import('./robots-world').then((m) => m.RobotsWorld),
  );

  /** A button on every square of the belly, row by row. Only one of them is a stop for the Tab key. */
  protected readonly focused = linkedSignal<RobotTask, number>({
    source: this.task,
    computation: () => 0,
  });
  protected readonly rows = computed(() => {
    const { play, held } = this.round();
    const { belly, pieces } = play.task;
    const at = this.layout();
    const focused = this.focused();
    const cells = belly.cells.map((cell, n) => {
      const [x, y] = cell;
      const piece = pieceAt(play, cell);
      const picture = belly.sockets?.find((one) => one.cell[0] === x && one.cell[1] === y);
      const values = {
        x: x + 1,
        y: y + 1,
        name: this.partName(
          held === null && piece === null && picture
            ? picture.part
            : pieces[piece ?? held ?? 0]!.part,
        ),
      };
      return {
        n,
        cell,
        piece,
        label: this.t(
          piece !== null
            ? 'partInside'
            : held !== null
              ? 'squarePut'
              : picture
                ? 'squareSocket'
                : 'squareFree',
          values,
        ),
        tab: n === focused ? 0 : -1,
        ...cellSpot(at, cell),
      };
    });
    return Array.from({ length: belly.height }, (_, y) =>
      cells.filter(({ cell }) => cell[1] === y),
    );
  });

  /** The part that hangs under the finger, as big as it will be in the belly. */
  protected readonly ghost = computed(() => {
    const pulled = this.pulled();
    if (!pulled) return null;
    const { play } = this.round();
    const { part, rusty } = play.task.pieces[pulled.piece]!;
    const pose = play.poses[pulled.piece]!;
    const { width, height } = extentOf(poseCells(part, pose));
    const { cell } = this.layout();
    return {
      part,
      rusty,
      pose,
      box: `${-width / 2} ${-height / 2} ${width} ${height}`,
      width: width * cell,
      height: height * cell,
      x: pulled.x - (width * cell) / 2,
      y: pulled.y - (height * cell) / 2,
    };
  });

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as RobotsMessageKey),
      points: this.t('rewardTasks', { n: tasks.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once all
   * the robots dance. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'party' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;
  /** Pulls a part from the bench into the belly, out of it, or from one place to another. */
  protected readonly press = partPull({
    partOf: (target) => {
      const piece = target.closest('[data-piece]')?.getAttribute('data-piece');
      return piece && !this.locked() ? Number(piece) : null;
    },
    start: (piece) => this.lift(piece),
    move: (at) => this.pull(at),
    drop: (at) => this.letGo(at),
    cancel: () => this.pulled.set(null),
  });

  constructor() {
    this.music.follow(this.alarm, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(ROBOTS_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the belly follow the scene's size, like the camera does.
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

  protected t(key: RobotsMessageKey, values: Record<string, string | number> = {}) {
    return robotsText(this.i.locale(), key, values);
  }
  private partName(part: Part) {
    return this.t(`part.${part}`);
  }
  protected levelKey(stage: number) {
    return `robots${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as RobotsMessageKey;
  }
  protected robotName(robot: number) {
    return robotLook(robot).name;
  }
  protected robotTells(robot: number) {
    return this.t(`tells${robot}` as RobotsMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    // What the round on the card would get; every round of a level is much the same.
    const { tasks } = this.round();
    const usual = (id: RobotsPace) =>
      tasks.reduce((sum, task) => sum + clockSeconds(id, task), 0) / tasks.length;
    return ROBOTS_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(usual(id) / 5) * 5 }),
    }));
  });

  protected selectPace(pace: RobotsPace) {
    this.pace.set(pace);
    if (!this.started() || pace !== 'off') return;
    this.alarm.clear();
    // Without a clock it is night again, and nothing was too late.
    this.patch({ late: false });
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.alarm.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newRobot.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(ROBOTS_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
  }

  // ---- Taking, turning and putting -----------------------------------------------------------------

  /** A tap on a part: take it, and with the next tap turn it. */
  protected take(piece: number) {
    if (this.locked()) return;
    const { held, play } = this.round();
    if (held === piece) {
      if (play.task.freedom !== 'still') return this.turnHeld();
      this.patch({ held: null });
      return;
    }
    this.sounds.play('take');
    this.moved({ held: piece });
    if (this.usesKeys) this.focusSquare();
  }
  protected turnHeld() {
    const { held, play } = this.round();
    if (held === null || this.locked() || this.rusty(held)) return;
    this.sounds.play('turn', ((play.poses[held]!.turn % 4) + 4) % 4);
    this.moved({ play: turn(play, held) });
  }
  protected flipHeld() {
    const { held, play } = this.round();
    if (held === null || this.locked() || this.rusty(held)) return;
    this.sounds.play('flip');
    this.moved({ play: flip(play, held) });
  }
  /** A rusty part shakes itself, says so and stays the way it lies. */
  private rusty(piece: number): boolean {
    if (!this.task().pieces[piece]!.rusty) return false;
    this.sounds.play('nofit');
    this.moved({ said: 'rusty' });
    return true;
  }
  /** A tap on a square of the belly, whatever that means just now. */
  protected touch(cell: Cell) {
    if (this.locked()) return;
    const { play, held } = this.round();
    this.hover.set(null);
    const inside = pieceAt(play, cell);
    if (inside !== null) {
      this.sounds.play('out');
      this.moved({ play: takeOut(play, inside), held: inside, said: 'outAgain' });
      return;
    }
    if (held === null) {
      // Nothing in hand yet: the parts show themselves.
      this.sounds.play('knock');
      this.nudged.set(true);
      this.armIdle();
      return;
    }
    const at = spotFor(play, held, cell);
    if (at) this.putDown(held, at);
    else this.refuse(!!spotFor(plain(play), held, cell));
  }
  /** It does not fit: because of its shape, or because a picture on a square says who goes there. */
  private refuse(picture: boolean) {
    this.sounds.play('nofit');
    this.moved({ stuck: !picture, said: picture ? 'noFitSocket' : this.byFreedom('noFit') });
  }
  private putDown(piece: number, at: Cell) {
    const next = put(this.round().play, piece, at);
    this.moved({ play: next, held: null });
    if (isDone(next)) return this.finishTask();
    this.sounds.play('click', next.order.length);
    if (this.usesKeys) this.focus('.part:not(.gone)');
  }

  // ---- Pulling with the finger ------------------------------------------------------------------------

  private lift(piece: number): boolean {
    if (this.locked()) return false;
    const { play } = this.round();
    this.hover.set(null);
    this.sounds.play(play.at[piece] ? 'out' : 'take');
    this.moved({ play: takeOut(play, piece), held: piece });
    return true;
  }
  private pull({ x, y, touch }: PullPoint) {
    const { held } = this.round();
    if (held === null) return;
    this.pulled.set({ piece: held, x, y: touch ? y - this.layout().cell * LIFTED : y });
  }
  private spotUnder({ piece, x, y }: Pulled, play = this.round().play): Cell | null {
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    if (!box) return null;
    const { left, top, cell } = this.layout();
    const { width, height } = extentOf(
      poseCells(play.task.pieces[piece]!.part, play.poses[piece]!),
    );
    return snap(
      play,
      piece,
      (x - box.left - left) / cell - width / 2,
      (y - box.top - top) / cell - height / 2,
    );
  }
  private letGo(at: PullPoint) {
    this.pull(at);
    const pulled = this.pulled();
    this.pulled.set(null);
    if (!pulled || this.locked()) return;
    const spot = this.spotUnder(pulled);
    if (spot) return this.putDown(pulled.piece, spot);
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    const { left, top, cell } = this.layout();
    const { belly } = this.task();
    const x = (pulled.x - (box?.left ?? 0) - left) / cell;
    const y = (pulled.y - (box?.top ?? 0) - top) / cell;
    // Let go over the belly it did not fit; anywhere else it is just back on the bench.
    if (x > 0 && y > 0 && x < belly.width && y < belly.height)
      this.refuse(!!this.spotUnder(pulled, plain(this.round().play)));
    else this.sounds.play('knock');
  }

  /** The place under a mouse: a finger only taps. */
  protected over(cell: Cell | null, event?: PointerEvent) {
    if (!event || event.pointerType === 'mouse') this.hover.set(cell);
  }

  // ---- The lamp and the alarm clock --------------------------------------------------------------------

  /** First it shows where to look, and pressed again who goes there. */
  protected light() {
    if (this.locked()) return;
    const { play, advice } = this.round();
    const next = adviceFor(play, advice?.kind === 'corner');
    this.sounds.play('lamp');
    this.armIdle();
    if (next.kind !== 'next') {
      const said = next.kind === 'wrong' ? 'lampWrong' : 'lampCorner';
      this.patch({ advice: next, lamp: true, said });
      return;
    }
    // It comes to hand the right way round; the child puts it in.
    const poses = play.poses.map((pose, piece) => (piece === next.piece ? next.pose : pose));
    this.patch({
      advice: next,
      lamp: true,
      shown: true,
      said: 'lampNext',
      stuck: false,
      held: next.piece,
      play: { ...play, poses },
    });
  }

  private ring() {
    const { play, hiccups, held } = this.round();
    this.chain.add(false);
    const next = hiccup(play);
    this.sounds.play('hiccup');
    this.showBanner('hicBanner');
    this.patch({
      late: true,
      hiccups: hiccups + 1,
      play: next,
      held,
      advice: null,
      said: next === play ? null : 'hiccup',
    });
  }

  // ---- From robot to robot --------------------------------------------------------------------------------

  private finishTask() {
    const round = this.round();
    const { play } = round;
    const clean = !round.shown;
    const neat = !round.lamp && play.takes <= freeTakes(play.task);
    const inTime = this.timed() && this.alarm.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.alarm.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner('allBanner');
    this.sounds.play('done', round.at);
    this.patch({
      phase: 'done',
      advice: null,
      clean: [...round.clean, clean],
      neat: round.neat + (neat ? 1 : 0),
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        DONE_POINTS +
        (clean ? CLEAN_POINTS : 0) +
        (neat ? NEAT_POINTS : 0) +
        (inTime ? CLOCK_POINTS : 0) +
        extra,
    });
    if (this.guide.add() >= GUIDED_TASKS) this.learning.set(false);
    this.focus('.after .primary');
    this.later(SHOW, () => this.goOn());
  }
  /** On to the next robot, by itself or because the child has seen enough. */
  protected goOn() {
    const { at, tasks, phase } = this.round();
    if (phase === 'party') return this.finish();
    if (phase !== 'done') return;
    if (this.coachOpen()) {
      this.endAfterCoach = true;
      return;
    }
    if (at + 1 >= tasks.length) return this.party();
    this.patch({ at: at + 1, ...this.taskOf(tasks[at + 1]!) });
    this.beginTask();
  }

  /** All the robots of the round dance; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party' });
    this.alarm.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY * 0.75, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.number(), round.score);
    this.newBest.set(result.best);
    this.newRobot.set(result.first);
    // The winner's fanfare by stars, then the new best and the new robot.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Somebody plays with the keys: the focus goes on to where the next one is needed. */
  private usesKeys = false;
  /** Keys: R turns, F flips, Escape puts the part back, the arrows walk over the belly. */
  protected onKey(event: KeyboardEvent) {
    this.usesKeys = true;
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
    const key = event.key.toLowerCase();
    if (target?.closest('.square') && this.walk(key)) return event.preventDefault();
    if (event.repeat) return;
    if (key === 'r') this.turnHeld();
    else if (key === 'f') this.flipHeld();
    else if (key === 'escape' && this.round().held !== null) {
      this.patch({ held: null, stuck: false });
      this.hover.set(null);
      this.focus('.part:not(.gone)');
    } else if (key === 'enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
  }
  private walk(key: string): boolean {
    const way = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[
      key
    ];
    if (!way) return false;
    const { cells } = this.task().belly;
    const [x, y] = cells[this.focused()]!;
    // The next square that way; a hole in the belly is jumped over.
    for (let step = 1; step < 6; step++) {
      const n = cells.findIndex(
        ([cx, cy]) => cx === x + way[0]! * step && cy === y + way[1]! * step,
      );
      if (n < 0) continue;
      this.focused.set(n);
      this.focusSquare();
      return true;
    }
    return false;
  }
  private focusSquare() {
    this.focus('.square[tabindex="0"]');
  }
  protected onPointer(event: PointerEvent) {
    this.usesKeys = false;
    this.press(event);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  private byFreedom(kind: 'put' | 'noFit'): RobotsMessageKey {
    const { held, play } = this.round();
    const freedom = held === null ? play.task.freedom : freeOf(play, held);
    return `${kind}${freedom === 'still' ? 'Still' : freedom === 'turn' ? 'Turn' : 'Flip'}`;
  }
  protected readonly statusText = computed(() => {
    const { phase, play, held, said } = this.round();
    const { task } = play;
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'done') return `${this.t('awake')} ${this.robotTells(task.robot)}`;
    if (said) return this.t(said);
    if (held !== null) return this.t(this.byFreedom('put'));
    if (play.order.length) {
      const left = freeCells(play).length;
      return this.t(left === 1 ? 'emptyOne' : 'emptyMany', { n: left });
    }
    return this.t(asks(task));
  });
  protected readonly nextTap = computed(
    () =>
      this.started() &&
      !this.coachOpen() &&
      !this.locked() &&
      this.idle() &&
      this.round().advice?.kind !== 'next',
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, tasks } = this.round();
    const stars = this.stars();
    return {
      clean: `${clean.filter(Boolean).length}/${tasks.length}`,
      title: (stars < 3 ? 'allDone' : 'perfectRound') as RobotsMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  /** The robot of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return robotsStages.map(({ stage }, n) => {
      const mine = found.includes(stage);
      const position = n + 1;
      const values = { n: position, name: this.robotName(stage) };
      return { stage, position, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });

  /** The robot of the album that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTask() {
    this.nudged.set(false);
    this.hover.set(null);
    this.pulled.set(null);
    clearTimeout(this.idleTimer);
    this.alarm.start(this.timed() ? clockSeconds(this.pace(), this.task()) : 0);
    this.armIdle();
    this.focus('.part');
  }
  /** The child did something: what the lamp said is over, and what was said too. */
  private moved(change: Partial<Round>) {
    this.nudged.set(false);
    this.armIdle();
    this.patch({ said: null, advice: null, stuck: false, ...change });
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a move, the lamp hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The alarm clock waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.alarm.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.alarm.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.goOn();
  }

  private showBanner(key: RobotsMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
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

  private taskOf(task: RobotTask) {
    return {
      number: ++naps,
      play: startPlay(task),
      phase: 'play',
      held: null,
      stuck: false,
      said: null,
      advice: null,
      lamp: false,
      shown: false,
      hiccups: 0,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage());
    return {
      ...this.taskOf(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      quick: 0,
      neat: 0,
      score: 0,
      complete: false,
    };
  }
}
