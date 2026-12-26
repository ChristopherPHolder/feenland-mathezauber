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
  type TimeTrackState,
} from '@feenland/ui';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { Hero } from '../../core/players/hero';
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
import { SuitcaseDemo } from './suitcase-demo';
import {
  ALONG_SECONDS,
  CHANGED_SECONDS,
  CHANGE_SECONDS,
  CLOSE_SECONDS,
  DROP_SECONDS,
  FINALE_SECONDS,
  FIRST_SHOW_SECONDS,
  HOME_SECONDS,
  INHALE_SECONDS,
  PAIR_SECONDS,
  PEEK_SECONDS,
  type PlacedThing,
  SCATTER_SECONDS,
  SHOW_SECONDS,
  STICKER_SECONDS,
  type SuitcaseFrame,
} from './suitcase-frame';
import { GUIDE_KEY, GUIDED_TURNS, IDLE_GUIDE } from './suitcase-guide';
import { labelHeight, suitcaseLayout } from './suitcase-layout';
import {
  dragonPicks,
  fillShelf,
  freePlaces,
  goesBack,
  GOLDEN_STREAK,
  isMastered,
  judgedTurns,
  newPlaces,
  nextLength,
  packOrder,
  packSeconds,
  parseSuitcasePace,
  SUITCASE_PACES,
  type SuitcasePace,
  suitcaseStage,
  suitcaseStages,
  swapped,
  swapPlaces,
  thingsOut,
  TICKETS,
  TOTAL_STAGES,
  tripStars,
  turnCount,
  turnOf,
  turnPoints,
} from './suitcase-levels';
import { type SuitcaseMessageKey, suitcaseText } from './suitcase-messages';
import { SuitcaseScene } from './suitcase-scene';
import { SuitcaseScores } from './suitcase-scores';
import { sequence } from './suitcase-sequence';
import { SuitcaseSounds } from './suitcase-sounds';
import { SuitcaseSticker } from './suitcase-sticker';
import { thingName, thingPhrase } from './suitcase-names';
import { type Thing } from './suitcase-things';
import { ThingPicture } from './suitcase-thing-picture';
import { SuitcaseVoice } from './suitcase-voice';
import { SUITCASE_MUSIC } from './suitcase-music';

/**
 * Where a turn stands. On some trips the dragon first takes a thing off the list (`home`). A new
 * thing is held up and dropped in (`add`), or the child picks one (`choose`); on some trips two
 * things then change places on the list (`swap`); the dragon sneezes everything out; the child
 * packs it all again, or everything else, and then the list hops in too (`along`); the lid shuts.
 * `peek` shows the list once more.
 */
type Phase =
  | 'home'
  | 'add'
  | 'choose'
  | 'swap'
  | 'sneeze'
  | 'pack'
  | 'peek'
  | 'along'
  | 'close'
  | 'leave'
  | 'done';
type RewardKind = 'packed' | 'heart' | 'golden' | 'finale';

interface Round {
  /** Everything the trip has for its shelf; `things` are the ones there this turn. */
  readonly stock: readonly Thing[];
  readonly things: readonly Thing[];
  /** The shelf place of each thing, in the order of `things`. */
  readonly places: readonly number[];
  /** What is on the list, first thing first. */
  readonly list: readonly string[];
  /** How many things the list has at the end of this turn. */
  readonly target: number;
  /** Things the dragon took off the list again. */
  readonly left: readonly string[];
  /** This turn's list goes in last thing first. */
  readonly backwards: boolean;
  /** Which way round the finished turns went. */
  readonly ways: readonly boolean[];
  readonly phase: Phase;
  /** How many of the list are back in the case, in pack order. */
  readonly packed: number;
  /** Where the child packs everything else: what is in the case so far. */
  readonly found: readonly string[];
  /** The things that change places on the list now, or did so last, the left one first. */
  readonly pair: readonly string[];
  /** The two are in their new places. */
  readonly changed: boolean;
  /** Things shown so far while looking at the list again. */
  readonly recalled: number;
  readonly shown: string | null;
  readonly by: 'dragon' | 'hero';
  /** This turn needed no second look and had no slip so far. */
  readonly byHeart: boolean;
  /** Slips on the thing that is due now. */
  readonly tries: number;
  readonly slip: string | null;
  /** The balloon has gone past the window this turn. */
  readonly late: boolean;
  /** Whether each finished turn went by heart. */
  readonly turns: readonly boolean[];
  readonly longest: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly score: number;
  readonly gain: number;
  readonly reward: RewardKind | null;
  readonly tags: readonly string[];
  readonly sneezes: number;
  readonly packs: number;
  readonly slips: number;
  readonly closes: number;
}

