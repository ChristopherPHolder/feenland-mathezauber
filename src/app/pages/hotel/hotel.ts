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
import { Bits } from '../../shared/bits/bits-art';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { HotelDemo } from './hotel-demo';
import {
  COMES,
  frameOf,
  GLAD,
  type GuestMood,
  LEAVES,
  PARTY,
  PER_LINE,
  PUZZLED,
} from './hotel-frame';
import {
  CLEAN_POINTS,
  hasMoved,
  helpFor,
  HOTEL_PACES,
  type HotelPace,
  type HotelPlay,
  isClean,
  LETTER_POINTS,
  letterSeconds,
  NIGHT_POINTS,
  parseHotelPace,
  pick,
  put,
  ring,
  starsFor,
  startPlay,
} from './hotel-game';
import { guestBits, guestName } from './hotel-guests';
import { GUIDE_KEY, GUIDED_LETTERS, IDLE_GUIDE } from './hotel-guide';
import { among, hotelLayout, onTray, type Place, spotAt, trayAt } from './hotel-layout';
import { HotelLetter } from './hotel-letter';
import { TOTAL_STAGES } from './hotel-levels';
import { type HotelMessageKey, hotelText } from './hotel-messages';
import { HOTEL_MUSIC } from './hotel-music';
import type { Piece, Spot } from './hotel-room';
import { type Carry, FACE, HotelScene } from './hotel-scene';
import { HotelScores } from './hotel-scores';
import { HotelSounds } from './hotel-sounds';
import { hotelStage, hotelStages, lettersOf } from './hotel-stages';
import type { ThingKey } from './hotel-things';
import { isMoving, type Letter, wantsOf } from './hotel-wishes';
import { nameOf, pieceOf, plainText, sentenceOf } from './hotel-words';
import type { HotelState } from './hotel-world';

