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
import { BookButterfly, DanceCard, NobodyPicture, NoxPicture } from './ball-art';
import { BallDemo } from './ball-demo';
import {
  type BallFrame,
  CALLS,
  DANCES,
  DOZES,
  JUDGES,
  LOOKS,
  type NoxMood,
  PARTY,
  SHOW,
  THINKS,
} from './ball-frame';
import {
  BALL_PACES,
  type BallPace,
  type BallPlay,
  CLEAN_POINTS,
  CLOCK_POINTS,
  clockSeconds,
  countOf,
  dancers,
  freeMisses,
  goBack,
  type Help,
  helpFor,
  isDone,
  isUntouched,
  judge,
  leave,
  mixUp,
  noxLooks,
  parseBallPace,
  roomLeft,
  SOLVED_POINTS,
  starsFor,
  startPlay,
  touch,
  type Verdict,
  type Who,
} from './ball-game';
import { GUIDE_KEY, GUIDED_TRIOS, IDLE_GUIDE } from './ball-guide';
import { ballLayout, project } from './ball-layout';
import { TOTAL_STAGES } from './ball-cards';
import { ballText, type BallMessageKey } from './ball-messages';
import { BALL_MUSIC } from './ball-music';
import { BallScene } from './ball-scene';
import { BallScores } from './ball-scores';
import { BallSounds } from './ball-sounds';
import {
  type BallFilm,
  ballStage,
  ballStages,
  type BallTask,
  filmOf,
  openRound,
} from './ball-stages';
import { type Feature, type Places, thirdOf, valueOf, type Wing } from './ball-wings';
import type { BallState } from './ball-world';

interface Said {
  readonly key: BallMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}
