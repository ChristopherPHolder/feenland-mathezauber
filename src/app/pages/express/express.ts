import {
  afterRenderEffect,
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
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CoachDialog,
  CollectionRow,
  Icon,
  LevelRow,
  NumberPad,
  PaceChooser,
  PlayBar,
  RewardBurst,
  TimeTrack,
} from '@feenland/ui';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import { DragToZone, type DropPoint } from '../../shared/drag-to-zone';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { Sequence } from '../../shared/sequence';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import {
  type Board,
  boardOf,
  clearBoard,
  emptyBoard,
  inCar,
  isSeated,
  isTag,
  type Item,
  itemGroups,
  noteKey,
  seat,
  seatingOf,
  tagRank,
  takeOut,
  toggleNote,
} from './express-board';
import { type Clue, holds } from './express-clues';
import { ExpressCluePicture } from './express-clue-picture';
import { ExpressDemo } from './express-demo';
import { ExpressFaceIcon } from './express-face';
import { type ExpressFrame, placesOf } from './express-frame';
import { GUIDE_KEY, GUIDED_TRAINS, IDLE_GUIDE } from './express-guide';
import { brokenClue, nextClue, otherSeating, squareHint, wordHint } from './express-hints';
import {
  type Box,
  carAt,
  carBox,
  fieldBox,
  frontSpot,
  plateBox,
  roofBox,
  trackInset,
  viewFor,
  waitBox,
} from './express-layout';
import { EXPRESS_ORDER, TOTAL_STAGES } from './express-levels';
import { ExpressLine } from './express-line';
import { ExpressMap } from './express-map';
import { type ExpressMessageKey, expressText } from './express-messages';
import {
  createJourney,
  expressStage,
  expressStages,
  type Journey,
  type Riddle,
  type SeatRiddle,
  type SquareRiddle,
  withComeback,
} from './express-riddles';
import {
  clockSeconds,
  departurePoints,
  EXPRESS_PACES,
  type ExpressPace,
  isMastered,
  journeyStars,
  parseExpressPace,
  STEAM_STREAK,
} from './express-rounds';
import { type Arrival, ExpressScores, LINE_PIECES } from './express-scores';
import { EXPRESS_MUSIC } from './express-music';
import { ExpressSounds } from './express-sounds';
import { CRATES, FIELDS, isFull, MIDDLE, type Square, wrongSides } from './express-squares';
import { isAnimal, isLuggage } from './express-things';
import { clueText, measureText, theThing, thingName } from './express-words';

/** The child thinks; or every clue is kept and the train is under way. */
type Phase = 'think' | 'ride';
type RewardKind = 'fit' | 'first' | 'steam' | 'big';

/** What the station says after a try or a look at the lamp. */
interface Note {
  readonly kind: 'slip' | 'lamp';
  readonly text: string;
}

interface Round extends Journey {
  /** Counts the journeys, so the scene never takes a new riddle for the old one. */
  readonly nr: number;
  readonly index: number;
  readonly phase: Phase;
  readonly board: Board;
  readonly picked: Item | null;
  /** The pencil: a tap on a carriage writes "not here" instead of seating somebody. */
  readonly pencil: boolean;
  /** Clues the child has ticked off itself. */
  readonly ticks: ReadonlySet<number>;
  /** The clue to look at: its passenger speaks up again, or the lamp shines on it. */
  readonly look: number | null;
  readonly speaking: boolean;
  /** The clue the child wants to cross out, and those that turned out to be needed. */
  readonly struck: number | null;
  readonly needed: readonly number[];
  /** The puzzle square as it is filled in, the field being filled, and a side that is not right. */
  readonly square: Square;
  readonly field: number | null;
  readonly fresh: boolean;
  readonly side: number | null;
  readonly note: Note | null;
  readonly slips: number;
  readonly late: boolean;
  readonly score: number;
  readonly gain: number;
  readonly tags: readonly ExpressMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each train left first try. */
  readonly results: readonly boolean[];
  /** The crates of each square as the child filled them. */
  readonly answers: Readonly<Record<number, Square>>;
  readonly complete: boolean;
  readonly arrival: Arrival | null;
  readonly cheers: number;
  readonly slipCount: number;
}

const PACE_KEY = 'feenland.express-pace.v1';
const BANNER_TIME = 2600;
/** How long the train is under way before the next stop comes by itself. */
const RIDE_TIME = 5600;
const HURRY_SECONDS = 8;
/** No number of a puzzle square is bigger. */
const MOST = 19;

