import { type Random } from '../../core/random';
import { DOCUMENT, NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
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
  NumberPad,
  PaceChooser,
  PlayBar,
  RewardBurst,
  RewardBurstKind,
  TimeTrack,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { DragToZone } from '../../shared/drag-to-zone';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { GOOD_EMOJI, MarketFrame, stillFrame } from './market-frame';
import {
  affordable,
  changeDue,
  checkChange,
  checkLeft,
  checkNeed,
  checkPlan,
  checkTotal,
  checkPay,
  daylightSeconds,
  GOLDEN_STREAK,
  GOOD_IDS,
  GoodId,
  Item,
  isFewest,
  isFewestChange,
  isMastered,
  MARKET_PACES,
  MarketPace,
  marketPosition,
  marketStage,
  marketStages,
  MarketTurn,
  parseMarketPace,
  purseTotal,
  replayMissed,
  roundStars,
  Step,
  TOTAL_STAGES,
  turnPoints,
  withPlan,
} from './market-levels';
import { capitalise, marketText, MarketMessageKey } from './market-messages';
import {
  Denomination,
  fewestCoins,
  formatMoney,
  isNote,
  total,
  writeMoney,
  type Writing,
} from './market-money';
import { checkBetter, checkOne, checkPacks, isPackGood, takenOf } from './market-offers';
import { filmClash, filmFor, MarketDemo } from './market-demo';
import { MarketMoney } from './market-money-art';
import { MarketScores } from './market-scores';
import { RoomMessageKey, roomText } from './market-room-messages';
import { RoomStore } from './market-room-store';
import { MarketBasket, ShoppingTrip } from './market-basket';
import { Errand, errandById, ErrandStickers, FRIEND_EMOJI } from './market-errands';
import { MarketShop } from './market-shop';
import { MarketStall } from './market-stall';
import { stallText } from './market-stall-messages';
import { MarketSounds } from './market-sounds';
import { MarketPiggy } from './market-piggy';
import { MarketPiggyPocket } from './market-piggy-pocket';
import { PiggyStore, pocketFor } from './piggy-store';
import { MarketVoice } from './market-voice';
import { VoiceMessageKey, voiceText } from './market-voice-messages';
import { saved } from '../../core/saved';
import { MARKET_MUSIC } from './market-music';

interface Bought {
  readonly good: GoodId;
  /** What was paid for it, or for the whole pack of `count`. */
  readonly price: number;
  readonly count?: number;
}

interface Round {
  readonly turns: readonly MarketTurn[];
  readonly index: number;
  /** Which of the turn's steps the child is on. */
  readonly step: number;
  readonly phase: 'shop' | 'solved' | 'complete';
  /** Indexes into the turn's purse of the coins on the tray, in the order they went down. */
  readonly tray: readonly number[];
  readonly typed: string;
  /** Wrong answers on this turn, over all its steps. */
  readonly slips: number;
  /** Party plan: which wants the hero has put on the list; offers: which ones they took. */
  readonly chosen: readonly number[];
  readonly outcome: 'none' | 'bought' | 'putBack';
  readonly streak: number;
  readonly bestStreak: number;
  readonly golden: boolean;
  readonly firstTries: number;
  /** One entry per finished turn: was it right on the first try? */
  readonly log: readonly boolean[];
  readonly score: number;
  readonly gain: number;
  readonly badges: readonly MarketMessageKey[];
  readonly cheer: MarketMessageKey;
  readonly bought: readonly Bought[];
  readonly coins: number;
  readonly pays: number;
  readonly slipCount: number;
  readonly cheers: number;
}

interface Status {
  readonly key: MarketMessageKey;
  readonly values?: Record<string, string | number>;
  readonly lead?: MarketMessageKey;
}

const PACE_KEY = 'feenland.market-pace.v1';
/** Turns finished on a device before the "tap here next" halo only comes back when idle. */
const GUIDED_TURNS = 3;
const GUIDE_KEY = 'feenland.market-guided.v1';
/** The 3D till rings and the treat flies to the basket before the reward card. */
const REWARD_WAIT_3D = 1;
/** How long the reward shows before the next treat comes. */
const SOLVE_DELAY = 2600;
const IDLE_MS = 6000;
/** Share of the daylight gone when the band starts to hurry. */
const SUN_HURRY = 0.8;
const CHEERS: readonly MarketMessageKey[] = ['cheer1', 'cheer2', 'cheer3'];
/** Olli's spoken cheers; "Ka-ching!" stays a sound. */
const VOICE_CHEERS: readonly VoiceMessageKey[] = ['voiceCheer1', 'voiceCheer2', 'voiceCheer3'];
const GOOD_KEY = (good: GoodId) => capitalise(good) as Capitalize<GoodId>;

/** Equal treats at an equal price as one line with a count, in first-seen order. */
function countSame(items: readonly Bought[]): (Item & { readonly count: number })[] {
  const lines: (Item & { count: number })[] = [];
  for (const { count, ...item } of items) {
    // A pack is a line of its own, at its own price.
    if (count) {
      lines.push({ ...item, price: item.price / count, count });
      continue;
    }
    const line = lines.find((entry) => entry.good === item.good && entry.price === item.price);
    if (line) line.count++;
    else lines.push({ ...item, count: 1 });
  }
  return lines;
}

@Component({
  selector: 'app-market',
  imports: [
    TimeTrack,
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    NgOptimizedImage,
    NgTemplateOutlet,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    NumberPad,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    MarketShop,
    MarketBasket,
    MarketStall,
    MarketMoney,
    MarketDemo,
    MarketPiggy,
    MarketPiggyPocket,
    DragToZone,
  ],
  providers: [GameMusic, MarketSounds, MarketVoice],
  templateUrl: './market.html',
  styleUrls: [
    './market.css',
    './market-intro.css',
    './market-play.css',
    './market-small.css',
    './market-voice.css',
    './market-offers.css',
  ],
  host: {
    '(document:visibilitychange)': 'visibilityChanged()',
    '(document:keydown)': 'onKey($event)',
  },
})
export class Market {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly hero = inject(Hero).words;
  /** The player's avatar: the hero in the 3D shop. */
  private readonly heroLook = inject(Hero).avatar;
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(MarketSounds);
  private readonly music = inject(GameMusic);
  protected readonly voice = inject(MarketVoice);
  protected readonly scores = inject(MarketScores);
  private readonly room = inject(RoomStore);
  private readonly piggy = inject(PiggyStore);
  /** Pocket money the last finished round put into the hero's piggy bank, in cents. */
  protected readonly pocket = signal(0);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  /** Swapped out by tests for a seeded source. */
  random: Random = Math.random;

  protected readonly total = TOTAL_STAGES;
  protected readonly goodsTotal = GOOD_IDS.length;
  protected readonly emoji = GOOD_EMOJI;
  protected readonly stage = computed(
    () => marketStage(this.params()?.get('id')) ?? marketStage('market-1')!,
  );
  protected readonly levelId = computed(() => `market-${this.stage().stage}`);
  protected readonly position = computed(() => marketPosition(this.stage()));
  protected readonly levelLinks = marketStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `market-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = marketStages[this.position()];
    return next ? ['/adventure', `market-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly freeTrip = linkedSignal({ source: this.stage, computation: () => false });
  private readonly freeStart = viewChild<ElementRef<HTMLButtonElement>>('freeStart');
  /** The friend whose errand this free trip is, if any. */
  protected readonly errand = signal<Errand | null>(null);
  protected readonly friendEmoji = FRIEND_EMOJI;
  private readonly errandStickers = inject(ErrandStickers);

  /** Shop Day: the hero runs their own stall (`market-stall.ts`). */
  protected readonly shopDay = linkedSignal({ source: this.stage, computation: () => false });
  protected readonly shopDayLabel = computed(() =>
    stallText(this.i.locale(), this.hero(), 'stallOpen'),
  );
  private readonly shopDayStart = viewChild<ElementRef<HTMLButtonElement>>('shopDayStart');

  protected leaveShopDay() {
    this.shopDay.set(false);
    requestAnimationFrame(() => this.shopDayStart()?.nativeElement.focus());
  }

  protected leaveFreeTrip() {
    this.started.set(false);
    this.freeTrip.set(false);
    requestAnimationFrame(() => this.freeStart()?.nativeElement.focus());
  }

  protected readonly paces = MARKET_PACES;
  protected readonly pace = saved(PACE_KEY, parseMarketPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  // The sun goes down over the whole round; once it sets, only the sunset bonus is gone.
  private readonly sun = countdown(() => {
    this.sounds.play('sunset');
    if (this.round().phase === 'shop') this.status.set({ key: 'sunsetNow' });
  });
  /** How far the sun has gone down this round, 0 to 1. */
  protected readonly sunset = computed(() => (this.sun.total() ? 1 - this.sun.share() : 0));
  protected readonly sunSeconds = this.sun.secondsLeft;
  /** The prize flies off after each turn in time, and is back for the next one. */
  protected readonly sunState = computed(() => {
    const { phase, badges } = this.round();
    if (phase === 'solved' && badges.includes('badgeSunset')) return 'won';
    return this.sunset() >= 1 ? 'over' : 'running';
  });
  protected readonly status = signal<Status | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newTreats = signal(0);
  /** Treats this trip added to the hero's room. */
  protected readonly roomAdded = signal(0);
  private readonly guide = guideCounter(GUIDE_KEY);
  protected readonly guided = signal(this.guide.count() < GUIDED_TURNS);
  protected readonly idle = signal(false);
  /** The "how to shop" film is open over the game; the sun waits. */
  protected readonly coaching = signal(false);

  protected readonly turn = computed(() => {
    const round = this.round();
    const turn = round.turns[round.index];
    // Once the party plan is made, the chosen wants are part of the list and its price.
    return turn.offers && round.step > 0 ? withPlan(turn, round.chosen) : turn;
  });
  /** The wants on offer at a party, with each one's state on the list. */
  protected readonly offers = computed(() =>
    (this.turn().offers ?? []).map((item, index) => ({
      ...item,
      index,
      name: this.goodLabel(item.good),
      priceText: this.money(item.price),
      chosen: this.round().chosen.includes(index),
    })),
  );
  /** Clever shopping: the offers on the counter, as so many for a price. */
  protected readonly packs = computed(() => {
    const { good, packs = [] } = this.turn();
    const { chosen } = this.round();
    return packs.map(({ count, price }, index) => {
      const priceText = this.money(price);
      const values = { n: count, good: this.goodLabel(good), price: priceText };
      return {
        index,
        count,
        priceText,
        slots: Array.from({ length: count }, (_, n) => n),
        label: this.t('offerLabel', values),
        back: this.t('packBack', values),
        taken: chosen.filter((at) => at === index).length,
      };
    });
  });
  /** The list to fill: a place for every one that is needed, and those that are too many. */
  protected readonly places = computed(() => {
    const { need = 0 } = this.turn();
    const { count } = this.taken();
    return Array.from({ length: Math.max(need, count) }, (_, n) => ({
      full: n < count,
      extra: n >= need,
    }));
  });
  private readonly taken = computed(() => takenOf(this.turn(), this.round().chosen));
  /** "Lucky Shopper" without its ×2, which is all there is room for on a phone. */
  protected readonly goldenWord = computed(() => this.t('goldenChip').replace(/\s*×2$/, ''));
  protected readonly placesText = computed(() =>
    this.t('packsPlaces', { n: this.taken().count, total: this.turn().need ?? 0 }),
  );
  protected readonly turnsTotal = computed(() => this.round().turns.length);
  protected readonly big = computed(
    () => this.turnsTotal() > 1 && this.round().index === this.turnsTotal() - 1,
  );
  protected readonly step = computed<Step>(
    () => this.turn().steps[Math.min(this.round().step, this.turn().steps.length - 1)],
  );
  protected readonly shopping = computed(() => this.started() && this.round().phase === 'shop');
  /** Coins go onto the tray to pay, or out of the till as change when the hero works it. */
  protected readonly counting = computed(() => this.step() === 'pay' || this.step() === 'give');
  /** Where the tray's coins come from: the hero's purse, or the till drawer. */
  private readonly source = computed(() =>
    this.step() === 'give' ? (this.turn().till ?? []) : this.turn().purse,
  );
  protected readonly trayCoins = computed(() =>
    this.round().tray.map((index) => this.source()[index]),
  );
  /** Coins still in the purse (or the till), with their index, biggest first. */
  protected readonly purseCoins = computed(() =>
    this.source()
      .map((value, index) => ({ value, index }))
      .filter(({ index }) => !this.round().tray.includes(index)),
  );
  /** Prices and the purse, written the way the level writes amounts with cents. */
  private written(cents: number, of: 'price' | 'purse' = 'price') {
    return writeMoney(cents, this.i.locale(), this.turn().write?.[of] ?? 'comma');
  }
  protected readonly paidText = computed(() => this.money(total(this.turn().paid ?? [])));
  protected readonly customerName = computed(() => {
    const customer = this.turn().customer;
    return customer ? this.t(`customer${capitalise(customer) as Capitalize<typeof customer>}`) : '';
  });
  protected readonly purseText = computed(() => this.written(purseTotal(this.turn()), 'purse'));
  protected readonly priceText = computed(() => this.written(this.turn().price));
  protected readonly goodName = computed(() => this.t(`the${GOOD_KEY(this.turn().good)}`));
  /** The treat inside a sentence and at its start; German needs the start, "der" bends elsewhere. */
  private readonly named = computed(() => ({
    good: this.goodName(),
    Good: capitalise(this.goodName()),
  }));
  protected readonly question = computed(() => {
    const { good, packs, need } = this.turn();
    if (!packs || !isPackGood(good))
      return this.t('costs', { good: this.named().Good, price: this.priceText() });
    const goods = this.t(`many${GOOD_KEY(good) as Capitalize<typeof good>}`);
    if (need) return this.t('packsTitle', { n: need, goods });
    return packs.length > 1
      ? this.t('offersTitle', { n: packs.length, Goods: capitalise(goods) })
      : this.t('packCosts', { n: packs[0]!.count, goods, price: this.priceText() });
  });
  /** "1 apple" in the middle of a sentence; German nouns keep their capital. */
  private readonly oneGood = computed(() => {
    const name = this.goodLabel(this.turn().good);
    return this.i.locale() === 'de' ? name : name.charAt(0).toLowerCase() + name.slice(1);
  });
  /** The shopping list of a multi-treat turn, the same treats as one line with how many. */
  protected readonly listItems = computed(() =>
    countSame(this.turn().items ?? []).map((item) => ({
      ...item,
      name: this.goodLabel(item.good),
      priceText: this.money(item.price),
    })),
  );
  /** The receipt: each treat once, with how many and what they cost together. */
  protected readonly receiptLines = computed(() => countSame(this.round().bought));
  /** What to do now. After a list is added up, the total is said, since the child found it. */
  protected readonly askText = computed(() => {
    const step = this.step();
    const list = !!this.turn().items;
    if (step === 'total') return this.t('askTotal');
    if (step === 'one') return this.t('askOne', { one: this.oneGood() });
    if (step === 'better') return this.t('askBetter');
    if (step === 'packs') return this.t('askPacks');
    if (step === 'pay')
      return list ? this.t('payTotal', { amount: this.priceText() }) : this.t('askPay');
    if (step === 'enough') return this.t('askEnough');
    if (step === 'plan') return this.t('askPlan', { budget: this.purseText() });
    if (step === 'need') return this.t('askNeed', this.named());
    if (step === 'change') return this.t('askChange', { paid: this.paidText() });
    if (step === 'give')
      return this.t('askGive', { customer: this.customerName(), paid: this.paidText() });
    return list ? this.t('leftTotal', { amount: this.priceText() }) : this.t('askLeft');
  });
  /**
   * What Olli reads when a step starts: the question with its given prices, then the task.
   * Never a sum the child works out, so a list's total is not read once it is found.
   */
  protected readonly spokenAsk = computed(() => {
    const step = this.step();
    const list = this.listItems();
    const parts = [
      list.length
        ? list
            .map(
              (item) =>
                `${item.count > 1 ? `${item.count} × ` : ''}${item.name}: ${item.priceText}.`,
            )
            .join(' ')
        : this.question(),
    ];
    if (step === 'better' || step === 'packs')
      parts.push(
        this.packs()
          .map(({ label }) => `${label}.`)
          .join(' '),
      );
    if ((step === 'left' || step === 'enough' || step === 'need') && !this.showCoins())
      parts.push(`${this.t('purseTag', { amount: this.purseText() })}.`);
    parts.push(
      list.length && step === 'pay'
        ? this.v('voicePayList')
        : list.length && step === 'left'
          ? this.v('voiceLeftList')
          : this.askText(),
    );
    return parts.join(' ');
  });
  /** The tray, where coins are dragged to (and dragged off to go back). */
  protected readonly trayZone = viewChild<ElementRef<HTMLElement>>('dropTray');
  protected readonly typing = computed(
    () =>
      this.step() === 'total' ||
      this.step() === 'left' ||
      this.step() === 'change' ||
      this.step() === 'need' ||
      this.step() === 'one',
  );
  /**
   * Change and till turns have no purse to look at, and adding up a list doesn't need it either:
   * hiding it keeps the number pad in view on a sideways phone.
   */
  protected readonly showPurse = computed(
    () =>
      !this.turn().packs &&
      this.step() !== 'change' &&
      this.step() !== 'give' &&
      this.step() !== 'total',
  );
  protected readonly film = computed(() =>
    filmFor(
      this.freeTrip()
        ? this.step() === 'pay'
          ? 'notes'
          : this.step() === 'left'
            ? 'left'
            : 'twoTreats'
        : this.stage().skill,
    ),
  );
  protected readonly filmAlternate = computed(
    () =>
      this.started() &&
      filmClash(
        this.film(),
        [this.turn(), ...(this.turn().items ?? []), ...(this.turn().packs ?? [])].map(
          ({ price }) => price,
        ),
      ),
  );
  /** The purse shows its coins on coin levels and while paying; later only its tag. */
  protected readonly showCoins = computed(
    () => this.step() === 'pay' || this.turn().look === 'coins',
  );
  protected readonly guideNow = computed(() => this.shopping() && (this.guided() || this.idle()));
  protected readonly stars = computed(() => roundStars(this.round().firstTries, this.turnsTotal()));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.round().firstTries, this.turnsTotal()),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  private readonly scoreId = computed(() => (this.freeTrip() ? 'market-basket' : this.levelId()));
  protected readonly best = computed(() => this.scores.best()[this.scoreId()] ?? 0);
  protected readonly turnSlots = computed(() =>
    Array.from({ length: this.turnsTotal() }, (_, index) => index),
  );
  protected readonly purseTotalLeft = computed(() => purseTotal(this.turn()) - this.turn().price);
  protected readonly shelfSlots = GOOD_IDS;
  protected readonly spent = computed(() =>
    this.round().bought.reduce((sum, item) => sum + item.price, 0),
  );

  protected readonly frame = computed<MarketFrame>(() => {
    const round = this.round();
    const turn = this.turn();
    return {
      turn: round.index,
      phase: round.phase === 'complete' ? 'complete' : round.phase,
      good: turn.good,
      price: turn.price,
      priceText: this.written(
        turn.items?.[0]?.price ?? turn.packs?.[0]?.price ?? this.turn().price,
      ),
      extras: turn.packs
        ? turn.packs
            .slice(1)
            .map(({ count, price }) => ({ good: turn.good, priceText: this.money(price), count }))
        : (turn.items ?? [])
            .slice(1)
            .map((item) => ({ good: item.good, priceText: this.money(item.price) })),
      count: turn.packs?.[0]?.count,
      chosen: turn.packs && turn.packs.length > 1 ? round.chosen : undefined,
      role: this.step() === 'give' ? 'till' : 'shopper',
      customer: turn.customer ?? null,
      paid: turn.paid ?? [],
      change:
        round.phase !== 'shop' && this.step() === 'change'
          ? (fewestCoins(changeDue(turn)) ?? [])
          : [],
      tray: this.trayCoins(),
      outcome: round.outcome,
      basket: round.bought.map((item) => item.good),
      shelf: this.scores.shelf().length,
      sunset: this.timed() && this.started() ? this.sunset() : 0,
      timed: this.timed() && this.started(),
      patience: null,
      golden: round.golden,
      big: this.big(),
      coins: round.coins,
      pays: round.pays,
      slips: round.slipCount,
      cheers: round.cheers,
      hero: this.heroLook(),
    };
  });
  protected readonly outcomeFrame = computed<MarketFrame>(() =>
    stillFrame({
      phase: 'complete',
      shelf: this.scores.shelf().length,
      basket: this.round().bought.map((item) => item.good),
      cheers: 1,
      good: this.round().bought.at(-1)?.good ?? 'honey',
      hero: this.heroLook(),
    }),
  );
  protected readonly loadWorld = earlyWorld<MarketFrame>(() =>
    import('./market-world').then((m) => m.MarketWorld),
  );

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'solved' || !round.gain) return null;
    const kind: RewardBurstKind = this.big() ? 'big' : round.golden ? 'golden' : 'plain';
    return {
      kind,
      cheer: this.t(round.cheer),
      points: this.t('gain', { n: this.i.format(round.gain) }),
      badges: round.badges.map((badge) => this.t(badge)),
    };
  });
  protected readonly statusText = computed(() => {
    const status = this.status();
    if (!status) return '';
    const text = this.t(status.key, status.values ?? {});
    return status.lead ? `${this.t(status.lead)} ${text}` : text;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly sceneStage = viewChild<ThreeStage<MarketFrame>>('scene');
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The last of the daylight: the band hurries.
    this.music.follow(this.sun, { hurry: (total) => total * (1 - SUN_HURRY) });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    // The musette plays softly on the level page and the free trip's shelves.
    effect(() => {
      if (!this.started()) untracked(() => this.music.play(MARKET_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: MarketMessageKey, values: Record<string, string | number> = {}) {
    return marketText(this.i.locale(), this.hero(), key, values);
  }

  /** The hero's room's words, for the ways into their room. */
  protected roomT(key: RoomMessageKey) {
    return roomText(this.i.locale(), this.hero(), key);
  }
  protected v(key: VoiceMessageKey) {
    return voiceText(this.i.locale(), this.hero(), key);
  }
  /** Olli reads the current step aloud, after an optional lead such as "Right!". */
  protected readAloud(lead = '') {
    this.voice.say(lead ? `${lead} ${this.spokenAsk()}` : this.spokenAsk());
  }
  protected money(cents: number) {
    return formatMoney(cents, this.i.locale());
  }
  /** A coin or note by its printed value: "50 c", never "0,50 €". */
  private faceText(value: Denomination) {
    const apart: Writing = 'apart';
    return writeMoney(value, this.i.locale(), apart);
  }
  protected levelKey(stage: number) {
    return `market${stage}` as MessageKey;
  }
  protected goodLabel(good: GoodId) {
    return this.t(`name${GOOD_KEY(good)}`);
  }
  protected moneyName(value: Denomination) {
    return this.t(isNote(value) ? 'note' : 'coin', { value: this.faceText(value) });
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: this.paceSeconds(option.id) }),
    })),
  );
  protected paceSeconds(pace: MarketPace) {
    return MARKET_PACES.find((item) => item.id === pace)!.seconds;
  }

  protected selectPace(pace: MarketPace) {
    this.pace.set(pace);
    if (pace === 'off') this.sun.clear();
  }

  protected checkout({ items, purse, errand }: ShoppingTrip) {
    const price = items.reduce((sum, item) => sum + item.price, 0);
    if (!items.length || price > total(purse)) return;
    this.errand.set(errand ? errandById(errand) : null);
    this.startRound([
      {
        good: items[0].good,
        items,
        price,
        purse,
        steps: items.length > 1 ? ['total', 'pay', 'left'] : ['pay', 'left'],
        look: 'tag',
      },
    ]);
    requestAnimationFrame(() => this.questionHeading()?.nativeElement.focus());
  }

  private readonly questionHeading = viewChild<ElementRef<HTMLElement>>('questionHeading');

  protected play() {
    this.chain.reset();
    this.startRound(this.stage().round(this.random));
  }

  private startRound(turns: readonly MarketTurn[]) {
    this.stopTimers();
    this.round.set(this.fresh(turns));
    this.started.set(true);
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newTreats.set(0);
    this.music.play(MARKET_MUSIC, 1);
    this.sounds.play('start');
    this.startSun();
    this.beginTurn();
  }

  private fresh(turns: readonly MarketTurn[] = this.stage().round(this.random)): Round {
    return {
      turns,
      index: 0,
      step: 0,
      phase: 'shop',
      tray: [],
      typed: '',
      slips: 0,
      chosen: [],
      outcome: 'none',
      streak: 0,
      bestStreak: 0,
      golden: false,
      firstTries: 0,
      log: [],
      score: 0,
      gain: 0,
      badges: [],
      cheer: 'cheer1',
      bought: [],
      coins: 0,
      pays: 0,
      slipCount: 0,
      cheers: 0,
    };
  }

  private beginTurn() {
    const turn = this.turn();
    const refill = !!turn.refill && this.round().index > 0;
    if (refill) this.status.set({ key: 'refill', values: { amount: this.purseText() } });
    else this.status.set(null);
    this.readAloud(refill ? this.statusText() : '');
    this.armIdle();
  }

  // Paying: coins go from the purse onto the tray and back.
  protected addCoin(index: number) {
    if (!this.shopping() || !this.counting()) return;
    this.round.update((round) => ({
      ...round,
      tray: [...round.tray, index],
      coins: round.coins + 1,
    }));
    this.sounds.money(this.source()[index]);
    this.announceTray();
    this.armIdle();
  }

  protected takeBack(position: number) {
    if (!this.shopping() || !this.counting()) return;
    const value = this.trayCoins()[position];
    if (value === undefined) return;
    this.round.update((round) => ({
      ...round,
      tray: round.tray.filter((_, at) => at !== position),
    }));
    this.sounds.money(value, true);
    this.announceTray();
    this.armIdle();
  }

  /** Screen readers hear the coins on the tray, never their sum: counting is the skill. */
  private announceTray() {
    const coins = this.trayCoins();
    this.status.set(
      coins.length
        ? { key: 'trayHas', values: { coins: coins.map((coin) => this.faceText(coin)).join(', ') } }
        : null,
    );
  }

  protected pay() {
    if (!this.shopping() || !this.counting() || !this.round().tray.length) return;
    const turn = this.turn();
    if (this.step() === 'give') {
      const result = checkPay(this.trayCoins(), changeDue(turn));
      if (result === 'ok') this.solve('bought', isFewestChange(turn, this.trayCoins()));
      else this.slip(result === 'short' ? 'giveShort' : 'giveOver');
      return;
    }
    const result = checkPay(this.trayCoins(), turn.price);
    if (result !== 'ok') return this.slip(result);
    if (turn.steps[this.round().step + 1] === 'left') {
      this.round.update((round) => ({
        ...round,
        step: round.step + 1,
        tray: [],
        typed: '',
        ...this.purchase(round, 'bought'),
      }));
      this.status.set({ key: 'cheer2' });
      this.sounds.play('till');
      this.readAloud(this.t('cheer2'));
      this.armIdle();
      return;
    }
    this.solve('bought', isFewest(turn, this.trayCoins()));
  }

  protected judge(enough: boolean) {
    if (!this.shopping() || this.step() !== 'enough') return;
    const turn = this.turn();
    if (enough !== affordable(turn))
      return this.slip(this.stage().skill === 'comma' && turn.write ? 'commaWrong' : 'enoughWrong');
    if (!enough) return this.solve('putBack', false);
    if (turn.steps.length > this.round().step + 1) {
      this.round.update((round) => ({ ...round, step: round.step + 1, typed: '' }));
      this.sounds.play('coin');
      this.status.set({ key: 'askLeft', lead: 'enoughYes' });
      this.readAloud(this.v('voiceRight'));
      this.armIdle();
      return;
    }
    this.solve('bought', false);
  }

  protected typeDigit(digit: number) {
    if (!this.shopping() || !this.typing()) return;
    this.round.update((round) =>
      round.typed.length >= (this.turn().unit === 'cent' ? 3 : 2)
        ? round
        : { ...round, typed: (round.typed + digit).replace(/^0+(?=\d)/, '') },
    );
    this.armIdle();
  }

  protected eraseDigit() {
    this.round.update((round) => ({ ...round, typed: round.typed.slice(0, -1) }));
  }

  protected submitTyped() {
    if (!this.shopping() || !this.typing() || !this.round().typed) return;
    if (this.step() === 'total') return this.submitTotal(Number(this.round().typed));
    if (this.step() === 'change') return this.submitChange(Number(this.round().typed));
    if (this.step() === 'need') return this.submitNeed(Number(this.round().typed));
    if (this.step() === 'one') return this.submitOne(Number(this.round().typed));
    const result = checkLeft(this.turn(), Number(this.round().typed));
    if (result === 'ok') this.solve('bought', false);
    else {
      this.round.update((round) => ({ ...round, typed: '' }));
      this.slip(result);
    }
  }

  private submitChange(typed: number) {
    const result = checkChange(this.turn(), typed);
    if (result === 'ok') return this.solve('bought', false);
    this.round.update((round) => ({ ...round, typed: '' }));
    const cents = this.turn().unit === 'cent';
    const keys = {
      added: cents ? 'fullAdded' : 'changeAdded',
      price: 'changePrice',
      paid: cents ? 'fullPaid' : 'changePaid',
      off: cents ? 'fullOff' : 'changeOff',
    } as const;
    this.slip(keys[result]);
  }

  /** A right total moves the list on to paying or to "what's left?". */
  private submitTotal(typed: number) {
    const result = checkTotal(this.turn(), typed);
    this.round.update((round) => ({ ...round, typed: '' }));
    if (result !== 'ok') return this.slip(result === 'off' ? 'totalOff' : result);
    this.round.update((round) => ({ ...round, step: round.step + 1 }));
    this.sounds.play('coin');
    this.status.set({ key: 'together', values: { amount: this.priceText() } });
    this.readAloud(this.v('voiceRight'));
    this.armIdle();
  }

  /** Party plan: a want goes on the list or comes off it. */
  protected toggleWant(index: number) {
    if (!this.shopping() || this.step() !== 'plan') return;
    this.round.update((round) => ({
      ...round,
      chosen: round.chosen.includes(index)
        ? round.chosen.filter((at) => at !== index)
        : [...round.chosen, index],
    }));
    this.sounds.play(this.round().chosen.includes(index) ? 'coin' : 'back');
    this.armIdle();
  }

  /** Any plan within the budget is right; then the child says what is left. */
  protected submitPlan() {
    if (!this.shopping() || this.step() !== 'plan') return;
    const result = checkPlan(this.turn(), this.round().chosen);
    if (result !== 'ok')
      return result === 'overBudget'
        ? this.slip('planOverBudget', { budget: this.purseText() })
        : this.slip(result);
    this.round.update((round) => ({ ...round, step: round.step + 1, typed: '' }));
    this.sounds.play('chime');
    this.status.set({ key: 'planRight' });
    this.readAloud(this.t('planRight'));
    this.armIdle();
  }

  private submitNeed(typed: number) {
    const result = checkNeed(this.turn(), typed);
    if (result === 'ok') return this.solve('saved', false);
    this.round.update((round) => ({ ...round, typed: '' }));
    this.slip(result === 'off' ? 'needOff' : result);
  }

  private submitOne(typed: number) {
    const result = checkOne(this.turn(), typed);
    if (result === 'ok') return this.solve('bought', false);
    this.round.update((round) => ({ ...round, typed: '' }));
    this.slip(result, { one: this.oneGood() });
  }

  /** One tap says which offer is the best one. */
  protected pickOffer(index: number) {
    if (!this.shopping() || this.step() !== 'better') return;
    const result = checkBetter(this.turn(), index);
    if (result !== 'ok') return this.slip(result, { one: this.oneGood() });
    this.round.update((round) => ({ ...round, chosen: [index] }));
    this.solve('bought', false);
  }

  /** Takes a pack to fill the list. Far too many never fit. */
  protected takePack(index: number) {
    const { need = 0 } = this.turn();
    if (!this.shopping() || this.step() !== 'packs' || this.taken().count > need) return;
    this.setTaken([...this.round().chosen, index]);
    this.sounds.play('coin');
  }

  protected returnPack(index: number) {
    if (!this.shopping() || this.step() !== 'packs') return;
    const { chosen } = this.round();
    const at = chosen.lastIndexOf(index);
    if (at < 0) return;
    this.setTaken(chosen.filter((_, n) => n !== at));
    this.sounds.play('back');
  }

  private setTaken(chosen: readonly number[]) {
    this.round.update((round) => ({ ...round, chosen }));
    // How many there are is on the picture; what they cost is for the child to work out.
    this.status.set({
      key: 'packsPlaces',
      values: { n: this.taken().count, total: this.turn().need ?? 0 },
    });
    this.armIdle();
  }

  protected submitPacks() {
    if (!this.shopping() || this.step() !== 'packs') return;
    const result = checkPacks(this.turn(), this.round().chosen);
    if (result === 'ok') return this.solve('bought', false);
    this.slip(result, { one: this.oneGood() });
  }

  private slip(key: MarketMessageKey, values: Record<string, string | number> = {}) {
    this.round.update((round) => ({
      ...round,
      slips: round.slips + 1,
      slipCount: round.slipCount + 1,
      streak: 0,
      golden: false,
    }));
    this.music.intensity(1);
    this.status.set({ key, values });
    // The hint, never the answer: no hint carries an amount the child has to work out.
    this.voice.say(this.t(key, values));
    this.sounds.play('nope');
    this.armIdle();
  }

  /**
   * What a finished turn does to the basket and the till. A wish-jar day only saves: nothing
   * is bought and the till stays quiet.
   */
  private purchase(round: Round, outcome: 'bought' | 'putBack' | 'saved') {
    if (outcome === 'saved')
      return { outcome: 'none' as const, pays: round.pays, bought: round.bought };
    const turn = round.turns[round.index];
    const packs = turn.packs?.length === 1 ? [0] : round.chosen;
    const goods: readonly Bought[] = turn.packs
      ? packs.map((at) => ({ good: turn.good, ...turn.packs![at]! }))
      : (turn.items ?? [{ good: turn.good, price: turn.price }]);
    return {
      outcome,
      pays: round.pays + 1,
      bought: outcome === 'bought' ? [...round.bought, ...goods] : round.bought,
    };
  }

  /**
   * A turn is done: the treat was bought, put back (not enough), or, on the wish jar, the day
   * was counted and the pocket money saved.
   */
  private solve(outcome: 'bought' | 'putBack' | 'saved', fewest: boolean) {
    this.stopIdle();
    const round = this.round();
    const turn = this.turn();
    const firstTry = round.slips === 0;
    const streak = firstTry ? round.streak + 1 : 0;
    const big = this.big();
    const sunset = this.timed() && this.sunset() < 1;
    const fewestBonus = !!this.stage().fewest && fewest;
    const gain =
      turnPoints({ firstTry, fewest: fewestBonus, golden: round.golden, big, sunset }) +
      this.chain.add(sunset);
    const golden = round.golden || streak >= GOLDEN_STREAK;
    const badges: MarketMessageKey[] = [];
    if (firstTry) badges.push('badgeFirst');
    if (fewestBonus) badges.push('badgeFewest');
    if (sunset) badges.push('badgeSunset');
    if (round.golden) badges.push('badgeGolden');
    if (big) badges.push('badgeBig');
    const turns = firstTry
      ? round.turns
      : replayMissed(this.stage(), round.turns, round.index, this.random);
    const cheer = outcome === 'putBack' ? 'cheerNo' : CHEERS[round.index % CHEERS.length];
    this.round.set({
      ...round,
      turns,
      phase: 'solved',
      outcome: outcome === 'saved' ? 'none' : outcome,
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      golden,
      firstTries: round.firstTries + (firstTry ? 1 : 0),
      log: [...round.log, firstTry],
      score: round.score + gain,
      gain,
      badges,
      cheer,
      ...(round.outcome === 'none' ? this.purchase(round, outcome) : {}),
    });
    this.status.set(
      outcome === 'saved'
        ? { key: 'pocketIn', values: { amount: this.money(turn.pocket ?? 0) } }
        : outcome === 'putBack'
          ? { key: 'putBack', values: this.named(), lead: 'cheerNo' }
          : turn.packs
            ? this.offerRight(turn)
            : turn.steps.includes('change') || turn.steps.includes('give')
              ? { key: 'changeRight', values: { amount: this.written(changeDue(turn)) } }
              : turn.steps.includes('left')
                ? {
                    key: 'stillLeft',
                    values: { amount: this.money(purseTotal(turn) - turn.price) },
                  }
                : { key: 'bought', values: { good: this.goodLabel(turn.good) } },
    );
    if (!round.golden && golden) this.status.set({ key: 'goldenStart' });
    // A short cheer only: the status line may name the change or what is left.
    this.voice.say(
      outcome === 'putBack'
        ? this.t('cheerNo')
        : this.v(VOICE_CHEERS[round.index % VOICE_CHEERS.length]),
    );
    if (this.guide.add() >= GUIDED_TURNS) this.guided.set(false);
    if (round.outcome === 'none')
      this.sounds.play(outcome === 'putBack' ? 'putBack' : outcome === 'saved' ? 'coin' : 'till');
    this.sounds.play('chime', streak);
    if (!round.golden && golden) {
      // The golden streak: a run up the scale and the whole band joins in.
      this.music.streak(streak);
      this.music.intensity(2);
    }
    this.timer = setTimeout(() => this.advance(), SOLVE_DELAY);
  }

  /** What the child has found out: the price of one, or the least the whole list can cost. */
  private offerRight(turn: MarketTurn): Status {
    if (turn.need) return { key: 'packsRight', values: { amount: this.money(turn.price) } };
    const { price, count } = turn.packs![turn.best ?? 0]!;
    return {
      key: turn.packs!.length > 1 ? 'betterRight' : 'oneRight',
      values: { amount: this.money(price / count), one: this.oneGood() },
    };
  }

  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'solved') return;
    if (round.index + 1 < this.turnsTotal()) {
      this.round.set({
        ...round,
        index: round.index + 1,
        step: 0,
        phase: 'shop',
        tray: [],
        typed: '',
        slips: 0,
        chosen: [],
        outcome: 'none',
        gain: 0,
        badges: [],
      });
      this.beginTurn();
      return;
    }
    this.finish(round);
  }

  private finish(round: Round) {
    this.stopTimers();
    this.round.set({ ...round, phase: 'complete', cheers: round.cheers + 1 });
    if (this.freeTrip()) this.levelCompletion.reset();
    else this.levelCompletion.record();
    // The room counts the copies first, while the shelf still shows what the hero had before.
    this.roomAdded.set(this.room.collect(round.bought.map((item) => item.good)));
    const errand = this.errand();
    if (this.freeTrip() && errand) this.errandStickers.mark(errand.id);
    const result = this.scores.record(
      this.scoreId(),
      round.score,
      round.bought.map((item) => item.good),
    );
    this.newBest.set(result.best);
    this.pocket.set(this.freeTrip() ? 0 : this.piggy.earn(pocketFor(this.stars())));
    this.newTreats.set(result.fresh);
    const fanfare = this.music.win(this.stars()) / 1000;
    if (result.best) this.sounds.play('best', 0, fanfare);
    this.status.set(null);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  protected rewardWait() {
    return this.sceneStage()?.ready() ? REWARD_WAIT_3D : 0;
  }

  private startSun() {
    this.sun.start(daylightSeconds(this.pace(), this.stage()));
  }

  protected visibilityChanged() {
    if (this.document.visibilityState === 'hidden') this.voice.stop();
  }

  protected openHelp() {
    if (this.coaching()) return;
    this.stopIdle();
    this.voice.stop();
    this.sun.hold('coach');
    this.coaching.set(true);
    this.music.pause();
  }

  protected closeHelp() {
    this.coaching.set(false);
    this.music.resume();
    this.sun.release('coach');
    if (this.round().phase === 'shop') this.armIdle();
  }

  private armIdle() {
    this.stopIdle();
    this.idle.set(false);
    this.idleTimer = setTimeout(() => {
      this.idle.set(true);
      if (this.shopping() && !this.coaching()) this.sounds.play('think');
    }, IDLE_MS);
  }

  private stopIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }

  private stopTimers() {
    clearTimeout(this.timer);
    this.sun.stop();
    this.stopIdle();
  }

  /** Digits, Backspace and Enter work on the number pad; Enter also moves on after a buy. */
  protected onKey(event: KeyboardEvent) {
    if (!this.started() || event.defaultPrevented) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, dialog')) return;
    if (this.round().phase === 'solved' && event.key === 'Enter') {
      if (target?.closest('button, a')) return;
      event.preventDefault();
      this.advance();
      return;
    }
    if (!this.shopping() || !this.typing() || this.coaching()) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      this.typeDigit(Number(event.key));
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.eraseDigit();
    } else if (event.key === 'Enter' && !target?.closest('button, a')) {
      event.preventDefault();
      this.submitTyped();
    }
  }
}
