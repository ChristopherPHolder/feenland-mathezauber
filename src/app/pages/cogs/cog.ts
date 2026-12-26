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
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { Bits } from '../../shared/bits/bits-art';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { hamsterBits } from './cog-animals';
import { CogDemo } from './cog-demo';
import { type CogFrame, frameOf, GLAD, LEAVES, PARTY, watchSeconds } from './cog-frame';
import {
  aboutSpeed,
  canRun,
  CLEAN_POINTS,
  CLOCK_POINTS,
  COG_PACES,
  type CogPace,
  type CogPlay,
  helpFor,
  holdCog,
  isClean,
  parseCogPace,
  say,
  sendHamster,
  starsFor,
  startPlay,
  sendTo,
  takeOut,
  tellers,
  tapPeg,
  TOY_POINTS,
  toySeconds,
  twistBelt,
  whyNot,
} from './cog-game';
import { type Ask, type Board, leftOf, type Size, SIZES, type Trouble } from './cog-gears';
import { IDLE_GUIDE } from './cog-guide';
import { cogLayout, type Target, targetAt, targetsOf } from './cog-layout';
import { TOTAL_STAGES } from './cog-levels';
import { COGS } from './cog-look';
import { type CogMessageKey, cogText } from './cog-messages';
import { COG_MUSIC } from './cog-music';
import { CogScene } from './cog-scene';
import { CogScores } from './cog-scores';
import { CogSounds } from './cog-sounds';
import { boardsOf, cogStage, cogStages } from './cog-stages';
import { thingBits } from './cog-things';
import { cogOutline, cornersToPath } from './cog-turn';
import type { CogState } from './cog-world';

