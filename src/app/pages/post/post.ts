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
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { type CardFace, PostCard } from './post-card';
import { PostDemo } from './post-demo';
import {
  add,
  canAdd,
  canShift,
  type Desk,
  drop,
  emptyDesk,
  markAt,
  type PileCard,
  shift,
  swap,
  takeOut,
} from './post-desk';
import type { Flying, PostFrame } from './post-frame';
import { GUIDE_KEY, GUIDED_LETTERS, IDLE_GUIDE } from './post-guide';
import { choiceHint, flightHint } from './post-hints';
import { PostHouse } from './post-house-icon';
import {
  createSack,
  type Letter,
  postStage,
  postStages,
  type Sack,
  withComeback,
} from './post-letters';
import { POST_CARDS, TOTAL_STAGES } from './post-levels';
import { PostMap } from './post-map';
import { type PostMessageKey, postText } from './post-messages';
import { PostPlan } from './post-plan';
import {
  isMastered,
  letterPoints,
  parsePostPace,
  POST_PACES,
  type PostPace,
  rainSeconds,
  roundStars,
  TAILWIND_STREAK,
} from './post-rounds';
import { ALL_STAMPS, PostScores, SERIES, type Stamp } from './post-scores';
import { Sequence } from '../../shared/sequence';
import { TimeChain } from '../../shared/time-chain';
import { PostSounds } from './post-sounds';
import { PostStamp } from './post-stamp';
import { PostStrip } from './post-strip';
import {
  cardsIn,
  type Closing,
  type Field,
  fieldName,
  type Flight,
  fly,
  houseAt,
  houseOf,
  isClosing,
  isMove,
  onPlan,
  POINTS,
  type Pose,
  type Step,
  type StepKind,
  timesOf,
  type Token,
  type Villager,
  waySoFar,
} from './post-village';
import { POST_MUSIC } from './post-music';

/** The child thinks, the dragon flies, the village makes something of a miss, the letter is there. */
type Phase = 'lay' | 'fly' | 'miss' | 'home';
/** What can be tapped in the pile: a card, or a number for the loop. */
type PileItem = PileCard | Exclude<Closing, 'close'>;
type RewardKind = 'fit' | 'first' | 'tailwind' | 'express';

interface Round extends Sack {
  /** Counts the rounds, so the village never takes a new letter for the old one. */
  readonly nr: number;
  readonly index: number;
  readonly phase: Phase;
  /** The dragon first shows the spoilt way by itself; that flight is not the child's. */
  readonly showing: boolean;
  /** The way on the desk; with gaps it is the given one and `fills` has the turns. */
  readonly desk: Desk;
  readonly fills: Readonly<Record<number, Token>>;
  readonly tried: readonly Villager[];
  readonly flight: Flight | null;
  /** The step being flown, or the last one; -1 before the first. */
  readonly step: number;
  readonly pose: Pose;
  readonly spin: number;
  readonly flying: Flying;
  readonly beat: number;
  readonly ms: number;
  readonly trail: readonly Field[];
  readonly slips: number;
  readonly hint: readonly PostMessageKey[];
  readonly rain: boolean;
  readonly score: number;
  readonly gain: number;
  readonly tags: readonly PostMessageKey[];
  readonly reward: RewardKind | null;
  /** The letter is there, and the child looks for a shorter way to it. */
  readonly again: boolean;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each letter delivered came home first try. */
  readonly results: readonly boolean[];
  readonly stamps: readonly Stamp[];
  readonly stamp: Stamp | null;
  readonly complete: boolean;
  readonly cheers: number;
  readonly slipCount: number;
}

const PACE_KEY = 'feenland.post-pace.v1';
const BANNER_TIME = 2600;
/** How long the thank-you stays before the next letter comes by itself. */
const HOME_TIME = 5200;
/** How long the village makes something of a miss, and how long the way back takes. */
const MISS_TIME = 1900;
const BACK_TIME = 900;
const GLIDE_TIME = 1300;
/** A whole flight takes about this long, whatever its length; one card never too short or long. */
const FLIGHT_TIME = 7200;
const CARD_TIME = { least: 420, most: 720 };
/** A turn is a little shorter than a card, the slide over the rainbow longer. */
const PACE_OF: Partial<Record<StepKind, number>> = { left: 0.85, right: 0.85, slid: 1.7 };
const HURRY_SECONDS = 6;
/** A short way has nothing to shorten; from here on the shortest one earns a little extra. */
const WORTH_SHORTENING = 5;
/** After this many misses with a letter every card shows on the map again. */
const STUCK = 2;

const NAMES: Readonly<Record<Token | 'gap', PostMessageKey>> = {
  ahead: 'cardAhead',
  left: 'cardLeft',
  right: 'cardRight',
  open: 'cardLoop',
  close: 'cardLoopEnd',
  north: 'cardNorth',
  east: 'cardEast',
  south: 'cardSouth',
  west: 'cardWest',
  pack: 'cardPack',
  x2: 'cardTimes',
  x3: 'cardTimes',
  x4: 'cardTimes',
  x5: 'cardTimes',
  gap: 'cardGap',
};
const LETTERS = ['pointNorth', 'pointEast', 'pointSouth', 'pointWest'] as const;
/** A number for a loop that is laid already; `close` belongs to the card that has its 3. */
const isNumber = (one: string): one is Exclude<Closing, 'close'> =>
  one !== 'close' && isClosing(one);
