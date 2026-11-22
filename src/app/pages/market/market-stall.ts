import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CoachDialog, Icon, NumberPad, RewardBurst, RewardBurstKind } from '@feenland/ui';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { DragToZone } from '../../shared/drag-to-zone';
import { ThreeStage, WorldLoader } from '../../shared/three/three-stage';
import { HatcheryStore } from '../hatchery/hatchery-store';
import { MarketDemo, Film } from './market-demo';
import { MarketFrame } from './market-frame';
import { capitalise, MarketMessageKey } from './market-messages';
import {
  Customer,
  GoodId,
  GOOD_IDS,
  MarketPace,
  Random,
  roundStars,
  turnPoints,
} from './market-levels';
import { Denomination, formatMoney, isNote, total } from './market-money';
import { MarketMoney } from './market-money-art';
import { MarketScores } from './market-scores';
import { MarketShop } from './market-shop';
import { MarketPiggyPocket } from './market-piggy-pocket';
import { MarketSounds } from './market-sounds';
import {
  checkCounter,
  checkStallTotal,
  checkTakings,
  heartsLeft,
  isFewestStallChange,
  nextNeeded,
  orderUnits,
  patienceSeconds,
  stallChange,
  stallDay,
  StallDay,
  STALL_TILL,
  takings,
  takingsPile,
  ticks,
  tipFor,
} from './market-stall-day';
import { stallText, StallMessageKey } from './market-stall-messages';
import { MarketVoice } from './market-voice';
import { VoiceMessageKey, voiceText } from './market-voice-messages';
import { PiggyStore, pocketFor } from './piggy-store';

type Key = StallMessageKey | MarketMessageKey;
/** Where the day is: picking the order, ringing it up, giving change, a happy customer, counting up, closed. */
export type StallPhase = 'pick' | 'ring' | 'give' | 'served' | 'takings' | 'done';

interface DayState {
  readonly day: StallDay;
  readonly index: number;
  readonly phase: StallPhase;
  /** The goods on the counter, in the order they went down. */
  readonly counter: readonly GoodId[];
  readonly typed: string;
  /** Indexes into the till drawer of the coins on the change tray. */
  readonly tray: readonly number[];
  /** Wrong answers for this customer (or for the takings). */
  readonly slips: number;
  readonly firstTries: number;
  /** One entry per served customer: first try, and was there a tip. */
  readonly log: readonly { readonly first: boolean; readonly tip: boolean }[];
  readonly score: number;
  readonly gain: number;
  readonly badges: readonly Key[];
  readonly tips: readonly Denomination[];
  // Counters the scene plays once each.
  readonly coins: number;
  readonly pays: number;
  readonly slipCount: number;
  readonly cheers: number;
}

interface Status {
  readonly key: Key;
  readonly values?: Record<string, string | number>;
}

const GOOD_KEY = (good: GoodId) => capitalise(good) as Capitalize<GoodId>;
const CUSTOMER_EMOJI: Record<Customer, string> = {
  fox: '🦊',
  rabbit: '🐰',
  hedgehog: '🦔',
  squirrel: '🐿️',
};
/** Customers served on a device before the halo only comes back when idle. */
const GUIDED_CUSTOMERS = 2;
const GUIDE_KEY = 'feenland.market-stall-guided.v1';
const SOLVE_DELAY = 2600;
const IDLE_MS = 6000;
/** More on the counter than this and the child surely has something extra on it. */
const COUNTER_MAX = 5;
const CHEERS: readonly Key[] = ['cheer1', 'cheer2', 'cheer3'];
const VOICE_CHEERS: readonly VoiceMessageKey[] = ['voiceCheer1', 'voiceCheer2', 'voiceCheer3'];

/**
 * Shop Day: Lumi runs her own stall for a day of forest customers. Each one shows a picture
 * order; the child puts it on the counter, rings up the total, takes the note and counts out
 * the change. Happy customers leave a tip. At closing time the child counts the takings.
 */