interface Round {
  /** A number of its own for every fresh room. */
  readonly number: number;
  readonly letters: readonly Letter[];
  readonly at: number;
  readonly play: HotelPlay;
  /**
   * The child furnishes; the guest goes through the letter; something is wrong; everything is right;
   * one room goes, the next one comes; all the guests are there.
   */
  readonly phase: 'play' | 'reads' | 'puzzled' | 'glad' | 'leaves' | 'party';
  /** So many lines the guest has gone through. */
  readonly looked: number;
  /** What was said last. */
  readonly said: string | null;
  /** It is past midnight: no bonus for this letter any more. */
  readonly late: boolean;
  /** For every letter so far: right at the first ring, and without help? */
  readonly clean: readonly boolean[];
  /** So many were right before midnight. */
  readonly early: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.hotel-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before midnight (at most a third). */
const HURRY_SECONDS = 8;
/** A finger that moves this far (pixels) carries something; one that does not is a tap. */
const DRAGS = 10;
/** So long after the right answer a tap does not skip what there is to see yet. */
const SEEN = 700;
/** From so many letters on the paper gets more of the screen. */
const MIDDLING = 85;
const LONG = 170;

let numbers = 0;

@Component({
  selector: 'app-hotel',
  imports: [
    Bits,
    CoachDialog,
    CollectionRow,
    GameHeader,
    HotelDemo,
    HotelLetter,
    HotelScene,
    Icon,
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
  providers: [HotelSounds, GameMusic],
  templateUrl: './hotel.html',
  styleUrls: ['./hotel.css', './hotel-play.css', './hotel-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class GhostHotel {
  /** Letters one after the other before midnight make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = NIGHT_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(HotelSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(HotelScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => hotelStage(this.params()?.get('id')) ?? hotelStages[0]!,
  );
  /** The number in the level's id. Its words and its guest go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => hotelStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `hotel-${this.number()}`);
  protected readonly levelLinks = hotelStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `hotel-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseHotelPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.midnight());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<HotelMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first letters on a device a finger shows how something is carried. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_LETTERS);
  /** What a finger carries, and where it is. */
  protected readonly carry = signal<Carry | null>(null);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly locked = computed(() => this.round().phase !== 'play');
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

  /** The letters of the round. */
  protected readonly beads = computed(() => {
    const { letters, clean } = this.round();
    return letters.map((_, n) => ({ done: n < clean.length, now: n === clean.length }));
  });
  protected readonly beadNow = computed(() =>
    Math.min(this.round().clean.length + 1, this.beads().length),
  );
  /** How much the longest letter of the round has to say: the paper is the same size for all. */
  protected readonly reads = computed(() => {
    const locale = this.i.locale();
    const longest = Math.max(
      ...this.round().letters.map(({ lines }) =>
        lines.reduce((sum, say) => sum + plainText(sentenceOf(locale, say)).length + 12, 0),
      ),
    );
    return longest > LONG ? 'long' : longest > MIDDLING ? 'middling' : 'short';
  });

  // ---- The room and what lies over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the room has its place. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  /** What the guest is doing. */
  private readonly guestMood = computed((): GuestMood => {
    const { phase, late } = this.round();
    if (phase === 'play') return late ? 'waits' : 'out';
    return phase === 'reads' || phase === 'puzzled' || phase === 'glad' ? phase : 'out';
  });
  protected readonly frame = computed(() => {
    const { number, play, phase } = this.round();
    return frameOf(phase === 'reads' ? { ...play, extras: [] } : play, {
      number,
      guestMood: this.guestMood(),
      mood: phase === 'leaves' || phase === 'party' ? phase : 'play',
      light: phase === 'play' && this.timed() && this.clock.total() > 0 ? this.timeShare() : null,
    });
  });
  protected readonly layout = computed(() => {
    const { room, things } = this.play().letter;
    return hotelLayout(this.size().width, this.size().height, {
      room,
      things: things.length,
      timed: this.tracked(),
    });
  });
  /** Without a clock the night passes with the round. */
  protected readonly night = computed(() => {
    if (this.timed()) return this.clock.total() > 0 ? 1 - this.timeShare() : 0;
    const beads = this.beads();
    return (beads.filter(({ done }) => done).length / beads.length) * 0.8;
  });
  protected readonly view = computed<HotelState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
    night: this.night(),
    drag: this.carry(),
  }));
  protected readonly loadWorld = earlyWorld<HotelState>(() =>
    import('./hotel-world').then((m) => m.HotelWorld),
  );

  // ---- The letter -----------------------------------------------------------------------------

  /** Line by line, as far as the guest has got. */
  protected readonly marks = computed(() => {
    const { play, phase, looked } = this.round();
    return play.marks.map((mark, n) => (phase === 'reads' && n >= looked ? null : mark));
  });
  protected readonly face = computed(() => FACE[this.guestMood()]);
  /** What stands over the letter. */
  protected readonly note = computed((): string | null => {
    const { phase, said, play } = this.round();
    const name = guestName(play.letter.guest);
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'reads') return this.t('reads', { name });
    if (phase === 'glad') return this.t('right');
    if (phase === 'leaves') return null;
    if (play.picked) return this.t('picked', { name: this.thingName(play.picked) });
    return said ?? (this.isFix(play.letter) ? this.t('askFix', { name }) : null);
  });
  /** Somebody has set up the room already. */
  private isFix(letter: Letter): boolean {
    return (
      !isMoving(letter) &&
      letter.lines.some((say) =>
        wantsOf(letter, say).some(({ key, spots }) => spots && letter.start[key]),
      )
    );
  }

  // ---- For whoever plays with the keys ------------------------------------------------------------

