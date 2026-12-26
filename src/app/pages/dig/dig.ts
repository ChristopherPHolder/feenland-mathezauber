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
import { DigNumbers, MosaicCard } from './dig-art';
import { DigDemo } from './dig-demo';
import { type DigFrame, PARTY, SHOW, type Tool } from './dig-frame';
import {
  type Advice,
  adviceFor,
  CLEAN_POINTS,
  CLOCK_POINTS,
  clockSeconds,
  dig,
  DIG_PACES,
  type DigPace,
  type DigPlay,
  DONE_POINTS,
  flag,
  FREE_SLIPS,
  isDone,
  isRead,
  NEAT_POINTS,
  parseDigPace,
  type Square,
  starsFor,
  startPlay,
  storm,
} from './dig-game';
import { GUIDE_KEY, GUIDED_TASKS, IDLE_GUIDE } from './dig-guide';
import { digLayout, squareSpot, squareUnder } from './dig-layout';
import { TOTAL_STAGES } from './dig-cards';
import { clueAt, type Line, readingOf, twinOf } from './dig-lines';
import { digText, type DigMessageKey } from './dig-messages';
import { DIG_MUSIC } from './dig-music';
import type { Glaze, PictureId } from './dig-pictures';
import { DigScene } from './dig-scene';
import { DigScores } from './dig-scores';
import { DigSounds } from './dig-sounds';
import { digStage, digStages, type DigTask, openRound } from './dig-stages';
import { lineStroke } from './dig-stroke';
import { ToolPicture } from './dig-tools';
import type { DigState } from './dig-world';