@Component({
  selector: 'app-market-stall',
  imports: [
    NgOptimizedImage,
    Icon,
    NumberPad,
    RewardBurst,
    CoachDialog,
    ThreeStage,
    MarketShop,
    MarketMoney,
    MarketDemo,
    MarketPiggyPocket,
    DragToZone,
  ],
  templateUrl: './market-stall.html',
  styleUrls: ['./market-stall.css', './market-stall-done.css', './market-voice.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class MarketStall {
  /** The pace picked on the level card; with a timer each customer's patience runs down. */
  readonly pace = input<MarketPace>('off');
  readonly leave = output();

  private readonly i = inject(LocaleService);
  private readonly document = inject(DOCUMENT);
  private readonly sounds = inject(MarketSounds);
  private readonly hatchery = inject(HatcheryStore);
  private readonly piggy = inject(PiggyStore);
  /** Olli reads the orders and questions aloud; the market provides it. */
  protected readonly voice = inject(MarketVoice);
  protected readonly scores = inject(MarketScores);
  /** Swapped out by tests for a seeded source, before `newDay()`. */
  random: Random = Math.random;

  protected readonly state = signal<DayState>(this.fresh());
  protected readonly status = signal<Status | null>({ key: 'stallOpening' });
  /** Share of this customer's patience left, 1 to 0. Only runs with a timer. */
  protected readonly patience = signal(1);
  private readonly guide = guideCounter(GUIDE_KEY);
  protected readonly guided = signal(this.guide.count() < GUIDED_CUSTOMERS);
  protected readonly idle = signal(false);
  protected readonly coaching = signal(false);
  protected readonly newBest = signal(false);
  /** Pocket money the finished day put into Lumi's piggy bank, in cents. */
  protected readonly pocket = signal(0);

  protected readonly goods = GOOD_IDS;
  protected readonly till = STALL_TILL;
  protected readonly timed = computed(() => patienceSeconds(this.pace()) > 0);
  protected readonly order = computed(() => {
    const state = this.state();
    return state.day.orders[Math.min(state.index, state.day.orders.length - 1)];
  });
  protected readonly customersTotal = computed(() => this.state().day.orders.length);
  protected readonly customerName = computed(() =>
    this.t(`customer${capitalise(this.order().customer) as Capitalize<Customer>}`),
  );
  protected readonly customerEmoji = CUSTOMER_EMOJI;
  protected readonly phase = computed(() => this.state().phase);
  protected readonly serving = computed(() =>
    ['pick', 'ring', 'give'].includes(this.state().phase),
  );
  /** The order's pictures, one per unit, each ticked once it is on the counter. */
  protected readonly bubble = computed(() => {
    const order = this.order();
    const flags = ticks(order, this.state().counter);
    return orderUnits(order).map((good, index) => ({ good, done: flags[index] }));
  });
  protected readonly counterCheck = computed(() =>
    checkCounter(this.order(), this.state().counter),
  );
  protected readonly counterItems = computed(() =>
    this.state().counter.map((good) => ({
      good,
      name: this.goodLabel(good),
      priceText: this.price(good),
    })),
  );
  protected readonly needed = computed(() =>
    this.counterCheck() === 'missing' ? nextNeeded(this.order(), this.state().counter) : null,
  );
  protected readonly trayCoins = computed(() =>
    this.state().tray.map((index) => STALL_TILL[index]),
  );
  protected readonly tillCoins = computed(() =>
    STALL_TILL.map((value, index) => ({ value, index })).filter(
      ({ index }) => !this.state().tray.includes(index),
    ),
  );
  protected readonly noteText = computed(() => this.money(this.order().note));
  protected readonly hearts = computed(() => heartsLeft(this.patience()));
  protected readonly takingsAmount = computed(() => takings(this.state().day.orders));
  protected readonly pile = computed(() => takingsPile(this.takingsAmount()));
  protected readonly tipTotal = computed(() => total(this.state().tips));
  protected readonly stars = computed(() =>
    roundStars(this.state().firstTries, this.customersTotal()),
  );
  protected readonly best = computed(() => this.scores.best()['market-stall'] ?? 0);
  protected readonly guideNow = computed(
    () => (this.serving() || this.phase() === 'takings') && (this.guided() || this.idle()),
  );
  protected readonly askText = computed(() => {
    switch (this.phase()) {
      case 'pick':
        return this.t('stallAskPick');
      case 'ring':
        return this.t('stallAskTotal');
      case 'give':
        return this.t('askGive', { customer: this.customerName(), paid: this.noteText() });
      case 'takings':
        return this.t('stallAskTakings');
      default:
        return '';
    }
  });
  /**
   * What Olli reads for this step: the customer's order by name while picking, then the
   * question. Never a total, the change or the takings: working those out is the game.
   */
  protected readonly spokenAsk = computed(() => {
    if (this.phase() !== 'pick') return this.askText();
    const goods = this.order()
      .lines.map(
        (line) => `${line.count > 1 ? `${line.count} × ` : ''}${this.goodLabel(line.good)}`,
      )
      .join(', ');
    return `${this.t('stallSayOrder', { customer: this.customerName(), goods })} ${this.askText()}`;
  });
  /** The tray, where change is dragged to (and dragged off to go back). */
  protected readonly trayZone = viewChild<ElementRef<HTMLElement>>('dropTray');
  protected readonly statusText = computed(() => {
    const status = this.status();
    return status ? this.t(status.key, status.values ?? {}) : '';
  });
  protected readonly film = computed<Film>(() =>
    this.phase() === 'give' ? 'left' : this.phase() === 'takings' ? 'pay' : 'total',
  );
  protected readonly reward = computed(() => {
    const state = this.state();
    if (state.phase !== 'served' || !state.gain) return null;
    const kind: RewardBurstKind = state.log.at(-1)?.tip ? 'golden' : 'plain';
    return {
      kind,
      cheer: this.t(CHEERS[state.index % CHEERS.length]),
      points: this.t('gain', { n: this.i.format(state.gain) }),
      badges: state.badges.map((badge) => this.t(badge)),
    };
  });
  /** Every sale of the day, for the receipt once the takings are counted. */
  protected readonly sales = computed(() =>
    this.state().day.orders.map((order) => ({
      emoji: CUSTOMER_EMOJI[order.customer],
      name: this.t(`customer${capitalise(order.customer) as Capitalize<Customer>}`),
      goods: orderUnits(order),
      amount: this.money(order.total),
    })),
  );

  protected readonly frame = computed<MarketFrame>(() => {
    const state = this.state();
    const order = this.order();
    const counter = state.phase === 'served' ? orderUnits(order) : state.counter;
    const closed = state.phase === 'takings' || state.phase === 'done';
    return {
      turn: state.index,
      phase: closed ? 'complete' : state.phase === 'served' ? 'solved' : 'shop',
      good: counter[0] ?? order.lines[0].good,
      empty: counter.length === 0,
      price: order.total,
      priceText: counter[0] ? this.price(counter[0]) : '',
      extras: counter.slice(1).map((good) => ({ good, priceText: this.price(good) })),
      role: 'till',
      customer: closed ? null : order.customer,
      paid: state.phase === 'give' ? [order.note] : [],
      change: [],
      tray: state.phase === 'give' ? this.trayCoins() : [],
      outcome: state.phase === 'served' ? 'bought' : 'none',
      basket: [],
      shelf: this.scores.shelf().length,
      sunset: 0,
      golden: false,
      big: false,
      coins: state.coins,
      pays: state.pays,
      slips: state.slipCount,
      cheers: state.cheers,
    };
  });
  protected readonly loadWorld: WorldLoader<MarketFrame> = () =>
    import('./market-world').then((m) => m.MarketWorld);

  private readonly sceneStage = viewChild<ThreeStage<MarketFrame>>('scene');
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly doneCard = viewChild<ElementRef<HTMLElement>>('doneCard');
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private tick?: ReturnType<typeof setInterval>;
  private patienceLeft = 0;
  private patienceDue = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTimers());
    afterNextRender(() => {
      this.heading()?.nativeElement.focus({ preventScroll: true });
      this.beginCustomer();
    });
  }

  protected t(key: Key, values: Record<string, string | number> = {}) {
    return stallText(this.i.locale(), key, values);
  }
  protected v(key: VoiceMessageKey) {
    return voiceText(this.i.locale(), key);
  }
  /** Olli reads the current step aloud, after an optional lead such as "Right!". */
  protected readAloud(lead = '') {
    this.voice.say(lead ? `${lead} ${this.spokenAsk()}` : this.spokenAsk());
  }
  protected money(cents: number) {
    return formatMoney(cents, this.i.locale());
  }
  protected price(good: GoodId) {
    return this.money(this.state().day.prices[good]);
  }
  protected goodLabel(good: GoodId) {
    return this.t(`name${GOOD_KEY(good)}`);
  }
  protected moneyName(value: Denomination) {
    return this.t(isNote(value) ? 'note' : 'coin', { value: this.money(value) });
  }
  protected format(n: number) {
    return this.i.format(n);
  }

  /** A fresh day with new prices and new customers. */
  newDay() {
    this.stopTimers();
    this.state.set(this.fresh());
    this.newBest.set(false);
    this.pocket.set(0);
    this.status.set({ key: 'stallOpening' });
    this.sounds.play('start');
    this.beginCustomer();
    requestAnimationFrame(() => this.heading()?.nativeElement.focus({ preventScroll: true }));
  }

  private fresh(): DayState {
    return {
      day: stallDay(this.random),
      index: 0,
      phase: 'pick',
      counter: [],
      typed: '',
      tray: [],
      slips: 0,
      firstTries: 0,
      log: [],
      score: 0,
      gain: 0,
      badges: [],
      tips: [],
      coins: 0,
      pays: 0,
      slipCount: 0,
      cheers: 0,
    };
  }

  private beginCustomer() {
    this.startPatience();
    this.armIdle();
    this.readAloud();
  }

  // Picking: goods go from the shelves onto the counter and back.
  protected addGood(good: GoodId) {
    const state = this.state();
    if (state.phase !== 'pick' || state.counter.length >= COUNTER_MAX) return;
    this.state.set({ ...state, counter: [...state.counter, good] });
    this.sounds.play('coin');
    this.afterPick();
  }

  protected removeGood(position: number, button?: HTMLElement) {
    const state = this.state();
    if (state.phase !== 'pick') return;
    const neighbour = button?.nextElementSibling ?? button?.previousElementSibling;
    this.state.set({ ...state, counter: state.counter.filter((_, at) => at !== position) });
    this.sounds.play('back');
    if (neighbour instanceof HTMLElement) neighbour.focus();
    else if (button) this.heading()?.nativeElement.focus();
    this.afterPick();
  }

  private afterPick() {
    const check = this.counterCheck();
    this.status.set(
      check === 'ok'
        ? { key: 'stallAllThere' }
        : check === 'notWanted'
          ? { key: 'stallNotWanted' }
          : check === 'tooMany'
            ? { key: 'stallTooMany' }
            : null,
    );
    this.armIdle();
  }

  /** Everything on the order is on the counter: on to ringing it up. */
  protected ringUp() {
    const state = this.state();
    if (state.phase !== 'pick' || this.counterCheck() !== 'ok') return;
    this.state.set({ ...state, phase: 'ring', typed: '' });
    this.sounds.play('chime');
    this.status.set(null);
    this.readAloud();
    this.armIdle();
  }

  protected typeDigit(digit: number) {
    if (this.phase() !== 'ring' && this.phase() !== 'takings') return;
    this.state.update((state) =>
      state.typed.length >= 2
        ? state
        : { ...state, typed: (state.typed + digit).replace(/^0+(?=\d)/, '') },
    );
    this.armIdle();
  }

  protected eraseDigit() {
    this.state.update((state) => ({ ...state, typed: state.typed.slice(0, -1) }));
  }

  protected submitTyped() {
    const state = this.state();
    if (!state.typed) return;
    if (state.phase === 'ring') this.submitTotal(Number(state.typed));
    else if (state.phase === 'takings') this.submitTakings(Number(state.typed));
  }

  private submitTotal(typed: number) {
    const result = checkStallTotal(this.order(), this.state().day.prices, typed);
    this.state.update((state) => ({ ...state, typed: '' }));
    if (result !== 'ok') {
      const keys = {
        double: 'stallDouble',
        oneOnly: 'stallOneOnly',
        missing: 'stallMissing',
        off: 'stallTotalOff',
      } as const;
      return this.slip(keys[result]);
    }
    // The customer hands over a note; the child found the total, so it may be said now.
    this.state.update((state) => ({ ...state, phase: 'give', tray: [] }));
    this.sounds.play('till');
    this.status.set({ key: 'stallTotalRight', values: { amount: this.money(this.order().total) } });
    // Olli cheers and asks for the change; the status line may name the total, Olli doesn't.
    this.readAloud(this.v('voiceRight'));
    this.armIdle();
  }

  // Giving change: coins go from the till onto the tray and back.
  protected addCoin(index: number) {
    if (this.phase() !== 'give') return;
    this.state.update((state) => ({
      ...state,
      tray: [...state.tray, index],
      coins: state.coins + 1,
    }));
    this.sounds.play('coin');
    this.announceTray();
    this.armIdle();
  }

  protected takeBack(position: number) {
    if (this.phase() !== 'give') return;
    this.state.update((state) => ({
      ...state,
      tray: state.tray.filter((_, at) => at !== position),
    }));
    this.sounds.play('back');
    this.announceTray();
    this.armIdle();
  }

  /** Screen readers hear the coins on the tray, never their sum: counting is the skill. */
  private announceTray() {
    const coins = this.trayCoins();
    this.status.set(
      coins.length
        ? { key: 'trayHas', values: { coins: coins.map((coin) => this.money(coin)).join(', ') } }
        : null,
    );
  }

  protected giveChange() {
    if (this.phase() !== 'give' || !this.state().tray.length) return;
    const given = total(this.trayCoins());
    const due = stallChange(this.order());
    if (given < due) return this.slip('stallGiveShort');
    if (given > due) return this.slip('giveOver');
    this.serve(isFewestStallChange(this.order(), this.trayCoins()));
  }

  private slip(key: Key) {
    this.state.update((state) => ({
      ...state,
      slips: state.slips + 1,
      slipCount: state.slipCount + 1,
    }));
    this.status.set({ key });
    // The hint, never the answer: no Shop Day hint carries an amount.
    this.voice.say(this.t(key));
    this.sounds.play('nope');
    this.armIdle();
  }

  /** The customer has their goods and their change: a tip if they are happy, and on to the next. */
  private serve(fewest: boolean) {
    const patience = this.stopPatience();
    this.stopIdle();
    const state = this.state();
    const first = state.slips === 0;
    const tip = tipFor(this.timed(), patience);
    const gain = turnPoints({ firstTry: first, fewest, golden: false, big: false, sunset: false });
    const badges: Key[] = [];
    if (first) badges.push('badgeFirst');
    if (fewest) badges.push('badgeFewest');
    this.state.set({
      ...state,
      phase: 'served',
      firstTries: state.firstTries + (first ? 1 : 0),
      log: [...state.log, { first, tip: tip > 0 }],
      score: state.score + gain,
      gain,
      badges,
      tips: tip ? [...state.tips, tip as Denomination] : state.tips,
      pays: state.pays + 1,
    });
    this.status.set({ key: tip ? 'stallTip' : 'stallThanks' });
    this.voice.say(this.v(VOICE_CHEERS[state.index % VOICE_CHEERS.length]));
    this.hatchery.warm();
    if (this.guide.add() >= GUIDED_CUSTOMERS) this.guided.set(false);
    this.sounds.play('till');
    this.sounds.play('chime', state.log.length);
    this.timer = setTimeout(() => this.advance(), SOLVE_DELAY);
  }

  protected advance() {
    clearTimeout(this.timer);
    const state = this.state();
    if (state.phase !== 'served') return;
    const last = state.index + 1 >= state.day.orders.length;
    this.state.set({
      ...state,
      index: last ? state.index : state.index + 1,
      phase: last ? 'takings' : 'pick',
      counter: [],
      typed: '',
      tray: [],
      slips: 0,
      gain: 0,
      badges: [],
    });
    this.status.set(null);
    if (last) {
      this.sounds.play('sunset');
      this.readAloud();
      this.armIdle();
    } else this.beginCustomer();
    requestAnimationFrame(() => this.heading()?.nativeElement.focus({ preventScroll: true }));
  }

  private submitTakings(typed: number) {
    const result = checkTakings(this.pile(), this.tipTotal(), typed);
    this.state.update((state) => ({ ...state, typed: '' }));
    if (result !== 'ok') {
      const keys = {
        pieces: 'stallTakingsPieces',
        tips: 'stallTakingsTips',
        off: 'stallTakingsOff',
      } as const;
      return this.slip(keys[result]);
    }
    this.stopTimers();
    const state = this.state();
    const gain = turnPoints({
      firstTry: state.slips === 0,
      fewest: false,
      golden: false,
      big: false,
      sunset: false,
    });
    this.state.set({
      ...state,
      phase: 'done',
      score: state.score + gain,
      cheers: state.cheers + 1,
    });
    this.newBest.set(this.scores.record('market-stall', state.score + gain, []).best);
    this.pocket.set(this.piggy.earn(pocketFor(this.stars())));
    this.hatchery.warm();
    this.voice.say(this.v('voiceCheer3'));
    this.sounds.play('win');
    this.status.set({
      key: 'stallTakingsRight',
      values: { amount: this.money(this.takingsAmount()) },
    });
    requestAnimationFrame(() => this.doneCard()?.nativeElement.focus({ preventScroll: true }));
  }

  protected rewardWait() {
    return this.sceneStage()?.ready() ? 1 : 0;
  }

  // Patience runs down while a customer waits, only with a timer, and pauses for help.
  private startPatience() {
    clearInterval(this.tick);
    this.tick = undefined;
    this.patience.set(1);
    const seconds = patienceSeconds(this.pace());
    if (!seconds) return;
    this.patienceLeft = seconds * 1000;
    this.armPatience();
  }

  private armPatience() {
    clearInterval(this.tick);
    const span = patienceSeconds(this.pace()) * 1000;
    this.patienceDue = Date.now() + this.patienceLeft;
    this.tick = setInterval(() => {
      const left = Math.max(0, this.patienceDue - Date.now());
      this.patience.set(left / span);
      if (left > 0) return;
      clearInterval(this.tick);
      this.tick = undefined;
      this.patienceLeft = 0;
      if (this.serving()) this.status.set({ key: 'stallWaiting' });
    }, 250);
  }

  private pausePatience() {
    if (!this.tick) return;
    clearInterval(this.tick);
    this.tick = undefined;
    this.patienceLeft = Math.max(0, this.patienceDue - Date.now());
  }

  /** Stops the meter and says how much patience was left, 0 to 1. */
  private stopPatience(): number {
    this.pausePatience();
    const span = patienceSeconds(this.pace()) * 1000;
    const left = span ? this.patienceLeft / span : 1;
    this.patience.set(left);
    return left;
  }

  protected visibilityChanged() {
    if (this.document.visibilityState === 'hidden') this.voice.stop();
    if (!this.timed() || !this.serving()) return;
    if (this.document.visibilityState === 'hidden') this.pausePatience();
    else if (!this.tick && !this.coaching() && this.patienceLeft > 0) this.armPatience();
  }

  protected openHelp() {
    if (this.coaching()) return;
    this.stopIdle();
    this.pausePatience();
    this.coaching.set(true);
  }

  protected closeHelp() {
    this.coaching.set(false);
    if (this.timed() && this.serving() && this.patienceLeft > 0) this.armPatience();
    if (this.serving() || this.phase() === 'takings') this.armIdle();
  }

  private armIdle() {
    this.stopIdle();
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  private stopIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }

  private stopTimers() {
    this.voice.stop();
    clearTimeout(this.timer);
    clearInterval(this.tick);
    this.tick = undefined;
    this.stopIdle();
  }

  /** Digits, Backspace and Enter work on the number pad; Enter also greets the next customer. */
  protected onKey(event: KeyboardEvent) {
    if (event.defaultPrevented || this.coaching()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, dialog')) return;
    if (this.phase() === 'served' && event.key === 'Enter') {
      event.preventDefault();
      this.advance();
      return;
    }
    if (this.phase() !== 'ring' && this.phase() !== 'takings') return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      this.typeDigit(Number(event.key));
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.eraseDigit();
    } else if (event.key === 'Enter' && !target?.closest('button')) {
      event.preventDefault();
      this.submitTyped();
    }
  }
}
