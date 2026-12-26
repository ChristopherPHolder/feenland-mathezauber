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
import { MazeBook } from './maze-art';
import {
  cellOf,
  type Gate,
  gatesOf,
  type Maze,
  push,
  reach,
  sameGate,
  sidesOf,
  standsAt,
  turned,
  walkTo,
  wayTo,
} from './maze-board';
import { demoOf, MazeDemo } from './maze-demo';
import { type Loose, MazeDesk } from './maze-desk';
import { FOUND, type FrameBook, type MazeFrame, PARTY, SLIDE, walkSeconds } from './maze-frame'; // prettier-ignore
import {
  arrive,
  BEST_POINTS,
  booksOf,
  CANDLE_POINTS,
  canFetch,
  candleSeconds,
  CLEAN_POINTS,
  FETCH_POINTS,
  HARE,
  lineToPush,
  type Match,
  matchStars,
  MAZE_PACES,
  type MazePace,
  MOLE,
  nextTask,
  openMatch,
  otherTurn,
  parseMazePace,
  pushIn,
  starsFor,
  type Task,
  think,
  WIN_POINTS,
} from './maze-game';
import { GUIDE_KEY, GUIDED_BOOKS, IDLE_GUIDE } from './maze-guide';
import { cellBox, gateAt, layoutFor } from './maze-layout';
import { TOTAL_STAGES } from './maze-levels';
import { mazeText, type MazeMessageKey } from './maze-messages';
import { MAZE_MUSIC } from './maze-music';
import { MazeScene } from './maze-scene';
import { MazeScores } from './maze-scores';
import { MazeSounds } from './maze-sounds';
import { mazeStage, mazeStages } from './maze-stages';
import type { MazeState } from './maze-world';

/** How well a book was fetched. */
type Finish = 'Best' | 'Clean' | 'Free';

