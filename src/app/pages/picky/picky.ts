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
import { PickyAnimal, PickyFace, PickySign } from './picky-art';
import { PickyDemo } from './picky-demo';
import {
  CLEARS,
  FLY,
  GUESSED,
  LOOKS_AT,
  type Meal,
  needsOfTask,
  PARTY,
  type PickyFrame,
  SERVES,
} from './picky-frame';
import {
  bitesLeft,
  canName,
  CLEAN_POINTS,
  clear,
  CLOCK_POINTS,
  clockSeconds,
  everybody,
  feed,
  freeMisses,
  type Help,
  helpFor,
  isCrossed,
  isFed,
  isSolved,
  mixUp,
  name,
  parsePickyPace,
  PICKY_PACES,
  type PickyPace,
  type PickyPlay,
  possible,
  type Proof,
  SOLVED_POINTS,
  starsFor,
  startPlay,
} from './picky-game';
import { GUIDE_KEY, GUIDED_MONSTERS, IDLE_GUIDE } from './picky-guide';
import { pickyLayout, project } from './picky-layout';
import { TOTAL_STAGES } from './picky-cards';
import { LOOKS } from './picky-looks';
import { pickyText, type PickyMessageKey } from './picky-messages';
import { PICKY_MUSIC } from './picky-music';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import { getsKey, PickyPlate, platesFor } from './picky-plate';
import { PickyScene } from './picky-scene';
import { PickyScores } from './picky-scores';
import { PickySounds } from './picky-sounds';
import { type Eaters, openRound, pickyStage, pickyStages, type PickyTask } from './picky-stages';
import { type Rule, ruleKey } from './picky-things';
import { joinOf, ruleWords, signsOf } from './picky-words';
import type { PickyState } from './picky-world';

interface Said {
  readonly key: PickyMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}
