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
import { FlapPicture, NutsBag, NutsTray, NutsTurns, StoreNut } from './nuts-art';
import { NutsDemo } from './nuts-demo';
import { type FrameRun, LOOKS, NEXT, type NutFrame, PARTY, SHOW, wokenBy } from './nuts-frame';
import {
  basketsOf,
  CLEAN_POINTS,
  CLOCK_POINTS,
  clockSeconds,
  freeMisses,
  type Help,
  helpFor,
  inBag,
  isFixed,
  isReady,
  letGo,
  lineUp,
  NUT_PACES,
  type NutPace,
  type NutPlay,
  parseNutPace,
  type Run,
  SOLVED_POINTS,
  starsFor,
  startPlay,
  takeBack,
  touch,
} from './nuts-game';
import { GUIDE_KEY, GUIDED_TASKS, IDLE_GUIDE } from './nuts-guide';
import { GAP, landingOf, nutLayout, passesAt, project, rollTime, spotOf } from './nuts-layout';
import { TOTAL_STAGES } from './nuts-cards';
import { columnOf, type Part, type PartId, placeAt, rowOf, sharesOf } from './nuts-machine';
import { nutsText, type NutsMessageKey } from './nuts-messages';
import { NUTS_MUSIC } from './nuts-music';
import { NutsScene } from './nuts-scene';
import { NutsScores } from './nuts-scores';
import { NutsSounds } from './nuts-sounds';
import {
  builds,
  lines,
  NUT_KINDS,
  type NutKind,
  nutStage,
  nutStages,
  type NutTask,
  openRound,
  openTask,
  type TaskKind,
  type Tray,
  watches,
} from './nuts-stages';
import type { NutState } from './nuts-world';

interface Said {
  readonly key: NutsMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}
interface Round {
  /** A number of its own for every fresh machine. */
  readonly number: number;
  readonly tasks: readonly NutTask[];
  readonly at: number;
  readonly play: NutPlay;
  /** What the nuts have left behind, once they have rolled. */
  readonly after: NutPlay | null;
  /** The child thinks and builds, the nuts roll, it was right, or everything is done. */
  readonly phase: 'play' | 'run' | 'done' | 'party';
  readonly run: FrameRun | null;
  readonly mood: NutFrame['mood'];
  /** The part that the next tap on a peg puts there. */
  readonly hand: PartId | null;
  /** What was said last, until the next move. */
  readonly said: Said | null;
  /** What the lantern shows, and how often it was asked for this machine. */
  readonly help: Help | null;
  readonly asks: number;
  readonly gusts: number;
  /** For everything that is done: did the child do it alone? */
  readonly clean: readonly boolean[];
  /** The wind was faster: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  /** So many nuts have come into the store in this round. */
  readonly stored: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.nuts-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the wind comes (at most the last third). */
const HURRY_SECONDS = 6;
/** The lantern may be asked once; after that the star for doing it alone is gone. */
const FREE_ASKS = 1;
const PART_IDS: readonly PartId[] = ['board', 'switch', 'cross'];

let machines = 0;
let runs = 0;

/** What the hand holds: the same as before, or another part when there is none of it left. */
const handOf = (tray: Tray, hand: PartId | null): PartId | null =>
  hand && tray[hand] ? hand : (PART_IDS.find((id) => tray[id]) ?? null);

@Component({
  selector: 'app-nuts',
  imports: [
    CoachDialog,
    CollectionRow,
    FlapPicture,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    NutsDemo,
    NutsScene,
    NutsBag,
    NutsTray,
    NutsTurns,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    StoreNut,
    ThreeStage,
    TimeTrack,
  ],
  providers: [NutsSounds, GameMusic],
  templateUrl: './nuts.html',
  styleUrls: ['./nuts.css', './nuts-play.css', './nuts-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:pointerdown)': 'usesKeys.set(false)',
  },
})
export class NutMachine {
  /** Machines solved before the wind, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(NutsSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(NutsScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => nutStage(this.params()?.get('id')) ?? nutStages[0]!);
  /** The number in the level's id. Its words and its nut go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => nutStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `nuts-${this.number()}`);
  protected readonly levelLinks = nutStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `nuts-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseNutPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.blow());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<NutsMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newNut = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first nuts on a device the beginning of the way lights up by itself. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TASKS);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly kind = computed(() => this.task().kind);
  protected readonly building = computed(() => builds(this.task()));
  /** The child puts the nuts on the branch. */
  protected readonly lining = computed(() => lines(this.task()));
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