const PACE_KEY = 'feenland.suitcase-pace.v1';
/** A breath before the first thing, and between two new things. */
const OPENING_PAUSE = 700;
/** How long the points stay up once the case is shut. */
const REWARD_PAUSE = 1000;
/** A whole new list: time to see the old things leave the case first. */
const FRESH_PAUSE = 1500;
/** A second slip on one thing: a moment to see it hop back before the list is shown. */
const SLIP_PAUSE = 800;
/** The last of the other things lands before the dragon's own follow it. */
const ALONG_PAUSE = 450;
const HURRY_SECONDS = 5;
const seconds = (value: number) => value * 1000;

@Component({
  selector: 'app-suitcase',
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
    RouterLink,
    SuitcaseDemo,
    SuitcaseScene,
    SuitcaseSticker,
    ThingPicture,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, SuitcaseSounds, SuitcaseVoice],
  templateUrl: './suitcase.html',
  styleUrls: ['./suitcase.css', './suitcase-play.css', './suitcase-motion.css'],
})
export class Suitcase {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly hero = inject(Hero);
  private readonly hatchery = inject(HatcheryStore);
  protected readonly sounds = inject(SuitcaseSounds);
  protected readonly voice = inject(SuitcaseVoice);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(SuitcaseScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly ticketSlots = Array.from({ length: TICKETS }, (_, index) => index);
  protected readonly stages = suitcaseStages;
  protected readonly stage = computed(
    () => suitcaseStage(this.params()?.get('id')) ?? suitcaseStages[0],
  );
  protected readonly levelId = computed(() => `suitcase-${this.stage().stage}`);
  /** The number a child sees: the level's place in the game, not the one in its id. */
  protected readonly position = computed(() => suitcaseStages.indexOf(this.stage()) + 1);
  protected readonly nextLink = computed(() => {
    const next = suitcaseStages[this.position()];
    return next ? ['/adventure', `suitcase-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseSuitcasePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  /** The balloon that waits outside the window while the child packs, and then flies off. */
  private readonly balloon = countdown(() => {
    this.patch({ late: true });
    this.sounds.play('late');
  });
  protected readonly secondsLeft = this.balloon.secondsLeft;
  protected readonly balloonTotal = this.balloon.total;
  protected readonly balloonShare = this.balloon.share;
  /** The time track over the scene: while the list is packed, and until the points are paid. */
  protected readonly track = computed<TimeTrackState | null>(() => {
    const { phase, late } = this.round();
    if (!this.timed() || !this.balloonTotal()) return null;
    if (phase === 'pack' || phase === 'peek') return late ? 'over' : 'running';
    const packed = phase === 'along' || phase === 'close' || phase === 'leave';
    return !late && packed ? 'won' : null;
  });
  /** The dragon's and the lid's beats: they wait while the help film or another tab is open. */
  private readonly script = sequence();

  protected readonly newBest = signal(false);
  protected readonly newLongest = signal(false);
  protected readonly stickerAdded = signal(false);
  protected readonly coachOpen = signal(false);
  /** The first few cases on a device always show that the shelf is what to tap. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TURNS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);
  private idleTimer?: ReturnType<typeof setTimeout>;

  // ---- What the round means -----------------------------------------------------------------

  protected readonly complete = computed(() => this.round().phase === 'done');
  private readonly byId = computed(
    () => new Map(this.round().things.map((one) => [one.id, one] as const)),
  );
  /** The list in the order it has to go in this turn. */
  private readonly order = computed(() => packOrder(this.round().list, this.round().backwards));
  /** Everything that is not on the list: what goes in where the child packs everything else. */
  private readonly others = computed(() => {
    const { things, list } = this.round();
    return things.filter((one) => !list.includes(one.id)).map((one) => one.id);
  });
  /** The case has gone back on the shelf: only what the child has packed is in it. */
  private readonly inCase = computed<ReadonlySet<string>>(() => {
    const round = this.round();
    switch (round.phase) {
      case 'pack':
      case 'along':
        return new Set(this.stage().others ? round.found : this.order().slice(0, round.packed));
      case 'sneeze':
        // The case is full until the sneeze itself; `packed` drops to 0 with it.
        return new Set(round.packed ? round.list : []);
      case 'peek':
        return new Set();
      case 'close':
      case 'leave':
      case 'done':
        // Everything else is in, and the list has hopped in after it.
        return new Set(this.stage().others ? round.things.map((one) => one.id) : round.list);
      default:
        return new Set(round.list);
    }
  });
  protected readonly golden = computed(() => this.round().streak >= GOLDEN_STREAK);
  protected readonly finale = computed(
    () => !this.stage().endless && this.round().target === this.stage().to,
  );
  private readonly heartTurns = computed(() => this.round().turns.filter((one) => one).length);
  protected readonly byHeartCount = this.heartTurns;
  protected readonly ticketsLeft = computed(
    () => TICKETS - this.round().turns.filter((byHeart) => !byHeart).length,
  );
  protected readonly turnTotal = computed(() => turnCount(this.stage()));
  protected readonly turn = computed(() => turnOf(this.stage(), this.round().target) + 1);
  protected readonly stars = computed(() =>
    tripStars(this.stage(), this.heartTurns(), this.round().longest),
  );
  /** For the play history: a list is a task, right when it was packed by heart. */
  private readonly counts = computed(() => {
    const judged = judgedTurns(this.stage(), this.round().turns);
    return roundCounts(judged.filter(Boolean).length, judged.length);
  });
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...this.counts(),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The child may tap things: to pack them, or to choose a new one. */
  protected readonly open = computed(() => {
    const { phase } = this.round();
    return phase === 'pack' || phase === 'choose';
  });
  /** The whole shelf hops to say "tap here": while learning, or after a wait. */
  protected readonly guiding = computed(
    () => this.open() && !this.coachOpen() && (this.learning() || this.idle()),
  );

  /**
   * The places of the list in the play bar. A place shows its picture only once the child has
   * packed it this turn, so the row never gives the list away.
   */
  protected readonly slots = computed(() => {
    const round = this.round();
    const order = this.order();
    const last = round.list.length - 1;
    const due =
      round.phase === 'pack' ? (round.backwards ? last - round.packed : round.packed) : -1;
    const inCase = this.inCase();
    const { others } = this.stage();
    if (others)
      // Any order: a place has no number, and fills with whatever was found next.
      return Array.from({ length: others[this.turn() - 1] }, (_, index) => ({
        index,
        label: '?',
        done: round.found[index] ?? null,
        due: round.phase === 'pack' && index === round.found.length,
        shown: false,
      }));
    const seen = round.phase === 'pack' || round.phase === 'close' || round.phase === 'leave';
    return Array.from({ length: Math.max(round.target, round.list.length) }, (_, index) => {
      const id = round.list[index];
      return {
        index,
        label: `${index + 1}`,
        done: seen && id !== undefined && inCase.has(id) && order.includes(id) ? id : null,
        due: index === due,
        shown:
          id !== undefined &&
          (round.phase === 'peek'
            ? id === round.shown
            : round.phase === 'swap' && round.pair.includes(id)),
      };
    });
  });

  /** On a phone a long list gets a row of its own; it depends on the trip, so nothing jumps. */
  protected readonly crowded = computed(() => {
    const { to, endless } = this.stage();
    return !!endless || to > 6;
  });

  // ---- The scene and what lies over it --------------------------------------------------------

  private readonly stageView = viewChild(ThreeStage);
  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  private readonly size = signal({ width: 0, height: 0 });
  protected readonly layout = computed(() =>
    suitcaseLayout(this.stage().shelf, this.size().width, this.size().height, this.timed()),
  );
  protected readonly labelHeight = computed(() => labelHeight(this.layout().cells[0].w));

  private readonly placed = computed<readonly PlacedThing[]>(() => {
    const round = this.round();
    const inCase = this.inCase();
    return round.things.map((one, index) => ({
      ...one,
      cell: round.places[index],
      packed: inCase.has(one.id),
    }));
  });
  /** One button per thing, in shelf order, so the Tab key walks the shelf as it looks. */
  protected readonly buttons = computed(() => {
    const { cells } = this.layout();
    const locale = this.i.locale();
    return [...this.placed()]
      .sort((a, b) => a.cell - b.cell)
      .map((one) => ({
        id: one.id,
        name: thingName(locale, one),
        away: one.packed || one.id === this.round().shown,
        cell: cells[one.cell],
      }));
  });

  protected readonly frame = computed<SuitcaseFrame>(() => {
    const round = this.round();
    return {
      things: this.placed(),
      cells: this.stage().shelf,
      trip: this.stage().trip,
      hero: this.hero.avatar(),
      dragon: this.hatchery.favorite()?.id ?? 'ember',
      open: round.phase !== 'close' && round.phase !== 'leave' && round.phase !== 'done',
      shown: round.shown,
      pair: round.phase === 'swap' ? this.heldPair() : null,
      by: round.by,
      choosing: round.phase === 'choose',
      backwards: round.backwards,
      takenOut: round.phase === 'home',
      golden: this.golden(),
      mood:
        round.phase === 'leave'
          ? 'proud'
          : round.phase === 'close' || round.phase === 'along'
            ? 'happy'
            : round.slip
              ? 'oops'
              : 'wait',
      timed: this.timed(),
      timer:
        this.timed() && this.balloonTotal() && (round.phase === 'pack' || round.phase === 'peek')
          ? this.balloonShare()
          : null,
      packing: round.phase === 'pack',
      stickers: this.scores.stuck(),
      leaving: round.phase === 'leave',
      slip: round.slip,
      sneezes: round.sneezes,
      packs: round.packs,
      slips: round.slips,
      closes: round.closes,
    };
  });
  protected readonly loadWorld = earlyWorld<SuitcaseFrame>(() =>
    import('./suitcase-world').then((m) => m.SuitcaseWorld),
  );

  /**
   * The sign on the bed. It carries the trip's rule without words: which way round the list goes
   * (its numbers and an arrow), that a thing stays at home, that two things change places, that
   * what was in the case is not to be packed, or that a whole new list begins.
   */
  protected readonly sign = computed(() => {
    const { phase, list, backwards, turns } = this.round();
    const { way, fresh, others } = this.stage();
    const { room } = this.layout();
    const at = { x: room.x + room.w / 2, y: room.y + room.h };
    if (phase === 'home') return { kind: 'home', text: this.t('signHome'), last: 0, at };
    if (phase === 'swap') return { kind: 'swap', text: '', last: 0, at };
    if (others && (phase === 'pack' || phase === 'peek'))
      return { kind: 'others', text: this.t('signOthers'), last: 0, at };
    if (fresh && turns.length && phase === 'add' && !list.length)
      return { kind: 'fresh', text: this.t('signFresh'), last: 0, at };
    if (way !== 'there' && list.length > 1 && (phase === 'pack' || phase === 'peek')) {
      // Numbered like the places above, so the arrow points the way they fill up.
      return { kind: backwards ? 'back' : 'there', text: '', last: list.length, at };
    }
    return null;
  });

  /** The two things that change places, as they are held up: left and right. */
  private readonly heldPair = computed<readonly [string, string]>(() => {
    const { pair, changed } = this.round();
    return changed ? [pair[1], pair[0]] : [pair[0], pair[1]];
  });
  /** The same on the sign: two places of the list, and what is in each of them now. */
  protected readonly swapSign = computed(() =>
    this.heldPair().map((id) => ({ id, place: this.round().list.indexOf(id) + 1 })),
  );

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.reward || (round.phase !== 'close' && round.phase !== 'leave')) return null;
    const cheers: Record<RewardKind, SuitcaseMessageKey> = {
      packed: 'rewardPacked',
      heart: 'rewardHeart',
      golden: 'rewardGolden',
      finale: 'rewardFinale',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags,
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /** The finished list with its pictures and names. */
  protected readonly packingList = computed(() => {
    const locale = this.i.locale();
    const { list } = this.round();
    // Where the child packed everything else, the case holds both.
    const all = this.stage().others ? [...list, ...this.others()] : list;
    return all.map((id) => ({ id, name: thingName(locale, this.byId().get(id)!) }));
  });

  /** Calm on the level card, playing during a round, everything for a golden or last case. */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.complete()) return null;
    return this.golden() || this.finale() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    this.music.follow(this.balloon, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (left) => this.sounds.play('tick', left),
    });
    effect(() => {
      if (this.started()) this.p.explore('memory');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(SUITCASE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The first thing must not go by unseen: the trip waits while the scene is still hidden.
    effect(() => {
      if (this.stageView()?.covered()) this.script.hold('scene');
      else this.script.release('scene');
    });
    // The buttons over the things follow the scene's size, like the camera does.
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
    // Another level from the row, or leaving: nothing of the old trip plays on.
    effect(() => {
      if (!this.started())
        untracked(() => {
          this.script.stop();
          this.balloon.clear();
        });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.idleTimer));
  }

  protected t(key: SuitcaseMessageKey, values: Record<string, string | number> = {}) {
    return suitcaseText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `suitcase${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as SuitcaseMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    SUITCASE_PACES.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: packSeconds(option.id, 4) }),
    })),
  );

  protected selectPace(pace: SuitcasePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.balloon.clear();
  }

  // ---- A trip, turn by turn -------------------------------------------------------------------

  protected play() {
    this.chain.reset();
    this.script.stop();
    this.balloon.clear();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newLongest.set(false);
    this.stickerAdded.set(false);
    this.started.set(true);
    this.music.play(SUITCASE_MUSIC, 1);
    this.sounds.play('start');
    this.script.play([{ after: OPENING_PAUSE, run: () => this.addNext() }]);
  }

  /** One more thing goes on the list, or, once the turn's things are in, the dragon sneezes. */
  private addNext() {
    const round = this.round();
    if (round.list.length >= round.target) {
      if (this.stage().swaps) this.swap();
      else this.sneeze();
      return;
    }
    if (!dragonPicks(this.stage(), round.list.length + 1)) {
      this.patch({ phase: 'choose', shown: null, by: 'hero' });
      this.focusShelf();
      return;
    }
    const free = round.things.filter((one) => this.isFree(one.id));
    const next = free[Math.floor(Math.random() * free.length)];
    this.showNew(next.id, 'dragon');
  }

  /** The dragon changes its mind: one thing comes out of the case and off the list. */
  private leaveOut() {
    const { list, left } = this.round();
    const id = list[Math.floor(Math.random() * list.length)];
    this.patch({ phase: 'home', shown: id, by: 'dragon', left: [...left, id] });
    this.sounds.play('home');
    this.voice.say(this.homeSentence(id));
    this.script.play([
      {
        after: seconds(HOME_SECONDS),
        run: () => {
          this.patch({ shown: null, list: this.round().list.filter((one) => one !== id) });
          this.sounds.play('drop');
        },
      },
      { after: seconds(DROP_SECONDS) + 200, run: () => this.addNext() },
    ]);
  }

  /** Holds a new thing up for everyone to see, then drops it into the case. */
  private showNew(id: string, by: 'dragon' | 'hero') {
    const { list } = this.round();
    const first = list.length === 0;
    this.patch({ phase: 'add', shown: id, by, slip: null });
    this.sounds.play('show', list.length);
    this.voice.say(this.sentence(id, first));
    this.script.play([
      {
        after: seconds(first ? FIRST_SHOW_SECONDS : SHOW_SECONDS),
        run: () => {
          this.patch({ shown: null, list: [...this.round().list, id] });
          this.sounds.play('drop');
        },
      },
      { after: seconds(DROP_SECONDS), run: () => this.addNext() },
    ]);
  }

  /** Two things of the list come out of the case and change places in it. */
  private swap() {
    const { list, pair } = this.round();
    const places = swapPlaces(this.stage(), list, pair);
    this.patch({
      phase: 'swap',
      by: 'dragon',
      changed: false,
      pair: places.map((place) => list[place]),
    });
    this.sounds.play('show', list.length);
    this.voice.say(this.swapSentence());
    this.script.play([
      {
        after: seconds(PAIR_SECONDS),
        run: () => {
          this.patch({ changed: true, list: swapped(list, places) });
          this.sounds.play('sign', 0);
        },
      },
      {
        // They drop back in while the dragon already breathes in.
        after: seconds(CHANGE_SECONDS + CHANGED_SECONDS),
        run: () => this.sneeze(),
      },
    ]);
  }

  private sneeze() {
    const round = this.round();
    this.patch({ phase: 'sneeze', packed: round.list.length, sneezes: round.sneezes + 1 });
    this.sounds.play('sneeze');
    this.script.play([
      {
        after: seconds(INHALE_SECONDS),
        run: () => {
          const now = this.round();
          this.patch({
            packed: 0,
            places: this.stage().shuffled
              ? newPlaces(now.places, Math.random, this.stage().shelf)
              : now.places,
          });
        },
      },
      {
        after: seconds(SCATTER_SECONDS),
        run: () => {
          const backwards = goesBack(this.stage(), this.round().ways);
          this.patch({ backwards });
          this.beginPacking();
          if (this.stage().way !== 'either') return;
          // Only now does the arrow show which way round, so nobody could get ready for it.
          this.sounds.play('sign', backwards ? 1 : 0);
          this.voice.say(this.t(backwards ? 'statusBack' : 'statusPack'));
        },
      },
    ]);
  }

  private beginPacking() {
    this.patch({ phase: 'pack', packed: 0, found: [], shown: null, tries: 0, slip: null });
    if (this.timed() && !this.balloonTotal())
      this.balloon.start(packSeconds(this.pace(), this.due().length));
    this.balloon.release('peek');
    this.focusShelf();
  }

  /** What the child has to pack this turn; its order counts only where the list goes back in. */
  private due(): readonly string[] {
    return this.stage().others ? this.others() : this.order();
  }

  /** May still join the list: not on it, and not told to stay at home on this trip. */
  private isFree(id: string) {
    const { list, left } = this.round();
    return !list.includes(id) && !left.includes(id);
  }

  /** A tap on a thing: choose it for the trip, or pack it as the next one on the list. */
  protected tap(id: string) {
    const round = this.round();
    if (round.phase === 'choose') {
      if (this.isFree(id)) this.showNew(id, 'hero');
      else if (round.left.includes(id)) {
        // A reminder, not a slip in the list: it costs nothing.
        this.patch({ slip: id, slips: round.slips + 1 });
        this.sounds.play('oops');
      }
      return;
    }
    if (round.phase !== 'pack' || this.inCase().has(id)) return;
    const due = this.due();
    if (this.stage().others ? !due.includes(id) : id !== due[round.packed]) {
      this.missed(id);
      return;
    }
    const packed = round.packed + 1;
    const found = [...round.found, id];
    this.patch({ packed, found, tries: 0, slip: null, packs: round.packs + 1 });
    this.sounds.play('pack', packed - 1);
    this.voice.say(thingName(this.i.locale(), this.byId().get(id)!));
    if (packed < due.length) this.focusShelf(true);
    else if (this.stage().others) this.bringAlong();
    else this.shut();
  }

  /** Everything else is in: now the things of the list hop in as well, and nothing is left. */
  private bringAlong() {
    this.balloon.stop();
    this.patch({ phase: 'along' });
    this.script.play([
      {
        after: ALONG_PAUSE,
        run: () => {
          this.patch({ found: [...this.round().found, ...this.round().list] });
          this.sounds.play('drop');
        },
      },
      { after: seconds(ALONG_SECONDS), run: () => this.shut() },
    ]);
  }

  private missed(id: string) {
    const round = this.round();
    const tries = round.tries + 1;
    this.patch({ slip: id, slips: round.slips + 1, tries, byHeart: false, streak: 0 });
    this.sounds.play('oops');
    // Twice on the same place: the child has lost the thread, so the list is shown again.
    if (tries >= 2) this.lookAgain(SLIP_PAUSE);
  }

  /**
   * Shows the whole list once more, in the order it was packed, and starts this case over. The
   * turn then no longer counts as by heart, but nobody is ever out.
   */
  protected lookAgain(pause = 0) {
    const round = this.round();
    if (round.phase !== 'pack') return;
    this.balloon.hold('peek');
    this.patch({ phase: 'peek', packed: 0, found: [], recalled: 0, byHeart: false, streak: 0 });
    this.script.play([
      ...round.list.map((id, index) => ({
        after: index === 0 ? pause + 350 : seconds(PEEK_SECONDS),
        run: () => {
          this.patch({ shown: id, recalled: index + 1, slip: null });
          this.sounds.play('peek', index);
          this.voice.say(thingName(this.i.locale(), this.byId().get(id)!));
        },
      })),
      { after: seconds(PEEK_SECONDS), run: () => this.patch({ shown: null }) },
      { after: seconds(DROP_SECONDS), run: () => this.beginPacking() },
    ]);
  }

  /** Everything is back in: the lid falls shut and the turn is paid. */
  private shut() {
    const round = this.round();
    const { byHeart } = round;
    const inTime = this.timed() && this.balloonTotal() > 0 && !round.late;
    this.balloon.stop();
    const golden = byHeart && round.streak >= GOLDEN_STREAK;
    const turns = [...round.turns, byHeart];
    const lastTurn =
      round.target >= this.stage().to ||
      (!!this.stage().endless && turns.filter((one) => !one).length >= TICKETS);
    const gain =
      turnPoints({
        length: round.list.length,
        byHeart,
        inTime,
        golden,
        finale: lastTurn,
      }) + this.chain.add(inTime);
    const streak = byHeart ? round.streak + 1 : 0;
    const tags: string[] = [];
    const { others } = this.stage();
    if (byHeart)
      tags.push(
        others
          ? this.t('othersTag', { n: this.others().length })
          : this.t('listTag', { n: round.list.length }),
      );
    if (inTime) tags.push(this.t('inTimeTag'));
    this.patch({
      phase: 'close',
      closes: round.closes + 1,
      slip: null,
      score: round.score + gain,
      gain,
      tags,
      reward: lastTurn ? 'finale' : golden ? 'golden' : byHeart ? 'heart' : 'packed',
      turns,
      ways: [...round.ways, round.backwards],
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      // Knowing what was there is not saying the list: that is no longest list by heart.
      longest: byHeart && !others ? Math.max(round.longest, round.list.length) : round.longest,
    });
    if (this.guide.add() >= GUIDED_TURNS) this.learning.set(false);
    this.sounds.play('close');
    if (byHeart) this.sounds.play('heart', streak, 0.65);
    if (streak === GOLDEN_STREAK) this.sounds.play('golden', 0, 1);
    this.script.play([
      {
        after: seconds(CLOSE_SECONDS) + REWARD_PAUSE,
        run: () => (lastTurn ? this.leave() : this.nextTurn()),
      },
    ]);
  }

  private nextTurn() {
    const round = this.round();
    const stage = this.stage();
    const { fresh, staysHome } = stage;
    const target = nextLength(stage, round.target, round.turns.at(-1) ?? false);
    const things = round.stock.slice(0, thingsOut(stage, target));
    this.balloon.clear();
    this.patch({
      phase: 'add',
      things,
      places: [
        ...round.places,
        ...freePlaces(stage, round.places, things.length - round.places.length),
      ],
      list: fresh ? [] : round.list,
      target,
      backwards: false,
      packed: 0,
      found: [],
      tries: 0,
      late: false,
      byHeart: true,
      reward: null,
    });
    this.script.play([
      {
        after: fresh ? FRESH_PAUSE : OPENING_PAUSE,
        run: () => (staysHome ? this.leaveOut() : this.addNext()),
      },
    ]);
  }

  /** The case stands up, gets its sticker, and off they go. */
  private leave() {
    this.patch({ phase: 'leave', reward: null });
    this.sounds.play('sticker', 0, STICKER_SECONDS);
    this.sounds.play('leave', 0, STICKER_SECONDS + 0.7);
    this.script.play([{ after: seconds(FINALE_SECONDS), run: () => this.finish() }]);
  }

  private finish() {
    this.patch({ phase: 'done' });
    const round = this.round();
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score, round.longest);
    this.newBest.set(result.best);
    this.newLongest.set(result.longest);
    this.stickerAdded.set(result.sticker);
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.longest) this.sounds.play('longest', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- What is said ---------------------------------------------------------------------------

  private sentence(id: string, first: boolean) {
    return this.t(first ? 'sayFirst' : 'sayNext', {
      thing: thingPhrase(this.i.locale(), this.byId().get(id)!),
    });
  }

  private homeSentence(id: string) {
    return this.t('sayHome', { thing: thingName(this.i.locale(), this.byId().get(id)!) });
  }

  private swapSentence() {
    const [one, other] = this.round().pair.map((id) =>
      thingName(this.i.locale(), this.byId().get(id)!),
    );
    return this.t('saySwap', { one, other });
  }

  protected readonly statusText = computed(() => {
    const round = this.round();
    const { others, swaps } = this.stage();
    switch (round.phase) {
      case 'swap':
        return this.swapSentence();
      case 'along':
        return this.t('statusAlong');
      case 'home':
        return this.homeSentence(round.left.at(-1)!);
      case 'add':
        if (round.shown) return this.sentence(round.shown, round.list.length === 0);
        return this.t(
          this.stage().fresh && round.turns.length && !round.list.length
            ? 'statusFresh'
            : 'statusDragon',
        );
      case 'choose':
        return this.t('statusChoose');
      case 'sneeze':
        return this.t('statusSneeze');
      case 'peek': {
        // Each thing by name and place: a screen reader has no other way to learn the list again.
        const id = round.list[round.recalled - 1];
        return id
          ? `${round.recalled}. ${thingName(this.i.locale(), this.byId().get(id)!)}`
          : this.t('statusPeek');
      }
      case 'pack':
        if (round.late && !round.slip) return this.t('statusLate');
        if (others) return this.t(round.packed > 0 ? 'statusOthersMore' : 'statusOthers');
        if (round.packed > 0) return this.t('statusMore');
        if (swaps) return this.t('statusSwapped');
        return this.t(round.backwards ? 'statusBack' : 'statusPack');
      case 'close':
        return this.t(
          !round.turns.at(-1) ? 'statusClosed' : others ? 'statusOthersHeart' : 'statusHeart',
        );
      default:
        return this.t('statusLeave');
    }
  });

  /** The slip was on something the dragon took off the list. */
  private readonly leftBehind = computed(() => {
    const { slip, left, list } = this.round();
    return slip !== null && left.includes(slip) && !list.includes(slip);
  });
  /** "Not yet!": its turn may still come. Never so for what stays at home or was in the case. */
  protected readonly notYet = computed(() => !this.leftBehind() && !this.stage().others);

  /** After a slip: a question that brings the list back to mind, never the thing itself. */
  protected readonly hintText = computed(() => {
    const round = this.round();
    if (!round.slip) return '';
    // It was on the list once: say why it is not the answer.
    if (this.leftBehind()) return this.t('hintHome');
    if (round.phase !== 'pack') return '';
    if (this.stage().others) return this.t('hintOthers');
    const { backwards } = round;
    // On a list that has changed, "now" says which order counts.
    const now = !!this.stage().swaps;
    if (round.packed === 0)
      return this.t(now ? 'hintFirstNow' : backwards ? 'hintLast' : 'hintFirst');
    const previous = this.byId().get(this.order()[round.packed - 1])!;
    return this.t(now ? 'hintAfterNow' : backwards ? 'hintBefore' : 'hintAfter', {
      thing: thingName(this.i.locale(), previous),
    });
  });

  // ---- Helpers --------------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens the film. The dragon, the lid and the balloon wait while it is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.script.hold('coach');
    this.balloon.hold('coach');
    this.music.pause();
    this.voice.stop();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.script.release('coach');
    this.balloon.release('coach');
    this.armIdle();
    this.focus('.help');
  }

  /**
   * Puts the keyboard on the shelf. After a packed thing (`only` when the focus was there) the
   * button it was on is gone, so the focus moves to the first thing left.
   */
  private focusShelf(only = false) {
    const active = this.host.nativeElement.ownerDocument.activeElement;
    if (only && !active?.classList.contains('thing')) return;
    this.focus('button.thing:not([disabled])');
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    const stage = this.stage();
    const stock = fillShelf(stage);
    const things = stock.slice(0, thingsOut(stage, stage.from));
    return {
      stock,
      things,
      places: freePlaces(stage, [], things.length),
      list: [],
      target: stage.from,
      left: [],
      backwards: false,
      ways: [],
      phase: 'add',
      packed: 0,
      found: [],
      pair: [],
      changed: false,
      recalled: 0,
      shown: null,
      by: 'dragon',
      byHeart: true,
      tries: 0,
      slip: null,
      late: false,
      turns: [],
      longest: 0,
      streak: 0,
      bestStreak: 0,
      score: 0,
      gain: 0,
      reward: null,
      tags: [],
      sneezes: 0,
      packs: 0,
      slips: 0,
      closes: 0,
    };
  }
}
