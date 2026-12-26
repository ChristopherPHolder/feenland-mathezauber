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
import { shadowBits, thingBits } from './tub-album';
import { duckBits } from './tub-animals';
import type { Board } from './tub-boards';
import { TubDemo } from './tub-demo';
import {
  FALL,
  frameOf,
  GLAD,
  LEAVES,
  PARTY,
  pauseSeconds,
  targetsOf,
  TIPS,
  type TubFrame,
  watchSeconds,
} from './tub-frame';
import {
  choose,
  CLEAN_POINTS,
  CLOCK_POINTS,
  drop,
  helpFor,
  isClean,
  isFull,
  leans,
  levelOf,
  parseTubPace,
  ridersOf,
  ROUND_POINTS,
  roundSeconds,
  sit,
  starsFor,
  startPlay,
  takeOut,
  TUB_PACES,
  type TubPace,
  type TubPlay,
} from './tub-game';
import { IDLE_GUIDE } from './tub-guide';
import { BEFORE, BOAT, DECK, deckOf, GLASS, LINE, seatPlaces, type Target, targetAt, tubLayout } from './tub-layout'; // prettier-ignore
import { TOTAL_STAGES } from './tub-levels';
import { type TubMessageKey, tubText } from './tub-messages';
import { TUB_MUSIC } from './tub-music';
import { TubScene } from './tub-scene';
import { TubScores } from './tub-scores';
import { TubSounds } from './tub-sounds';
import { boardsOf, tubStage, tubStages } from './tub-stages';
import { markOf } from './tub-pictures';
import { CREW, floats, saltedOnly, STUFF, type StuffId, weightOf } from './tub-stuff';
import type { TubState } from './tub-world';