interface Round {
  /** A number of its own for every wall. */
  readonly number: number;
  readonly tasks: readonly DigTask[];
  readonly at: number;
  readonly play: DigPlay;
  /** The child digs, or the mosaic shines. */
  readonly phase: 'play' | 'done' | 'party';
  /** What was said last, until the next move. */
  readonly said: DigMessageKey | null;
  /** What the old map shows. */
  readonly advice: Advice | null;
  /** The map was asked at this wall, and it has shown a square. */
  readonly map: boolean;
  readonly shown: boolean;
  /** Where the last beetle lived. */
  readonly slip: number | null;
  readonly storms: number;
  /** For every wall that is free: did the child read it alone? */
  readonly clean: readonly boolean[];
  /** The storm was faster: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly neat: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.dig-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the storm comes (at most the last third). */
const HURRY_SECONDS = 6;
const WHAT = {
  sand: 'isSand',
  flag: 'isFlag',
  stone: 'isStone',
  bare: 'isBare',
} as const satisfies Record<Square, DigMessageKey>;

let walls = 0;

@Component({
  selector: 'app-dig',
  imports: [
    CoachDialog,
    CollectionRow,
    DigDemo,
    DigNumbers,
    DigScene,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    MosaicCard,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
    ToolPicture,
  ],
  providers: [DigSounds, GameMusic],
  templateUrl: './dig.html',
  styleUrls: ['./dig.css', './dig-play.css', './dig-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class MeerkatDig {
  /** Walls that are free before the storm, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly motion = inject(MotionPreference);
  protected readonly sounds = inject(DigSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(DigScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => digStage(this.params()?.get('id')) ?? digStages[0]!);
  /** The number of its id: scores, tips and mosaics are kept by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where the level stands in the strip. */
  protected readonly position = computed(() => digStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `dig-${this.number()}`);
  protected readonly levelLinks = digStages.map(({ stage }, index) => ({
    stage,
    position: index + 1,
    route: ['/adventure', `dig-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseDigPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.blow());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<DigMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newPicture = signal(false);

  protected readonly coachOpen = signal(false);
  /** At the first walls of a device the line to begin with shines by itself. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TASKS);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);
  /** The brush or the flags: what a tap on the sand does. */
  protected readonly tool = signal<Tool>('brush');
  protected readonly tools: readonly Tool[] = ['brush', 'flag'];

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

  /** The walls of the round, for the row in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, at, clean } = this.round();
    return tasks.map((_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      now: n === at && n >= clean.length,
    }));
  });
  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  protected readonly layout = computed(() =>
    digLayout(this.size().width, this.size().height, this.task().clues, { timed: this.tracked() }),
  );
  /** On a phone held sideways the time track runs in the bar on top, and the wall gets its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });

  /** The square under a mouse. */
  private readonly hover = signal<number | null>(null);
  /** The numbers that are done. */
  private readonly read = computed(() => {
    const { play } = this.round();
    const { rows, columns } = play.task.clues;
    return {
      rows: rows.map((_, n) => isRead(play, { way: 'row', n })),
      columns: columns.map((_, n) => isRead(play, { way: 'column', n })),
    };
  });
  /** For a newcomer the first line shines without being asked. */
  private readonly opening = computed(() => {
    const { play, phase } = this.round();
    if (!this.learning() || phase !== 'play' || play.order.length) return null;
    const advice = adviceFor(play, false);
    return advice?.kind === 'line' ? advice.line : null;
  });

  protected readonly frame = computed<DigFrame>(() => {
    const { number, play, phase, slip, storms, late, advice } = this.round();
    const playing = phase === 'play';
    const help = playing ? advice : null;
    return {
      game: number,
      task: play.task,
      squares: play.squares,
      read: this.read(),
      cursor: !playing ? null : this.usesKeys() ? this.focused() : this.hover(),
      line: help && help.kind !== 'wrong' ? help.line : help ? null : this.opening(),
      hint: help?.kind === 'square' ? { square: help.square, is: help.is } : null,
      wrong: help?.kind === 'wrong' ? help.square : null,
      slips: play.slips,
      slip,
      storms,
      near: this.timed() && playing && !late ? 1 - this.timeShare() : null,
      mood: playing ? 'dig' : phase,
    };
  });
  protected readonly view = computed<DigState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
  }));
  protected readonly loadWorld = earlyWorld<DigState>(() =>
    import('./dig-world').then((m) => m.DigWorld),
  );

  /** A button on every square of the wall, row by row. Only one of them is a stop for the Tab key. */
  protected readonly focused = linkedSignal<DigTask, number>({
    source: this.task,
    computation: () => 0,
  });
  protected readonly rows = computed(() => {
    const { play } = this.round();
    const { picture, clues } = play.task;
    const { width, height } = picture;
    const at = this.layout();
    const focused = this.focused();
    const says = (line: Line) => {
      const clue = clueAt(clues, line);
      if (!clue) return this.t('wornNumber');
      const { round, tones } = readingOf(clues, line);
      if (round) return this.t('inAll', { n: clue[0]! });
      if (!tones?.length) return clue.join(' ');
      return clue
        .map((n, k) =>
          this.t('stonesIn', { n, color: this.color(clues.tones!.glazes[tones[k]! - 1]!) }),
        )
        .join(', ');
    };
    return Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => {
        const n = y * width + x;
        const square = play.squares[n]!;
        return {
          n,
          square,
          label: this.t('square', {
            x: x + 1,
            y: y + 1,
            what:
              square === 'stone' && clues.tones
                ? this.t('stoneIn', { color: this.color(picture.squares[n]!) })
                : this.t(WHAT[square]),
            row: says({ way: 'row', n: y }),
            column: says({ way: 'column', n: x }),
          }),
          tab: n === focused ? 0 : -1,
          ...squareSpot(at, width, n),
        };
      }),
    );
  });

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as DigMessageKey),
      points: this.t('rewardTasks', { n: tasks.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once all
   * the mosaics shine. Null once the round is done: the fanfare's turn.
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
  /** Brushes along a row or a column, or puts up flags along it. */
  protected readonly press = lineStroke({
    under: (x, y) => {
      const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
      if (!box) return null;
      return squareUnder(this.layout(), this.task().clues, x - box.left, y - box.top);
    },
    columns: () => this.task().picture.width,
    begin: (square, right) => this.touch(square, right ? 'flag' : this.tool()),
    onto: (square) => this.strokeOn(square),
  });

  constructor() {
    this.music.follow(this.clock, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(DIG_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the wall follow the scene's size, like the camera does.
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

  protected t(key: DigMessageKey, values: Record<string, string | number> = {}) {
    return digText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `dig${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as DigMessageKey;
  }
  protected pictureName(picture: PictureId) {
    return this.t(`is.${picture}`);
  }
  private color(glaze: Glaze) {
    return this.t(`in.${glaze}` as DigMessageKey);
  }
  protected starOf(stage: number) {
    return digStages.find((one) => one.stage === stage)!.star;
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as DigMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    // What the round on the card would get; every round of a level is much the same.
    const { tasks } = this.round();
    const usual = (id: DigPace) =>
      tasks.reduce((sum, task) => sum + clockSeconds(id, task), 0) / tasks.length;
    return DIG_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(usual(id) / 5) * 5 }),
    }));
  });

  protected selectPace(pace: DigPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.clock.clear();
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.clock.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newPicture.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(DIG_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
  }

  // ---- Brushing and flags --------------------------------------------------------------------------------

  /** What the squares after the first one get while the finger paints. */
  private painting: 'dig' | 'flag' | 'unflag' = 'dig';
  /** The finger was on the wall just now: the click that follows is the same tap. */
  private pressed = false;

  /** A tap on a square, whatever that means just now. True: the finger may paint on. */
  private touch(square: number, tool: Tool): boolean {
    if (this.locked()) return false;
    const is = this.round().play.squares[square]!;
    if (is === 'stone' || is === 'bare') {
      this.sounds.play('knock');
      this.armIdle();
      return false;
    }
    if (is === 'sand' && tool === 'brush') {
      this.painting = 'dig';
      return this.digAt(square);
    }
    // The brush takes a flag away first, so nobody digs there by accident.
    this.painting = is === 'flag' ? 'unflag' : 'flag';
    this.flagAt(square);
    return tool === 'flag';
  }
  private strokeOn(square: number): boolean {
    const { play, phase } = this.round();
    if (phase !== 'play') return false;
    const is = play.squares[square];
    if (this.painting === 'dig') return is === 'sand' ? this.digAt(square) : true;
    if (is === (this.painting === 'flag' ? 'sand' : 'flag')) this.flagAt(square);
    return true;
  }
  /** False when there was only a beetle. */
  private digAt(square: number): boolean {
    const { play } = this.round();
    const next = dig(play, square);
    if (next.slips > play.slips) {
      this.sounds.play('slip');
      this.moved({ play: next, slip: square, said: 'slip' });
      return false;
    }
    this.moved({ play: next });
    if (isDone(next)) {
      this.finishTask();
      return false;
    }
    // More has changed than this stone (and its twin): a number is done, and the rest of its sand
    // is gone.
    const own = twinOf(play.task.clues, square) === square ? 1 : 2;
    const lineDone = next.squares.filter((one, n) => one !== play.squares[n]).length > own;
    this.sounds.play('stone', next.order.length);
    if (lineDone) {
      this.sounds.play('line', next.order.length, 0.1);
      this.patch({ said: 'lineDone' });
    }
    return true;
  }
  private flagAt(square: number) {
    const { play } = this.round();
    const up = play.squares[square] === 'sand';
    this.sounds.play(up ? 'flag' : 'unflag');
    this.moved({ play: flag(play, square), said: up ? 'flagUp' : 'flagDown' });
  }
  /** Enter, Space or a helper that clicks: a finger has come down on the wall before. */
  protected clicked(square: number, event: MouseEvent) {
    const again = this.pressed && event.detail > 0;
    this.pressed = false;
    if (!again) this.touch(square, this.tool());
  }
  protected choose(tool: Tool) {
    if (this.tool() === tool) return;
    this.tool.set(tool);
    this.sounds.play('tool', tool === 'flag' ? 1 : 0);
    this.armIdle();
  }

  /** The square under a mouse: a finger only taps. */
  protected over(square: number | null, event?: PointerEvent) {
    if (!event || event.pointerType === 'mouse') this.hover.set(square);
  }

  // ---- The old map and the sandstorm ---------------------------------------------------------------------

  /** First it shows which line to look at, and asked again a square of it. */
  protected ask() {
    if (this.locked()) return;
    const { play, advice, shown } = this.round();
    const next = adviceFor(play, advice?.kind === 'line' || advice?.kind === 'square');
    if (!next) return;
    this.sounds.play('map');
    this.armIdle();
    const said = {
      wrong: 'mapWrong',
      line: 'mapLine',
      square: next.kind === 'square' && next.is === 'none' ? 'mapNone' : 'mapStone',
    } as const;
    this.patch({
      advice: next,
      map: true,
      shown: shown || next.kind === 'square',
      said: said[next.kind],
    });
  }

  private blow() {
    const { play, storms } = this.round();
    this.chain.add(false);
    const next = storm(play);
    this.sounds.play('storm');
    this.showBanner('stormBanner');
    this.patch({
      late: true,
      storms: storms + 1,
      play: next,
      advice: null,
      said: next === play ? null : 'storm',
    });
  }

  // ---- From wall to wall ----------------------------------------------------------------------------------

  private finishTask() {
    const round = this.round();
    const { play } = round;
    const clean = !round.shown && play.slips <= FREE_SLIPS;
    const neat = !round.map && !play.slips;
    const inTime = this.timed() && this.clock.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner('doneBanner');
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
  /** On to the next wall, by itself or because the child has seen enough. */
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

  /** All the meerkats cheer; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party' });
    this.clock.clear();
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
    this.newPicture.set(result.first);
    // The winner's fanfare by stars, then the new best and the new mosaic.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Somebody plays with the keys: the square in the focus shines. */
  private readonly usesKeys = signal(false);
  /** Keys: the arrows walk over the wall, Enter or Space uses the tool, F takes the other one. */
  protected onKey(event: KeyboardEvent) {
    this.usesKeys.set(true);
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
    if (key === 'f' && !this.locked()) this.choose(this.tool() === 'brush' ? 'flag' : 'brush');
    else if (key === 'enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
  }
  private walk(key: string): boolean {
    const { width, squares } = this.task().picture;
    const from = this.focused();
    const x = from % width;
    const to = {
      arrowleft: x > 0 ? from - 1 : from,
      arrowright: x < width - 1 ? from + 1 : from,
      arrowup: from - width,
      arrowdown: from + width,
    }[key];
    if (to === undefined) return false;
    if (to >= 0 && to < squares.length) {
      this.focused.set(to);
      this.focus('.square[tabindex="0"]');
    }
    return true;
  }
  protected onPointer(event: PointerEvent) {
    this.usesKeys.set(false);
    this.pressed = true;
    this.press(event);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, said } = this.round();
    const { picture, clues } = play.task;
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'done') {
      const name = `${this.pictureName(picture.id)}!`;
      const star = this.stage().star === picture.id;
      return star ? `${name} ${this.tells(this.number())}` : name;
    }
    if (said) return this.t(said);
    if (play.order.length) {
      const left = picture.squares.filter(
        (glaze, n) => glaze && play.squares[n] !== 'stone',
      ).length;
      return this.t(left === 1 ? 'stoneOne' : 'stoneMany', { n: left });
    }
    if (clues.tones) return this.t('lookTones');
    if (clues.mirror) return this.t('lookMirror');
    if (clues.round) return this.t('lookRound');
    if (play.task.found.length) return this.t('lookFound');
    const all = [...clues.rows, ...clues.columns];
    if (all.includes(null)) return this.t('lookLost');
    return this.t(all.some((clue) => clue!.length > 1) ? 'lookTwo' : 'look');
  });
  protected readonly nextTap = computed(
    () =>
      this.started() &&
      !this.coachOpen() &&
      !this.locked() &&
      this.idle() &&
      this.round().advice?.kind !== 'square',
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, tasks } = this.round();
    const stars = this.stars();
    return {
      clean: `${clean.filter(Boolean).length}/${tasks.length}`,
      title: (stars < 3 ? 'allDone' : 'perfectRound') as DigMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  /** The mosaic of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return digStages.map(({ stage, star }, index) => {
      const mine = found.includes(stage);
      const values = { n: index + 1, name: this.pictureName(star) };
      return {
        stage,
        position: index + 1,
        star,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  /** The mosaic of the museum that is telling something. */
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
    this.hover.set(null);
    this.tool.set('brush');
    clearTimeout(this.idleTimer);
    this.clock.start(this.timed() ? clockSeconds(this.pace(), this.task()) : 0);
    this.armIdle();
    this.focus('.square[tabindex="0"]');
  }
  /** The child did something: what the map said is over, and what was said too. */
  private moved(change: Partial<Round>) {
    this.armIdle();
    this.patch({ said: null, advice: null, ...change });
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a move, the map hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The storm waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.clock.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.clock.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.goOn();
  }

  private showBanner(key: DigMessageKey) {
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

  private taskOf(task: DigTask) {
    return {
      number: ++walls,
      play: startPlay(task),
      phase: 'play',
      said: null,
      advice: null,
      map: false,
      shown: false,
      slip: null,
      storms: 0,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage(), Math.random);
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