interface Round {
  /** A number of its own for every library. */
  readonly number: number;
  /** Which books this round asks for; a match draws them as it goes. */
  readonly kinds: readonly number[];
  readonly n: number;
  readonly task: Task | null;
  readonly match: Match | null;
  /** The library as it is now. In a match the match holds it. */
  readonly maze: Maze;
  /** The child may push; may walk (in a match); everything moves; a book is found; the end. */
  readonly phase: 'push' | 'walk' | 'moves' | 'found' | 'party';
  /** How often the loose piece has been turned: it goes on and on, so it never spins back. */
  readonly turn: number;
  readonly pushes: number;
  /** The book was started again from the beginning. */
  readonly again: boolean;
  /** How often the lamp was asked for this book. */
  readonly lamp: number;
  readonly last: MazeFrame['push'];
  readonly walk: MazeFrame['walk'];
  readonly noes: number;
  readonly finishes: readonly Finish[];
  /** The candle has burned down: its bonus is gone. */
  readonly late: boolean;
  /** The hare looks round before it pushes. */
  readonly thinks: boolean;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.maze-pace.v1';
const BANNER_TIME = 1900;
/** The band speeds up for the candle's last seconds (at most its last third). */
const HURRY_SECONDS = 6;
/** The hare looks at the floor before it pushes, and before it walks. */
const THINKS = 1.3;
const LOOKS = 0.25;
/** How long the floor glows after a tap where no way leads. */
const SHOWS = 2600;
const SIDES = ['up', 'right', 'down', 'left'] as const;
const NOBODY: MazeFrame['walk'] = { n: 0, who: MOLE, cells: [] };

let libraries = 0;
let walks = 0;
let slides = 0;

@Component({
  selector: 'app-maze',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    MazeBook,
    MazeDemo,
    MazeDesk,
    MazeScene,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, MazeSounds],
  templateUrl: './maze.html',
  styleUrls: ['./maze.css', './maze-play.css', './maze-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class WanderingLibrary {
  /** Books found by candlelight, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly candleBase = CANDLE_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(MazeSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(MazeScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => mazeStage(this.params()?.get('id')) ?? mazeStages[0]!);
  protected readonly position = computed(() => this.stage().stage);
  protected readonly levelId = computed(() => `maze-${this.position()}`);
  protected readonly levelLinks = mazeStages.map(({ stage }) => ({
    stage,
    route: ['/adventure', `maze-${stage}`],
  }));
  protected readonly nextLink = computed(() =>
    this.position() < TOTAL_STAGES ? ['/adventure', `maze-${this.position() + 1}`] : null,
  );

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseMazePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly candle = countdown(() => this.goesOut());
  protected readonly secondsLeft = this.candle.secondsLeft;
  protected readonly candleShare = this.candle.share;
  protected readonly banner = signal<MazeMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newBook = signal(false);

  protected readonly coachOpen = signal(false);
  /** With the first books of a device the arrows hop, and the floor shows where ways lead. */
  private readonly guide = guideCounter(GUIDE_KEY);
  protected readonly learning = signal(this.guide.count() < GUIDED_BOOKS);
  /** The child has waited a while without a push. */
  private readonly idle = signal(false);
  /** Nobody could walk there: for a moment the floor shows where they can. */
  private readonly shows = signal(false);

  private readonly match = computed(() => this.round().match);
  protected readonly maze = computed(() => this.match()?.maze ?? this.round().maze);
  protected readonly versus = computed(() => this.stage().kind === 'match');
  protected readonly hares = computed(() => this.match()?.turn === HARE);
  protected readonly locked = computed(() => {
    const { phase } = this.round();
    return (phase !== 'push' && phase !== 'walk') || this.hares();
  });
  protected readonly stars = computed(() => {
    const { match, finishes } = this.round();
    if (match) return matchStars(match.won[0].length, match.won[1].length);
    return starsFor(finishes.map((one) => one !== 'Free'));
  });
  protected readonly won = computed(() => {
    const match = this.match();
    return !!match && match.won[0].length > match.won[1].length;
  });

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { finishes, match } = this.round();
    const stage = this.stage();
    const [right, all] =
      match && stage.kind === 'match'
        ? [match.won[0].length, stage.need]
        : [finishes.filter((one) => one !== 'Free').length, finishes.length];
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(right, all),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  // ---- The bar on top -------------------------------------------------------------------------------------

  /** The books of the round; those still to come are only a shape. */
  protected readonly beads = computed(() => {
    const { kinds, n, finishes } = this.round();
    return kinds.map((kind, k) => ({
      kind,
      done: k < finishes.length,
      clean: k < finishes.length && finishes[k] !== 'Free',
      now: k === n && k >= finishes.length,
    }));
  });
  /** In a match: a shelf for each of the two, with room for as many books as it takes to win. */
  protected readonly shelves = computed(() => {
    const match = this.match();
    const stage = this.stage();
    if (!match || stage.kind !== 'match') return null;
    return match.won.map((won, who) => ({
      who,
      turn: match.turn === who && this.round().phase !== 'party',
      slots: Array.from({ length: stage.need }, (_, n) => won[n] ?? null),
    }));
  });
  /** So many books fit into the bar on top, or on each of the two shelves there. */
  protected readonly places = computed(() => {
    const stage = this.stage();
    return stage.kind === 'match' ? stage.need : stage.moves.length;
  });
  protected readonly beadsText = computed(() => {
    const { match, kinds, n } = this.round();
    const stage = this.stage();
    if (!match || stage.kind !== 'match')
      return this.t('bookOf', { n: n + 1, total: kinds.length });
    const [mine, theirs] = match.won.map(({ length }) => length);
    return this.t('scoreOf', { mine: mine!, theirs: theirs!, need: stage.need });
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly trackState = computed(() => {
    const { late, phase, walk } = this.round();
    if (late) return 'over';
    return phase === 'found' && walk.who === MOLE ? 'won' : 'running';
  });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.stage().plan.size, { timed: this.timed() });
  });

  /** The cells the mole gets to on foot. */
  private readonly near = computed(() => reach(this.maze(), standsAt(this.maze(), MOLE)));
  private readonly wanted = computed(() => {
    const { task, match } = this.round();
    return match ? match.wants[MOLE].book : (task?.book ?? -1);
  });
  protected readonly frame = computed<MazeFrame>(() => {
    const { number, phase, last, walk, noes, late, lamp, task, match, n, kinds } = this.round();
    const maze = this.maze();
    const open = !this.locked();
    const helps = open && (lamp > 0 || (this.learning() && !this.versus()));
    const ids = (cells: readonly number[]) => cells.map((cell) => maze.tiles[cell]!.id);
    const books: readonly FrameBook[] = match
      ? match.wants.map(({ book, kind }, who) => ({ tile: book, kind, who: who as 0 | 1 }))
      : task
        ? [{ tile: task.book, kind: kinds[n]!, who: MOLE }]
        : [];
    return {
      number,
      size: maze.size,
      tiles: maze.tiles,
      gates: gatesOf(maze),
      push: last,
      at: maze.at,
      walk,
      books: phase === 'party' ? [] : books,
      near: helps || (open && (phase === 'walk' || this.shows())) ? ids(this.near()) : [],
      far: helps ? ids(reach(maze, cellOf(maze, this.wanted()))) : [],
      line: open && lamp > 1 && task ? lineToPush(maze, task.book, task.best + 1) : null,
      light: this.timed() && this.candle.total() > 0 && phase !== 'found' && phase !== 'party' ? (late ? 0 : this.candleShare()) : null, // prettier-ignore
      dark: late,
      noes,
      mood: phase === 'party' ? 'party' : phase === 'found' ? 'found' : 'play',
    };
  });
  protected readonly view = computed<MazeState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<MazeState>(() =>
    import('./maze-world').then((m) => m.MazeWorld),
  );

  /** An arrow at every end of a line that can be pushed. */
  protected readonly arrows = computed(() => {
    const maze = this.maze();
    const at = this.layout();
    const shut = this.match()?.shut ?? null;
    const { line } = this.frame();
    return gatesOf(maze).map((gate) => {
      const row = gate.lie === 'row';
      const key = row ? (gate.way > 0 ? 'pushRight' : 'pushLeft') : gate.way > 0 ? 'pushDown' : 'pushUp'; // prettier-ignore
      const closed = sameGate(gate, shut);
      return {
        gate,
        id: `${gate.lie} ${gate.line} ${gate.way}`,
        ...gateAt(at, gate),
        turn: row ? (gate.way > 0 ? 0 : 180) : gate.way > 0 ? 90 : -90,
        closed,
        // The lamp shows a line, but not which of its two arrows helps.
        asked: !!line && line.lie === gate.lie && line.line === gate.line,
        label: closed ? this.t('shutGate') : this.t(key, { n: gate.line + 1 }),
      };
    });
  });
  private waysText(open: number): string {
    return sidesOf(open)
      .map((side) => this.t(SIDES[side]!))
      .join(', ');
  }
  /** Every piece of floor, to walk to, and to explore with a screen reader. */
  protected readonly cells = computed(() => {
    const maze = this.maze();
    const at = this.layout();
    const { books } = this.frame();
    const near = this.near();
    const [mole, hare] = [standsAt(maze, MOLE), maze.at.length > 1 ? standsAt(maze, HARE) : -1];
    const walksNow = this.round().phase === 'walk' || !this.versus();
    return maze.tiles.map(({ id, open }, cell) => {
      const book = books.find(({ tile }) => tile === id);
      const goes = walksNow && cell !== mole && near.includes(cell);
      const text = [
        this.t('cell', {
          row: Math.floor(cell / maze.size) + 1,
          col: (cell % maze.size) + 1,
          ways: this.waysText(open),
        }),
        cell === mole ? this.t('moleHere') : '',
        cell === hare ? this.t('hareHere') : '',
        book ? (book.who === MOLE ? this.t('bookHere', { name: this.bookName(book.kind) }) : this.t('hareBook')) : '', // prettier-ignore
        goes ? this.t('canWalk') : '',
      ];
      return { cell, goes, box: cellBox(at, cell), label: text.filter(Boolean).join(' ') };
    });
  });

  /** The loose piece on the desk. */
  protected readonly loose = computed<Loose | null>(() => {
    const { spare } = this.maze();
    if (!spare) return null;
    const { turn } = this.round();
    const book = this.frame().books.find(({ tile, who }) => tile === spare.id && who === MOLE);
    return { open: spare.open, turn, ways: this.waysText(turned(spare.open, turn)), book: book?.kind ?? null }; // prettier-ignore
  });

  protected readonly reward = computed(() => {
    const { phase, complete, kinds, match } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    if (match) {
      const [mine, theirs] = match.won.map(({ length }) => length);
      return {
        big: this.won(),
        cheer: this.t(this.won() ? 'rewardWon' : 'rewardLost'),
        points: this.t('rewardMatch', { mine: mine!, theirs: theirs! }),
      };
    }
    return {
      big: stars === 3,
      cheer: this.t(`rewardStars${stars}` as MazeMessageKey),
      points: this.t('rewardBooks', { n: kinds.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once the
   * books fly. Null once the round is done: the fanfare's turn.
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
  private showTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;
  /** The hare wanted to move while the film was open. */
  private hareAfterCoach = false;

  constructor() {
    this.music.follow(this.candle, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(MAZE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the floor follow the scene's size, like the camera does.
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

  protected t(key: MazeMessageKey, values: Record<string, string | number> = {}) {
    return mazeText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `maze${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as MazeMessageKey;
  }
  protected bookName(kind: number) {
    return this.t(`book${kind}` as MazeMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const stage = this.stage();
    const usual =
      stage.kind === 'match'
        ? 1
        : stage.moves.reduce((sum, one) => sum + one, 0) / stage.moves.length;
    return MAZE_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(candleSeconds(id, usual) / 5) * 5 }),
    }));
  });
  protected selectPace(pace: MazePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.candle.clear();
      this.patch({ late: false });
    }
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.candle.release('moves');
    this.endAfterCoach = false;
    this.hareAfterCoach = false;
    this.candle.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newBook.set(false);
    this.banner.set(null);
    this.shows.set(false);
    this.started.set(true);
    this.music.play(MAZE_MUSIC, 1);
    this.sounds.play('start');
    this.begin();
  }

  // ---- Pushing and walking ------------------------------------------------------------------------------

  protected turnLoose() {
    if (this.locked() || this.round().phase !== 'push') return;
    this.sounds.play('turn');
    this.patch({ turn: this.round().turn + 1 });
    this.armIdle();
  }
  protected pushAt(gate: Gate) {
    const { phase, match } = this.round();
    if (this.locked()) return;
    if (phase !== 'push' || sameGate(gate, match?.shut ?? null)) return this.sounds.play('no');
    this.slide(gate);
  }
  private slide(gate: Gate) {
    const { match, maze, turn, pushes } = this.round();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.shows.set(false);
    this.candle.hold('moves');
    this.sounds.play('push', pushes);
    this.patch({
      ...(match ? { match: pushIn(match, gate, turn) } : { maze: push(maze, gate, turn) }),
      pushes: pushes + 1,
      last: { n: ++slides, gate },
      walk: { ...NOBODY, n: this.round().walk.n },
      turn: 0,
      phase: 'moves',
    });
    this.later(SLIDE + 0.05, () => (this.hares() ? undefined : this.settled()));
  }
  /** The line has come to rest after a push of the child's. */
  private settled() {
    const maze = this.maze();
    const goal = cellOf(maze, this.wanted());
    if (goal >= 0 && this.near().includes(goal)) return this.walkThere(MOLE, goal);
    this.candle.release('moves');
    if (!this.versus()) {
      this.patch({ phase: 'push' });
      return this.armIdle();
    }
    if (this.near().length < 2) return this.endTurn();
    this.patch({ phase: 'walk' });
    this.armIdle();
  }

  /** A tap on a piece of floor. */
  protected goTo(cell: number) {
    if (this.locked()) return;
    const maze = this.maze();
    if (cell === standsAt(maze, MOLE)) return;
    if (this.versus() && this.round().phase !== 'walk') return this.refuse();
    if (!this.near().includes(cell)) return this.refuse();
    this.walkThere(MOLE, cell);
  }
  private refuse() {
    this.sounds.play('no');
    this.patch({ noes: this.round().noes + 1 });
    clearTimeout(this.showTimer);
    this.shows.set(true);
    this.showTimer = setTimeout(() => this.shows.set(false), SHOWS);
  }
  protected stay() {
    if (this.locked() || this.round().phase !== 'walk') return;
    this.endTurn();
  }
  private walkThere(who: 0 | 1, cell: number) {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.shows.set(false);
    const maze = this.maze();
    const cells = wayTo(maze, standsAt(maze, who), cell) ?? [cell];
    const long = walkSeconds(cells.length);
    cells.slice(1).forEach((_, n) => this.sounds.play('step', n + who, (n * long) / cells.length));
    const { match } = this.round();
    const there = walkTo(maze, who, cell);
    this.patch({
      ...(match ? { match: { ...match, maze: there } } : { maze: there }),
      phase: 'moves',
      walk: { n: ++walks, who, cells },
    });
    this.later(long + 0.08, () => this.arrived(who, cell));
  }
  private arrived(who: 0 | 1, cell: number) {
    const { match, walk } = this.round();
    // Whoever has arrived stands there; a scene needs its way no more.
    this.patch({ walk: { ...walk, cells: [] } });
    const { id } = this.maze().tiles[cell]!;
    const book = match ? match.wants[who].book : this.wanted();
    if (id === book) return this.found(who);
    if (match) return this.endTurn();
    this.patch({ phase: 'push' });
    this.armIdle();
  }

  // ---- A book is found -----------------------------------------------------------------------------------

  private found(who: 0 | 1) {
    const round = this.round();
    const { match, task, pushes, lamp, again } = round;
    if (who === HARE) {
      this.sounds.play('hare');
      this.showBanner('hareBanner');
      this.patch({ phase: 'found' });
      this.later(FOUND, () => this.takeBook(HARE));
      return;
    }
    const finish: Finish = match
      ? 'Best'
      : lamp > 1 || pushes > task!.goal
        ? 'Free'
        : pushes <= task!.best && !again
          ? 'Best'
          : 'Clean';
    const inTime = this.timed() && this.candle.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.candle.stop();
    this.showBanner('foundBanner');
    this.sounds.play('found', round.finishes.length);
    if (finish !== 'Free') this.sounds.play('clean', 0, 0.6);
    this.patch({
      phase: 'found',
      finishes: [...round.finishes, finish],
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        FETCH_POINTS +
        (match || finish === 'Free' ? 0 : CLEAN_POINTS) +
        (match || finish !== 'Best' ? 0 : BEST_POINTS) +
        (inTime ? CANDLE_POINTS : 0) +
        extra,
    });
    if (this.guide.add() >= GUIDED_BOOKS) this.learning.set(false);
    this.later(FOUND, () => (match ? this.takeBook(MOLE) : this.nextBook()));
  }
  private nextBook() {
    const { n, kinds, maze, number } = this.round();
    const stage = this.stage();
    if (n + 1 >= kinds.length || stage.kind !== 'fetch') return this.party();
    const task = nextTask(stage, n + 1, maze, kinds[n + 1]!);
    const same = task.maze === maze;
    this.patch({
      number: same ? number : ++libraries,
      n: n + 1,
      task,
      maze: task.maze,
      phase: 'push',
      turn: 0,
      pushes: 0,
      again: false,
      lamp: 0,
      late: false,
      ...(same ? {} : { last: null }),
    });
    this.sounds.play('next');
    this.begin();
  }
  private takeBook(who: 0 | 1) {
    const { match, score } = this.round();
    const stage = this.stage();
    if (!match || stage.kind !== 'match') return;
    const next = arrive(match, who, standsAt(match.maze, who));
    this.patch({ match: next });
    if (next.won[who].length < stage.need) return this.endTurn();
    if (who === MOLE) this.patch({ score: score + WIN_POINTS });
    this.party();
  }

  // ---- Turn by turn --------------------------------------------------------------------------------------

  private endTurn() {
    const { match } = this.round();
    if (!match) return;
    if (this.timed() && !this.round().late && match.turn === MOLE) this.candle.stop();
    this.patch({ match: otherTurn(match), turn: 0, phase: 'push', lamp: 0, late: false });
    if (match.turn === HARE) {
      this.showBanner('turnBanner');
      return this.begin();
    }
    this.candle.clear();
    this.patch({ phase: 'moves', thinks: true });
    this.later(THINKS, () => this.hareMoves());
  }
  private hareMoves() {
    const { match } = this.round();
    const stage = this.stage();
    if (!match || stage.kind !== 'match') return;
    if (this.coachOpen()) {
      this.hareAfterCoach = true;
      return;
    }
    const { step, to } = think(match, stage.mind);
    this.patch({ turn: step.turn });
    this.later(step.turn ? 0.45 : 0.05, () => {
      this.patch({ thinks: false });
      this.slide(step.gate);
      this.later(SLIDE + LOOKS, () => {
        if (standsAt(this.maze(), HARE) === to && !canFetch(this.round().match!, HARE))
          return this.endTurn();
        this.walkThere(HARE, to);
      });
    });
  }

  // ---- The lamp, and back to the start -----------------------------------------------------------------

  /** The book as it was asked for. Whoever starts again may forget the lamp, too. */
  protected restart() {
    const { task, pushes, lamp } = this.round();
    if (this.locked() || !task || (!pushes && lamp < 2)) return;
    this.sounds.play('back');
    this.patch({ maze: task.maze, number: ++libraries, last: null, walk: { ...NOBODY, n: ++walks }, pushes: 0, turn: 0, lamp: 0, again: true, phase: 'push' }); // prettier-ignore
    this.armIdle();
  }
  protected shine() {
    const { lamp } = this.round();
    if (this.locked() || lamp > (this.versus() ? 0 : 1)) return;
    this.sounds.play('lamp');
    this.patch({ lamp: lamp + 1 });
    this.armIdle();
  }

  private goesOut() {
    this.sounds.play('out');
    this.chain.add(false);
    this.showBanner('candleBanner');
    this.patch({ late: true });
  }

  /** The books fly round the hall; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', late: false });
    this.candle.clear();
    this.sounds.play(this.versus() && !this.won() ? 'lost' : 'party', 0, 0.3);
    this.focus('.after .primary');
    this.later(PARTY, () => {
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
    const result = this.scores.finish(this.position(), round.score);
    this.newBest.set(result.best);
    this.newBook.set(result.first);
    // The winner's fanfare by stars, then the new best and the new book.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Keys: R turns the loose piece, Enter goes on at the end. Everything else is a button. */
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
    if (event.key.toLowerCase() === 'r' && this.loose()) {
      event.preventDefault();
      this.turnLoose();
    } else if (
      event.key === 'Enter' &&
      this.round().phase === 'party' &&
      !target?.closest('button, a')
    )
      this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, finishes, match, task, pushes, walk, thinks } = this.round();
    const stage = this.stage();
    if (phase === 'party') return this.t('statusParty');
    if (match) {
      if (phase === 'found') return this.t(walk.who === HARE ? 'statusTheirs' : 'statusMine');
      if (this.hares()) return this.t(thinks ? 'hareThinks' : 'hareGoes');
      if (this.shows() && phase === 'push') return this.t('pushFirst');
      return this.t(this.outside() ? 'askOut' : phase === 'walk' ? 'askWalk' : 'askPush');
    }
    if (phase === 'found') return this.t(`status${finishes.at(-1)!}`);
    if (this.shows()) return this.t('noWay');
    if (this.outside()) return this.t('askOut');
    if (pushes > task!.goal) return this.t('pushesOver', { goal: task!.goal });
    if (stage.kind === 'fetch' && stage.ride) return this.t('askRide');
    if (task!.best > 1) return this.t('askTwo');
    return this.t(this.position() === 6 ? 'askLoose' : this.maze().spare ? 'askTurn' : 'ask');
  });
  /** The book has fallen out together with the loose piece. */
  private readonly outside = computed(() => cellOf(this.maze(), this.wanted()) < 0);
  protected readonly lampText = computed(() => {
    const { lamp } = this.round();
    if (this.locked() || !lamp) return '';
    if (lamp > 1) return this.t('lampLine');
    return this.t(this.outside() ? 'lampOut' : 'lampWays');
  });
  protected readonly sceneText = computed(() => (this.outside() ? this.t('srOutside') : ''));
  /** What hops to say "use me next". Never one arrow alone: that would be the answer. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.coachOpen() || this.locked()) return null;
    if (this.idle()) return this.round().phase === 'walk' ? 'stay' : 'lamp';
    return this.learning() && this.round().phase === 'push' ? 'arrows' : null;
  });

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { finishes, kinds, match } = this.round();
    const stars = this.stars();
    if (match)
      return {
        title: (this.won() ? 'matchWon' : 'matchLost') as MazeMessageKey,
        help: (['matchOne', 'matchTwo', 'matchThree'] as const)[stars - 1]!,
        tiles: [[match.won.map(({ length }) => length).join(' : '), 'tileMatch']] as const,
      };
    const clean = finishes.filter((one) => one !== 'Free').length;
    const best = finishes.filter((one) => one === 'Best').length;
    return {
      title: (stars < 3 ? 'done' : 'perfectRound') as MazeMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
      tiles: [
        [`${clean}/${kinds.length}`, 'tileGoal'],
        [`${best}`, 'tileBest'],
      ] as const,
    };
  });
  /** The book of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return mazeStages.map(({ stage }) => {
      const mine = found.includes(stage);
      const values = { n: stage, name: this.bookName(stage) };
      return { stage, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  /** A new book, or a new turn of the child's. */
  private begin() {
    const best = this.round().task?.best ?? 1;
    this.candle.release('moves');
    this.candle.start(this.timed() ? candleSeconds(this.pace(), best) : 0);
    this.armIdle();
    this.focus('.arrow');
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }
  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }
  /** After a quiet spell without a push, the lamp hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started() && this.round().lamp < 2)
      this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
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
    if (this.hareAfterCoach) {
      this.hareAfterCoach = false;
      this.hareMoves();
    }
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: MazeMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }
  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.showTimer);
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
    const stage = this.stage();
    const base = {
      number: ++libraries,
      n: 0,
      phase: 'push',
      turn: 0,
      pushes: 0,
      again: false,
      lamp: 0,
      last: null,
      walk: NOBODY,
      noes: 0,
      finishes: [],
      late: false,
      thinks: false,
      quick: 0,
      score: 0,
      complete: false,
    } as const;
    if (stage.kind === 'match') {
      const match = openMatch(stage);
      return { ...base, kinds: [], task: null, match, maze: match.maze };
    }
    const kinds = booksOf(stage.stage, stage.moves.length, Math.random);
    const task = nextTask(stage, 0, null, kinds[0]!);
    return { ...base, kinds, task, match: null, maze: task.maze };
  }
}