const WAYS = ['way0', 'way1', 'way2', 'way3'] as const;

@Component({
  selector: 'app-post',
  imports: [
    CoachDialog,
    CollectionRow,
    DragToZone,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    PostCard,
    PostDemo,
    PostHouse,
    PostMap,
    PostPlan,
    PostStamp,
    PostStrip,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, PostSounds],
  templateUrl: './post.html',
  styleUrls: [
    './post.css',
    './post-play.css',
    './post-desk.css',
    './post-motion.css',
    './post-fit.css',
  ],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class Post {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(PostSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PostScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly allStamps = ALL_STAMPS;
  protected readonly series = SERIES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => postStage(this.params()?.get('id')) ?? postStage('post-1')!,
  );
  protected readonly levelId = computed(() => `post-${this.stage().stage}`);
  /** Its place in the game; the number in its id says only when it was made. */
  protected readonly place = computed(() => postStages.indexOf(this.stage()) + 1);
  protected readonly info = computed(() => POST_CARDS[this.place() - 1]!);
  protected readonly levelLinks = postStages.map(({ stage }, index) => ({
    stage,
    place: index + 1,
    route: ['/adventure', `post-${stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = postStages[this.place()];
    return next ? ['/adventure', `post-${next.stage}`] : null;
  });

  private rounds = 0;
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = POST_PACES;
  protected readonly pace = saved(PACE_KEY, parsePostPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clouds = countdown(() => {
    this.patch({ rain: true });
    this.sounds.play('rain');
  });
  protected readonly secondsLeft = this.clouds.secondsLeft;
  protected readonly skyTotal = this.clouds.total;
  protected readonly skyShare = this.clouds.share;
  protected readonly banner = signal<PostMessageKey | null>(null);
  protected readonly newBest = signal(false);
  /** What the last tap on the desk did, for whoever does not see it. */
  protected readonly said = signal('');

  protected readonly coachOpen = signal(false);
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_LETTERS);
  private readonly idle = signal(false);
  private readonly sequence = new Sequence();

  // ---- The letter on the desk --------------------------------------------------------------------

  protected readonly letter = computed<Letter>(() => this.round().letters[this.round().index]!);
  protected readonly mode = computed(() => this.letter().mode);
  protected readonly home = computed(() => houseOf(this.round().village, this.letter().to));
  protected readonly ended = computed(() => this.round().phase === 'home');
  /** Nobody can touch the desk: the dragon is on its way. */
  protected readonly busy = computed(() => {
    const { phase, showing } = this.round();
    return showing || phase === 'fly' || phase === 'home';
  });
  protected readonly express = computed(
    () => this.round().index === this.round().letters.length - 1,
  );
  protected readonly tailwind = computed(() => this.round().streak >= TAILWIND_STREAK);
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  /** The child lays cards here, in one way or another. */
  protected readonly laying = computed(
    () => this.mode() === 'lay' || this.mode() === 'mend' || this.mode() === 'gaps',
  );
  /** The child looks for a house on the plan, or for the house a place on the plan belongs to. */
  protected readonly planning = computed(() => this.mode() === 'plan' || this.mode() === 'spot');

  /** The way as it is flown; null while a card is still missing. */
  private readonly way = computed<readonly Token[] | null>(() => {
    const { given, gaps } = this.letter();
    const { desk, fills } = this.round();
    if (this.mode() === 'where') return given;
    if (this.mode() !== 'gaps') return desk.route;
    if (gaps.some((gap) => !fills[gap])) return null;
    return given.map((one, index) => fills[index] ?? one);
  });
  protected readonly tokens = computed<readonly (Token | 'gap')[]>(() => {
    const { given, gaps } = this.letter();
    const { desk, fills } = this.round();
    if (this.mode() === 'where') return given;
    if (this.mode() !== 'gaps') return desk.route;
    return given.map((one, index) => (gaps.includes(index) ? (fills[index] ?? 'gap') : one));
  });
  protected readonly tokenNames = computed(() =>
    this.tokens().map((token, index) =>
      this.t('cardPlace', { card: this.nameOf(token), n: index + 1 }),
    ),
  );
  /** The child says how often a loop goes round that is laid already. */
  protected readonly asksTimes = computed(() => this.letter().pile.some(isNumber));
  /** What is printed on the cards of this letter. */
  protected readonly face = computed<CardFace>(() => {
    const closing = this.tokens().find((one): one is Closing => one !== 'gap' && isClosing(one));
    return {
      letters: LETTERS.map((key) => this.t(key)),
      pack: this.letter().rules.pack ?? [],
      count: closing ? `${timesOf(closing)}` : this.asksTimes() ? '?' : '3',
    };
  });
  protected readonly mark = computed(() => {
    if (this.busy()) return null;
    if (this.mode() !== 'gaps') return this.round().desk.mark;
    // The gap the next turn goes into.
    const { fills, desk } = this.round();
    const { gaps } = this.letter();
    return desk.mark ?? gaps.find((gap) => !fills[gap]) ?? null;
  });
  private readonly flown = computed<Step | null>(() => {
    const { flight, step, phase } = this.round();
    return (phase === 'fly' || phase === 'miss') && step >= 0
      ? (flight?.steps[step] ?? null)
      : null;
  });
  /** The card being flown: it is lit, so the child sees which card makes which move. */
  protected readonly lit = computed(() => this.flown()?.token ?? null);
  protected readonly loopRound = computed(() => {
    const round = this.flown()?.round;
    const closing = this.way()?.find(isClosing);
    return round && closing ? `${round}/${timesOf(closing)}` : '';
  });
  protected readonly cards = computed(() => cardsIn(this.round().desk.route));
  protected readonly pile = computed(() =>
    this.letter().pile.map((token) => ({
      card: (token === 'open' ? 'loop' : token) as PileItem,
      token,
      name: this.nameOf(token),
    })),
  );
  protected readonly canFly = computed(() => {
    if (this.busy() || !this.laying()) return false;
    const way = this.way();
    return !!way && cardsIn(way) > 0;
  });
  /** Does the desk say how many cards there is room for? */
  protected readonly tight = computed(() => this.letter().loop || !!this.letter().rules.pack);
  protected readonly tools = computed(() => {
    const { desk } = this.round();
    const some = desk.route.length > 0;
    return {
      back: canShift(desk, -1),
      on: canShift(desk, 1),
      out: some,
      clear: some,
    };
  });
  /** There is a shorter way than the one that has just been flown, and the level is about that. */
  protected readonly shortenable = computed(
    () => this.ended() && this.letter().shows && this.cards() > this.letter().best,
  );

  protected readonly options = computed(() => {
    const { tried } = this.round();
    return this.letter().options.map((who) => ({
      who,
      name: this.t(who),
      tried: tried.includes(who),
      found: this.ended() && who === this.letter().to,
    }));
  });

  protected readonly question = computed((): PostMessageKey => {
    switch (this.mode()) {
      case 'gaps':
        return this.asksTimes() ? 'askTimes' : 'askGaps';
      case 'mend':
        return 'askMend';
      case 'where':
        return 'askWhere';
      case 'plan':
        return 'askPlan';
      case 'spot':
        return 'askSpot';
      default: {
        const { rules, stops, pile, pickups } = this.letter();
        if (stops.length) return 'askStops';
        if (rules.north !== undefined) return 'askCompass';
        if (rules.pack) return 'askPack';
        if (!pile.includes('right')) return 'askNoRight';
        if (!pile.includes('left')) return 'askNoLeft';
        if (this.round().village.rainbow) return 'askRainbow';
        switch (pickups.length) {
          case 0:
            return 'askLay';
          case 1:
            return 'askLooseOne';
          default:
            return 'askLoose';
        }
      }
    }
  });
  /** What the letter says: whose house it is, or only the name of its field. */
  protected readonly address = computed(() => {
    const { named, to } = this.letter();
    if (this.asksWho() && !this.ended()) return null;
    if (this.calls().length)
      return this.t('inOrder', {
        names: this.calls()
          .map((who) => this.t(who))
          .join(', '),
      });
    return named && !this.ended()
      ? this.t('addressField', { field: fieldName(this.home().at) })
      : this.t('address', { name: this.t(to) });
  });
  /** The houses of a mail round, in the order they are to be called at. */
  protected readonly calls = computed<readonly Villager[]>(() => {
    const { stops, to } = this.letter();
    return stops.length && !this.ended() ? [...stops, to] : [];
  });
  protected readonly homeField = computed(() => fieldName(this.home().at));
  /** The child is asked whose house it is, so nothing on the screen may say it. */
  private readonly asksWho = computed(() => this.mode() === 'where' || this.mode() === 'spot');

  // ---- The village -------------------------------------------------------------------------------

  /**
   * Where the cards laid so far lead. The first letters of a level that brings something new show
   * it, and it comes back for a letter that went wrong twice: it is the child's own way, never the
   * right one.
   */
  private readonly ghost = computed(() => {
    const { village, phase, showing, slips, desk } = this.round();
    const { steps, start, rules } = this.letter();
    if (this.mode() !== 'lay' || phase !== 'lay' || showing) return null;
    return steps || slips >= STUCK ? waySoFar(village, start, desk.route, rules) : null;
  });

  protected readonly frame = computed<PostFrame>(() => {
    const round = this.round();
    const letter = this.letter();
    const { flight, phase } = round;
    const picked = new Set(
      phase === 'lay'
        ? []
        : (flight?.steps.slice(0, round.step + 1).flatMap((one) => one.picked) ?? []),
    );
    const landed = phase === 'miss' || phase === 'home';
    const landing = phase === 'home' ? 'home' : landed ? (flight?.landing ?? null) : null;
    const end = houseAt(round.village, round.pose);
    const ghost = this.ghost();
    return {
      village: round.village,
      letter: round.nr * 100 + round.index,
      pose: round.pose,
      spin: round.spin,
      flying: round.flying,
      beat: round.beat,
      ms: round.ms,
      loose: letter.stops.length
        ? []
        : letter.pickups.map((at, index) => ({ at, taken: picked.has(index) })),
      stops: letter.stops.length
        ? [
            ...letter.stops.map((who, index) => ({ who, nr: index + 1, done: picked.has(index) })),
            { who: letter.to, nr: letter.stops.length + 1, done: phase === 'home' },
          ]
        : [],
      compass:
        letter.rules.north === undefined
          ? null
          : { north: letter.rules.north, letters: this.face().letters },
      to: this.ended() || (!this.asksWho() && !letter.named) ? letter.to : null,
      trail: ghost?.fields ?? round.trail,
      ghost,
      landing,
      door:
        phase === 'home' ? letter.to : landing === 'door' || landing === 'forgot' ? end!.who : null,
      names: letter.named,
      sky: this.timed() && this.skyTotal() > 0 && phase !== 'home' ? this.skyShare() : null,
      rain: round.rain && phase !== 'home',
      timed: this.timed(),
      tailwind: this.tailwind(),
      express: this.express(),
      finished: round.complete,
      cheers: round.cheers,
      slips: round.slipCount,
    };
  });
  protected readonly planMark = computed(() => (this.mode() === 'spot' ? this.home().at : null));
  protected readonly loadWorld = earlyWorld<PostFrame>(() =>
    import('./post-world').then((m) => m.PostWorld),
  );
  private readonly scene = viewChild<ThreeStage<PostFrame>>('scene');

  /** The village in words, field by field. */
  protected readonly boardWords = computed(() => {
    const { village } = this.round();
    const { start, pickups, stops, rules } = this.letter();
    const { rainbow } = village;
    const say = (key: PostMessageKey, values: Record<string, string>) => this.t(key, values);
    return [
      say('boardSay', { at: fieldName(start), way: this.t(WAYS[start.heading]) }),
      say('boardOffice', { at: fieldName(village.office) }),
      ...village.houses.map(({ who, at }) =>
        say('boardHouse', { name: this.t(who), at: fieldName(at) }),
      ),
      say('boardPond', { at: village.ponds.map(fieldName).join(', ') }),
      ...village.cats.map((at) => say('boardCat', { at: fieldName(at) })),
      ...village.winds.map(({ at, to }) =>
        say('boardWind', { at: fieldName(at), way: this.t(WAYS[to]) }),
      ),
      ...(rainbow
        ? [say('boardRainbow', { at: fieldName(rainbow[0]), field: fieldName(rainbow[1]) })]
        : []),
      ...(rules.north === undefined ? [] : [say('boardNorth', { way: this.t(WAYS[rules.north]) })]),
      ...(stops.length ? [] : pickups.map((at) => say('boardLoose', { at: fieldName(at) }))),
    ].join(' ');
  });

  /**
   * The plan in words, in its own squares: a turned plan names the pond and the post office where
   * they lie on the paper, which is what the drawing gives to go by.
   */
  protected readonly planWords = computed(() => {
    const { village } = this.round();
    const { turn } = this.letter();
    const mark = this.planMark();
    const names = (fields: readonly Field[]) =>
      // By square, never in the village's order: that would say which house is whose.
      fields
        .map((at) => fieldName(onPlan(at, turn)))
        .sort()
        .join(', ');
    return [
      ...(turn ? [this.t('planTurned') + '.'] : []),
      this.t('boardOffice', { at: names([village.office]) }),
      this.t('boardPond', { at: names(village.ponds) }),
      this.t('planHouses', { at: names(village.houses.map(({ at }) => at)) }),
      ...(mark ? [this.t('planStar', { at: names([mark]) })] : []),
    ].join(' ');
  });

  protected readonly hintText = computed(() =>
    this.round()
      .hint.map((key) => this.t(key))
      .join(' '),
  );

  /**
   * What wears the ring that says "here": the whole pile, all the houses, the whole plan or the
   * Fly button. It never narrows down to one choice, and never comes back once one was tried.
   */
  protected readonly nextTap = computed(() => {
    const round = this.round();
    if (!this.started() || round.complete || this.coachOpen()) return null;
    if (round.phase === 'fly' || round.phase === 'miss') return null;
    if (!this.learning() && !this.idle()) return null;
    if (round.phase === 'home') return 'next';
    switch (this.mode()) {
      case 'where':
      case 'spot':
        return round.tried.length ? null : 'choices';
      case 'plan':
        return round.tried.length ? null : 'plan';
      case 'gaps':
        return this.way() ? 'fly' : 'pile';
      case 'mend':
        return this.idle() ? 'fly' : null;
      default:
        return this.cards() ? (this.idle() ? 'fly' : null) : 'pile';
    }
  });

  // ---- Results -------------------------------------------------------------------------------------

  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  private readonly ownLetters = computed(
    () => this.round().comebackOf.filter((of) => of === null).length,
  );
  protected readonly stars = computed(() => roundStars(this.firstTries(), this.ownLetters()));
  /** For the play history: the round's own letters; one that came back does not count again. */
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
  protected readonly albumPages = computed(() =>
    this.scores.album().map(({ who, count }) => ({
      who,
      count,
      label: this.t('albumPage', { who: this.t(who), n: count, total: SERIES }),
      slots: Array.from({ length: SERIES }, (_, nr) => ({
        stamp: { who, nr },
        empty: nr >= count,
      })),
    })),
  );

  /** One envelope per letter in the bar; second chances join before the express letter. */
  protected readonly slots = computed(() => {
    const { letters, comebackOf } = this.round();
    return letters.map((_, index) => {
      const of = comebackOf[index];
      const express = index === letters.length - 1;
      return {
        index,
        express,
        comeback: of !== null,
        key: express ? 'express' : of !== null ? `back${of}` : `letter${index}`,
      };
    });
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'home' || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, PostMessageKey> = {
      fit: 'rewardFit',
      first: 'rewardFirst',
      tailwind: 'rewardTailwind',
      express: 'rewardExpress',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /** The round's own letters on the finish card: whose they were, starred for a first try. */
  protected readonly delivered = computed(() => {
    const { letters, comebackOf, results } = this.round();
    return letters.flatMap((letter, index) => {
      if (comebackOf[index] !== null) return [];
      const back = comebackOf.indexOf(index);
      const won = back >= 0 && !!results[back];
      return [
        { who: letter.to, name: this.t(letter.to), first: results[index] ?? false, back: won },
      ];
    });
  });

  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.tailwind() || this.express() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.music.follow(this.clouds, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(POST_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: PostMessageKey, values: Record<string, string | number> = {}) {
    return postText(this.i.locale(), key, values);
  }
  private nameOf(token: Token | 'gap'): string {
    if (token === 'pack') {
      const { pack = [] } = this.letter().rules;
      return this.t('cardPack', { cards: pack.map((one) => this.t(NAMES[one])).join(', ') });
    }
    if (token === 'gap') return this.t(this.asksTimes() ? 'cardGapTimes' : 'cardGap');
    if (token === 'open' && this.asksTimes()) return this.t('cardRepeat');
    return this.t(NAMES[token], isNumber(token) ? { n: timesOf(token) } : {});
  }
  protected levelKey(stage: number) {
    return `post${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PostMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: rainSeconds(option.id, this.round().letters[0]!) }),
    })),
  );
  protected selectPace(pace: PostPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.clouds.clear();
  }

  // ---- The round ------------------------------------------------------------------------------------

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.clouds.clear();
    this.clouds.release('flight');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play(POST_MUSIC, 1);
    this.sounds.play('start');
    this.begin(900);
  }

  /** A letter is on the desk. A spoilt way is flown once, so the child sees where it goes. */
  private begin(wait = 500) {
    this.said.set('');
    this.clouds.clear();
    this.clouds.release('flight');
    if (this.mode() === 'mend') {
      this.sequence.after(wait, () => this.takeOff(this.letter().given, true));
      return;
    }
    this.think();
  }

  /** The child's turn: the clouds start to move, once per letter. */
  private think() {
    if (!this.skyTotal() && !this.round().rain)
      this.clouds.start(rainSeconds(this.pace(), this.letter()));
    this.armIdle();
    this.focus('.pile button, .choices button, .plan-sheet button');
  }

  // ---- The desk ----------------------------------------------------------------------------------------

  /** May the child touch the cards? A tap during the way back means "I am ready". */
  private ready(): boolean {
    const { phase, complete, showing } = this.round();
    if (complete || showing || phase === 'fly' || phase === 'home') return false;
    if (phase === 'miss') this.toStart();
    return true;
  }

  /** A card from the pile: it goes in where the child works, or into the gap, or swaps a card. */
  protected put(card: PileItem, at?: number) {
    if (!this.laying() || !this.ready()) return;
    const { desk, fills } = this.round();
    if (this.mode() === 'gaps') {
      if (card === 'loop' || !this.letter().pile.includes(card)) return;
      const gap = this.mark();
      if (gap === null) return;
      this.patch({ fills: { ...fills, [gap]: card }, desk: emptyDesk });
      this.tell(card, gap);
      return;
    }
    if (isNumber(card)) return;
    if (this.mode() === 'mend') {
      if (card === 'loop' || desk.mark === null) {
        this.nudge();
        return;
      }
      this.patch({ desk: swap(desk, card) });
      this.tell(card, desk.mark);
      return;
    }
    const { most } = this.letter();
    if (!canAdd(desk, card, most)) return;
    const next = add(desk, card, most, at);
    this.patch({ desk: next });
    this.tell(card, next.mark ?? next.route.length - 1);
  }

  /** Nothing is marked to swap yet: the strip hops, as an answer to the tap. */
  protected readonly nudged = signal(0);
  private nudge() {
    this.nudged.update((count) => count + 1);
    this.said.set(this.t('askMend'));
  }

  private tell(card: PileItem, at: number) {
    const token: Token = card === 'loop' ? 'open' : card;
    this.sounds.play('card', at);
    const laid = this.t('cardPlace', { card: this.nameOf(token), n: at + 1 });
    const pose = this.ghost()?.pose;
    this.said.set(
      pose
        ? `${laid}. ${this.t('boardSay', { at: fieldName(pose), way: this.t(WAYS[pose.heading]) })}`
        : laid,
    );
  }

  /** A card dragged from the pile was let go: over the strip it goes in just there. */
  protected dropNew(card: PileItem, point: DropPoint, strip: PostStrip) {
    const at = strip.landing(point);
    if (at === null) return;
    if (this.mode() === 'lay') this.put(card, at);
    else {
      // Onto a gap or a card: that is the one it is meant for.
      const target = this.under(point, strip);
      if (target === null || (this.mode() === 'gaps' && !this.letter().gaps.includes(target)))
        return;
      this.tapCard(target, true);
      this.put(card);
    }
  }
  private under({ x, y }: DropPoint, strip: PostStrip): number | null {
    const tiles = [...strip.zone.querySelectorAll('.tile')];
    const at = tiles.findIndex((tile) => {
      const box = tile.getBoundingClientRect();
      return x >= box.left - 4 && x <= box.right + 4 && y >= box.top - 4 && y <= box.bottom + 4;
    });
    return at < 0 ? null : at;
  }

  /** Marks a card of the strip (or its end). In a way with gaps only the gaps are the child's. */
  protected tapCard(at: number | null, keep = false) {
    if (!this.laying() || !this.ready()) return;
    const { desk } = this.round();
    if (this.mode() === 'gaps') {
      if (at !== null && this.letter().gaps.includes(at))
        this.patch({ desk: { route: [], mark: at } });
      return;
    }
    this.sounds.play('key');
    this.patch({ desk: at === null || keep ? { ...desk, mark: at } : markAt(desk, at) });
  }
  protected dropCard({ from, to }: { from: number; to: number | null }) {
    if (this.mode() !== 'lay' || !this.ready()) return;
    const { desk } = this.round();
    this.sounds.play(to === null ? 'out' : 'key');
    this.patch({ desk: to === null ? takeOut({ ...desk, mark: from }) : drop(desk, from, to) });
  }
  protected move(by: -1 | 1) {
    if (this.mode() !== 'lay' || !this.ready()) return;
    const { desk } = this.round();
    if (!canShift(desk, by)) return;
    const next = shift(desk, by);
    this.sounds.play('key');
    this.patch({ desk: next });
    this.said.set(this.tokenNames()[next.mark!] ?? '');
  }
  protected remove() {
    if (this.mode() !== 'lay' || !this.ready()) return;
    const { desk } = this.round();
    if (!desk.route.length) return;
    this.sounds.play('out');
    this.patch({ desk: takeOut(desk) });
    this.said.set(this.t('routeWas', { n: this.cards(), total: this.letter().most }));
  }
  /** All cards back to the pile, or the spoilt way as it was at first. */
  protected clear() {
    if (!this.laying() || !this.ready()) return;
    this.sounds.play('out');
    if (this.mode() === 'gaps') this.patch({ fills: {}, desk: emptyDesk });
    else
      this.patch({
        desk: this.mode() === 'mend' ? { route: this.letter().given, mark: null } : emptyDesk,
      });
    this.said.set(this.mode() === 'mend' ? this.t('toolReset') : this.t('routeEmpty'));
  }

  // ---- The flight ----------------------------------------------------------------------------------------

  protected send() {
    if (!this.laying() || !this.ready() || !this.canFly()) return;
    this.takeOff(this.way()!, false);
  }

  private takeOff(route: readonly Token[], showing: boolean) {
    const { village } = this.round();
    const { start, pickups, rules } = this.letter();
    const flight = fly(village, start, route, this.home().at, pickups, rules);
    this.clouds.hold('flight');
    this.patch({
      phase: 'fly',
      showing,
      flight,
      step: -1,
      trail: [start],
      hint: [],
      pose: start,
      spin: start.heading,
      desk: { ...this.round().desk, mark: null },
    });
    this.said.set(this.t('statusFlying'));
    this.sounds.play('takeoff');
    this.sequence.after(350, () => this.flyOn());
  }

  /** Flies the next card, and lands after the last one. */
  private flyOn() {
    const { flight, step, spin, trail, beat } = this.round();
    if (!flight) return;
    const at = step + 1;
    const next = flight.steps[at];
    if (!next) {
      this.landed(flight);
      return;
    }
    const long = FLIGHT_TIME / flight.steps.length;
    const card = Math.max(CARD_TIME.least, Math.min(CARD_TIME.most, long));
    const ms = Math.round(card * (PACE_OF[next.kind] ?? 1));
    this.patch({
      step: at,
      pose: next.pose,
      spin: spin + (next.kind === 'left' ? -1 : next.kind === 'right' ? 1 : 0),
      flying: next.kind,
      beat: beat + 1,
      ms,
      trail: isMove(next.kind) ? [...trail, next.pose] : trail,
    });
    this.sounds.play(next.kind, at);
    if (next.picked.length) this.sounds.play('pick', next.picked[0], ms / 1000 - 0.1);
    this.sequence.after(ms, () => this.flyOn());
  }

  private landed(flight: Flight) {
    if (flight.landing === 'home') {
      this.solved();
      return;
    }
    const round = this.round();
    const { showing } = round;
    const hint = showing
      ? flightHint(round.village, this.letter(), this.letter().given, this.home().at, flight).slice(
          0,
          1,
        )
      : flightHint(round.village, this.letter(), this.way() ?? [], this.home().at, flight);
    const counts = !showing && !round.again;
    this.patch({
      phase: 'miss',
      flying: 'wait',
      beat: round.beat + 1,
      hint,
      slips: round.slips + (counts ? 1 : 0),
      slipCount: round.slipCount + (showing ? 0 : 1),
      streak: counts ? 0 : round.streak,
      fills: this.mode() === 'gaps' ? {} : round.fills,
    });
    this.said.set('');
    this.sounds.play(flight.landing);
    this.sequence.after(MISS_TIME, () => this.toStart());
  }

  /** The dragon flutters back to where it began, and the desk is the child's again. */
  private toStart() {
    const { spin, beat, showing } = this.round();
    const { start, given } = this.letter();
    // The nearest full turns that look the way it began, so it never spins round and round.
    const back = start.heading + 4 * Math.round((spin - start.heading) / 4);
    this.sequence.stop();
    this.patch({
      phase: 'lay',
      showing: false,
      step: -1,
      flight: null,
      pose: start,
      spin: back,
      flying: 'back',
      beat: beat + 1,
      ms: BACK_TIME,
      ...(showing ? { desk: { route: given, mark: null } } : {}),
    });
    this.clouds.release('flight');
    this.think();
  }

  // ---- Choosing a house ------------------------------------------------------------------------------------

  protected choose(who: Villager) {
    const round = this.round();
    if (round.phase !== 'lay' || round.complete || this.laying()) return;
    if (round.tried.includes(who)) return;
    if (who !== this.letter().to) {
      this.patch({
        tried: [...round.tried, who],
        slips: round.slips + 1,
        slipCount: round.slipCount + 1,
        streak: 0,
        hint: [choiceHint(this.letter(), round.slips + 1)],
      });
      this.sounds.play('oops');
      return;
    }
    if (this.mode() === 'where') {
      this.takeOff(this.letter().given, false);
      return;
    }
    // Found on the plan: the dragon knows the way and glides there.
    const { at } = this.home();
    const { start } = this.letter();
    const heading =
      Math.abs(at.x - start.x) > Math.abs(at.y - start.y)
        ? at.x > start.x
          ? 1
          : 3
        : at.y > start.y
          ? 2
          : 0;
    this.clouds.hold('flight');
    this.patch({
      phase: 'fly',
      flight: null,
      hint: [],
      pose: { ...at, heading },
      spin: round.spin + shortWay(heading - start.heading),
      flying: 'glide',
      beat: round.beat + 1,
      ms: GLIDE_TIME,
    });
    this.sounds.play('takeoff');
    this.sequence.after(GLIDE_TIME, () => this.solved());
  }

  // ---- The letter is there ------------------------------------------------------------------------------------

  private solved() {
    const round = this.round();
    const letter = this.letter();
    const cards = this.mode() === 'lay' ? cardsIn(round.desk.route) : 0;
    const shortest =
      cards > 0 && cards <= letter.best && (letter.shows || letter.best >= WORTH_SHORTENING);
    if (round.again) {
      this.shortened(shortest);
      return;
    }
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.skyTotal() > 0 && !round.rain;
    this.clouds.stop();
    const tailwind = round.streak >= TAILWIND_STREAK && firstTry;
    const express = this.express();
    const gain =
      letterPoints({ firstTry, inTime, shortest, tailwind, express }) + this.chain.add(inTime);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: PostMessageKey[] = [];
    if (firstTry && this.comeback()) tags.push('comebackTag');
    else if (firstTry && (tailwind || express)) tags.push('firstTryTag');
    if (inTime) tags.push('inTimeTag');
    if (shortest) tags.push('shortTag');
    const sack = firstTry ? round : withComeback(this.stage(), round, round.index);
    const stamp = this.scores.collect(letter.to);
    this.patch({
      letters: sack.letters,
      comebackOf: sack.comebackOf,
      phase: 'home',
      flying: 'wait',
      beat: round.beat + 1,
      hint: [],
      score: round.score + gain,
      gain,
      tags,
      reward: express ? 'express' : tailwind ? 'tailwind' : firstTry ? 'first' : 'fit',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      stamp,
      stamps: stamp ? [...round.stamps, stamp] : round.stamps,
      cheers: round.cheers + 1,
    });
    if (this.guide.add() >= GUIDED_LETTERS) this.learning.set(false);
    this.said.set('');
    this.sounds.play('home', streak);
    if (stamp) this.sounds.play('stamp', stamp.nr, 0.9);
    if (streak === TAILWIND_STREAK) this.sounds.play('tailwind', 0, 0.8);
    // With a shorter way to look for, the child decides when to go on.
    if (!this.shortenable()) this.sequence.after(HOME_TIME, () => this.next());
    this.focus('button.next');
  }

  /** The letter is there again: a shorter way earns its extra, a longer one costs nothing. */
  private shortened(shortest: boolean) {
    const round = this.round();
    const gain = shortest
      ? letterPoints({
          firstTry: false,
          inTime: false,
          shortest,
          tailwind: false,
          express: false,
        }) - 10
      : 0;
    this.patch({
      phase: 'home',
      flying: 'wait',
      beat: round.beat + 1,
      hint: [],
      score: round.score + gain,
      gain,
      tags: [],
      reward: null,
      cheers: round.cheers + (shortest ? 1 : 0),
    });
    this.said.set('');
    this.sounds.play('home', shortest ? 5 : 0);
    if (!this.shortenable()) this.sequence.after(HOME_TIME, () => this.next());
    this.focus('button.next');
  }

  protected shorten() {
    if (!this.shortenable()) return;
    this.patch({ again: true, reward: null, tags: [] });
    this.toStart();
  }

  protected next() {
    const round = this.round();
    if (round.phase !== 'home' || round.complete) return;
    this.sequence.stop();
    if (round.index + 1 < round.letters.length) {
      const index = round.index + 1;
      this.patch(this.lying(round.letters, index));
      if (index === round.letters.length - 1) {
        this.showBanner('expressBanner');
        this.sounds.play('express');
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      else if (round.streak === TAILWIND_STREAK) this.showBanner('tailwindBanner');
      this.begin();
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const best = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(best);
    const after = this.music.win(this.stars()) / 1000;
    if (best) this.sounds.play('best', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** The card a key lays: an arrow, a compass letter, or a number for the loop. */
  private keyed(key: string): PileItem | undefined {
    const cards: Readonly<Record<string, PileCard>> = {
      ArrowUp: 'ahead',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    };
    if (cards[key]) return cards[key];
    const { rules } = this.letter();
    if (this.asksTimes()) return this.letter().pile.find((one) => one === `x${key}`) as PileItem;
    if (rules.north !== undefined)
      return POINTS[this.face().letters.indexOf(key.toLocaleUpperCase())];
    return key !== '3' ? undefined : rules.pack ? 'pack' : 'loop';
  }

  /** Arrows lay cards, Backspace takes one out, Enter flies or goes on. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!this.started() || this.coachOpen() || this.round().complete) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    const card = this.keyed(event.key);
    if (card && this.laying() && !this.busy()) {
      event.preventDefault();
      if (this.pile().some((one) => one.card === card)) this.put(card);
    } else if (event.key === 'Backspace' || event.key === 'Delete') this.remove();
    else if (event.key === 'Enter' && !event.repeat && !target?.closest('button, a')) {
      event.preventDefault();
      if (this.ended()) this.next();
      else this.send();
    }
  }

  // ---- Status ------------------------------------------------------------------------------------------------

  protected statusText() {
    const round = this.round();
    if (round.phase === 'home') {
      if (round.again)
        return this.cards() <= this.letter().best ? this.t('shorterYes') : this.t('statusFit');
      if (round.slips === 0) return this.t(this.comeback() ? 'statusBackWon' : 'statusFirst');
      return this.t(round.comebackOf.includes(round.index) ? 'statusBack' : 'statusFit');
    }
    return round.rain && !round.hint.length ? this.t('statusRain') : '';
  }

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
    this.clouds.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.clouds.release('coach');
    this.sequence.release();
    this.armIdle();
    this.focus('.help');
  }

  private showBanner(key: PostMessageKey) {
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
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(
          selector
            .split(',')
            .map((part) => `${part.trim()}:not([disabled])`)
            .join(', '),
        )
        ?.focus({ preventScroll: true }),
    );
  }

  /** Letter `index` as it lies on the desk before anything has been done. */
  private lying(letters: readonly Letter[], index: number) {
    const { start, mode, given } = letters[index]!;
    return {
      index,
      phase: 'lay',
      showing: mode === 'mend',
      desk: mode === 'mend' ? { route: given, mark: null } : emptyDesk,
      fills: {},
      tried: [],
      flight: null,
      step: -1,
      pose: start,
      spin: start.heading,
      flying: 'arrive',
      ms: BACK_TIME,
      trail: [],
      slips: 0,
      hint: [],
      rain: false,
      gain: 0,
      tags: [],
      reward: null,
      again: false,
      stamp: null,
    } satisfies Partial<Round>;
  }

  private fresh(): Round {
    const sack = createSack(this.stage());
    return {
      ...sack,
      ...this.lying(sack.letters, 0),
      nr: ++this.rounds,
      beat: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      results: [],
      stamps: [],
      complete: false,
      cheers: 0,
      slipCount: 0,
    };
  }
}

/** The short way round for a turn of `by` quarters. */
const shortWay = (by: number) => ((by + 5) % 4) - 1;