  /** Where every thing is in the picture. */
  private readonly lies = computed(() => {
    const at = this.layout();
    return this.frame().things.map((one) => {
      const place: Place = one.spot ? among(at.spots[one.spot]!, one.k, one.of) : at.tray[one.n]!;
      return { ...one, place };
    });
  });
  /**
   * With the keys everything goes from thing to thing and from place to place, and Enter chooses.
   * Fingers and mice never meet these buttons: they mean the picture under them.
   */
  protected readonly keyThings = computed(() =>
    this.lies().map(({ key, spot, place, picked }) => {
      const name = this.thingName(key);
      const label = picked
        ? this.t('chosen', { name })
        : spot
          ? this.t('thingIn', { name, place: this.spotName(spot) })
          : this.t('thingOn', { name });
      return { key, label, x: place.x, y: place.y - place.size / 2 };
    }),
  );
  protected readonly keySpots = computed(() => {
    const at = this.layout();
    const spots = Object.entries(at.spots) as [Spot, Place][];
    const held = this.play().picked;
    const back = held && this.play().where[held] ? [{ spot: null, label: this.t('trolley'), x: at.width / 2, y: at.tray[0]!.y }] : []; // prettier-ignore
    return [
      ...spots.map(([spot, { x, y }]) => ({ spot, label: this.spotName(spot), x, y })),
      ...back,
    ];
  });
  private thingName(key: ThingKey): string {
    const { thing } = this.frame().things.find((one) => one.key === key)!;
    const name = nameOf(this.i.locale(), thing);
    return name[0]!.toUpperCase() + name.slice(1);
  }
  private spotName(spot: Spot): string {
    const [rel, name] = spot.split(' ') as [string, string];
    if (rel === 'gap') return this.t('floor', { n: Number(name) + 1 });
    const key = rel === 'on' ? 'spotOn' : rel === 'under' ? 'spotUnder' : 'spotIn';
    return this.t(key, { piece: pieceOf(this.i.locale(), name as Piece) });
  }