interface Round {
  /** A number of its own for every fresh toy. */
  readonly number: number;
  readonly toys: readonly Board[];
  readonly at: number;
  readonly play: CogPlay;
  /** The child thinks; the machine plays; it goes, and the next one comes; everybody celebrates. */
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  /** What was said last. */
  readonly said: string | null;
  /** Somebody asked for help in this toy. */
  readonly helped: boolean;
  /** The candles are out: no bonus for this machine any more. */
  readonly late: boolean;
  /** For every toy so far: right at once, and without help? */
  readonly clean: readonly boolean[];
  /** So many played before the candles went out. */
  readonly early: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.cog-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the candles go out (at most a third). */
const HURRY_SECONDS = 8;
/** So long after the right answer a tap does not skip what there is to see yet. */
const SEEN = 700;

let numbers = 0;
/** A big cog in the tray is bigger, and a small one still big enough to see. */
const TRAY_BOX = [0, 1.9, 2.7, 3.35].map((half) => `${-half} ${-half} ${half * 2} ${half * 2}`);
const COG_SHAPES = SIZES.map((size) => ({
  size,
  d: cornersToPath(cogOutline(size)),
  box: TRAY_BOX[size]!,
  ...COGS[size],
}));

const ASKS = {
  way: 'askPickWay',
  fast: 'askPickFast',
  slow: 'askPickSlow',
  same: 'askPickSame',
  still: 'askPickStill',
  moves: 'askPickMoves',
} as const satisfies Record<Ask, CogMessageKey>;
/** What is wrong with the machine. Too slow or too fast says what the dancer wants. */
const WHYS = {
  stuck: 'whyStuck',
  still: 'whyStill',
  way: 'whyWay',
  more: 'whyMore',
  less: 'whyLess',
} as const satisfies Record<Exclude<Trouble, 'pace'>, CogMessageKey>;

@Component({
  selector: 'app-cog',
  imports: [
    Bits,
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    CogDemo,
    CogScene,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [CogSounds, GameMusic],
  templateUrl: './cog.html',
  styleUrls: ['./cog.css', './cog-play.css', './cog-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class MusicBox {
  /** Machines one after the other by candlelight make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(CogSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(CogScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => cogStage(this.params()?.get('id')) ?? cogStages[0]!);
  /** The number in the level's id. Its words and its thing go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => cogStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `cog-${this.number()}`);
  protected readonly levelLinks = cogStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `cog-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseCogPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.burntDown());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<CogMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly locked = computed(() => this.round().phase !== 'play' || this.play().solved);
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
  );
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

  /** The machines of the round. */
  protected readonly beads = computed(() => {
    const { toys, clean } = this.round();
    return toys.map((_, n) => ({ done: n < clean.length, now: n === clean.length }));
  });
  protected readonly beadNow = computed(() =>
    Math.min(this.round().clean.length + 1, this.beads().length),
  );

  // ---- The machine and what lies over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the machine has its place. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed((): CogFrame => {
    const { number, play, phase, late } = this.round();
    return frameOf(play, { number, mood: phase, late });
  });
  protected readonly layout = computed(() =>
    cogLayout(this.size().width, this.size().height, this.play().board, { timed: this.tracked() }),
  );
  /** How far the candles have burned down. When the machine runs, there are new ones at once. */
  protected readonly evening = computed(() => {
    const { late, phase } = this.round();
    if (!this.timed() || !this.clock.total() || phase === 'party') return 0;
    return late ? 1 : phase === 'play' ? 1 - this.timeShare() : 0;
  });
  protected readonly view = computed<CogState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
    evening: this.evening(),
  }));
  protected readonly loadWorld = earlyWorld<CogState>(() =>
    import('./cog-world').then((m) => m.CogWorld),
  );

  /** The cogs that are still to be put up. */
  protected readonly beadPath = COG_SHAPES[0]!.d;
  protected readonly hamster = hamsterBits('a');
  protected readonly tray = computed(() => {
    const { board, put, hold } = this.play();
    if (board.kind !== 'set' || this.locked()) return [];
    return COG_SHAPES.filter(({ size }) => board.tray.includes(size)).map((shape) => {
      const left = leftOf(board, put, shape.size);
      const name = this.t(`size${shape.size}` as CogMessageKey);
      return { ...shape, left, on: hold === shape.size && left > 0, label: this.t('trayCog', { name, n: left }) }; // prettier-ignore
    });
  });
  /** What somebody can say about the rounds. */
  protected readonly choices = computed(() => {
    const { board, wrong } = this.play();
    if (board.kind !== 'count' || this.locked()) return [];
    return board.choices.map((n) => ({ n, no: wrong.includes(n) }));
  });
  protected readonly opens = computed(() => this.round().phase === 'play' && canRun(this.play()));
  /** Something runs and somebody is not happy with it. */
  protected readonly missed = computed(() => {
    const { runs, misses, solved, board, wrong } = this.play();
    const { said, helped } = this.round();
    return !solved && ((runs && !board.live && misses > 0) || (wrong.length > 0 && !!said && !helped)); // prettier-ignore
  });
  /** What stands on the desk. */
  protected readonly note = computed((): string => {
    const { phase, said, play, late } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'glad') return this.t(late ? 'lateNote' : 'right');
    if (play.solved) return this.t('look');
    if (said) return said;
    const { kind, ask, live, dancers, rounds } = play.board;
    if (play.runs && !live) return this.whyNot(play);
    if (this.opens()) return this.t('tryIt');
    const name = this.t(`who${dancers[0]!.who}` as CogMessageKey);
    if (kind === 'pick') return this.t(ASKS[ask!]);
    if (kind === 'seat') return this.t('askSeat');
    if (kind === 'twist') return this.t('askTwist');
    if (kind === 'count') return this.t('askCount', { n: rounds, name });
    if (kind === 'take') return this.t(dancers.some(({ way }) => way) ? 'askTakeWay' : 'askTake');
    if (live) return this.t('askLive');
    if (dancers.length > 1) return this.t('askSetTwo');
    const [{ way, pace, times }] = dancers as [Board['dancers'][number]];
    if (times) return this.t('askTimes', { n: rounds, name, m: times });
    if (pace) return this.t(pace === 'hare' ? 'askFast' : 'askSlow', { name });
    return this.t(way ? 'askSetWay' : 'askSet', { name });
  });
  /** What keeps the box from playing, although the hamster runs. */
  private whyNot(play: CogPlay): string {
    const why = whyNot(play);
    if (!why) return this.t('look');
    const { trouble, who } = why;
    const name = this.t(`who${who}` as CogMessageKey);
    if (trouble === 'pace') {
      const { pace } = play.board.dancers.find((dancer) => dancer.who === who)!;
      return this.t(pace === 'hare' ? 'whyFast' : 'whySlow', { name });
    }
    return this.t(WHYS[trouble], { name });
  }

  // ---- For whoever plays with the keys ------------------------------------------------------------

  /**
   * With the keys everything goes from thing to thing, and Enter chooses. Fingers and mice never
   * meet these buttons: they mean the picture under them.
   */
  protected readonly spots = computed(() => {
    if (this.locked()) return [];
    const at = this.layout();
    const { board, put, out } = this.play();
    return targetsOf(board, this.play()).map((target) => {
      const { kind, n } = target;
      const place = at.place(target);
      const label =
        kind === 'dancer'
          ? this.t(`who${board.dancers[n]!.who}` as CogMessageKey)
          : kind === 'peg'
            ? this.t(put[n] ? 'pegFull' : 'pegEmpty', { n: n + 1 })
            : kind === 'belt'
              ? this.t('twistBelt', { n: n + 1 })
              : this.t(board.kind === 'seat' ? 'goCog' : out === n ? 'backCog' : 'takeCog', { n: board.kind === 'seat' ? n + 1 : n }); // prettier-ignore
      return { key: `${kind} ${n}`, label, x: place.x, y: place.y, go: () => this.touch(target) };
    });
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as CogMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardToys', { n: clean.length }) };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything at the end.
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
  /** When the last answer turned out to be right. */
  private solvedAt = 0;

  constructor() {
    this.music.follow(this.clock, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('discover');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(COG_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock stands still while there is something to see.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The buttons follow the scene's size, like the camera does.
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

  protected t(key: CogMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return cogText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `cog${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as CogMessageKey;
  }
  protected name(thing: number) {
    return this.t(`thing${thing}` as CogMessageKey);
  }
  protected tells(thing: number) {
    return this.t(`tells${thing}` as CogMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const first = this.round().toys[0]!;
    return COG_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: toySeconds(id, first) }),
    }));
  });

  protected selectPace(pace: CogPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      this.patch({ late: false });
    }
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
    this.music.play(COG_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- What a tap brings ------------------------------------------------------------------------

  /** A finger or a mouse on the machine. */
  protected tap(event: PointerEvent) {
    if (event.button > 0) return;
    // Whoever has seen enough goes on with a tap.
    if (this.round().phase === 'glad') return this.skip();
    if (this.locked()) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const target = targetAt(this.layout(), targetsOf(this.play().board, this.play()), event.clientX - box.left, event.clientY - box.top); // prettier-ignore
    if (target) this.touch(target);
    else this.sounds.play('nothing');
  }
  protected touch({ kind, n }: Target) {
    if (this.locked()) return;
    this.armIdle();
    if (kind === 'dancer') return this.tell(n);
    const before = this.play();
    const play =
      kind === 'belt'
        ? twistBelt(before, n)
        : kind === 'peg'
          ? tapPeg(before, n)
          : before.board.kind === 'seat'
            ? sendTo(before, n)
            : takeOut(before, n);
    if (play === before) {
      this.sounds.play('nothing');
      return this.patch({ said: this.t(before.hold ? 'noRoom' : 'noCog') });
    }
    const more = kind === 'peg' ? !!play.put[n] : play.out === null;
    this.sounds.play(more ? 'put' : 'take', play.put.filter(Boolean).length);
    this.patch({ play, said: null });
    if (play.solved) this.solved(play);
  }
  protected choose(size: Size) {
    if (this.locked()) return;
    this.armIdle();
    this.sounds.play('hold', size);
    this.patch({ play: holdCog(this.play(), size), said: null });
  }
  /** The hamster runs: now it shows whether it was thought out well. */
  protected letGo() {
    if (!this.opens()) return;
    const play = sendHamster(this.play());
    this.sounds.play('go');
    this.armIdle();
    this.patch({ play, said: null });
    if (play.solved) return this.solved(play);
    const why = whyNot(play);
    this.sounds.play(why?.trouble === 'stuck' ? 'stuck' : 'wrong', 0, 0.45);
  }
  /** It will be this one, or so often, the child says. */
  protected tell(answer: number) {
    if (this.locked()) return;
    this.armIdle();
    const before = this.play();
    const play = say(before, answer);
    if (play === before) return;
    if (play.solved) {
      this.sounds.play('go');
      this.patch({ play, said: null });
      return this.solved(play);
    }
    this.sounds.play('wrong');
    const { kind, ask } = play.board;
    this.patch({ play, said: this.t(kind === 'count' ? 'notSoOften' : ask === 'way' ? 'notThis' : ask === 'still' || ask === 'moves' ? 'notThisStill' : 'notThisSpeed') }); // prettier-ignore
  }

  /** It plays. Everybody wants to see it for a moment. */
  private solved(play: CogPlay) {
    const { late, score, early, clean, helped } = this.round();
    const right = isClean(play, helped);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    this.later(watchSeconds(play.board), () => {
      this.solvedAt = performance.now();
      this.sounds.play('right', clean.length);
      this.patch({
        phase: 'glad',
        said: null,
        clean: [...clean, right],
        early: early + (inTime ? 1 : 0),
        score: score + TOY_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? CLOCK_POINTS : 0) + extra, // prettier-ignore
      });
      if (inTime) {
        this.showBanner('goodBanner');
        this.sounds.play('bright', 0, 0.8);
      }
      this.later(GLAD, () => this.next());
    });
  }
  protected skip() {
    if (this.round().phase !== 'glad' || performance.now() - this.solvedAt < SEEN) return;
    clearTimeout(this.stepTimer);
    this.next();
  }
  private next() {
    const { at, toys } = this.round();
    const toy = toys[at + 1];
    if (!toy) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'leaves', said: null });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(toy) });
      this.search();
    });
  }

  // ---- Help and the candles --------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    const play = helpFor(this.play());
    this.patch({ play, helped: true, said: this.t(this.helpText(play)) });
  }
  private helpText(play: CogPlay): CogMessageKey {
    const { kind, ask, belts, dancers } = play.board;
    if (kind === 'count') return 'helpCount';
    if (dancers.some(({ times }) => times)) return 'helpTeeth';
    if (aboutSpeed(play.board)) return kind === 'set' ? 'capSmall' : 'helpTeeth';
    if (kind === 'take') return 'helpStuck';
    if (tellers(play).length) return 'helpWay';
    if (ask === 'still' || ask === 'moves') return 'capGap';
    // Everybody stands on a cog of their own: the rule has to do.
    return !belts.length ? 'capOther' : belts[0]!.crossed ? 'capCross' : 'capBelt';
  }
  /** The time is up: the candles go out, and there is no bonus. The box plays in the dark as well. */
  private burntDown() {
    this.chain.add(false);
    this.sounds.play('dark');
    this.showBanner('lateBanner');
    this.patch({ late: true });
  }

  /** The end: everybody dances; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', said: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.go');
    this.later(PARTY, () => this.finish());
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
    // The winner's fanfare by stars, then the new best and the new thing.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('found', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys ----------------------------------------------------------------------------------------

  /** Enter goes on when there is only something to look at. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const { phase, complete } = this.round();
    const target = event.target instanceof Element ? event.target : null;
    if (complete || event.key !== 'Enter' || event.repeat || target?.closest('button, a')) return;
    if (phase === 'party') this.finish();
    else if (phase === 'glad') this.skip();
    else this.letGo();
  }

  /** After a while without a move there is help. */
  protected readonly calls = computed((): 'ask' | null =>
    this.started() && !this.coachOpen() && !this.locked() && this.idle() ? 'ask' : null,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: CogMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: CogMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The thing of every level. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return cogStages.map(({ stage }, n) => {
      const mine = found.includes(`cog-${stage}`);
      return {
        stage,
        mine,
        bits: thingBits(stage),
        label: this.t(mine ? 'albumMine' : 'albumFree', { n: n + 1, name: this.name(stage) }),
      };
    });
  });
  protected readonly wonThing = computed(() => thingBits(this.number()));
  /** The thing that has just been tapped. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('thing', stage);
    this.openCard.set(stage);
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.clock.start(this.timed() ? toySeconds(this.pace(), this.play().board) : 0);
    this.armIdle();
    // The thing that was chosen with the keys may have gone with its machine.
    requestAnimationFrame(() => {
      const { activeElement, body } = this.host.nativeElement.ownerDocument;
      if (this.started() && (!activeElement || activeElement === body)) this.focus('.glass');
    });
  }
  private rest() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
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

  /** After a quiet spell without a move, the help button hops. */
  private armIdle() {
    this.rest();
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The clock stands still while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.rest();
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

  private showBanner(key: CogMessageKey) {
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

  private opened(toy: Board) {
    return {
      number: ++numbers,
      play: startPlay(toy),
      phase: 'play',
      said: null,
      helped: false,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const toys = boardsOf(this.stage(), Math.random);
    return {
      ...this.opened(toys[0]!),
      toys,
      at: 0,
      clean: [],
      early: 0,
      score: 0,
      complete: false,
    };
  }
}