interface Round {
  /** A number of its own for every fresh table. */
  readonly number: number;
  readonly tasks: readonly PickyTask[];
  readonly at: number;
  readonly play: PickyPlay;
  /** Who is at the table, as numbers in `LOOKS`; the next ones come in the same order. */
  readonly seats: readonly number[];
  /**
   * The child chooses; somebody tastes; what nobody wanted goes away; something was wrong, and can be
   * looked at; somebody has been guessed; everything is done.
   */
  readonly phase: 'play' | 'eat' | 'clear' | 'look' | 'guessed' | 'party';
  readonly meal: Meal | null;
  /** So many of what was served can be seen on the plates in the desk. */
  readonly seen: number;
  /** two: the place of what is given next. */
  readonly chosen: number | null;
  /** What was said last, until the next move. */
  readonly said: Said | null;
  /** What shows that the last answer was wrong. */
  readonly proof: Proof | null;
  readonly help: Help | null;
  readonly asks: number;
  /** An answer was right although it could still have been another one. */
  readonly lucky: boolean;
  /** The bell was faster: the bonus is gone. */
  readonly late: boolean;
  readonly bells: number;
  /** For every table: worked out? */
  readonly clean: readonly boolean[];
  /** Bites in the whole round. */
  readonly fed: number;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.picky-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the bell (at most the last third). */
const HURRY_SECONDS = 6;
/** The little cook may be asked once; after that the star for doing it alone is gone. */
const FREE_ASKS = 1;
/** On the wrong plate: shorter than after a wrong answer, there is less to look at. */
const WRONG_PLATE = 2.6;

let tables = 0;
let meals = 0;

/** What belongs to one table, and starts fresh with the next. */
const TABLE = {
  phase: 'play',
  meal: null,
  said: null,
  proof: null,
  help: null,
  asks: 0,
  lucky: false,
  late: false,
  bells: 0,
} as const satisfies Partial<Round>;

@Component({
  selector: 'app-picky',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PickyAnimal,
    PickyDemo,
    PickyFace,
    PickyPlate,
    PickyScene,
    PickySign,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [PickySounds, GameMusic],
  templateUrl: './picky.html',
  styleUrls: ['./picky.css', './picky-play.css', './picky-answers.css', './picky-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class PickyMonsters {
  /** Tables done before the bell, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(PickySounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PickyScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => pickyStage(this.params()?.get('id')) ?? pickyStages[0]!,
  );
  /** The number of the level: its id, its name and its animal go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Its place in the row of levels, from 1. */
  protected readonly position = computed(() => pickyStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `picky-${this.number()}`);
  protected readonly levelLinks = pickyStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `picky-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parsePickyPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.rumble());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<PickyMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first monsters on a device arrows show what can be tried. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_MONSTERS);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly names = computed(() => this.task().names);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed((): 1 | 2 | 3 => starsFor(this.round().clean));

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

  /** The tables of the round. */
  protected readonly beads = computed(() => {
    const { tasks, clean } = this.round();
    return tasks.map((_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      now: n === clean.length,
    }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the table gets its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  /** The answers lie on the table: with only a few bites always, or else after the meal. */
  protected readonly answering = computed(() => {
    const { play, phase } = this.round();
    // Here there is nothing to say: the one right thing is the answer.
    if (play.task.kind === 'last') return false;
    if (phase === 'party' || phase === 'eat' || phase === 'clear')
      return play.task.kind === 'bites' && phase !== 'party';
    return play.task.kind === 'bites' || isFed(play);
  });
  /** The place under a mouse. */
  private readonly hover = signal<number | null>(null);

  /** How near the bell is. While somebody eats or a slip is looked at, they stay as hungry. */
  private readonly hunger = computed(() => {
    const { phase, late } = this.round();
    const waits = phase !== 'guessed' && phase !== 'party' && !late;
    return this.timed() && waits && this.clock.total() > 0 ? 1 - this.timeShare() : null;
  });
  protected readonly frame = computed<PickyFrame>(() => {
    const { number, play, phase, meal, chosen, help, bells, seats } = this.round();
    const { task, table } = play;
    // With more than one it is to be seen whose turn it is, as soon as there are answers.
    const turn = phase === 'guessed' ? play.named - 1 : null;
    const answers =
      task.kind === 'bites' ? task.rules.length > 1 : task.kind === 'two' && isFed(play);
    const asked = turn ?? (answers && !isSolved(play) ? play.named : null);
    const party = phase === 'party';
    return {
      game: number,
      // Whoever was here comes to the feast: as many as there is room for.
      guests: party ? [...new Set(seats)].slice(0, 3) : this.guests(),
      table,
      cards: task.kind === 'bites' ? task.cards[0]!.length : 0,
      words: task.words,
      meal,
      chosen: phase === 'play' && task.kind === 'two' && !isFed(play) ? chosen : null,
      cursor: phase === 'play' && !isFed(play) ? this.hover() : null,
      help,
      asked,
      bells,
      near: this.hunger(),
      mood: party ? 'party' : phase === 'guessed' ? 'glad' : phase === 'look' ? 'sad' : 'play',
    };
  });
  /** Who is at this table. */
  protected readonly guests = computed(() => {
    const { seats, at, tasks } = this.round();
    const before = tasks.slice(0, at).reduce((sum, { rules }) => sum + rules.length, 0);
    return this.task().rules.map((_, n) => seats[(before + n) % seats.length]!);
  });
  protected readonly layout = computed(() =>
    pickyLayout(this.size().width, this.size().height, needsOfTask(this.task(), this.tracked())),
  );
  protected readonly view = computed<PickyState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
  }));
  protected readonly loadWorld = earlyWorld<PickyState>(() =>
    import('./picky-world').then((m) => m.PickyWorld),
  );

  /** A button on everything that is on the table. */
  protected readonly things = computed(() => {
    const { play, chosen } = this.round();
    const at = this.layout();
    return play.table.map((id, n) => ({
      n,
      id,
      chosen: play.task.kind === 'two' && chosen === n,
      label: id ? this.names()[id] : '',
      ...project(at, at.places[n]!),
    }));
  });
  /** What it could be. */
  protected readonly answers = computed(() => {
    const { play } = this.round();
    const { cards } = this.layout();
    // While somebody is glad about its answer, its answers are still there.
    const guessed = this.round().phase === 'guessed';
    const monster = Math.min(play.named - (guessed ? 1 : 0), play.task.rules.length - 1);
    const right = ruleKey(play.task.rules[monster]!);
    return play.task.cards[monster]!.map((rule, n) => {
      const words = ruleWords(this.i.locale(), rule);
      const out = guessed ? ruleKey(rule) !== right : isCrossed(play, rule);
      return {
        n,
        rule,
        signs: signsOf(rule),
        join: joinOf(rule),
        words,
        out,
        right: guessed && !out,
        label: out && !guessed ? this.t('crossed', { rule: words }) : words,
        ...cards[n]!,
      };
    });
  });
  /** The plates in the desk with everything that was tried. */
  protected readonly plates = computed(() => {
    const { play, seen, proof, help, phase } = this.round();
    const served = play.served.slice(0, seen);
    const lit = proof ? [proof.id] : phase === 'play' ? (help?.look ?? []) : [];
    return platesFor(play.task).map(({ kind, who, guest, words }) => {
      const name = guest === undefined ? this.t(words!) : this.nameOf(guest);
      const things = served
        .filter((one) => one.who === who)
        .map(({ id }) => ({ id, name: this.names()[id] }));
      const what = things.map((thing) => thing.name).join(', ') || this.t('empty');
      return { kind, who, name, things, lit, label: this.t('plateHas', { who: name, what }) };
    });
  });
  protected readonly giving = computed(() => {
    const { play } = this.round();
    return play.task.kind === 'two' && !isFed(play);
  });

  /** Nothing has been tried yet: arrows over everything that can be. */
  protected readonly opens = computed(() => {
    const { play, at, phase } = this.round();
    const first = at === 0 && this.learning() && play.served.length === play.task.shown.length;
    return first && phase === 'play';
  });

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as PickyMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardTasks', { n: tasks.length }) };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything at the feast.
   * Null once the round is done: the fanfare's turn.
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
  /** What came while the film was open: it waits until that is closed. */
  private afterCoach: (() => void) | null = null;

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
        if (level === 0) this.music.play(PICKY_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock waits while they eat.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('meal') : this.clock.release('meal')));
    });
    // The buttons over the table follow the scene's size, like the camera does.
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

  protected t(key: PickyMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return pickyText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `picky${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PickyMessageKey;
  }
  protected bookName(stage: number) {
    return this.t(`book${stage}` as PickyMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as PickyMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    PICKY_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: clockSeconds(id, this.stage().seconds) }),
    })),
  );

  protected selectPace(pace: PickyPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.clock.clear();
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.afterCoach = null;
    this.clock.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newOne.set(false);
    this.started.set(true);
    this.music.play(PICKY_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.thing');
  }

  // ---- At the table ------------------------------------------------------------------------------------

  /** A tap on a thing: somebody tastes it, or (with two) it is the one that is given next. */
  protected tap(place: number) {
    const { phase, play } = this.round();
    // Seen enough of what was wrong.
    if (phase === 'look') return this.goOn();
    if (phase !== 'play' || !play.table[place] || isFed(play)) return;
    this.armIdle();
    if (play.task.kind === 'two') {
      this.sounds.play('take');
      return this.patch({ chosen: place, said: null });
    }
    this.serve(place, everybody(play));
  }
  /** Onto this plate with it. */
  protected give(to: Eaters) {
    const { phase, chosen } = this.round();
    if (phase === 'look') return this.goOn();
    if (phase !== 'play' || chosen === null || !this.giving()) return;
    this.serve(chosen, to);
  }
  /** The thing under a mouse: a finger only taps. */
  protected over(place: number | null, event?: PointerEvent) {
    if (!event || event.pointerType === 'mouse') this.hover.set(place);
  }

  private serve(place: number, to: Eaters) {
    const round = this.round();
    const { play } = round;
    const id = play.table[place]!;
    const fed = feed(play, place, to);
    if (!fed) return;
    this.rest();
    const { who } = fed.served;
    const { kind, rules } = play.task;
    // Whatever was wrong can be looked at for a moment.
    const wrong = kind !== 'taste' && !fed.right;
    this.sounds.play('fly');
    this.patch({
      phase: 'eat',
      play: fed.play,
      meal: { n: ++meals, id, place, to, who },
      help: null,
      said: null,
      chosen: null,
      fed: round.fed + 1,
    });
    // First it is on its way; then everybody sees how it was.
    this.later(FLY, () => {
      const good = kind === 'two' ? fed.right : !!who;
      this.sounds.play(good ? 'yum' : 'bah', this.round().seen);
      this.patch({
        seen: fed.play.served.length,
        said: {
          key: rules.length < 2 ? (who ? 'yum' : 'bah') : getsKey(who, rules.length),
          // The one who ate it, when it was only one.
          values: { thing: this.names()[id], name: this.nameOf(who === 4 ? 2 : who === 2 ? 1 : 0) },
        },
        ...(wrong ? { phase: 'look' } : {}),
      });
      this.later(wrong ? WRONG_PLATE : SERVES - FLY, () =>
        isSolved(fed.play) ? this.found() : this.goOn(),
      );
    });
  }
  /** The one right thing is eaten: now it is said what it was about. */
  private found() {
    const { play, lucky } = this.round();
    this.sounds.play('right');
    this.patch({
      phase: 'guessed',
      meal: null,
      said: { key: 'right', values: { rule: ruleWords(this.i.locale(), play.task.rules[0]!) } },
    });
    this.solved(lucky);
    this.later(GUESSED + 0.8, () => this.nextTask());
  }
  private nameOf(monster: number): string {
    return LOOKS[this.guests()[monster] ?? this.guests()[0]!]!.name;
  }

  /** The child is next, or the table is cleared for the answers. */
  private goOn() {
    clearTimeout(this.stepTimer);
    const { play, said, phase } = this.round();
    const { task } = play;
    if (
      isFed(play) &&
      (task.kind === 'taste' || task.kind === 'two') &&
      play.table.some((id) => id !== null)
    ) {
      // Nobody wanted the rest.
      const done = clear(play);
      this.sounds.play('clear');
      this.patch({ phase: 'clear', play: done, seen: done.served.length, meal: null });
      return this.later(CLEARS, () => this.goOn());
    }
    // With two the next thing is ready at once.
    const next = play.table.findIndex((id) => id !== null);
    this.patch({
      phase: 'play',
      proof: null,
      meal: null,
      chosen: task.kind === 'two' && next >= 0 ? next : null,
      // How it was can be read until the next bite, except where something new is asked.
      said: isFed(play) || task.kind === 'two' || phase === 'look' ? null : said,
    });
    this.armIdle();
    this.focus(this.answering() && isFed(play) ? '.answer' : '.thing');
  }

  // ---- What does it like? ------------------------------------------------------------------------------

  protected answer(rule: Rule) {
    const round = this.round();
    if (round.phase === 'look') return this.goOn();
    if (round.phase !== 'play' || !canName(round.play) || isCrossed(round.play, rule)) return;
    this.rest();
    const sure = possible(round.play).length === 1;
    const monster = round.play.named;
    const { play, right, proof } = name(round.play, rule);
    const words = ruleWords(this.i.locale(), rule);
    if (!right) {
      this.sounds.play('miss');
      const fresh = proof?.fresh ? round.play.table.indexOf(proof.id) : -1;
      this.patch({
        play,
        proof,
        phase: 'look',
        help: null,
        seen: play.served.length,
        // Nobody has tried it yet: it is tried now.
        meal: proof?.fresh
          ? { n: ++meals, id: proof.id, place: fresh, to: everybody(play), who: proof.who }
          : null,
        said: proof && {
          key: proof.liked ? 'notLikes' : 'notWants',
          values: { thing: this.names()[proof.id], name: this.nameOf(monster), rule: words },
        },
      });
      return this.later(LOOKS_AT, () => this.goOn());
    }
    const lucky = round.lucky || !sure;
    this.sounds.play('right', monster);
    this.patch({
      play,
      lucky,
      phase: 'guessed',
      help: null,
      meal: null,
      said: { key: sure ? 'right' : 'luck', values: { rule: words } },
    });
    if (isSolved(play)) this.solved(lucky);
    this.later(sure ? GUESSED : GUESSED + 0.8, () => {
      if (isSolved(this.round().play)) return this.nextTask();
      this.goOn();
    });
  }
  /** Everybody at this table has been guessed: the star, points and the bonus. */
  private solved(lucky: boolean) {
    const round = this.round();
    const { misses, wrong, task } = round.play;
    const clean = !lucky && !wrong && misses <= freeMisses(task) && round.asks <= FREE_ASKS;
    const inTime = this.timed() && this.clock.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    if (this.guide.add() >= GUIDED_MONSTERS) this.learning.set(false);
    this.showBanner('goodBanner');
    this.patch({
      clean: [...round.clean, clean],
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        SOLVED_POINTS +
        (clean ? CLEAN_POINTS : 0) +
        (inTime ? CLOCK_POINTS : 0) +
        extra,
    });
  }

  // ---- The little cook and the bell ----------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    const { play, help, asks } = this.round();
    this.sounds.play('help');
    this.armIdle();
    const { help: next, play: after } = helpFor(play, !!help);
    // Seeing the same thing once more costs nothing.
    const same = !!help && JSON.stringify(help) === JSON.stringify(next);
    const key = {
      same: 'helpSame',
      bah: 'helpBah',
      not: 'helpNot',
      test: 'helpTest',
      out: 'helpOut',
      plates: 'helpPlates',
    } as const satisfies Record<Help['key'], PickyMessageKey>;
    this.patch({
      play: after,
      help: next,
      asks: asks + (same ? 0 : 1),
      said: {
        key: key[next.key],
        values: {
          name: this.nameOf(play.named),
          rule: next.rule ? ruleWords(this.i.locale(), next.rule) : '',
          thing: next.look[0] ? this.names()[next.look[0]] : '',
        },
      },
    });
  }
  /** The time is up: a tummy rumbles, the table shakes, and everything jumps to another place. */
  private rumble() {
    this.chain.add(false);
    this.sounds.play('rumble');
    this.showBanner('bellBanner');
    this.hover.set(null);
    const { play, bells, chosen } = this.round();
    const mixed = mixUp(play, Math.random);
    const held = chosen === null ? null : play.table[chosen];
    this.patch({
      late: true,
      bells: bells + 1,
      help: null,
      play: mixed,
      chosen: held ? mixed.table.indexOf(held) : chosen,
      said: { key: 'bell', values: { name: this.nameOf(play.named) } },
    });
  }

  // ---- From one to the next -------------------------------------------------------------------------------

  private nextTask() {
    const { at, tasks } = this.round();
    const next = tasks[at + 1];
    if (!next) return this.party();
    this.patch({ at: at + 1, ...this.taskOf(next) });
    this.search();
    this.focus('.thing');
  }
  /** The feast with a cake; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', said: null, help: null, meal: null, chosen: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY * 0.8, () => this.finish());
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newOne.set(result.first);
    // The winner's fanfare by stars, then the new best and the new animal.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Keys: a digit is a thing on the table, or an answer when only those are left. */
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
    const { key } = event;
    const { phase, play } = this.round();
    if (key === 'Enter' && phase === 'party' && !target?.closest('button, a')) return this.finish();
    const digit = /^[1-9]$/.test(key) ? Number(key) - 1 : null;
    if (digit === null) return;
    if (!isFed(play)) return this.tap(digit);
    const answer = this.answers()[digit];
    if (this.answering() && answer) this.answer(answer.rule);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** With two at the table: the face of the one that is asked about. */
  protected readonly askedLook = computed(() => {
    const { asked, guests, mood } = this.frame();
    return asked === null || guests.length < 2 || mood === 'party' ? null : guests[asked]!;
  });
  /** The word for a thing can begin a sentence, and then it begins with a capital letter. */
  protected readonly statusText = computed(() =>
    this.says().replace(/(?:^|[!?] )\p{Ll}/gu, (start) => start.toLocaleUpperCase(this.i.locale())),
  );
  private readonly says = computed(() => {
    const { phase, play, said, chosen } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) return this.t(said.key, said.values);
    const name = this.nameOf(play.named);
    if (play.task.kind === 'last') return this.t('askSingle', { name });
    if (play.task.kind === 'bites') {
      const n = bitesLeft(play);
      if (play.task.rules.length > 1 && n && !play.named)
        return this.t(n > 1 ? 'askShare' : 'askShareBite', { n });
      return this.t(n > 1 ? 'askBites' : n ? 'askBite' : 'askLast', { n, name });
    }
    if (isFed(play)) return this.t('askName', { name });
    if (play.task.kind === 'two') {
      const id = chosen === null ? null : play.table[chosen];
      return id ? this.t('askTwo', { thing: this.names()[id] }) : '';
    }
    return this.t(play.served.length > play.task.shown.length ? 'askMore' : 'askTaste', { name });
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.round().help,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: PickyMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: PickyMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The animal of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return pickyStages.map(({ stage }, position) => {
      const mine = found.includes(`picky-${stage}`);
      const values = { n: position + 1, name: this.bookName(stage) };
      return {
        stage,
        position: position + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  /** The animal of the book that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.hover.set(null);
    this.clock.start(this.timed() ? clockSeconds(this.pace(), this.stage().seconds) : 0);
    this.armIdle();
  }
  private rest() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.hover.set(null);
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(() => {
      if (this.coachOpen()) this.afterCoach = then;
      else then();
    }, seconds * 1000);
  }

  /** After a quiet spell without a move, the cook's hat hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The bell waits while the film is open. */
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
    if (!this.locked()) this.armIdle();
    this.focus('.help');
    const then = this.afterCoach;
    this.afterCoach = null;
    then?.();
  }

  private showBanner(key: PickyMessageKey) {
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

  private taskOf(task: PickyTask) {
    return {
      ...TABLE,
      number: ++tables,
      play: startPlay(task),
      seen: task.shown.length,
      chosen: task.kind === 'two' ? 0 : null,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage(), NAMES[this.i.locale()], Math.random);
    return {
      ...this.taskOf(tasks[0]!),
      tasks,
      at: 0,
      seats: shuffle(Math.random, [...LOOKS.keys()]),
      clean: [],
      fed: 0,
      quick: 0,
      score: 0,
      complete: false,
    };
  }
}
