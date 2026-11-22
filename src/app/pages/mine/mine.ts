import { DOCUMENT } from '@angular/common';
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
import { CoachDialog, Icon, NumberPad, RewardBurst, RewardBurstKind } from '@feenland/ui';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { ThreeStage, WorldLoader } from '../../shared/three/three-stage';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { MineColumn } from './mine-column';
import { DemoKind, MineDemo } from './mine-demo';
import { MineFrame, MineHelp, MinePhase, NO_HELP } from './mine-frame';
import {
  answerChoices,
  canFuse,
  checkCrack,
  classifyAnswer,
  comeBack,
  comebackOrder,
  COMEBACKS,
  crack,
  createRound,
  EMPTY,
  fuse,
  isMastered,
  LODE_STREAK,
  MINE_PACES,
  MinePace,
  minePosition,
  mineLevel,
  mineLevels,
  nextPay,
  nextPour,
  oilSeconds,
  orderPoints,
  orderText,
  parseMinePace,
  pilesOf,
  Piles,
  Place,
  Random,
  RoundOrder,
  roundStars,
  ROYAL,
  shelvesFor,
  startPiles,
  target,
  TOTAL_LEVELS,
  TREASURES,
  TreasureKind,
  unfused,
  wrongPile,
  writtenColumns,
} from './mine-math';
import { mineText, MineMessageKey } from './mine-messages';
import { MineScene } from './mine-scene';
import { MineScores } from './mine-scores';
import { MineSounds } from './mine-sounds';
import { MineTreasure } from './mine-treasure';
import { saved } from '../../core/saved';

interface LogEntry {
  readonly treasure: TreasureKind;
  readonly text: string;
  readonly firstTry: boolean;
  readonly royal: boolean;
  readonly comeback: boolean;
}

interface Round {
  readonly orders: readonly RoundOrder[];
  readonly index: number;
  readonly phase: MinePhase;
  readonly cart: Piles;
  /** Adding: what the second cart still holds. */
  readonly other: Piles;
  /** Taking away: what is still to pay, pile by pile. */
  readonly owe: Piles;
  /** This order's fuses and cracks per pile, which the written column follows. */
  readonly fusedAt: Piles;
  readonly crackedAt: Piles;
  /** Slips on this order: none makes it a first try. */
  readonly slips: number;
  readonly typed: string;
  readonly choices: readonly number[];
  readonly help: MineHelp;
  readonly shelf: number | null;
  readonly lantern: 'none' | 'lit' | 'relit';
  readonly streak: number;
  readonly bestStreak: number;
  readonly lode: boolean;
  /** First tries among the seven orders the round started with. */
  readonly firstTries: number;
  readonly comebacks: number;
  /** Fuses and cracks made this round. */
  readonly regroups: number;
  readonly log: readonly LogEntry[];
  readonly score: number;
  readonly gain: number;
  readonly badges: readonly MineMessageKey[];
  readonly taps: number;
  readonly fuses: number;
  readonly cracks: number;
  readonly pours: number;
  readonly pays: number;
  readonly sends: number;
  readonly bumps: number;
  readonly slipCount: number;
  readonly outs: number;
  readonly lastPlace: Place;
}

interface Status {
  readonly key: MineMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly MineMessageKey[];
}

const PACE_KEY = 'feenland.mine-pace.v1';
const GUIDE_KEY = 'feenland.mine-guided.v1';
/** Orders sent before the "tap here next" glow only comes back when the child waits. */
const GUIDED_ORDERS = 3;
/** The cart rolls off and the treasure sparkles before the next order. */
const SEND_DELAY = 2600;
/** The lantern stays dark for a moment before Moss lights a new one. */
const RELIGHT_DELAY = 1400;
/** How long a child may wait before the next thing to tap glows again. */
const IDLE_MS = 6000;
/** The lantern's last seconds: the mine tune hurries. */
const HURRY_MS = 5000;
const PILE_KEYS = ['Gems', 'Bars', 'Blocks'] as const;