  /**
   * The finger that shows how: from the trolley up into the room. It does not point at the place that
   * is meant.
   */
  protected readonly shows = computed(() => {
    const { clean, phase, play } = this.round();
    if (clean.length || phase !== 'play' || !this.learning() || this.carry()) return null;
    if (this.position() !== 1 || play.misses || play.picked || hasMoved(play)) return null;
    const { tray, floor, unit, width } = this.layout();
    const from = tray[0]!;
    const y = from.y - from.size * 0.5;
    return { x: from.x, y, dx: width * 0.4 - from.x, dy: floor - unit * 1.9 - y };
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as HotelMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardLetters', { n: clean.length }) };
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
        if (level === 0) this.music.play(HOTEL_MUSIC, 0);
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

  protected t(key: HotelMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return hotelText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `hotel${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as HotelMessageKey;
  }
  protected name(stage: number) {
    return guestName(stage);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as HotelMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const first = this.round().letters[0]!;
    return HOTEL_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: letterSeconds(id, first) }),
    }));
  });

  protected selectPace(pace: HotelPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      // What was said about midnight does not count any more.
      if (this.round().late) this.patch({ late: false, said: null });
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
    this.letGo();
    this.started.set(true);
    this.music.play(HOTEL_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- A finger or a mouse in the room ---------------------------------------------------------

  private drag: {
    readonly id: number;
    readonly from: readonly [number, number];
    /** What can be carried away from here. */
    readonly key: ThingKey | null;
    moves: boolean;
  } | null = null;

  private at(event: PointerEvent): readonly [number, number] {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }
  /** The thing under a finger: the one it touches, or one that lies in the place it touches. */
  private under(x: number, y: number): ThingKey | null {
    const at = this.layout();
    if (onTray(at, y)) {
      const n = trayAt(at, x);
      return this.lies().find((one) => one.n === n && !one.spot)?.key ?? null;
    }
    const spot = spotAt(at, x, y);
    let best: ThingKey | null = null;
    let least = Infinity;
    for (const { key, place, spot: its } of this.lies()) {
      if (!its) continue;
      const far = Math.hypot(place.x - x, place.y - place.size / 2 - y);
      if ((its === spot || far < Math.max(24, place.size * 0.6)) && far < least) [best, least] = [key, far]; // prettier-ignore
    }
    return best;
  }
  protected down(event: PointerEvent) {
    if (this.drag || event.button > 0) return;
    // Whoever has seen enough goes on with a tap.
    if (this.round().phase === 'glad') return this.skip();
    if (this.locked()) return;
    const key = this.under(...this.at(event));
    this.drag = { id: event.pointerId, from: [event.clientX, event.clientY], key, moves: false };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  protected move(event: PointerEvent) {
    const { drag } = this;
    if (!drag?.key || drag.id !== event.pointerId || this.locked()) return;
    const [fromX, fromY] = drag.from;
    if (!drag.moves) {
      if (Math.hypot(event.clientX - fromX, event.clientY - fromY) < DRAGS) return;
      drag.moves = true;
      this.sounds.play('lift');
      this.armIdle();
    }
    const [x, y] = this.at(event);
    this.carry.set({ key: drag.key, x, y });
  }
  protected up(event: PointerEvent) {
    const { drag } = this;
    if (!drag || drag.id !== event.pointerId) return;
    const [x, y] = this.at(event);
    this.letGo();
    if (this.locked()) return;
    this.armIdle();
    if (!drag.moves) return this.touch(x, y);
    const at = this.layout();
    if (onTray(at, y)) return this.bring(drag.key!, null);
    const spot = spotAt(at, x, y);
    if (spot) this.bring(drag.key!, spot);
    else this.sounds.play('nothing');
  }
  protected lost(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.letGo();
  }
  private letGo() {
    this.drag = null;
    this.carry.set(null);
  }

  // ---- What a tap brings ------------------------------------------------------------------------

  /** A tap picks something up, or puts down what has been picked up. */
  private touch(x: number, y: number) {
    const at = this.layout();
    const { picked } = this.play();
    const thing = this.under(x, y);
    if (!picked) return thing ? this.take(thing) : this.nothing();
    if (thing === picked) return this.take(thing);
    if (onTray(at, y)) return thing ? this.take(thing) : this.bring(picked, null);
    const spot = spotAt(at, x, y);
    if (spot) this.bring(picked, spot);
    else this.sounds.play('nothing');
  }
  private untouched(): string {
    return this.t(isMoving(this.play().letter) ? 'untouchedMove' : 'untouched');
  }
  private nothing() {
    this.sounds.play('nothing');
    if (!hasMoved(this.play())) this.patch({ said: this.untouched() });
  }
  protected take(key: ThingKey) {
    if (this.locked()) return;
    this.armIdle();
    this.sounds.play(this.play().picked === key ? 'back' : 'lift');
    this.patch({ play: pick(this.play(), key), said: null });
  }
  /** With the keys: what has been picked up goes here. */
  protected choose(spot: Spot | null) {
    const { picked } = this.play();
    if (this.locked()) return;
    this.armIdle();
    if (picked) this.bring(picked, spot);
    else this.nothing();
  }
  private bring(key: ThingKey, spot: Spot | null) {
    const before = this.play();
    const play = put(before, key, spot);
    if (play === before) {
      this.sounds.play('full');
      return this.patch({ play: { ...play, picked: null }, said: this.t('full') });
    }
    this.sounds.play(spot ? 'put' : 'back');
    this.patch({ play, said: null });
  }

  /** The bell: the guest floats in and goes through the letter line by line. */
  protected ringBell() {
    if (this.locked()) return;
    const before = this.play();
    this.sounds.play('bell');
    this.armIdle();
    if (!hasMoved(before) && !before.misses) {
      const fix = this.isFix(before.letter);
      return this.patch({ said: fix ? null : this.untouched() });
    }
    const { play } = ring(before);
    this.rest();
    this.patch({ play, phase: 'reads', looked: 0, said: null });
    const look = (n: number) => {
      const mark = play.marks[n]!;
      this.patch({ looked: n + 1 });
      this.sounds.play(mark ? 'line' : 'question', n);
      const last = n === play.marks.length - 1;
      this.later(last ? PER_LINE * 1.3 : PER_LINE, () =>
        last ? this.outcomeOf(play) : look(n + 1),
      );
    };
    this.later(COMES, () => look(0));
  }
  private outcomeOf(play: HotelPlay) {
    if (play.solved) return this.solved(play);
    this.sounds.play('miss');
    const wrong = play.marks.filter((mark) => !mark).length;
    const said = !wrong
      ? this.t('missExtra', { name: nameOf(this.i.locale(), play.letter.things[this.frame().things.findIndex(({ key }) => key === play.extras[0])]!) }) // prettier-ignore
      : wrong === 1
        ? this.t('missOne')
        : this.t('missSome', { n: wrong });
    this.patch({ phase: 'puzzled', said });
    this.later(PUZZLED, () => {
      this.patch({ phase: 'play' });
      this.armIdle();
    });
  }
  /** Everything is as it was wished. */
  private solved(play: HotelPlay) {
    const { late, score, early, clean } = this.round();
    const right = isClean(play);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.sounds.play('right', clean.length);
    if (this.guide.add() >= GUIDED_LETTERS) this.learning.set(false);
    this.solvedAt = performance.now();
    this.patch({
      phase: 'glad',
      clean: [...clean, right],
      early: early + (inTime ? 1 : 0),
      score: score + LETTER_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? NIGHT_POINTS : 0) + extra, // prettier-ignore
    });
    if (inTime) {
      this.showBanner('goodBanner');
      this.sounds.play('bright', 0, 0.7);
    }
    this.later(GLAD, () => this.next());
  }
  protected skip() {
    if (this.round().phase !== 'glad' || performance.now() - this.solvedAt < SEEN) return;
    clearTimeout(this.stepTimer);
    this.next();
  }
  private next() {
    const { at, letters } = this.round();
    const letter = letters[at + 1];
    if (!letter) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'leaves', said: null });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(letter) });
      this.search();
    });
  }

  // ---- Help and midnight ------------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    this.patch({ play: { ...helpFor(this.play()), picked: null }, said: this.t('helpWords') });
  }
  /** The time is up: the guest is there already and yawns. The room can still be put right. */
  private midnight() {
    this.chain.add(false);
    this.sounds.play('midnight');
    this.showBanner('lateBanner');
    const name = guestName(this.play().letter.guest);
    this.patch({ late: true, said: this.t('late', { name }) });
  }

  /** The end: all the guests dance; then the finish card comes. */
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
    // The winner's fanfare by stars, then the new best and the new guest.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('signs', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys ----------------------------------------------------------------------------------------

  /** Escape puts back what has been picked up. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const { phase, complete, play } = this.round();
    if (complete) return;
    if (event.key === 'Escape' && play.picked) return this.take(play.picked);
    const target = event.target instanceof Element ? event.target : null;
    if (event.key !== 'Enter' || event.repeat || target?.closest('button, a')) return;
    if (phase === 'party') this.finish();
    else this.skip();
  }

  /** After a while without a move: help while nothing has been done yet, and later the bell. */
  protected readonly calls = computed((): 'ask' | 'bell' | null => {
    if (!this.started() || this.coachOpen() || this.locked() || !this.idle()) return null;
    if (hasMoved(this.play())) return 'bell';
    return this.play().helped ? null : 'ask';
  });

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: HotelMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: HotelMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar'; // prettier-ignore
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The guest of every level, or its number. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return hotelStages.map(({ stage }, n) => {
      const mine = found.includes(`hotel-${stage}`);
      const values = { n: n + 1, name: guestName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        bits: guestBits(stage, 'calm'),
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });
  /** The guest of this level, glad. */
  protected readonly signer = computed(() => guestBits(this.number(), 'glad'));
  /** The guest that is telling something. */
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
    this.clock.start(this.timed() ? letterSeconds(this.pace(), this.play().letter) : 0);
    this.armIdle();
    // The place that was chosen with the keys may have gone with its room.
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
    this.letGo();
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

  private showBanner(key: HotelMessageKey) {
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

  private opened(letter: Letter) {
    return {
      number: ++numbers,
      play: startPlay(letter),
      phase: 'play',
      looked: 0,
      said: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const letters = lettersOf(this.stage(), Math.random);
    return {
      ...this.opened(letters[0]!),
      letters,
      at: 0,
      clean: [],
      early: 0,
      score: 0,
      complete: false,
    };
  }
}