interface Round {
  /** A number of its own for every fresh bath. */
  readonly number: number;
  readonly toys: readonly Board[];
  readonly at: number;
  readonly play: TubPlay;
  /** The child thinks; it worked; it goes, and the next one comes; everybody celebrates. */
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  /** What was said last. */
  readonly said: string | null;
  /** Somebody asked for help in this round. */
  readonly helped: boolean;
  /** What was said is about something that went wrong. */
  readonly bad: boolean;
  /** There is something to see first: a raft tips over, or water runs over. */
  readonly busy: boolean;
  /** The shark is here: no bonus for this round any more. */
  readonly late: boolean;
  /** For every round so far: right at once, and without help? */
  readonly clean: readonly boolean[];
  /** So many were done before the shark came. */
  readonly early: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.tub-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the shark is here (at most a third). */
const HURRY_SECONDS = 8;
/** So long after the right answer a tap does not skip what there is to see yet. */
const SEEN = 700;

let numbers = 0;

@Component({
  selector: 'app-tub',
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
    TubDemo,
    TubScene,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [TubSounds, GameMusic],
  templateUrl: './tub.html',
  styleUrls: ['./tub.css', './tub-play.css', './tub-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class BathtubHarbour {
  /** Rounds one after the other before the shark comes make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(TubSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(TubScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => tubStage(this.params()?.get('id')) ?? tubStages[0]!);
  /** The number in the level's id. Its words and its picture go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => tubStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `tub-${this.number()}`);
  protected readonly levelLinks = tubStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `tub-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseTubPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.sharkComes());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<TubMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly locked = computed(
    () => this.round().phase !== 'play' || this.round().busy || this.play().solved,
  );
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

  /** The baths of the round. */
  protected readonly beads = computed(() => {
    const { toys, clean } = this.round();
    return toys.map((_, n) => ({ done: n < clean.length, now: n === clean.length }));
  });
  protected readonly beadNow = computed(() =>
    Math.min(this.round().clean.length + 1, this.beads().length),
  );

  // ---- The bath and what lies over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the bath has its place. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed((): TubFrame => {
    const { number, play, phase, late } = this.round();
    return frameOf(play, { number, mood: phase, late });
  });
  protected readonly layout = computed(() =>
    tubLayout(this.size().width, this.size().height, this.play().board, { timed: this.tracked() }),
  );
  protected readonly evening = computed(() =>
    this.timed() && this.clock.total() > 0 ? 1 - this.timeShare() : 0,
  );
  protected readonly view = computed<TubState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
    evening: this.evening(),
  }));
  protected readonly loadWorld = earlyWorld<TubState>(() =>
    import('./tub-world').then((m) => m.TubWorld),
  );

  protected readonly duckling = duckBits('glad');
  /** Something went wrong, and that is what is being said. */
  protected readonly missed = computed(() => this.round().bad && !!this.round().said);
  /** What stands on the desk. */
  protected readonly note = computed((): string => {
    const { phase, said, play, late } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'glad') return this.t(late ? 'lateNote' : 'right');
    if (said) return said;
    if (play.solved) return this.t('look');
    const { board, hold } = play;
    if (board.kind === 'hop') return this.t(board.wants === 'float' ? 'askHop' : 'askCrab');
    if (board.kind === 'rise') return this.t(board.take > 1 ? 'askRise' : 'askRise1', { n: board.take }); // prettier-ignore
    if (board.kind === 'load') return this.t('askLoad', { n: board.take });
    if (board.from) return this.t(hold === null ? 'askMove' : 'askWhere', { name: this.crewName(board.crew[hold ?? 0]!) }); // prettier-ignore
    if (board.take) return this.t(board.take > 1 ? 'askPick2' : 'askPick');
    if (board.crew.length > 1) return this.t('askAll');
    return this.t('askSit', { name: this.crewName(board.crew[hold ?? 0]!) });
  });
  private crewName(who: (typeof CREW)[number]) {
    return this.t(`crew${CREW.indexOf(who)}` as TubMessageKey);
  }
  private stuffName(id: StuffId) {
    return this.t(`stuff${id}` as TubMessageKey);
  }

  /** What help writes into the picture: what things are made of, the lines, or how far out a place is. */
  protected readonly tags = computed(() => {
    const { shown, board } = this.play();
    if (!shown || this.round().phase !== 'play') return [];
    const at = this.layout();
    const tag = (x: number, y: number, text: string, small = false) => ({ ...at.place({ x, y }), text, small }); // prettier-ignore
    if (board.kind === 'hop') {
      // Where they lie close together, every other word is a line lower.
      const close = at.rack.length > 1 && Math.abs(at.rack[1]!.x - at.rack[0]!.x) * at.unit < 76;
      return board.things.map((id, n) => {
        const { x, y } = at.rack[n]!;
        const word = tag(x, y - 0.14, this.t(`tag${STUFF[id].made}` as TubMessageKey));
        return close && n % 2 ? { ...word, y: word.y + 24 } : word;
      });
    }
    if (board.kind === 'rise')
      return Array.from({ length: board.goal }, (_, n) => tag(at.glass - GLASS / 2 - 0.34, BEFORE + (n + 1) * LINE, `${n + 1}`, true)); // prettier-ignore
    // The lines on the boat stand for kilos: a number at every one of them would not find room.
    if (board.kind === 'load') return this.boatTags(board.goal);
    return seatPlaces(board).map(({ x }) => tag(x, DECK - 0.62, `${Math.round(Math.abs(x) / 1.15)}×`, true)); // prettier-ignore
  });

  // ---- For whoever plays with the keys ------------------------------------------------------------

  protected readonly targets = computed(() =>
    this.locked() ? [] : targetsOf(this.play(), this.layout()),
  );
  /**
   * With the keys everything goes from thing to thing, and Enter chooses. Fingers and mice never
   * meet these buttons: they mean the picture under them.
   */
  protected readonly spots = computed(() => {
    const { board } = this.play();
    const at = this.layout();
    return this.targets().map((target) => {
      const { kind, n } = target;
      const place = at.place(target);
      const kilos = board.kind === 'load' ? { n: board.cargo[n]!.kilos } : null;
      const label =
        kind === 'seat'
          ? this.t(n < 0 ? 'seatLeft' : 'seatRight', { n: Math.abs(n) })
          : board.kind === 'raft'
            ? this.t('holdWho', { name: this.crewName(board.crew[n]!), n: weightOf(board.crew[n]!) }) // prettier-ignore
            : board.kind === 'hop'
              ? this.t('dropThing', { name: this.stuffName(board.things[n]!) })
              : kilos
                ? this.t(kind === 'inside' ? 'takeCargo' : 'loadCargo', kilos)
                : this.pieceLabel(kind === 'inside', n);
      return { key: `${kind} ${n}`, label, x: place.x, y: place.y, go: () => this.touch(target) };
    });
  });

  private pieceLabel(inside: boolean, n: number): string {
    const { board } = this.play();
    const { cubes, made } = (board as Extract<Board, { kind: 'rise' }>).pieces[n]!;
    if (made === 'wood') return this.t(inside ? 'takeWood' : 'dropWood', { n: cubes });
    return this.t(inside ? 'takePiece' : 'dropPiece', { n: cubes });
  }
  /** What the boat carries now, and what it may carry, beside its lines. */
  private boatTags(goal: number) {
    const at = this.layout();
    const deck = deckOf(levelOf(this.play()));
    const tag = (kilos: number) => ({ ...at.place({ x: -BOAT - 0.35, y: deck - markOf(kilos) }), text: `${kilos}`, small: true }); // prettier-ignore
    return Array.from({ length: Math.floor(goal / 5) + 1 }, (_, n) => tag(n * 5));
  }

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as TubMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardRounds', { n: clean.length }) };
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
        if (level === 0) this.music.play(TUB_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock stands still while there is something to see.
    effect(() => {
      const waits = this.round().phase !== 'play' || this.round().busy;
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

  protected t(key: TubMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return tubText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `tub${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as TubMessageKey;
  }
  protected name(thing: number) {
    return this.t(`thing${thing}` as TubMessageKey);
  }
  protected tells(thing: number) {
    return this.t(`tells${thing}` as TubMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const first = this.round().toys[0]!;
    return TUB_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: roundSeconds(id, first) }),
    }));
  });

  protected selectPace(pace: TubPace) {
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
    this.music.play(TUB_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- What a tap brings ------------------------------------------------------------------------

  /** A finger or a mouse on the bath. */
  protected tap(event: PointerEvent) {
    if (event.button > 0) return;
    // Whoever has seen enough goes on with a tap.
    if (this.round().phase === 'glad') return this.skip();
    if (this.locked()) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const target = targetAt(this.layout(), this.targets(), event.clientX - box.left, event.clientY - box.top); // prettier-ignore
    if (target) this.touch(target);
    else this.sounds.play('nothing');
  }
  protected touch({ kind, n }: Target) {
    if (this.locked()) return;
    this.armIdle();
    const before = this.play();
    const { board } = before;
    if (kind === 'rack' && isFull(before)) {
      this.sounds.play('nothing');
      const boat = board.kind === 'load';
      return this.patch({ said: this.t(boat ? 'boatFull' : 'glassFull'), bad: false });
    }
    const play =
      kind === 'seat'
        ? sit(before, n)
        : kind === 'inside'
          ? takeOut(before, n)
          : board.kind === 'raft'
            ? choose(before, n)
            : drop(before, n);
    if (play === before) return this.sounds.play('nothing');
    this.hear(before, play);
    this.patch({ play, ...this.says(before, play) });
    const pause = pauseSeconds(play.last.n === before.last.n ? 'none' : play.last.what);
    if (pause) {
      this.patch({ busy: true });
      this.later(pause, () => this.patch({ busy: false }));
    }
    if (play.solved) this.solved(play);
  }
  /** What there is to say about what has just happened. */
  private says(before: TubPlay, play: TubPlay): { said: string | null; bad: boolean } {
    const { board, last, hold } = play;
    const good = (said: string | null) => ({ said, bad: false });
    const bad = (said: string) => ({ said, bad: true });
    if (last.n === before.last.n) return good(null);
    if (board.kind === 'hop') {
      const id = board.things[last.who]!;
      const why = this.t(board.salt && saltedOnly(id) ? 'whysalt' : (`why${STUFF[id].made}` as TubMessageKey)); // prettier-ignore
      const said = this.t('lost', { name: this.stuffName(id), why });
      return last.what === 'lost' ? bad(said) : good(said);
    }
    const boat = board.kind === 'load';
    if (last.what === 'over') return bad(this.t(boat ? 'overBoat' : 'over'));
    if (last.what === 'low') return bad(this.t(boat ? 'lowBoat' : 'low'));
    if (last.what === 'in') return good(play.solved ? null : this.t(boat ? 'moreLoad' : 'moreIn'));
    if (last.what === 'leans') return bad(this.t(board.kind === 'raft' && board.take ? 'notFit' : 'leans')); // prettier-ignore
    if (last.what === 'tips') {
      const lean = leans({ board, seats: last.riders });
      return bad(this.t(lean < 0 ? 'tipsLeft' : 'tipsRight'));
    }
    if (last.what === 'sits' && !play.solved && board.kind === 'raft' && hold !== null) return good(this.t('askNext', { name: this.crewName(board.crew[hold]!) })); // prettier-ignore
    return good(null);
  }
  private hear(before: TubPlay, play: TubPlay) {
    const { board, last } = play;
    const { sounds } = this;
    if (last.n === before.last.n) return sounds.play('hold', play.hold ?? 0);
    const { what, who } = last;
    if (what === 'back') return sounds.play('take');
    sounds.play('go');
    if (board.kind === 'raft') {
      if (what === 'tips') {
        sounds.play('tips', 0, TIPS - 0.2);
        return sounds.play('splash', 3, TIPS + 0.3);
      }
      sounds.play('sits', ridersOf(board, play.seats).length, FALL);
      if (what === 'leans') sounds.play('wrong', 0, FALL + 0.4);
      return;
    }
    if (board.kind === 'load') {
      sounds.play('sits', play.inside.length, FALL);
      sounds.play('splash', 1, FALL + 0.05);
      if (what === 'over' || what === 'low') sounds.play('wrong', 0, FALL + 0.7);
      return;
    }
    const size = board.kind === 'hop' ? STUFF[board.things[who]!].size : Math.min(3, board.pieces[who]!.cubes); // prettier-ignore
    sounds.play('splash', size, FALL);
    if (board.kind === 'hop' && !floats(board.things[who]!, board.salt))
      sounds.play('sinks', size, FALL + 0.25);
    if (board.kind === 'rise' && board.pieces[who]!.made !== 'wood')
      sounds.play('sinks', size, FALL + 0.2);
    if (what === 'lost' || what === 'over' || what === 'low') sounds.play('wrong', 0, FALL + 0.7);
  }

  /** It worked. Everybody wants to see it for a moment. */
  private solved(play: TubPlay) {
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
        score: score + ROUND_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? CLOCK_POINTS : 0) + extra, // prettier-ignore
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

  // ---- Help and the shark --------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    const { board } = this.play();
    const { kind } = board;
    const wood = board.kind === 'rise' && board.pieces.some(({ made }) => made === 'wood');
    this.patch({
      play: helpFor(this.play()),
      helped: true,
      bad: false,
      said: this.t(kind === 'hop' ? 'helpStuff' : kind === 'rise' ? (wood ? 'helpWood' : 'helpRise') : kind === 'load' ? 'helpLoad' : 'helpRaft'), // prettier-ignore
    });
  }
  /** The time is up: the shark is here, and there is no bonus. It only wants to watch. */
  private sharkComes() {
    this.chain.add(false);
    this.sounds.play('shark');
    this.showBanner('lateBanner');
    this.patch({ late: true });
  }

  /** The end: everybody cheers; then the finish card comes. */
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
  }

  /** After a while without a move there is help. */
  protected readonly calls = computed((): 'ask' | null =>
    this.started() && !this.coachOpen() && !this.locked() && this.idle() ? 'ask' : null,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: TubMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: TubMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The thing of every level. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return tubStages.map(({ stage }, n) => {
      const mine = found.includes(`tub-${stage}`);
      return {
        stage,
        mine,
        bits: mine ? thingBits(stage) : shadowBits(stage),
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
    this.clock.start(this.timed() ? roundSeconds(this.pace(), this.play().board) : 0);
    this.armIdle();
    // The thing that was chosen with the keys may have gone.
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

  private showBanner(key: TubMessageKey) {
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
      bad: false,
      busy: false,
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