  /** What there is to do in the round, for the row in the bar on top. */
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
    nutLayout(this.size().width, this.size().height, this.task().rows, { timed: this.tracked() }),
  );
  /** On a phone held sideways the time track runs in the bar on top, and the oak gets its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });

  /** The place under a mouse. */
  private readonly hover = signal<number | null>(null);
  /** For a newcomer the beginning of the way lights up without being asked. */
  private readonly opening = computed(() => {
    const { play, phase, help } = this.round();
    const { kind, nuts } = play.task;
    const simple = kind === 'catch' && nuts.length === 1;
    return this.learning() && simple && phase === 'play' && !help ? helpFor(play, false) : null;
  });

  /** The leaves that are down stay down while the nuts roll, and go up again when it was right. */
  private readonly goneTime = computed(() => {
    const { late, phase } = this.round();
    if (!this.timed() || !this.clock.total() || (phase !== 'play' && phase !== 'run')) return null;
    return late ? 1 : 1 - this.timeShare();
  });
  protected readonly frame = computed<NutFrame>(() => {
    const { number, play, phase, run, mood, help, gusts, late } = this.round();
    const { task, parts, nuts, turned, spot } = play;
    const { kind, rows, gold } = task;
    const making = builds(task);
    return {
      game: number,
      rows,
      parts,
      fixed: parts.map((_, place) => isFixed(play, place)),
      pegs: making,
      nuts,
      gold: kind === 'catch' ? gold : null,
      slots: task.nuts.length,
      turned,
      awake: mood === 'sad' && run ? wokenBy(run) : null,
      baskets: basketsOf(task),
      squirrel: spot,
      stands: watches(task),
      cursor: phase !== 'play' || !making ? null : this.usesKeys() ? this.focused() : this.hover(),
      help: help ?? this.opening(),
      run,
      gusts,
      near: this.timed() && !late && phase === 'play' ? 1 - this.timeShare() : null,
      gone: this.goneTime(),
      mood: phase === 'party' ? 'party' : mood,
    };
  });
  protected readonly view = computed<NutState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
  }));
  protected readonly loadWorld = earlyWorld<NutState>(() =>
    import('./nuts-world').then((m) => m.NutsWorld),
  );

  /** A button on every place of the machine. Only one of them is a stop for the Tab key. */
  protected readonly focused = linkedSignal<number, number>({
    source: () => this.round().number,
    computation: () => 0,
  });
  protected readonly rows = computed(() => {
    const { play } = this.round();
    const { rows } = play.task;
    const at = this.layout();
    const focused = this.focused();
    return Array.from({ length: rows }, (_, row) =>
      Array.from({ length: row + 1 }, (_, n) => {
        const place = placeAt(row, n);
        return {
          place,
          label: this.placeName(place),
          free: !play.parts[place],
          tab: place === focused ? 0 : -1,
          ...project(at, spotOf(place)),
        };
      }),
    );
  });
  /** What every place says to somebody who cannot see the machine. */
  private placeName(place: number): string {
    const { play } = this.round();
    const part = play.parts[place] ?? null;
    const what = this.partName(part);
    const about = !part
      ? null
      : play.turned.includes(place)
        ? 'turned'
        : this.building() && play.task.kind !== 'fix' && isFixed(play, place)
          ? 'screwed'
          : null;
    return this.t('place', {
      r: rowOf(place) + 1,
      n: columnOf(place) + 1,
      what: about ? this.t(about, { what }) : what,
    });
  }
  private partName(part: Part | null): string {
    if (!part) return this.t(this.building() ? 'isPeg' : 'isAir');
    const { id, way } = part;
    if (id === 'cross' || id === 'mushroom' || id === 'owl') return this.t(`is.${id}`);
    return this.t(`is.${id}.${way < 0 ? 'left' : 'right'}`);
  }
  /** The places at the bottom, for the squirrel. */
  protected readonly spots = computed(() => {
    const { spot, task } = this.round().play;
    const at = this.layout();
    return Array.from({ length: task.rows + 1 }, (_, n) => ({
      n,
      here: spot === n,
      label: this.t('spot', { n: n + 1 }),
      ...project(at, landingOf(task.rows, n)),
    }));
  });
  /** The whole machine in words. */
  protected readonly words = computed(() => {
    const { task, nuts } = this.round().play;
    const { gold, kind } = task;
    const lines: string[] = [];
    if (!this.building())
      lines.push(...this.rows().flatMap((row) => row.map(({ label }) => label)));
    if (nuts.length > 1 || (nuts.length && kind !== 'catch')) {
      const list = nuts.map((one, k) =>
        this.t(kind === 'catch' && k === gold ? 'nut.gold' : `nut.${one}`),
      );
      lines.push(this.t('nuts', { list: list.join(', ') }));
    }
    if (!watches(task)) {
      const list = this.frame().baskets.map((what, n) =>
        this.t('oneBasket', {
          n: n + 1,
          what:
            what === null
              ? this.t('noBasket')
              : typeof what === 'number'
                ? what
                : this.t(`nut.${what}`),
        }),
      );
      lines.push(this.t('baskets', { list: list.join(', ') }));
    }
    return lines;
  });

  /** The kinds of parts that this machine has. */
  protected readonly trayParts = computed(() => {
    const { play } = this.round();
    return PART_IDS.filter((id) => play.task.tray[id]).map((id) => ({
      id,
      label: this.t('trayLeft', { part: this.t(`part.${id}`), n: play.tray[id] }),
    }));
  });
  /** The nuts to choose from, and how many of them are on the branch where only that counts. */
  protected readonly bag = computed(() => {
    const { play } = this.round();
    return NUT_KINDS.filter((id) => play.task.nuts.includes(id)).map((id) => {
      const left = inBag(play, id);
      return { id, left, label: this.t('trayLeft', { part: this.t(`nut.${id}`), n: left }) };
    });
  });
  protected readonly onBranch = computed(() =>
    this.kind() === 'many' ? this.round().play.nuts.length : null,
  );
  protected readonly turnsLeft = computed(() => {
    const { task, turned } = this.round().play;
    return task.turns - turned.length;
  });
  /** Everything is in place: now the flap calls. */
  protected readonly ready = computed(() => {
    const { play, phase } = this.round();
    return phase === 'play' && isReady(play);
  });
  /** Nothing has been built yet on the first machine: the pegs shine. */
  protected readonly opens = computed(() => {
    const { play, at, phase } = this.round();
    return (at === 0 || this.idle()) && phase === 'play' && play.parts === play.task.parts;
  });

  protected readonly reward = computed(() => {
    const { phase, complete, stored } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as NutsMessageKey),
      points: this.t('rewardTasks', { n: stored }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once the
   * store is full. Null once the round is done: the fanfare's turn.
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
        if (level === 0) this.music.play(NUTS_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock waits while the nuts roll.
    effect(() => {
      const waits = this.round().phase === 'run';
      untracked(() => (waits ? this.clock.hold('nuts') : this.clock.release('nuts')));
    });
    // The buttons over the machine follow the scene's size, like the camera does.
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

  protected t(key: NutsMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return nutsText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `nuts${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as NutsMessageKey;
  }
  protected storeName(stage: number) {
    return this.t(`store${stage}` as NutsMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as NutsMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    NUT_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: clockSeconds(id, this.stage().seconds) }),
    })),
  );

  protected selectPace(pace: NutPace) {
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
    this.newNut.set(false);
    this.started.set(true);
    this.music.play(NUTS_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
  }

  // ---- Thinking and building -------------------------------------------------------------------------------

  /** The squirrel runs there with its basket: this is where the nut will come out. */
  protected stand(n: number) {
    if (this.locked()) return;
    const { play } = this.round();
    this.sounds.play('hop', n);
    this.armIdle();
    this.patch({ play: { ...play, spot: n }, said: { key: 'ready' } });
  }
  /** Another part into the hand. */
  protected pick(id: PartId) {
    if (this.locked()) return;
    this.armIdle();
    if (!this.round().play.tray[id]) {
      this.sounds.play('knock');
      return this.patch({ said: { key: 'empty' } });
    }
    this.sounds.play('pick', PART_IDS.indexOf(id));
    this.patch({ hand: id });
  }
  /** A tap on a place of the machine. */
  protected tap(place: number) {
    if (this.locked()) return;
    this.armIdle();
    const { play, hand } = this.round();
    const next = touch(play, place, hand);
    this.sounds.play(next.change === 'none' ? 'knock' : next.change);
    if (next.change === 'none')
      return this.patch({
        said: { key: play.task.kind === 'fix' ? 'fixOnly' : play.parts[place] ? 'fixed' : 'empty' },
      });
    const { tray, parts, task } = next.play;
    const full = isReady(next.play);
    const tip = parts[place]?.id === 'cross' ? 'putTake' : 'putTip';
    const fix = task.kind === 'fix';
    this.patch({
      play: next.play,
      hand: handOf(tray, hand),
      help: null,
      said: full ? { key: fix ? 'fullFix' : 'full' } : next.change === 'put' ? { key: tip } : null,
    });
  }
  /** One more nut on the branch, or the last one back into the bag. */
  protected queue(kind: NutKind | null) {
    if (this.locked()) return;
    this.armIdle();
    const { play } = this.round();
    const next = kind ? lineUp(play, kind) : takeBack(play);
    if (next.nuts.length === play.nuts.length) return this.sounds.play('knock');
    this.sounds.play(kind ? 'put' : 'take');
    const full = play.task.kind === 'order' && isReady(next);
    this.patch({ play: next, help: null, said: full ? { key: 'fullOrder' } : null });
  }
  /** The place under a mouse: a finger only taps. */
  protected over(place: number | null, event?: PointerEvent) {
    if (!event || event.pointerType === 'mouse') this.hover.set(place);
  }

  // ---- Letting go ------------------------------------------------------------------------------------------

  /** The flap opens. The child does it, or the wind. */
  protected open(wind = false) {
    if (this.locked()) return;
    const round = this.round();
    // A machine may be tried out at any time; the others want an answer first.
    if (!wind && !this.building() && !isReady(round.play)) {
      const { kind } = this.task();
      this.sounds.play('knock');
      return this.patch({
        said: { key: kind === 'order' ? 'firstOrder' : kind === 'many' ? 'firstMany' : 'first' },
      });
    }
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.hover.set(null);
    const { play, run } = letGo(round.play);
    const { rows } = play.task;
    this.hears(run, rows);
    this.patch({
      phase: 'run',
      run: { id: ++runs, rolls: run.rolls, until: run.until },
      after: wind ? { ...play, misses: round.play.misses } : play,
      help: null,
      said: wind ? { key: 'wind' } : { key: run.until > 1 ? 'rolls' : 'rollsOne' },
    });
    this.later(rollTime(rows, run.until) + 0.1, () => this.landed(run));
  }
  /** One hears every nut on its way: a clack on every part, and how it lands. */
  private hears({ rolls, until, each }: Run, rows: number) {
    let good = 0;
    rolls.slice(0, until).forEach(({ steps, lands }, k) => {
      this.sounds.play('flap', 0, k * GAP);
      steps.forEach(({ place, way }, row) => {
        if (way === null) return;
        this.sounds.play('roll', row, passesAt(k, row));
        const id = this.round().play.parts[place]?.id;
        if (id === 'switch' || id === 'twin') this.sounds.play('switch', 0, passesAt(k, row) + 0.2);
        if (id === 'mushroom') this.sounds.play('hop', row, passesAt(k, row));
      });
      const at = passesAt(k, lands === null ? steps.length - 1 : rows) + 0.2;
      if (each[k]) this.sounds.play('land', good++, at);
      else this.sounds.play('miss', 0, at);
    });
  }
  private landed(run: Run) {
    if (run.good) return this.finishTask();
    this.patch({ mood: 'sad', said: this.verdict(run) });
    this.later(LOOKS, () => this.again());
  }
  /** What went wrong, without saying how it would be right. */
  private verdict({ rolls, each }: Run): Said {
    const { task, spot } = this.round().play;
    const { kind, rows, baskets, shares } = task;
    if (kind === 'catch') return { key: 'missCatch' };
    if (kind === 'count')
      return { key: 'missCount', values: { n: spot === null ? 0 : sharesOf(rows, rolls)[spot]! } };
    if (kind === 'many') {
      const at = shares.findIndex((n) => n !== null);
      return { key: 'missMany', values: { n: sharesOf(rows, rolls)[at]! } };
    }
    const wrong = each.indexOf(false);
    if (wrong < 0) return { key: 'firstOrder' };
    if (kind === 'order') return { key: 'missOrder', values: { n: wrong + 1 } };
    const { lands, steps } = rolls[wrong]!;
    if (steps.at(-1)!.owl) return { key: 'missOwl' };
    if (kind === 'fix') return { key: 'missFix' };
    if (lands === null) return { key: 'missGap' };
    if ((kind === 'share' ? shares : baskets)[lands] === null) return { key: 'missNone' };
    return { key: kind === 'share' ? 'missFull' : 'missBasket' };
  }
  /** One more try: at what the child has built, with the next nut, or on another machine. */
  private again() {
    const { after, tasks, at, play } = this.round();
    if (!after) return;
    const calm = { phase: 'play', run: null, after: null, mood: 'play' } as const;
    if (!watches(play.task)) this.patch({ ...calm, play: after });
    else if (this.stage().row > 1)
      this.patch({
        ...calm,
        said: null,
        play: { ...startPlay(play.task, after.parts), misses: after.misses },
      });
    else {
      const task = openTask(this.stage(), Math.random);
      this.patch({
        ...calm,
        number: ++machines,
        said: null,
        tasks: tasks.map((one, n) => (n === at ? task : one)),
        play: { ...startPlay(task), misses: after.misses },
      });
    }
    this.armIdle();
    this.focus(watches(play.task) ? '.spot' : this.building() ? '.go' : '.key[data-nut]');
  }

  // ---- The lantern and the wind ----------------------------------------------------------------------------

  /** First it shows a piece of the way, and asked again a longer one. */
  protected ask() {
    if (this.locked()) return;
    const { play, help, asks } = this.round();
    const { kind } = play.task;
    this.armIdle();
    if (kind === 'many' && !play.nuts.length) {
      this.sounds.play('knock');
      return this.patch({ said: { key: 'firstMany' } });
    }
    this.sounds.play('help');
    const next = helpFor(play, !!help);
    const more = !!help;
    const said: NutsMessageKey =
      kind === 'catch'
        ? more
          ? 'helpCatchMore'
          : 'helpCatch'
        : kind === 'count' || kind === 'many'
          ? 'helpCount'
          : !next.places.length
            ? 'helpGood'
            : kind === 'order'
              ? 'helpOrder'
              : kind === 'fix'
                ? 'helpFix'
                : next.basket !== null
                  ? 'helpBuildMore'
                  : 'helpBuild';
    // Seeing the same thing once more costs nothing.
    const same = !!help && JSON.stringify(help) === JSON.stringify(next);
    this.patch({
      help: next,
      asks: asks + (same ? 0 : 1),
      said: { key: said, values: { n: (next.nut ?? 0) + 1 } },
    });
  }
  private blow() {
    this.chain.add(false);
    this.sounds.play('wind');
    this.showBanner('windBanner');
    this.patch({ late: true, gusts: this.round().gusts + 1 });
    this.open(true);
  }

  // ---- From one to the next -------------------------------------------------------------------------------

  /** The next nut rolls through the same machine: no break, only a short look. */
  private readonly goesOn = computed(() => {
    const { tasks, at } = this.round();
    return tasks[at + 1]?.stays ?? false;
  });
  protected readonly rests = computed(() => this.round().phase === 'party' || !this.goesOn());

  private finishTask() {
    const round = this.round();
    const { task } = round.play;
    const { kind, nuts, want } = task;
    const clean = round.asks <= FREE_ASKS && (round.after?.misses ?? 0) <= freeMisses(task);
    const inTime = this.timed() && this.clock.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    const more = this.goesOn();
    const making = !watches(task);
    if (!more) {
      this.showBanner(making ? 'workBanner' : 'doneBanner');
      this.sounds.play('done', round.at, 0.1);
    }
    this.patch({
      phase: 'done',
      mood: 'glad',
      said:
        kind === 'count' || kind === 'many'
          ? { key: 'doneCount', values: { n: want } }
          : kind === 'order'
            ? { key: 'doneOrder' }
            : { key: making ? 'doneBuild' : 'doneCatch' },
      clean: [...round.clean, clean],
      quick: round.quick + (inTime ? 1 : 0),
      stored: round.stored + (kind === 'catch' ? 1 : want || nuts.length),
      score:
        round.score +
        SOLVED_POINTS +
        (clean ? CLEAN_POINTS : 0) +
        (inTime ? CLOCK_POINTS : 0) +
        extra,
    });
    if (kind === 'catch' && this.guide.add() >= GUIDED_TASKS) this.learning.set(false);
    if (!more) this.focus('.after .primary');
    this.later(more ? NEXT : SHOW, () => this.goOn());
  }
  /** On to the next one, by itself or because the child has seen enough. */
  protected goOn() {
    const { at, tasks, phase, after, number } = this.round();
    if (phase === 'party') return this.finish();
    if (phase !== 'done') return;
    if (this.coachOpen()) {
      this.endAfterCoach = true;
      return;
    }
    const next = tasks[at + 1];
    if (!next) return this.party();
    // The machine stays as the last nut has left it.
    const kept =
      next.stays && after
        ? { number, play: startPlay(next, after.parts), said: { key: 'askNext' } as const }
        : {};
    this.patch({ at: at + 1, ...this.taskOf(next), ...kept });
    this.beginTask();
  }

  /** The squirrel dances round the full store; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party' });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY * 0.8, () => {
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
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newNut.set(result.first);
    // The winner's fanfare by stars, then the new best and the new nut.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Somebody plays with the keys: the place in the focus shines. */
  protected readonly usesKeys = signal(false);
  /** Keys: a digit sends the squirrel or takes a part, the arrows walk through the machine. */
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
    const { key } = event;
    if (target?.closest('.place') && this.walk(key)) return event.preventDefault();
    if (event.repeat) return;
    if (key === 'Enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      return this.finish();
    const digit = /^[1-9]$/.test(key) ? Number(key) - 1 : null;
    if (this.lining()) {
      const nut = digit === null ? null : this.bag()[digit];
      if (nut) this.queue(nut.id);
      else if (key === 'Backspace') this.queue(null);
      return;
    }
    if (digit === null || this.locked()) return;
    if (!this.building()) {
      if (digit <= this.task().rows) this.stand(digit);
    } else {
      const part = this.trayParts()[digit];
      if (part) this.pick(part.id);
    }
  }
  private walk(key: string): boolean {
    const from = this.focused();
    const [row, n] = [rowOf(from), columnOf(from)];
    const to = {
      ArrowLeft: [row, n - 1],
      ArrowRight: [row, n + 1],
      ArrowUp: [row - 1, Math.min(n, row - 1)],
      ArrowDown: [row + 1, n],
    }[key];
    if (!to) return false;
    const [toRow, toN] = to as [number, number];
    if (toRow >= 0 && toRow < this.task().rows && toN >= 0 && toN <= toRow) {
      this.focused.set(placeAt(toRow, toN));
      this.focus('.place[tabindex="0"]');
    }
    return true;
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, said } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) return this.t(said.key, said.values);
    const { kind, want, nuts, turns } = play.task;
    const ask = {
      catch: 'askCatch',
      count: 'askCount',
      lead: 'askLead',
      sort: 'askSort',
      share: 'askShare',
      fix: turns > 1 ? 'askFixTwo' : 'askFix',
      order: 'askOrder',
      many: 'askMany',
    } as const satisfies Record<TaskKind, NutsMessageKey>;
    return this.t(ask[kind], { n: want, total: nuts.length });
  });
  protected readonly nextTap = computed(
    () =>
      this.started() &&
      !this.coachOpen() &&
      !this.locked() &&
      this.idle() &&
      !this.ready() &&
      !this.round().help,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, tasks } = this.round();
    const stars = this.stars();
    const help: NutsMessageKey =
      stars === 3
        ? 'threeStars'
        : stars === 1
          ? 'oneStar'
          : freeMisses(this.task())
            ? 'twoStarsBuild'
            : 'twoStars';
    return {
      clean: `${clean.filter(Boolean).length}/${tasks.length}`,
      title: (stars < 3 ? 'allDone' : 'perfectRound') as NutsMessageKey,
      help,
    };
  });
  /** The nut of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return nutStages.map(({ stage }, n) => {
      const mine = found.includes(`nuts-${stage}`);
      const values = { n: n + 1, name: this.storeName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  /** The nut of the store that is telling something. */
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
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    clearTimeout(this.idleTimer);
    this.clock.start(this.timed() ? clockSeconds(this.pace(), this.stage().seconds) : 0);
    this.armIdle();
    this.focus(
      this.building() ? '.place[tabindex="0"]' : this.lining() ? '.key[data-nut]' : '.spot',
    );
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a move, the lantern hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The wind waits while the film is open. */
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

  private showBanner(key: NutsMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    this.bannerTimer = setTimeout(() => {
      this.banner.set(key);
      this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
    });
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

  private taskOf(task: NutTask) {
    return {
      number: ++machines,
      play: startPlay(task),
      after: null,
      phase: 'play',
      run: null,
      mood: 'play',
      hand: handOf(task.tray, null),
      said: null,
      help: null,
      asks: 0,
      gusts: 0,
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
      stored: 0,
      score: 0,
      complete: false,
    };
  }
}