@Component({
  selector: 'app-mine',
  imports: [
    LevelWinnings,
    RouterLink,
    Icon,
    NumberPad,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    MineScene,
    MineDemo,
    MineTreasure,
    MineColumn,
  ],
  providers: [GameMusic, MineSounds],
  templateUrl: './mine.html',
  styleUrls: ['./mine.css', './mine-play.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class Mine {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly hatchery = inject(HatcheryStore);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(MineSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(MineScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  /** Swapped out by tests for a seeded source. */
  random: Random = Math.random;

  protected readonly total = TOTAL_LEVELS;
  protected readonly level = computed(
    () => mineLevel(this.params()?.get('id')) ?? mineLevel('mine-1')!,
  );
  protected readonly levelId = computed(() => `mine-${this.level().stage}`);
  protected readonly position = computed(() => minePosition(this.level()));
  protected readonly levelLinks = mineLevels.map((level, index) => ({
    stage: level.stage,
    position: index + 1,
    route: ['/adventure', `mine-${level.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = mineLevels[this.position()];
    return next ? ['/adventure', `mine-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.level();
    return false;
  });
  protected readonly paces = MINE_PACES;
  protected readonly pace = saved(PACE_KEY, parseMinePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  /** The lantern's oil left on this order, 1 to 0. */
  protected readonly oil = signal(1);
  protected readonly status = signal<Status | null>(null);
  protected readonly newBest = signal(false);
  protected readonly freshTreasures = signal<readonly TreasureKind[]>([]);
  protected readonly coaching = signal(false);
  private readonly guidedOrders = guideCounter(GUIDE_KEY);
  protected readonly guided = signal(this.guidedOrders.count() < GUIDED_ORDERS);
  protected readonly idle = signal(false);
  protected readonly guide = computed(
    () =>
      this.started() &&
      !this.coaching() &&
      (this.round().phase === 'work' || this.round().phase === 'answer') &&
      (this.guided() || this.idle()),
  );

  protected readonly order = computed(() => this.round().orders[this.round().index]);
  protected readonly kind = computed(() => this.order().kind);
  protected readonly places = computed(() => this.level().places);
  /** Piles shown as controls, biggest first like the digits of a number. */
  protected readonly pileOrder = computed<readonly Place[]>(() =>
    this.places() === 3 ? [2, 1, 0] : [1, 0],
  );
  protected readonly working = computed(() => this.started() && this.round().phase === 'work');
  protected readonly answering = computed(() => this.started() && this.round().phase === 'answer');
  protected readonly orderLine = computed(() => orderText(this.order()));
  protected readonly shelves = computed(() =>
    this.kind() === 'round' ? shelvesFor(this.order()) : null,
  );
  protected readonly pourPlace = computed(() =>
    this.kind() === 'add' ? nextPour(this.round().other) : null,
  );
  protected readonly payPlace = computed(() =>
    this.kind() === 'sub' ? nextPay(this.round().owe) : null,
  );
  /** Which film the level card and the ? show. */
  protected readonly demoKind = computed<DemoKind>(() => {
    const skill = this.level().skill;
    if (['fuseOnes', 'twoCarts', 'bigCarts', 'master'].includes(skill)) return 'add';
    if (['crackBar', 'payOrder', 'crackBlock'].includes(skill)) return 'sub';
    return skill === 'shelves' ? 'round' : 'build';
  });
  /** The film's usual numbers are on screen right now: show the other ones. */
  protected readonly demoClash = computed(() => {
    const order = this.order();
    return MineDemo.clashes(this.demoKind(), order.a, order.b);
  });
  /** Adding and taking away: the sum as a written column that follows the fuses and cracks. */
  protected readonly written = computed(() => {
    const order = this.order();
    if (order.kind !== 'add' && order.kind !== 'sub') return null;
    const round = this.round();
    return writtenColumns(order, round.fusedAt, round.crackedAt);
  });
  /** The answer row of the written column: empty until typed, the answer once sent. */
  protected readonly writtenAnswer = computed(() => {
    const round = this.round();
    if (round.phase === 'sent') return this.answerText();
    return this.answering() ? round.typed : '';
  });
  protected readonly turns = computed(() => this.round().orders.length);
  protected readonly orderSlots = computed(() =>
    this.round().orders.map((order, i) => ({ order, i })),
  );
  protected readonly stars = computed(() => roundStars(this.round().firstTries));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.level(), this.stars()),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly starSlots = [1, 2, 3];
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly treasureKinds = TREASURES;

  protected readonly frame = computed<MineFrame>(() => {
    const round = this.round();
    const order = this.order();
    return {
      order: round.index,
      kind: order.kind,
      places: this.places(),
      cart: round.cart,
      other: order.kind === 'add' ? round.other : null,
      column: this.pourPlace() ?? this.payPlace(),
      digits: !!this.level().digits,
      shelves: this.shelves(),
      shelf: round.shelf,
      phase: this.started() ? round.phase : 'work',
      treasure: order.treasure,
      royal: order.royal,
      lode: round.lode,
      oil: this.timed() && this.started() ? this.oil() : 1,
      lantern: round.lantern,
      help: round.help,
      room: this.scores.made(),
      taps: round.taps,
      fuses: round.fuses,
      cracks: round.cracks,
      pours: round.pours,
      pays: round.pays,
      sends: round.sends,
      bumps: round.bumps,
      slips: round.slipCount,
      outs: round.outs,
      lastPlace: round.lastPlace,
    };
  });
  protected readonly outcomeFrame = computed<MineFrame>(() => ({
    ...this.frame(),
    phase: 'complete',
    help: NO_HELP,
    oil: 1,
  }));
  protected readonly loadWorld: WorldLoader<MineFrame> = () =>
    import('./mine-world').then((m) => m.MineWorld);

  /** The burst over the cave while a sent cart rolls off. */
  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'sent') return null;
    const order = this.order();
    const kind: RewardBurstKind = order.royal ? 'big' : round.lode ? 'golden' : 'plain';
    const cheer: MineMessageKey = order.royal
      ? 'rewardRoyal'
      : round.lode
        ? 'rewardLode'
        : round.slips === 0
          ? 'rewardFirst'
          : 'rewardSent';
    return {
      kind,
      cheer: this.t(cheer),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
      badges: round.badges.map((key) => this.t(key)),
    };
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly sceneStage = viewChild<ThreeStage<MineFrame>>('scene');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private relightTimer?: ReturnType<typeof setTimeout>;
  private tick?: ReturnType<typeof setInterval>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private oilDue = 0;
  private oilTotal = 0;
  private oilLeft = 0;

  constructor() {
    effect(() => {
      if (this.started()) this.p.explore('tens');
      // The level picker: the mine tune, calm.
      else untracked(() => this.music.play('mine', 0));
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: MineMessageKey, values: Record<string, string | number> = {}) {
    return mineText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `mine${stage}` as MessageKey;
  }
  protected trickKey() {
    return `trick_${this.level().skill}` as MineMessageKey;
  }
  protected paceSeconds(pace: MinePace) {
    return oilSeconds(
      pace,
      this.demoKind() === 'add' || this.demoKind() === 'sub' ? 'add' : 'build',
    );
  }
  protected pileKey(place: Place, prefix: string) {
    return `${prefix}${PILE_KEYS[place]}` as MineMessageKey;
  }
  protected treasureName(kind: TreasureKind) {
    return this.t(`treasure_${kind}` as MineMessageKey);
  }
  protected roomName(kind: TreasureKind) {
    return this.t(`room_${kind}` as MineMessageKey);
  }
  protected payText(place: Place) {
    const n = this.round().owe[place];
    return this.t(this.pileKey(place, n === 1 ? 'payOne' : 'pay'), { n });
  }
  /** The cart in words, for screen readers: the scene shows the same piles. */
  protected cartText() {
    const [gems, bars, blocks] = this.round().cart;
    const key = this.places() === 3 ? 'cartLine3' : 'cartLine2';
    return this.t(key, { gems, bars, blocks });
  }
  protected otherText() {
    const [gems, bars, blocks] = this.round().other;
    return this.t(this.places() === 3 ? 'otherLine3' : 'otherLine2', { gems, bars, blocks });
  }
  protected stepText() {
    const phase = this.round().phase;
    if (phase === 'answer') return this.t('stepAnswer');
    switch (this.kind()) {
      case 'build':
        return this.t('stepBuild');
      case 'step':
        return this.t('stepStep');
      case 'add':
        return this.t(this.pourPlace() === null ? 'stepCount' : 'stepPour');
      case 'sub':
        return this.t('stepPay');
      default:
        return this.t('stepRound');
    }
  }
  protected mainLabel() {
    const pour = this.pourPlace();
    if (this.kind() === 'add')
      return pour === null ? this.t('countCart') : this.t(this.pileKey(pour, 'pour'));
    const pay = this.payPlace();
    if (this.kind() === 'sub' && pay !== null) return this.payText(pay);
    return this.t('send');
  }
  protected newTreasureNames() {
    return this.freshTreasures()
      .map((kind) => this.roomName(kind))
      .join(', ');
  }
  protected answerText() {
    return String(target(this.order()));
  }

  protected selectPace(pace: MinePace) {
    this.pace.set(pace);
    if (!this.started()) return;
    if (pace === 'off') {
      this.stopOil();
      this.oil.set(1);
      this.round.update((r) => ({ ...r, lantern: 'none' }));
    }
  }

  protected play() {
    this.stopTimers();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.freshTreasures.set([]);
    this.started.set(true);
    this.music.play('mine', 1);
    this.sounds.play('start');
    this.beginOrder();
  }

  private beginOrder() {
    this.mood();
    this.announceOrder();
    this.startOil();
    this.armIdle();
    this.focusWork();
  }

  /** Reads the order out: what to make, and for whom. */
  protected announceOrder() {
    const order = this.order();
    const values = {
      n: order.a,
      b: order.b,
      treasure: this.treasureName(order.treasure),
      sum: orderText(order),
    };
    const keys: Record<RoundOrder['kind'], MineMessageKey> = {
      build: 'orderBuild',
      step: 'orderStep',
      add: 'orderAdd',
      sub: 'orderSub',
      round: order.b === 10 ? 'orderRoundTen' : 'orderRoundHundred',
    };
    this.status.set({
      key: keys[order.kind],
      values,
      extras: order.comeback ? ['comebackLine'] : order.royal ? ['royalLine'] : [],
    });
  }

  // Building: the bins

  protected addTo(place: Place) {
    const round = this.round();
    if (!this.working() || round.cart[place] >= 9) return;
    this.touch();
    this.round.set({
      ...round,
      cart: this.withPile(round.cart, place, round.cart[place] + 1),
      help: NO_HELP,
      taps: round.taps + 1,
      lastPlace: place,
    });
    this.sounds.play('clink', place);
  }

  protected takeFrom(place: Place) {
    const round = this.round();
    if (!this.working() || round.cart[place] <= 0) return;
    this.touch();
    this.round.set({
      ...round,
      cart: this.withPile(round.cart, place, round.cart[place] - 1),
      help: NO_HELP,
      taps: round.taps + 1,
      lastPlace: place,
    });
    this.sounds.play('tick');
  }

  /** The main button: send a built cart, pour the next pile, count the cart, or pay. */
  protected mainAction() {
    if (!this.working()) return;
    switch (this.kind()) {
      case 'add':
        return this.pour();
      case 'sub':
        return this.pay();
      case 'round':
        return;
      default:
        return this.sendBuilt();
    }
  }

  private sendBuilt() {
    const round = this.round();
    const wrong = wrongPile(round.cart, target(this.order()));
    if (wrong === null) return this.send();
    this.slip({ kind: 'wobble', place: wrong }, this.pileKey(wrong, 'look'), true);
  }

  // Adding: pour, fuse, count

  private pour() {
    const round = this.round();
    const place = nextPour(round.other);
    const before = place ?? 3;
    const waiting = unfused(round.cart, before);
    if (waiting !== null) {
      this.slip({ kind: 'shimmer', place: waiting }, this.pileKey(waiting, 'forgotFuse'));
      return;
    }
    if (place === null) {
      this.toAnswer();
      return;
    }
    this.touch();
    this.round.set({
      ...round,
      cart: this.withPile(round.cart, place, round.cart[place] + round.other[place]),
      other: this.withPile(round.other, place, 0),
      help: NO_HELP,
      pours: round.pours + 1,
      lastPlace: place,
    });
    this.status.set({ key: this.pileKey(place, 'poured') });
    this.sounds.play('pour');
  }

  protected fusePile(place: Place) {
    const round = this.round();
    if (!this.working()) return;
    if (!canFuse(round.cart, place)) {
      this.slip({ kind: 'none', place }, this.pileKey(place, 'notTen'));
      return;
    }
    this.touch();
    this.round.set({
      ...round,
      cart: fuse(round.cart, place),
      fusedAt: this.withPile(round.fusedAt, place, round.fusedAt[place] + 1),
      help: NO_HELP,
      fuses: round.fuses + 1,
      regroups: round.regroups + 1,
      lastPlace: place,
    });
    this.status.set({ key: this.pileKey(place, 'fused') });
    this.sounds.play('fuse');
  }

  // Taking away: pay and crack

  private pay() {
    const round = this.round();
    const place = nextPay(round.owe);
    if (place === null) return this.toAnswer();
    if (round.cart[place] < round.owe[place]) {
      const up = Math.min(2, place + 1) as Place;
      this.slip({ kind: 'shimmer', place: up }, this.pileKey(place, 'short'));
      return;
    }
    this.touch();
    const next: Round = {
      ...round,
      cart: this.withPile(round.cart, place, round.cart[place] - round.owe[place]),
      owe: this.withPile(round.owe, place, 0),
      help: NO_HELP,
      pays: round.pays + 1,
      lastPlace: place,
    };
    this.round.set(next);
    this.sounds.play('pay');
    if (nextPay(next.owe) === null) this.toAnswer();
    else this.status.set({ key: 'paid' });
  }

  protected crackPile(place: Place) {
    const round = this.round();
    if (!this.working()) return;
    const paying = nextPay(round.owe);
    if (paying === null) return;
    const check = checkCrack(round.cart, round.owe, paying, place);
    if (check !== 'ok') {
      const keys = {
        empty: this.pileKey(place, 'crackEmpty'),
        enough: 'crackEnough',
        nearer: 'crackNearer',
        below: 'crackBelow',
      } as const;
      const help: MineHelp =
        check === 'empty' && place < 2
          ? { kind: 'shimmer', place: (place + 1) as Place }
          : check === 'nearer'
            ? { kind: 'shimmer', place: (paying + 1) as Place }
            : NO_HELP;
      this.slip(help, keys[check]);
      return;
    }
    this.touch();
    this.round.set({
      ...round,
      cart: crack(round.cart, place),
      crackedAt: this.withPile(round.crackedAt, place, round.crackedAt[place] + 1),
      help: NO_HELP,
      cracks: round.cracks + 1,
      regroups: round.regroups + 1,
      lastPlace: place,
    });
    this.status.set({ key: this.pileKey(place, 'cracked') });
    this.sounds.play('crack');
  }

  // Answering

  private toAnswer() {
    this.round.update((round) => ({
      ...round,
      phase: 'answer',
      help: NO_HELP,
      typed: '',
      choices: answerChoices(this.order(), this.random),
    }));
    this.status.set({ key: 'askCount' });
    this.sounds.play('bell');
    this.armIdle();
    this.focusAnswer();
  }

  protected typeDigit(digit: number) {
    if (!this.answering()) return;
    this.round.update((round) =>
      round.typed.length >= 3
        ? round
        : { ...round, typed: (round.typed + digit).replace(/^0+(?=\d)/, '') },
    );
    this.sounds.play('key');
  }
  protected eraseDigit() {
    if (!this.answering()) return;
    this.round.update((round) => ({ ...round, typed: round.typed.slice(0, -1) }));
  }
  protected submitTyped() {
    const typed = this.round().typed;
    if (typed) this.answer(Number(typed));
  }

  protected answer(value: number) {
    if (!this.answering()) return;
    if (value === target(this.order())) {
      this.send();
      return;
    }
    const slip = classifyAnswer(this.order(), value);
    this.round.update((round) => ({ ...round, typed: '' }));
    this.slip(
      NO_HELP,
      slip === 'noFuse' ? 'noFuse' : slip === 'noCrack' ? 'noCrack' : 'countAgain',
    );
  }

  protected pickShelf(shelf: number) {
    if (!this.working() || this.kind() !== 'round') return;
    if (shelf === target(this.order())) {
      this.round.update((round) => ({ ...round, shelf }));
      this.send();
      return;
    }
    this.slip(
      { kind: 'shimmer', place: this.order().b === 10 ? 0 : 1 },
      this.order().b === 10 ? 'roundTen' : 'roundHundred',
      true,
    );
  }

  /** A slip: help on screen, a hint about the rule, the streak and the lode end. */
  private slip(help: MineHelp, key: MineMessageKey, bump = false) {
    this.touch();
    this.round.update((round) => ({
      ...round,
      slips: round.slips + 1,
      streak: 0,
      lode: false,
      help,
      bumps: round.bumps + (bump ? 1 : 0),
      slipCount: round.slipCount + 1,
      lastPlace: help.place,
    }));
    this.status.set({ key: bump ? 'bumped' : key, extras: bump ? [key] : [] });
    this.sounds.play(bump ? 'bump' : 'slip');
    this.mood();
  }

  /** The order is right: the cart rolls off and the treasure is made. */
  private send() {
    const round = this.round();
    const order = this.order();
    this.stopOil();
    this.stopIdle();
    clearTimeout(this.relightTimer);
    this.guided.set(this.guidedOrders.add() < GUIDED_ORDERS);
    const firstTry = round.slips === 0;
    const lantern = round.lantern === 'lit';
    const gain = orderPoints({ firstTry, lantern, lode: round.lode, royal: order.royal });
    const streak = firstTry ? round.streak + 1 : 0;
    const lodeStarts = !round.lode && streak >= LODE_STREAK;
    const badges = (
      [
        [firstTry, 'badgeFirst'],
        [lantern, 'badgeLantern'],
        [round.lode, 'badgeLode'],
        [order.comeback, 'badgeComeback'],
      ] as const
    )
      .filter(([earned]) => earned)
      .map(([, key]) => key);
    const comes = !firstTry && !order.comeback && !order.royal && round.comebacks < COMEBACKS;
    this.round.set({
      ...round,
      orders: comes
        ? comeBack(
            round.orders,
            order,
            comebackOrder(this.level(), round.orders, round.index, this.random),
          )
        : round.orders,
      comebacks: round.comebacks + (comes ? 1 : 0),
      phase: 'sent',
      help: NO_HELP,
      typed: '',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      lode: round.lode || lodeStarts,
      firstTries: round.firstTries + (firstTry && !order.comeback ? 1 : 0),
      log: [
        ...round.log,
        {
          treasure: order.treasure,
          text: orderText(order),
          firstTry,
          royal: order.royal,
          comeback: order.comeback,
        },
      ],
      score: round.score + gain,
      gain,
      badges,
      sends: round.sends + 1,
    });
    this.hatchery.warm();
    const extras: MineMessageKey[] = [];
    if (firstTry) extras.push('firstTryBonus');
    if (lantern) extras.push('lanternBonus');
    if (lodeStarts) extras.push('lodeStart');
    if (comes) extras.push('comesBack');
    const kind = order.kind;
    this.status.set({
      key: kind === 'build' ? 'rightBuild' : kind === 'round' ? 'rightRound' : 'rightSum',
      values: {
        n: order.a,
        sum: orderText(order),
        answer: target(order),
        treasure: this.treasureName(order.treasure),
      },
      extras,
    });
    this.sounds.play('chime', streak);
    this.sounds.play('roll');
    if (lodeStarts) this.sounds.play('lode');
    this.mood();
    this.timer = setTimeout(() => this.advance(), SEND_DELAY);
  }

  /** Moves on to the next order now instead of waiting. */
  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'sent') return;
    if (round.index + 1 < round.orders.length) {
      this.round.set(this.orderState(round, round.index + 1));
      this.beginOrder();
      return;
    }
    this.finish(round);
  }

  private finish(round: Round) {
    this.round.set({ ...round, phase: 'complete' });
    this.levelCompletion.record();
    const made = round.log.map((entry) => entry.treasure);
    const result = this.scores.record(this.levelId(), round.score, made);
    this.newBest.set(result.best);
    this.freshTreasures.set(result.fresh);
    const fanfare = this.music.win(this.stars()) / 1000;
    if (result.fresh.length) this.sounds.play('treasure', 0, fanfare + 0.2);
    if (result.best) this.sounds.play('best', 0, fanfare + (result.fresh.length ? 1.4 : 0.2));
    this.status.set(null);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // The lantern: its oil burns down over the order; when it goes out Moss lights a new one.
  private startOil() {
    this.stopOil();
    this.oil.set(1);
    const seconds = oilSeconds(this.pace(), this.kind());
    if (!seconds) {
      this.round.update((round) => ({ ...round, lantern: 'none' }));
      return;
    }
    this.round.update((round) => ({ ...round, lantern: 'lit' }));
    this.oilTotal = seconds * 1000;
    this.oilLeft = this.oilTotal;
    this.armOil();
  }

  private armOil() {
    clearInterval(this.tick);
    this.oilDue = Date.now() + this.oilLeft;
    const step = () => {
      const left = Math.max(0, this.oilDue - Date.now());
      this.oil.set(left / this.oilTotal);
      this.music.hurry(left > 0 && left <= HURRY_MS);
      if (left > 0) return;
      this.stopOil();
      this.round.update((round) => ({ ...round, outs: round.outs + 1 }));
      this.status.set({ key: 'lanternOut' });
      this.sounds.play('out');
      clearTimeout(this.relightTimer);
      this.relightTimer = setTimeout(() => {
        const phase = this.round().phase;
        if (phase === 'work' || phase === 'answer') this.sounds.play('light');
        this.round.update((round) =>
          round.phase === 'work' || round.phase === 'answer'
            ? { ...round, lantern: 'relit' }
            : round,
        );
        this.oil.set(1);
      }, RELIGHT_DELAY);
    };
    step();
    this.tick = setInterval(step, 250);
  }

  private stopOil() {
    clearInterval(this.tick);
    this.tick = undefined;
    this.music.hurry(false);
  }

  /** The band plays everything for the mother lode and the last order. */
  private mood() {
    const round = this.round();
    if (round.phase === 'complete') return;
    this.music.intensity(round.lode || round.index === round.orders.length - 1 ? 2 : 1);
  }

  private stopTimers() {
    this.stopIdle();
    clearTimeout(this.timer);
    clearTimeout(this.relightTimer);
    this.stopOil();
  }

  protected visibilityChanged() {
    const round = this.round();
    if (round.lantern !== 'lit' || round.phase === 'sent' || round.phase === 'complete') return;
    if (this.document.hidden && this.tick) {
      this.oilLeft = Math.max(0, this.oilDue - Date.now());
      this.stopOil();
    } else if (!this.document.hidden && !this.tick && this.started() && !this.coaching()) {
      this.armOil();
    }
  }

  /** Digits type the answer; Enter sends it. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.answering() ||
      this.coaching() ||
      this.level().answer !== 'pad'
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('textarea, select, input')) return;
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

  /** Opens the "how to play" film; the lantern waits until it closes. */
  protected openHelp() {
    if (this.coaching()) return;
    this.stopIdle();
    if (this.tick) {
      this.oilLeft = Math.max(0, this.oilDue - Date.now());
      this.stopOil();
    }
    this.music.pause();
    this.coaching.set(true);
  }

  protected closeHelp() {
    this.coaching.set(false);
    this.music.resume();
    const round = this.round();
    if (round.lantern === 'lit' && (round.phase === 'work' || round.phase === 'answer'))
      this.armOil();
    if (round.phase === 'work' || round.phase === 'answer') this.armIdle();
    if (round.phase === 'work') this.focusWork();
    else if (round.phase === 'answer') this.focusAnswer();
  }

  /** Any tap: the idle glow waits again. */
  private touch() {
    if (this.idle()) this.idle.set(false);
    this.armIdle();
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  private stopIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }

  /** The status only repeats what the scroll and the step line show: the order or "count". */
  protected statusRepeats() {
    const key = this.status()?.key;
    return !!key && (key.startsWith('order') || key === 'askCount');
  }

  protected statusText() {
    const status = this.status();
    if (!status) return '';
    return [status.key, ...(status.extras ?? [])]
      .map((key) => this.t(key, status.values))
      .join(' ');
  }

  private focusWork() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.work-zone .main, .work-zone button:not([disabled])')
        ?.focus({ preventScroll: true }),
    );
  }

  private focusAnswer() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.choice, .answer-zone .key')
        ?.focus({ preventScroll: true }),
    );
  }

  private withPile(piles: Piles, place: Place, count: number): Piles {
    const next = [...piles] as [number, number, number];
    next[place] = count;
    return next;
  }

  /** The per-order part of the state reset for order `index`; the round's tallies carry on. */
  private orderState(round: Round, index: number): Round {
    const order = round.orders[index];
    return {
      ...round,
      index,
      phase: 'work',
      cart: startPiles(order),
      other: order.kind === 'add' ? pilesOf(order.b) : EMPTY,
      owe: order.kind === 'sub' ? pilesOf(order.b) : EMPTY,
      fusedAt: EMPTY,
      crackedAt: EMPTY,
      slips: 0,
      typed: '',
      choices: [],
      help: NO_HELP,
      shelf: null,
      lantern: 'none',
      gain: 0,
      badges: [],
    };
  }

  private fresh(): Round {
    const orders = createRound(this.level(), this.random);
    const base: Round = {
      orders,
      index: 0,
      phase: 'work',
      cart: EMPTY,
      other: EMPTY,
      owe: EMPTY,
      fusedAt: EMPTY,
      crackedAt: EMPTY,
      slips: 0,
      typed: '',
      choices: [],
      help: NO_HELP,
      shelf: null,
      lantern: 'none',
      streak: 0,
      bestStreak: 0,
      lode: false,
      firstTries: 0,
      comebacks: 0,
      regroups: 0,
      log: [],
      score: 0,
      gain: 0,
      badges: [],
      taps: 0,
      fuses: 0,
      cracks: 0,
      pours: 0,
      pays: 0,
      sends: 0,
      bumps: 0,
      slipCount: 0,
      outs: 0,
      lastPlace: 0,
    };
    return this.orderState(base, 0);
  }

  protected readonly royalIndex = ROYAL;
}