@Component({
  selector: 'app-express',
  imports: [
    CoachDialog,
    CollectionRow,
    DragToZone,
    ExpressCluePicture,
    ExpressDemo,
    ExpressFaceIcon,
    ExpressLine,
    ExpressMap,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    NgTemplateOutlet,
    NumberPad,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, ExpressSounds],
  templateUrl: './express.html',
  styleUrls: [
    './express.css',
    './express-play.css',
    './express-train.css',
    './express-clues.css',
    './express-motion.css',
  ],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class Express {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(ExpressSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(ExpressScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly pieces = LINE_PIECES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => expressStage(this.params()?.get('id')) ?? expressStages[0]!,
  );
  protected readonly levelId = computed(() => `express-${this.stage().stage}`);
  /** Where the level comes in the game, from 1; its number in the address is only its name. */
  protected readonly position = computed(() => expressStages.indexOf(this.stage()) + 1);
  protected readonly info = computed(() => EXPRESS_ORDER[this.position() - 1]!);
  protected readonly levelLinks = expressStages.map(({ stage }, index) => ({
    stage,
    position: index + 1,
    route: ['/adventure', `express-${stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = expressStages[this.position()];
    return next ? ['/adventure', `express-${next.stage}`] : null;
  });

  private rounds = 0;
  protected readonly round = linkedSignal<Round>(() => this.freshRound());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = EXPRESS_PACES;
  protected readonly pace = saved(PACE_KEY, parseExpressPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => {
    this.patch({ late: true });
    this.sounds.play('late');
  });
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly clockTotal = this.clock.total;
  protected readonly clockShare = this.clock.share;
  protected readonly onTime = computed(() => this.round().tags.includes('onTimeTag'));
  protected readonly banner = signal<ExpressMessageKey | null>(null);
  /** What the last tap did, for whoever does not see it. */
  protected readonly said = signal('');

  protected readonly coachOpen = signal(false);
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TRAINS);
  private readonly idle = signal(false);
  private readonly sequence = new Sequence();

  // ---- The riddle ------------------------------------------------------------------------------

  protected readonly riddle = computed<Riddle>(() => this.round().riddles[this.round().index]!);
  /** The riddle with passengers, or null at a freight train. */
  protected readonly seating = computed<SeatRiddle | null>(() => {
    const riddle = this.riddle();
    return riddle.mode === 'seat' ? riddle : null;
  });
  protected readonly freight = computed<SquareRiddle | null>(() => {
    const riddle = this.riddle();
    return riddle.mode === 'square' ? riddle : null;
  });
  protected readonly riding = computed(() => this.round().phase === 'ride');
  protected readonly big = computed(() => this.round().index === this.round().riddles.length - 1);
  protected readonly steam = computed(() => this.round().streak >= STEAM_STREAK);
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  protected readonly spare = computed(() => this.seating()?.spare != null);

  private readonly groups = computed(() => {
    const riddle = this.seating();
    return riddle ? itemGroups(riddle) : [];
  });
  /** Everything on the platform and in the train has a spot of its own to go back to. */
  private readonly spots = computed(() => this.groups().flat());
  private groupOf(item: Item): readonly Item[] {
    return this.groups().find((group) => group.includes(item)) ?? [];
  }

  protected readonly canGo = computed(() => {
    if (this.riding()) return false;
    const { board, square, struck } = this.round();
    if (this.freight()) return isFull(square);
    return this.spare() ? struck !== null : isSeated(board, this.groups());
  });

  protected readonly question = computed((): ExpressMessageKey => {
    const freight = this.freight();
    if (freight) {
      if (freight.like !== null) return 'askLike';
      if (freight.kind === 'middle') return 'askMiddle';
      return freight.kind === 'sums' ? 'askSums' : freight.kind === 'some' ? 'askSome' : 'askSigns';
    }
    const { theme, fib, clues } = this.seating()!;
    if (fib !== null) return 'askFib';
    const [first] = clues;
    if (first?.kind === 'overtake' && first.ask.type === 'before') return 'askBefore';
    if (this.spare()) return 'askSpare';
    const asks = {
      train: 'askSeat',
      luggage: 'askLuggage',
      line: 'askLine',
      height: 'askHeight',
      weight: 'askWeight',
      race: 'askRace',
      you: 'askYou',
    } as const;
    return asks[theme];
  });

  protected readonly clues = computed(() => {
    const riddle = this.seating();
    if (!riddle) return [];
    const { ticks, look, speaking, struck, needed } = this.round();
    return riddle.clues.map((clue, index) => ({
      index,
      clue,
      /** Luggage does not talk: the station speaks for it. */
      face: isLuggage(clue.who) ? null : clue.who,
      text: clueText(this.i.locale(), clue, riddle.theme),
      ticked: ticks.has(index),
      look: look === index,
      speaking: look === index && speaking,
      struck: struck === index || (this.riding() && riddle.fib === index),
      needed: needed.includes(index),
    }));
  });

  // ---- The scene -------------------------------------------------------------------------------------

  private readonly board = viewChild<ElementRef<HTMLElement>>('boardBox');
  protected readonly boxWidth = signal(0);
  protected readonly boxHeight = signal(0);
  protected readonly view = computed(() => {
    const riddle = this.riddle();
    return viewFor(this.boxWidth(), this.boxHeight(), {
      mode: riddle.mode,
      size: riddle.mode === 'seat' ? riddle.setting.size : 1,
      side: this.round().engine,
      bags: riddle.mode === 'seat' && riddle.theme === 'luggage',
      inset: this.timed() ? trackInset(this.boxHeight()) : 0,
    });
  });
  protected readonly frontAt = computed(() => frontSpot(this.view()));

  protected readonly frame = computed<ExpressFrame>(() => {
    const round = this.round();
    const riddle = this.riddle();
    const seating = this.seating();
    const { board, look, picked } = round;
    const who = seating && look !== null ? seating.clues[look]!.who : null;
    const base = {
      riddle: round.nr * 100 + round.index,
      stop: round.index,
      side: round.engine,
      speaking: round.speaking ? who : null,
      picked,
      riding: this.riding(),
      clock: this.timed() && this.clockTotal() > 0 && !this.riding() ? this.clockShare() : null,
      // Switched off, the clock takes its evening along.
      late: this.timed() && round.late && !this.riding(),
      timed: this.timed(),
      steam: this.steam(),
      big: this.big(),
      finished: round.complete,
      cheers: round.cheers,
      slips: round.slipCount,
    };
    if (riddle.mode === 'square')
      return {
        ...base,
        mode: 'square',
        size: 1,
        riders: [],
        bags: [],
        spots: 0,
        numbers: round.square,
      };
    return { ...base, mode: 'seat', numbers: null, ...placesOf(riddle, board) };
  });
  protected readonly loadWorld = earlyWorld<ExpressFrame>(() =>
    import('./express-world').then((m) => m.ExpressWorld),
  );
  private readonly scene = viewChild<ThreeStage<ExpressFrame>>('scene');

  /** The carriages as buttons over the scene, with what the child has written on them. */
  protected readonly cars = computed(() => {
    const riddle = this.seating();
    if (!riddle) return [];
    const view = this.view();
    const { board, picked } = this.round();
    const [riders = [], bags] = this.groups();
    const { theme, setting } = riddle;
    return Array.from({ length: setting.size }, (_, car) => {
      const rider = inCar(board, riders, car);
      const bag = bags ? inCar(board, bags, car) : null;
      const animal = riddle.cars[car];
      const name =
        theme === 'race' || theme === 'you'
          ? this.t('carPlace', { n: car + 1 })
          : this.t('carNumber', { n: car + 1 });
      const inside = [
        ...(animal ? [this.itemName(animal)] : []),
        ...(rider ? [this.itemName(rider)] : []),
      ];
      const notes = this.spots().filter((item) => board.notes.has(noteKey(item, car)));
      const label = [
        inside.length
          ? this.t('carHas', { car: name, who: inside.join(', ') })
          : this.t('carEmpty', { car: name }),
        ...(notes.length
          ? [this.t('carNotes', { who: notes.map((item) => this.itemName(item)).join(', ') })]
          : []),
      ].join('. ');
      const roof = this.t('roof', { car: name });
      return {
        car,
        rider,
        bag,
        box: carBox(view, car),
        plate: plateBox(view, car),
        roof: bags ? roofBox(view, car) : null,
        roofLabel: bag
          ? this.t('carHas', { car: roof, who: this.itemName(bag) })
          : this.t('carEmpty', { car: roof }),
        label,
        number: theme === 'race' || theme === 'you' ? car + 1 : null,
        tag: rider && isTag(rider) ? this.tagLines(rider) : null,
        notes: notes.map((item) => ({ item, face: this.faceOf(item), text: this.shortTag(item) })),
        pickedHere: picked !== null && (picked === rider || picked === bag),
      };
    });
  });
  /** Everybody still on the platform. */
  protected readonly waiting = computed(() => {
    const view = this.view();
    const { board, picked } = this.round();
    const spots = this.spots();
    return spots.flatMap((item, index) =>
      board.seats[item] !== undefined
        ? []
        : [
            {
              item,
              box: waitBox(view, index, spots.length),
              label: this.t('waits', { who: this.itemName(item) }),
              face: this.faceOf(item),
              tag: isTag(item) ? this.tagLines(item) : null,
              picked: picked === item,
            },
          ],
    );
  });
  /** The one who was picked up sits in the train and could go back to the platform. */
  protected readonly canLeave = computed(() => {
    const { picked, board } = this.round();
    return picked !== null && board.seats[picked] !== undefined && !this.riding();
  });

  /** Everybody sits: what the station says may lie over the empty platform. */
  protected readonly roomBelow = computed(() => !this.waiting().length && !this.canLeave());

  protected readonly fields = computed(() => {
    const freight = this.freight();
    if (!freight) return [];
    const view = this.view();
    const { square, field, side } = this.round();
    return FIELDS.slice(0, freight.given.length).map((at) => {
      const value = square[at] ?? null;
      const name = this.t(FIELD_KEYS[at]!);
      return {
        at,
        box: fieldBox(view, at),
        value,
        given: freight.given[at] !== null,
        active: field === at,
        flagged: side === at,
        crate: at < 4,
        middle: at === MIDDLE,
        label:
          value === null
            ? this.t('fieldGap', { field: name })
            : this.t('fieldIs', { field: name, n: value }),
      };
    });
  });
  protected readonly typed = computed(() => {
    const { square, field } = this.round();
    return field === null || square[field] === null ? '' : `${square[field]}`;
  });
  /** The crates of the wagon before with the same signs: these are not wanted again. */
  protected readonly earlier = computed(() => {
    const like = this.freight()?.like;
    if (like == null) return null;
    const answer = this.round().answers[like] ?? this.freight()!.numbers;
    return CRATES.map((at) => answer[at]!);
  });

  /**
   * What wears the ring that says "here": everybody on the platform, the whole train, all the
   * clues or the Go button. It never narrows down to one choice.
   */
  protected readonly nextTap = computed(() => {
    const { complete, picked, board, square } = this.round();
    if (!this.started() || complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    if (this.riding()) return 'next';
    if (this.spare()) return this.canGo() ? 'go' : 'clues';
    if (this.freight()) return isFull(square) ? 'go' : 'pad';
    if (isSeated(board, this.groups())) return this.idle() ? 'go' : null;
    return picked === null ? 'platform' : 'train';
  });

  // ---- Results -------------------------------------------------------------------------------------

  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  private readonly ownRiddles = computed(
    () => this.round().comebackOf.filter((of) => of === null).length,
  );
  protected readonly stars = computed(() => journeyStars(this.firstTries(), this.ownRiddles()));
  /** For the play history: the journey's own riddles; one that came back does not count again. */
  private readonly counts = computed(() => {
    const { results, comebackOf } = this.round();
    const own = results.filter((_, index) => comebackOf[index] === null);
    return roundCounts(own.filter(Boolean).length, own.length);
  });
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...this.counts(),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** One stop per riddle in the bar; second chances join before the last one. */
  protected readonly stops = computed(() => {
    const { riddles, comebackOf } = this.round();
    return riddles.map((_, index) => {
      const of = comebackOf[index];
      const big = index === riddles.length - 1;
      return {
        index,
        big,
        comeback: of !== null,
        key: big ? 'big' : of !== null ? `back${of}` : `stop${index}`,
      };
    });
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!this.riding() || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, ExpressMessageKey> = {
      fit: 'rewardFit',
      first: 'rewardFirst',
      steam: 'rewardSteam',
      big: 'rewardBig',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.steam() || this.big() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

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
        if (level === 0) this.music.play(EXPRESS_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons lie exactly over the train, whatever the size of its picture.
    afterRenderEffect((onCleanup) => {
      const box = this.board()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        this.boxWidth.set(entry?.contentRect.width ?? 0);
        this.boxHeight.set(entry?.contentRect.height ?? 0);
      });
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: ExpressMessageKey, values: Record<string, string | number> = {}) {
    return expressText(this.i.locale(), key, values);
  }
  /** Lays a button or a number over its place in the scene. */
  protected at({ left, top, width, height }: Box) {
    return {
      left: `${left}%`,
      top: `${top}%`,
      width: `${width}%`,
      height: `${height}%`,
    };
  }
  protected levelKey(stage: number) {
    return `express${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as ExpressMessageKey;
  }
  protected pieceKey(piece: number) {
    return `piece${piece}` as ExpressMessageKey;
  }

  /** What an item is called: "Bear", "Umbrella", "You", "1 m 40 cm". */
  protected itemName(item: Item): string {
    if (isTag(item)) return measureText(this.seating()!.theme, this.tagValue(item));
    return item === 'you' ? this.t('you') : thingName(this.i.locale(), item);
  }
  private tagValue(item: `tag${number}`): number {
    return this.seating()!.setting.values![tagRank(item)]!;
  }
  /** "1 m" over "40 cm": two short lines fit on a carriage. */
  private tagLines(item: `tag${number}`): readonly string[] {
    const value = this.tagValue(item);
    return this.seating()!.theme === 'height' ? ['1 m', `${value} cm`] : [`${value}`, 'kg'];
  }
  private shortTag(item: Item): string | null {
    return isTag(item) ? `${this.tagValue(item)}` : null;
  }
  private faceOf(item: Item) {
    return isTag(item) ? null : item;
  }

  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: clockSeconds(option.id, this.round().riddles[0]!) }),
    })),
  );
  protected selectPace(pace: ExpressPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.clock.clear();
  }

  // ---- The journey ----------------------------------------------------------------------------------

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.clock.clear();
    this.round.set(this.freshRound());
    this.levelCompletion.reset();
    this.started.set(true);
    this.music.play(EXPRESS_MUSIC, 1);
    this.sounds.play('start');
    this.begin();
  }

  /** The train stands at the platform: the child's turn, and the clock starts once per riddle. */
  private begin() {
    this.said.set('');
    this.clock.clear();
    this.clock.start(clockSeconds(this.pace(), this.riddle()));
    this.armIdle();
    this.focus('.wait, .field, .clue');
  }

  // ---- Seating ------------------------------------------------------------------------------------------

  private get free() {
    return !this.riding() && !this.round().complete;
  }

  /** Picks somebody up, or puts them down again. */
  protected pick(item: Item) {
    if (!this.free) return;
    const { picked } = this.round();
    const next = picked === item ? null : item;
    this.sounds.play(next ? 'pick' : 'out');
    this.patch({ picked: next, speaking: false });
    if (next) this.said.set(this.t('picked', { who: this.itemName(item) }));
  }

  /** A tap on a carriage: whoever is picked up goes in, or who sits there is picked up. */
  protected tapCar(car: number, roof = false) {
    if (!this.free) return;
    const { picked, board } = this.round();
    if (picked !== null) {
      this.put(picked, car);
      return;
    }
    const [riders = [], bags = []] = this.groups();
    const inside = inCar(board, roof ? bags : riders, car);
    if (inside !== null) this.pick(inside);
  }

  /** Seats an item, or notes "not here" while the pencil is out. */
  protected put(item: Item, car: number) {
    if (!this.free) return;
    const { board, pencil, note } = this.round();
    const place = this.placeName(car);
    if (pencil) {
      const next = toggleNote(board, item, car);
      this.sounds.play('pencil');
      this.patch({ board: next, picked: item });
      this.said.set(
        next.notes.has(noteKey(item, car))
          ? `${place}. ${this.t('carNotes', { who: this.itemName(item) })}`
          : place,
      );
      return;
    }
    const next = seat(board, this.groupOf(item), item, car);
    this.sounds.play('seat', car);
    this.patch({
      board: next,
      picked: null,
      speaking: false,
      note: note?.kind === 'lamp' ? null : note,
    });
    this.said.set(this.t('carHas', { car: place, who: this.itemName(item) }));
  }
  private placeName(car: number) {
    const theme = this.seating()?.theme;
    return this.t(theme === 'race' || theme === 'you' ? 'carPlace' : 'carNumber', { n: car + 1 });
  }

  protected leave(item = this.round().picked) {
    if (!this.free || item === null) return;
    this.sounds.play('out');
    this.patch({ board: takeOut(this.round().board, item), picked: null, speaking: false });
    this.said.set(this.t('waits', { who: this.itemName(item) }));
  }

  /** While a drag is on its way, the one being dragged counts as picked up. */
  protected dragging(item: Item | null, point: DropPoint | null) {
    if (item && point && this.free && this.round().picked !== item) this.patch({ picked: item });
  }
  /** Let go over a carriage they get in; anywhere else they are back on the platform. */
  protected drop(item: Item | null, { x, y }: DropPoint, zone: HTMLElement) {
    if (!item || !this.free) return;
    const { left, top, width, height } = zone.getBoundingClientRect();
    const car = carAt(this.view(), ((x - left) / width) * 100, ((y - top) / height) * 100);
    if (car !== null) this.put(item, car);
    else if (this.round().board.seats[item] !== undefined) this.leave(item);
    else this.patch({ picked: null });
  }

  protected togglePencil() {
    if (!this.free) return;
    this.sounds.play('key');
    this.patch({ pencil: !this.round().pencil });
  }

  /** Everybody out, all crates empty, or the last-clue train as it stood at first. */
  protected clear() {
    if (!this.free) return;
    this.sounds.play('out');
    const riddle = this.riddle();
    if (riddle.mode === 'square')
      this.patch({ square: riddle.given, field: firstGap(riddle.given), fresh: true, side: null });
    else
      this.patch({
        board: this.spare() ? boardOf(riddle, riddle.solution) : clearBoard(this.round().board),
        picked: null,
        speaking: false,
      });
    this.said.set(this.t(riddle.mode === 'square' ? 'toolErase' : 'allOut'));
  }

  // ---- The clues ------------------------------------------------------------------------------------------

  protected tapClue(index: number) {
    if (!this.free) return;
    const { ticks, struck, needed } = this.round();
    this.sounds.play('key');
    if (this.spare()) {
      if (!needed.includes(index)) this.patch({ struck: struck === index ? null : index });
      return;
    }
    const next = new Set(ticks);
    if (!next.delete(index)) next.add(index);
    this.patch({ ticks: next });
  }

  /** The lamp shines on the clue that helps now. It never says whether the train is right. */
  protected shine() {
    if (!this.free) return;
    this.sounds.play('lamp');
    const riddle = this.riddle();
    if (riddle.mode === 'square') {
      this.patch({ note: { kind: 'lamp', text: this.t(squareHint(riddle)) } });
      return;
    }
    if (this.spare()) {
      this.patch({ note: { kind: 'lamp', text: this.t('lampSpare') } });
      return;
    }
    if (riddle.fib !== null) {
      this.patch({ note: { kind: 'lamp', text: this.t('lampFib') } });
      return;
    }
    const look = nextClue(riddle, seatingOf(riddle, this.round().board));
    this.patch({
      look,
      speaking: false,
      note: { kind: 'lamp', text: this.t(look === null ? 'lampAll' : 'lampClue') },
    });
  }

  // ---- The puzzle square --------------------------------------------------------------------------------------

  protected tapField(at: number) {
    const freight = this.freight();
    if (!freight || !this.free || freight.given[at] !== null) return;
    this.sounds.play('key');
    this.patch({ field: at, fresh: true, side: null });
  }
  protected digit(digit: number) {
    const { field, square, fresh } = this.round();
    if (!this.freight() || !this.free || field === null) return;
    const longer = fresh ? digit : (square[field] ?? 0) * 10 + digit;
    this.write(field, longer > MOST ? digit : longer);
    this.patch({ fresh: false, side: null });
    this.sounds.play('number', digit);
  }
  protected erase() {
    const { field, square } = this.round();
    if (!this.freight() || !this.free || field === null || square[field] === null) return;
    const value = square[field];
    this.write(field, value > 9 ? Math.floor(value / 10) : null);
    this.sounds.play('out');
  }
  /** On to the next empty field, or from the last one straight to the Go button. */
  protected nextField() {
    const { field, square } = this.round();
    if (!this.freight() || !this.free) return;
    this.sounds.play('key');
    const next = firstGap(square, field ?? 0);
    this.patch({ field: next ?? field, fresh: true });
    if (next === null) this.focus('.go');
  }
  private write(at: number, value: number | null) {
    this.patch({
      square: this.round().square.map((one, index) => (index === at ? value : one)),
    });
  }

  // ---- Sending the train off ---------------------------------------------------------------------------------------

  protected send() {
    if (!this.canGo()) {
      // The button never stays silent: it says what is still missing.
      if (!this.free) return;
      this.sounds.play('key');
      const missing = this.spare() ? 'sparePick' : this.freight() ? 'crateFirst' : 'seatFirst';
      this.patch({ note: { kind: 'lamp', text: this.t(missing) }, speaking: false });
      return;
    }
    const riddle = this.riddle();
    if (riddle.mode === 'square') this.sendFreight(riddle);
    else if (riddle.spare !== null) this.strike(riddle);
    else if (riddle.fib !== null) this.sendMuddled(riddle);
    else {
      const seating = seatingOf(riddle, this.round().board);
      if (riddle.clues.every((clue) => holds(clue, seating, riddle.setting))) this.solved();
      else this.speakUp(riddle);
    }
  }

  /** One clue may be broken, the one that is mixed up: with it, only one train is left. */
  private sendMuddled({ clues, setting, ...riddle }: SeatRiddle) {
    const seating = seatingOf({ clues, setting, ...riddle }, this.round().board);
    if (clues.filter((clue) => !holds(clue, seating, setting)).length === 1) return this.solved();
    const text = this.t(this.round().slips > 0 ? 'hintFib' : 'slipFib');
    this.slip({ look: null, speaking: false, note: { kind: 'slip', text } });
  }

  /** Somebody's clue is not kept: they say it again. From the second time on, what it means. */
  private speakUp(riddle: SeatRiddle) {
    const look = brokenClue(riddle, seatingOf(riddle, this.round().board))!;
    const clue = riddle.clues[look]!;
    const text =
      this.round().slips > 0 ? this.t(wordHint(clue, riddle.theme)) : this.sayAgain(clue, riddle);
    this.slip({ look, speaking: true, note: { kind: 'slip', text } });
  }
  private sayAgain(clue: Clue, { theme }: SeatRiddle): string {
    if (clue.kind === 'overtake') return this.t('youAgain');
    const { who } = clue;
    const lead = isAnimal(who)
      ? this.t('speaksAgain', { The: theThing(this.i.locale(), who) })
      : this.t('masterAgain');
    return `${lead} ${clueText(this.i.locale(), clue, theme)}`;
  }

  /** Without the clue the child crossed out, everybody could sit in another way: here is one. */
  private strike(riddle: SeatRiddle) {
    const struck = this.round().struck!;
    if (struck === riddle.spare) {
      this.patch({ board: boardOf(riddle, riddle.solution) });
      this.solved();
      return;
    }
    this.slip({
      struck: null,
      needed: [...this.round().needed, struck],
      board: boardOf(riddle, otherSeating(riddle, struck)),
      look: struck,
      speaking: true,
      note: { kind: 'slip', text: this.t('spareNeeded') },
    });
  }

  private sendFreight(riddle: SquareRiddle) {
    const { square, slips } = this.round();
    const [side] = wrongSides(square);
    if (side !== undefined) {
      this.slip({
        side,
        note: {
          kind: 'slip',
          text: this.t(slips > 0 || side === MIDDLE ? squareHint(riddle) : 'slipSide'),
        },
      });
      return;
    }
    const before = this.earlier();
    if (before && CRATES.every((at) => square[at] === before[at])) {
      // Right, but asked for once more: that is no mistake, only not done yet.
      this.sounds.play('oops');
      this.patch({ note: { kind: 'lamp', text: this.t('likeSame') } });
      return;
    }
    this.solved();
  }

  private slip(change: Partial<Round>) {
    const { slips, slipCount } = this.round();
    this.sounds.play('oops');
    this.patch({
      picked: null,
      ...change,
      slips: slips + 1,
      slipCount: slipCount + 1,
      streak: 0,
    });
    this.said.set('');
  }

  private solved() {
    const round = this.round();
    const firstTry = round.slips === 0;
    const onTime = this.timed() && this.clockTotal() > 0 && !round.late;
    this.clock.stop();
    const steam = round.streak >= STEAM_STREAK && firstTry;
    const big = this.big();
    const gain = departurePoints({ firstTry, onTime, steam, big }) + this.chain.add(onTime);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: ExpressMessageKey[] = [];
    if (firstTry && this.comeback()) tags.push('comebackTag');
    else if (firstTry && (steam || big)) tags.push('firstTryTag');
    if (onTime) tags.push('onTimeTag');
    const { riddles, comebackOf } = firstTry
      ? round
      : withComeback(this.stage(), round, round.index);
    this.patch({
      riddles,
      comebackOf,
      phase: 'ride',
      picked: null,
      pencil: false,
      look: null,
      speaking: false,
      field: null,
      side: null,
      note: null,
      score: round.score + gain,
      gain,
      tags,
      reward: big ? 'big' : steam ? 'steam' : firstTry ? 'first' : 'fit',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      answers: this.freight() ? { ...round.answers, [round.index]: round.square } : round.answers,
      cheers: round.cheers + 1,
    });
    if (this.guide.add() >= GUIDED_TRAINS) this.learning.set(false);
    this.said.set('');
    this.sounds.play('whistle', streak);
    this.sounds.play('chuff', 0, 0.9);
    if (streak === STEAM_STREAK) this.sounds.play('steam', 0, 1.1);
    this.sequence.after(RIDE_TIME, () => this.next());
    this.focus('button.next');
  }

  protected next() {
    const round = this.round();
    if (round.phase !== 'ride' || round.complete) return;
    this.sequence.stop();
    if (round.index + 1 < round.riddles.length) {
      const index = round.index + 1;
      this.patch(this.standing(round.riddles, index));
      this.sounds.play('arrive');
      if (index === round.riddles.length - 1) {
        this.showBanner('bigBanner');
        this.sounds.play('big', 0, 0.5);
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      else if (round.streak === STEAM_STREAK) this.showBanner('steamBanner');
      this.begin();
      return;
    }
    this.levelCompletion.record();
    const arrival = this.scores.finish(this.levelId(), round.score, this.stars());
    this.patch({ complete: true, reward: null, arrival });
    const after = this.music.win(this.stars()) / 1000;
    if (arrival.best) this.sounds.play('best', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Digits fill the crates or name a carriage; Backspace takes back; Enter goes on. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!this.started() || this.coachOpen() || this.round().complete) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    const { picked } = this.round();
    if (/^\d$/.test(event.key)) {
      const digit = Number(event.key);
      if (this.freight()) this.digit(digit);
      else if (picked !== null && digit >= 1 && digit <= this.view().size)
        this.put(picked, digit - 1);
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      if (this.freight()) this.erase();
      else if (this.canLeave()) this.leave();
    } else if (event.key === 'Escape' && picked !== null) this.pick(picked);
    else if (event.key === 'Enter' && !event.repeat && this.freight() && !this.round().fresh) {
      // A number typed on a crate: Enter goes on to the next one, wherever the focus is.
      if (target?.closest('button:not(.field), a')) return;
      event.preventDefault();
      this.nextField();
      this.focus('.field.is-active, .go');
    } else if (event.key === 'Enter' && !event.repeat && !target?.closest('button, a')) {
      event.preventDefault();
      if (this.riding()) this.next();
      else if (this.freight() && !this.canGo()) this.nextField();
      else this.send();
    }
  }

  // ---- Status ------------------------------------------------------------------------------------------------

  protected readonly status = computed(() => {
    const round = this.round();
    if (this.riding()) {
      const fib = this.seating()?.fib ?? null;
      if (fib !== null) {
        const { who } = this.seating()!.clues[fib]!;
        if (isAnimal(who)) return this.t('statusFib', { The: theThing(this.i.locale(), who) });
      }
      if (round.slips === 0) return this.t(this.comeback() ? 'statusBackWon' : 'statusFirst');
      if (round.comebackOf.includes(round.index)) return this.t('statusBack');
      return this.t(this.freight() ? 'statusSquare' : 'statusFit');
    }
    return this.timed() && round.late && !round.note ? this.t('statusLate') : '';
  });

  // ---- Helpers -------------------------------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started() && !this.round().complete)
      this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sequence.hold();
    this.clock.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.clock.release('coach');
    this.sequence.release();
    this.armIdle();
    this.focus('.help');
  }

  private showBanner(key: ExpressMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  protected sceneReady() {
    return this.scene()?.ready() ?? false;
  }

  private stopTimers() {
    this.sequence.stop();
    clearTimeout(this.idleTimer);
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(
          selector
            .split(',')
            .map((part) => `${part.trim()}:not([disabled], [aria-disabled='true'])`)
            .join(', '),
        )
        ?.focus({ preventScroll: true }),
    );
  }

  /** Riddle `index` as the child finds it. */
  private standing(riddles: readonly Riddle[], index: number) {
    const riddle = riddles[index]!;
    const square = riddle.mode === 'square' ? riddle.given : [];
    return {
      index,
      phase: 'think',
      board:
        riddle.mode === 'seat' && riddle.spare !== null
          ? boardOf(riddle, riddle.solution)
          : emptyBoard,
      picked: null,
      pencil: false,
      ticks: new Set<number>(),
      look: null,
      speaking: false,
      struck: null,
      needed: [],
      square,
      field: firstGap(square),
      fresh: true,
      side: null,
      note: null,
      slips: 0,
      late: false,
      gain: 0,
      tags: [],
      reward: null,
    } satisfies Partial<Round>;
  }

  private freshRound(): Round {
    const journey = createJourney(this.stage());
    return {
      ...journey,
      ...this.standing(journey.riddles, 0),
      nr: ++this.rounds,
      score: 0,
      streak: 0,
      bestStreak: 0,
      results: [],
      answers: {},
      complete: false,
      arrival: null,
      cheers: 0,
      slipCount: 0,
    };
  }
}

const FIELD_KEYS = [
  'crate0',
  'crate1',
  'crate2',
  'crate3',
  'sign4',
  'sign5',
  'sign6',
  'sign7',
  'sign8',
] as const;

/** The first empty field after `from`, going round; null when every number is there. */
function firstGap(square: Square, from = -1): number | null {
  const gaps = FIELDS.filter((at) => square[at] === null);
  return gaps.find((at) => at > from) ?? gaps[0] ?? null;
}