interface Round {
  /** A number of its own for every fresh garden. */
  readonly number: number;
  readonly tasks: readonly BallTask[];
  readonly at: number;
  readonly play: BallPlay;
  /**
   * The child looks and calls; the third is on its way; three that do not fit stand there; three dance;
   * nobody fitted, and that was right; Nox has its turn; everything is done.
   */
  readonly phase: 'play' | 'judge' | 'miss' | 'dance' | 'show' | 'nox' | 'party';
  readonly nox: NoxMood;
  readonly verdict: Verdict | null;
  readonly dance: number | null;
  /** What was said last, until the next move. */
  readonly said: Said | null;
  /** For the trio that is looked for right now: the lantern, how often it was asked, and the misses. */
  readonly help: Help | null;
  readonly asks: number;
  readonly misses: number;
  /** The cloud was faster: the bonus is gone. */
  readonly late: boolean;
  readonly clouds: number;
  /** For every trio the child has found: at first sight? In `whether` also for a garden with nobody. */
  readonly clean: readonly boolean[];
  /** Three that did not fit, in the whole round. */
  readonly wrong: number;
  readonly dances: number;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.ball-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the cloud comes (at most the last third). */
const HURRY_SECONDS = 6;
/** The lantern may be asked once; after that the star for doing it alone is gone. */
const FREE_ASKS = 1;

let gardens = 0;
let balls = 0;

/** What belongs to one search, and starts fresh with the next. */
const SEARCH = {
  phase: 'play',
  nox: 'watches',
  verdict: null,
  dance: null,
  said: null,
  help: null,
  asks: 0,
  misses: 0,
  late: false,
} as const satisfies Partial<Round>;

@Component({
  selector: 'app-ball',
  imports: [
    BallDemo,
    BallScene,
    BookButterfly,
    CoachDialog,
    CollectionRow,
    DanceCard,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    NobodyPicture,
    NoxPicture,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [BallSounds, GameMusic],
  templateUrl: './ball.html',
  styleUrls: ['./ball.css', './ball-play.css', './ball-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class ButterflyBall {
  /** Trios found before the cloud, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(BallSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(BallScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => ballStage(this.params()?.get('id')) ?? ballStages[0]!);
  /** The number in the level's id, and its place in the row, which is what the child reads. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => ballStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `ball-${this.number()}`);
  protected readonly levelLinks = ballStages.map(({ stage }, n) => ({
    position: n + 1,
    stage,
    route: ['/adventure', `ball-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseBallPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.cloud());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<BallMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first trios on a device arrows show who can be called. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TRIOS);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly kind = computed(() => this.task().kind);
  /** How this garden is played; at a mixed ball every garden has a film of its own. */
  protected readonly film = computed(() => filmOf(this.task()));
  protected readonly rival = computed(() => this.kind() === 'rival');
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly mine = computed(() => countOf(this.round().play, 'me'));
  protected readonly theirs = computed(() => countOf(this.round().play, 'nox'));
  protected readonly stars = computed((): 1 | 2 | 3 => {
    if (!this.rival()) return starsFor(this.round().clean);
    const [mine, theirs] = [this.mine(), this.theirs()];
    return mine > theirs ? 3 : mine * 3 >= mine + theirs ? 2 : 1;
  });

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { clean, wrong } = this.round();
    const good = clean.filter(Boolean).length;
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      // Against Nox a trio counts as found, and three that did not fit as a mistake.
      ...(this.rival()
        ? roundCounts(clean.length, clean.length + wrong)
        : roundCounts(good, clean.length)),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** So many trios there are to find in the round, and who has found them. */
  protected readonly beads = computed(() => {
    const { tasks, clean, play } = this.round();
    if (this.rival())
      return Array.from({ length: play.task.want }, (_, n) => ({
        done: n < play.found.length,
        clean: play.found[n] === 'me',
        nox: play.found[n] === 'nox',
        now: n === play.found.length,
      }));
    const many = tasks.reduce((sum, { want }) => sum + Math.max(1, want), 0);
    return Array.from({ length: many }, (_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      nox: false,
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
  /** On a phone held sideways the time track runs in the bar on top, and the garden gets its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly layout = computed(() => {
    const { field, want } = this.task();
    return ballLayout(this.size().width, this.size().height, {
      places: field.length,
      want: want || 1,
      rival: this.rival(),
      timed: this.tracked(),
    });
  });

  /** The place under a mouse. */
  private readonly hover = signal<number | null>(null);

  /** How much of the moon the cloud covers. While three are judged it stays where it is. */
  private readonly near = computed(() => {
    const { phase, late } = this.round();
    const waits = phase === 'play' || phase === 'judge' || phase === 'miss';
    return this.timed() && waits && !late && this.clock.total() > 0 ? 1 - this.timeShare() : null;
  });
  protected readonly frame = computed<BallFrame>(() => {
    const { number, play, phase, nox, help, dance, clouds } = this.round();
    const { task, field, picked, found } = play;
    return {
      game: number,
      there: task.there,
      field,
      picked,
      dance,
      want: task.want || 1,
      found,
      nox: this.rival() ? nox : null,
      cursor: phase === 'play' ? this.hover() : null,
      help,
      clouds,
      near: this.near(),
      mood:
        phase === 'party'
          ? 'party'
          : phase === 'miss'
            ? 'sad'
            : phase === 'dance' || phase === 'show'
              ? 'glad'
              : 'play',
    };
  });
  protected readonly view = computed<BallState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
  }));
  protected readonly loadWorld = earlyWorld<BallState>(() =>
    import('./ball-world').then((m) => m.BallWorld),
  );

  /** A button on every flower, and on the floor for whoever dances there. */
  protected readonly flowers = computed(() => {
    const { play } = this.round();
    const at = this.layout();
    const first = play.task.there.length;
    return play.field.map((wing, n) => {
      const k = play.picked.indexOf(n);
      return {
        n,
        there: !!wing,
        up: k >= 0,
        label: this.t('flower', { n: n + 1, what: wing ? this.looksOf(wing) : this.t('empty') }),
        ...project(at, k < 0 ? at.places[n]! : at.floor[first + k]!),
      };
    });
  });
  /** Everything about a butterfly in words, as far as this level looks at it. */
  private looksOf(wing: Wing): string {
    return this.task()
      .features.map((feature) => this.valueName(feature, wing))
      .join(', ');
  }
  private valueName(feature: Feature, wing: Wing): string {
    return this.t(`${feature}.${valueOf(wing, feature)}`);
  }
  protected readonly onFloor = computed(() => dancers(this.round().play));
  /** What every feature does in the three on the floor; of three who have to change also before. */
  protected readonly matches = computed(() => {
    const { verdict, play } = this.round();
    const wrong = this.kind() === 'swap' && isUntouched(play) ? judge(play) : null;
    return (verdict ?? wrong)?.matches ?? null;
  });
  /** Who is on the dance floor, in words. */
  protected readonly words = computed(() =>
    this.onFloor().map((wing) => this.t('onFloor', { what: this.looksOf(wing) })),
  );

  /** Nothing has been called yet: arrows over everybody who can be. */
  protected readonly opens = computed(() => {
    const { play, at, phase, clean } = this.round();
    // In a big garden they would only hide what there is to see; of three who dance one has to go.
    const first =
      this.kind() === 'swap' || (this.learning() && play.field.length < 5 && !play.task.wish);
    return at === 0 && !clean.length && first && phase === 'play' && isUntouched(play);
  });

  protected readonly reward = computed(() => {
    const { phase, complete, dances } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = this.rival()
      ? stars === 3
        ? 'wonRound'
        : 'lostRound'
      : (`rewardStars${stars}` as BallMessageKey);
    return { stars, cheer: this.t(cheer), points: this.t('rewardTasks', { n: dances }) };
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
        if (level === 0) this.music.play(BALL_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own looking counts: the clock waits while they fly and dance.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('ball') : this.clock.release('ball')));
    });
    // The buttons over the garden follow the scene's size, like the camera does.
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

  protected t(key: BallMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return ballText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `ball${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as BallMessageKey;
  }
  protected bookName(stage: number) {
    return this.t(`book${stage}` as BallMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as BallMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    BALL_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: clockSeconds(id, this.stage().seconds) }),
    })),
  );

  protected selectPace(pace: BallPace) {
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
    this.music.play(BALL_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.flower');
  }

  // ---- Calling them to the floor -----------------------------------------------------------------------

  /** A tap on a butterfly: it flies to the dance floor, or back to its flower. */
  protected tap(place: number) {
    const { phase, play } = this.round();
    // Seen enough of what did not fit.
    if (phase === 'miss') return this.goOnAfterMiss();
    if (phase !== 'play') return;
    this.armIdle();
    const next = touch(play, place);
    const swap = play.task.kind === 'swap';
    if (next === play) {
      this.sounds.play('knock');
      // All three places are taken: somebody has to go first.
      if (swap) this.patch({ said: { key: 'askSwap' } });
      return;
    }
    const up = next.picked.length > play.picked.length;
    this.sounds.play(up ? 'fly' : 'back', next.picked.length - 1 + play.task.there.length);
    const left = roomLeft(next);
    if (swap) {
      const back = isUntouched(next);
      this.patch({ play: next, said: back || !left ? null : { key: 'oneMore' } });
      if (!left && !back) this.judgeSoon('me');
      return;
    }
    // A lit trio stays lit while it is called; the lantern for one feature has done its work.
    this.patch({
      play: next,
      said:
        left === 1 && play.task.kind !== 'third'
          ? { key: 'oneMore' }
          : left === 2
            ? { key: 'twoMore' }
            : null,
    });
    if (!left) this.judgeSoon('me');
  }
  /** The butterfly under a mouse: a finger only taps. */
  protected over(place: number | null, event?: PointerEvent) {
    if (!event || event.pointerType === 'mouse') this.hover.set(place);
  }

  /** The third has landed on the floor: do they fit? */
  private judgeSoon(who: Who) {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.hover.set(null);
    this.patch({ phase: 'judge', help: null, said: null });
    this.later(JUDGES, () => {
      const verdict = judge(this.round().play)!;
      if (verdict.good) this.dance(who, verdict);
      else this.miss(verdict);
    });
  }
  private miss(verdict: Verdict) {
    this.sounds.play('miss');
    const trio = dancers(this.round().play);
    this.patch({
      phase: 'miss',
      verdict,
      misses: this.round().misses + 1,
      wrong: this.round().wrong + 1,
      said: this.whyNot(verdict, trio),
    });
    this.later(LOOKS, () => this.goOnAfterMiss());
  }
  private whyNot({ why, odd }: Verdict, trio: readonly Wing[]): Said {
    if (why === 'left') return { key: 'missLeft' };
    if (why === 'wish') return { key: 'missWish', values: { what: this.wished() } };
    const names = trio.map((wing) => this.valueName(odd!, wing));
    // Two have the same, and one does not.
    const twice = names.find((name, n) => names.indexOf(name) !== n)!;
    return { key: 'missOdd', values: { a: twice, b: names.find((name) => name !== twice)! } };
  }
  /** What the moon would like to see, in words. */
  private readonly wished = computed(() => {
    const { features, wish } = this.task();
    return features
      .flatMap((feature) => {
        const how = wish?.[feature];
        return how ? [this.t(`${how}.${feature as Exclude<Feature, 'hat'>}`)] : [];
      })
      .join(' + ');
  });
  private goOnAfterMiss() {
    clearTimeout(this.stepTimer);
    this.sounds.play('back');
    this.patch({ play: goBack(this.round().play), verdict: null });
    if (this.rival()) return this.noxTurn();
    this.patch({ phase: 'play', said: null });
    this.armIdle();
    this.focus('.flower');
  }

  /** They fit: they dance, and then they fly off over the moon. */
  private dance(who: Who, verdict: Verdict) {
    const round = this.round();
    this.sounds.play(who === 'me' ? 'dance' : 'noxFinds', round.dances);
    if (who === 'me') this.found();
    this.patch({
      phase: 'dance',
      verdict,
      dance: ++balls,
      dances: round.dances + 1,
      said: {
        key: verdict.lights > 1 ? 'fitsGold' : who === 'me' ? 'fits' : 'noxFound',
      },
    });
    this.later(DANCES, () => {
      const play = leave(this.round().play, who, Math.random);
      this.patch({ play, verdict: null });
      if (isDone(play)) return this.nextTask();
      if (this.rival() && who === 'me') return this.noxTurn();
      this.patch(SEARCH);
      this.search();
      this.focus('.flower');
    });
  }
  /** The child has found a trio, or seen that there is none: stars, points and the bonus. */
  private found() {
    const round = this.round();
    const clean = round.asks <= FREE_ASKS && round.misses <= freeMisses(round.play.task);
    const inTime = this.timed() && this.clock.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    if (this.guide.add() >= GUIDED_TRIOS) this.learning.set(false);
    const two = judge(round.play)?.lights === 2;
    this.showBanner(two ? 'goldBanner' : round.play.task.want ? 'goodBanner' : 'nobodyBanner');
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
  /** "Nobody fits here." */
  protected nobody() {
    const { phase, play, misses, wrong } = this.round();
    if (phase === 'miss') return this.goOnAfterMiss();
    if (phase !== 'play') return;
    if (play.task.want) {
      this.sounds.play('miss');
      this.armIdle();
      return this.patch({
        play: { ...play, picked: [] },
        misses: misses + 1,
        wrong: wrong + 1,
        said: { key: 'missSome' },
      });
    }
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sounds.play('nobody');
    this.found();
    this.patch({
      phase: 'show',
      play: { ...play, picked: [] },
      help: null,
      said: { key: 'rightNobody' },
    });
    this.later(SHOW, () => this.nextTask());
  }

  // ---- Nox -------------------------------------------------------------------------------------------------

  /** The child has not seen a trio and lets Nox try. */
  protected pass() {
    if (this.round().phase === 'miss') return this.goOnAfterMiss();
    if (this.locked()) return;
    this.patch({ play: { ...this.round().play, picked: [] } });
    this.noxTurn();
  }
  private noxTurn(said: Said = { key: 'noxLooks' }) {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.hover.set(null);
    this.clock.stop();
    this.patch({ ...SEARCH, phase: 'nox', nox: 'looks', said });
    this.sounds.play('hoot', 0, 0.3);
    this.later(THINKS, () => {
      const trio = noxLooks(this.round().play, this.stage().sharp, Math.random);
      if (trio) return this.noxCalls(trio);
      this.sounds.play('yawn');
      this.patch({ nox: 'dozes', said: { key: 'noxMissed' } });
      this.later(DOZES, () => {
        this.patch({ ...SEARCH, said: null });
        this.search();
        this.focus('.flower');
      });
    });
  }
  private noxCalls(trio: Places, n = 0) {
    const place = trio[n];
    if (place === undefined) return this.judgeSoonForNox();
    const { play } = this.round();
    this.sounds.play('fly', n);
    this.patch({ nox: 'calls', play: { ...play, picked: [...play.picked, place] } });
    this.later(CALLS, () => this.noxCalls(trio, n + 1));
  }
  private judgeSoonForNox() {
    this.later(JUDGES - CALLS + 0.4, () => this.dance('nox', judge(this.round().play)!));
  }

  // ---- The lantern and the cloud ---------------------------------------------------------------------------

  /** First it lights up a little, and asked again a little more. */
  protected ask() {
    if (this.locked()) return;
    const { play, help, asks } = this.round();
    const { kind, features } = play.task;
    this.sounds.play('help');
    this.armIdle();
    if (kind === 'whether') {
      // Whether there is one is the question: it says what to look for, and never where.
      if (play.picked.length < 2) return this.patch({ said: { key: 'helpTry' } });
      const [a, b] = dancers(play) as [Wing, Wing];
      const third = thirdOf(a, b);
      const what = features.map((feature) => this.valueName(feature, third)).join(', ');
      return this.patch({ asks: asks + 1, said: { key: 'helpWant', values: { what } } });
    }
    const next = helpFor(play, !!help);
    // Seeing the same thing once more costs nothing.
    const same = !!help && JSON.stringify(help) === JSON.stringify(next);
    this.patch({
      help: next,
      asks: asks + (same ? 0 : 1),
      said: {
        key: next.feature
          ? `helpBy.${next.feature}`
          : kind === 'swap'
            ? 'helpSwap'
            : next.places.length > 1
              ? 'helpTwo'
              : 'helpOne',
      },
    });
  }
  /** The time is up: a cloud covers the moon, and everybody sits somewhere else when it has gone. */
  private cloud() {
    this.chain.add(false);
    this.sounds.play('cloud');
    this.showBanner('cloudBanner');
    this.hover.set(null);
    const { play, clouds } = this.round();
    this.patch({
      late: true,
      clouds: clouds + 1,
      help: null,
      play: mixUp(play, Math.random),
      said: { key: 'cloud' },
    });
    if (this.rival()) this.noxTurn({ key: 'cloudRival' });
  }

  // ---- From one to the next -------------------------------------------------------------------------------

  private nextTask() {
    const { at, tasks } = this.round();
    const next = tasks[at + 1];
    if (!next) return this.party();
    this.patch({ at: at + 1, ...this.taskOf(next) });
    this.search();
    this.focus('.flower');
  }
  /** Everybody dances under the lanterns; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', dance: null, said: null, help: null });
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
    // The winner's fanfare by stars, then the new best and the new butterfly.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Keys: a digit calls the butterfly on that flower, Escape sends the last one back. */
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
    if (key === 'Escape' && phase === 'play' && !isUntouched(play)) {
      const gone = play.task.wrong.find((n) => !play.picked.includes(n));
      return this.tap(gone ?? play.picked.at(-1)!);
    }
    const digit = /^[1-9]$/.test(key) ? Number(key) - 1 : null;
    if (digit !== null && play.field[digit]) this.tap(digit);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, said } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) {
      const text = this.t(said.key, said.values);
      return text.charAt(0).toLocaleUpperCase(this.i.locale()) + text.slice(1);
    }
    const { want } = play.task;
    const ask = {
      third: 'askThird',
      partner: 'askPartner',
      swap: 'askSwap',
      find: 'askFind',
      wish: 'askWish',
      whether: 'askWhether',
      clear: 'askClear',
      plan: 'askPlan',
      rival: 'askRival',
      gold: 'askGold',
    } as const satisfies Record<BallFilm, BallMessageKey>;
    return this.t(ask[this.film()], { n: want - play.found.length, what: this.wished() });
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.round().help,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const rival = this.rival();
    const title: BallMessageKey = rival
      ? stars === 3
        ? 'wonRound'
        : 'lostRound'
      : stars === 3
        ? 'perfectRound'
        : 'allDone';
    const help: BallMessageKey = rival
      ? stars === 3
        ? 'threeStarsRival'
        : 'lessStarsRival'
      : stars === 3
        ? 'threeStars'
        : stars === 2
          ? 'twoStars'
          : 'oneStar';
    return {
      clean: rival
        ? `${this.mine()} : ${this.theirs()}`
        : `${clean.filter(Boolean).length}/${clean.length}`,
      title,
      help,
    };
  });
  /** The butterfly of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return ballStages.map(({ stage }, n) => {
      const mine = found.includes(`ball-${stage}`);
      const values = { n: n + 1, name: this.bookName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  /** The butterfly of the book that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child looks for a trio: the clock runs from now on. */
  private search() {
    this.hover.set(null);
    this.clock.start(this.timed() ? clockSeconds(this.pace(), this.task().seconds) : 0);
    this.armIdle();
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

  /** After a quiet spell without a move, the lantern hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The cloud waits while the film is open. */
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

  private showBanner(key: BallMessageKey) {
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

  private taskOf(task: BallTask) {
    return {
      ...SEARCH,
      number: ++gardens,
      play: startPlay(task),
      clouds: 0,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage(), Math.random);
    return {
      ...this.taskOf(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      wrong: 0,
      dances: 0,
      quick: 0,
      score: 0,
      complete: false,
    };
  }
}
