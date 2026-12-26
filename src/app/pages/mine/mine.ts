import { NgTemplateOutlet } from '@angular/common';
import { type Random } from '../../core/random';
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
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { MineColumn } from './mine-column';
import { filmFor, MineDemo } from './mine-demo';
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
  cracksFor,
  createRound,
  doneText,
  EMPTY,
  farShelf,
  fuse,
  fusesFor,
  inLine,
  isMastered,
  LODE_STREAK,
  MINE_PACES,
  mineLevel,
  mineLevels,
  MinePace,
  minePosition,
  nextPay,
  nextPour,
  oilSeconds,
  orderPoints,
  ORDERS,
  orderText,
  parseMinePace,
  pieces,
  Piles,
  pilesOf,
  Place,
  PLACES,
  riddleClue,
  riddleSlip,
  RoundOrder,
  roundStars,
  ROYAL,
  shelvesFor,
  startPiles,
  sumOf,
  target,
  TOTAL_LEVELS,
  typicalOil,
  unfused,
  writtenColumns,
  wrongColumn,
  wrongPile,
} from './mine-math';
import { TREASURES, TreasureKind } from './mine-levels';
import { mineText, MineMessageKey } from './mine-messages';
import {
  checkCarry,
  checkDigit,
  checkPaperCrack,
  paperColumn,
  paperDone,
  paperWidth,
  type PaperWork,
} from './mine-paper';
import { MinePiece } from './mine-piece';
import { MineScene } from './mine-scene';
import { MineScores } from './mine-scores';
import { MineSheet, type SheetWords } from './mine-sheet';
import { MineSounds } from './mine-sounds';
import { MineTreasure } from './mine-treasure';
import { saved } from '../../core/saved';
import { MINE_MUSIC } from './mine-music';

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
  /** On paper: the digits under the line, ones first. */
  readonly written: readonly number[];
  /** Numbers in a line: those tapped so far, in order. */
  readonly lined: readonly number[];
  /** 'out' once the oil is burnt: the crystals light the cave until the order is right. */
  readonly lantern: 'none' | 'lit' | 'out';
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
/** How long a child may wait before the next thing to tap glows again. */
const IDLE_MS = 6000;
/** On paper: how long the cloth stays up for a look at the gems. */
const PEEK_MS = 4500;
/** The lantern's last seconds: the mine tune hurries. */
const HURRY_MS = 5000;
const PILE_KEYS = ['Gems', 'Bars', 'Blocks', 'Crystals'] as const;

@Component({
  selector: 'app-mine',
  imports: [
    NgTemplateOutlet,
    OutsideBook,
    CollectionRow,
    MinePiece,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    NumberPad,
    RewardBurst,
    TimeTrack,
    CoachDialog,
    GameHeader,
    ThreeStage,
    MineScene,
    MineDemo,
    MineTreasure,
    MineColumn,
    MineSheet,
  ],
  providers: [GameMusic, MineSounds],
  templateUrl: './mine.html',
  styleUrls: ['./mine.css', './mine-play.css', './mine-wide.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Mine {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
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
  // The lantern: its oil burns down over the order; out, it stays dark until the order is right.
  private readonly lamp = countdown(() => {
    this.round.update((round) => ({ ...round, outs: round.outs + 1, lantern: 'out' }));
    this.status.set({ key: 'lanternOut' });
    this.sounds.play('out');
  });
  protected readonly secondsLeft = this.lamp.secondsLeft;
  /** The lantern's oil left on this order, 1 to 0; full with no lantern burning down. */
  protected readonly oil = computed(() => (this.lamp.total() ? this.lamp.share() : 1));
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
    (PLACES.slice(0, this.places()) as Place[]).reverse(),
  );
  /**
   * The pads under the cave for adding and taking away. A four-pile cart leaves out the one pad
   * without a button (the giant crystal never fuses, gems never crack), so three pads stay
   * wide enough to read on a phone.
   */
  protected readonly padOrder = computed<readonly Place[]>(() => {
    const order = this.pileOrder();
    if (this.places() < 4) return order;
    return order.filter((place) => (this.kind() === 'add' ? place < 3 : place > 0));
  });
  protected readonly working = computed(() => this.started() && this.round().phase === 'work');
  protected readonly answering = computed(() => this.started() && this.round().phase === 'answer');
  protected readonly orderLine = computed(() =>
    this.round().phase === 'sent' ? doneText(this.order()) : orderText(this.order()),
  );
  /** A sum or a riddle with a gap: what stands before and after the "?". */
  protected readonly gapLine = computed(() => {
    const order = this.order();
    if (order.kind !== 'missing' && order.kind !== 'riddle') return null;
    const [before, after] = orderText(order).split('?');
    return { before, after };
  });
  /** A riddle: how many pieces make the number, and the third clue. */
  protected readonly clueLine = computed(() => {
    const order = this.order();
    if (order.kind !== 'riddle') return null;
    const clue = riddleClue(order);
    return [
      this.t('riddlePieces', { n: pieces(pilesOf(order.a)) }),
      ...(clue ? [this.t(`clue_${clue}`)] : []),
    ].join(' · ');
  });
  /** Which controls the order needs: a messy cart is fused and counted like a sum. */
  protected readonly workKind = computed(() =>
    this.paper() ? 'paper' : this.kind() === 'tidy' ? 'add' : this.kind(),
  );
  protected readonly shelves = computed(() => {
    const order = this.order();
    return order.kind === 'round' ? shelvesFor(order) : (order.numbers ?? null);
  });
  /** The sum is worked out on paper, the carts under a cloth. */
  protected readonly paper = computed(() => this.level().answer === 'paper');
  /** The finished sheet or line stays to be looked at while its treasure rises. */
  protected readonly showsWork = computed(() => {
    const phase = this.round().phase;
    return phase === 'work' || (phase === 'sent' && (this.paper() || this.kind() === 'line'));
  });
  /** On paper: the column the next digit goes in. */
  protected readonly paperPlace = computed(() => paperColumn(this.work(this.round())));
  /** On paper: the cloth is up for a look at the gems of this column. */
  private readonly peekAt = signal<Place | null>(null);
  protected readonly peeking = computed(() => this.peekAt() !== null);
  protected readonly sheetWords = computed<SheetWords>(() => {
    const name = (place: Place) => (place === 1 ? 'Bars' : 'Blocks');
    return {
      carry: (place) => this.t(`carry${name(place)}`),
      crack: (place) => this.t(`paperCrack${name(place)}`),
    };
  });
  protected readonly pourPlace = computed(() =>
    this.kind() === 'add' && !this.paper() ? nextPour(this.round().other) : null,
  );
  protected readonly payPlace = computed(() =>
    this.kind() === 'sub' && !this.paper() ? nextPay(this.round().owe) : null,
  );
  /** Which film the level card and the ? show: the one for the order on the table. */
  protected readonly demoKind = computed(() =>
    filmFor(this.order(), this.level().places, this.paper()),
  );
  /** The film's usual numbers are on screen right now: show the other ones. */
  protected readonly demoClash = computed(() => {
    const order = this.order();
    return MineDemo.clashes(this.demoKind(), order.a, order.b);
  });
  /** Adding and taking away: the sum as a written column that follows the fuses and cracks. */
  protected readonly written = computed(() => {
    const order = sumOf(this.order());
    if (order.kind !== 'add' && order.kind !== 'sub') return null;
    const round = this.round();
    return writtenColumns(order, round.fusedAt, round.crackedAt);
  });
  /** The answer row of the written column: empty until typed, the answer once sent. */
  protected readonly writtenAnswer = computed(() => {
    const round = this.round();
    if (round.phase === 'sent') return this.answerText();
    if (this.paper()) return [...round.written].reverse().join('');
    if (this.kind() === 'check') return String(this.order().shown);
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
    ...roundCounts(this.round().firstTries, ORDERS + 1),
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
      covered: this.paper() && round.phase === 'work',
      peek: round.phase === 'work' ? this.peekAt() : null,
      shelves: this.shelves(),
      shelf: round.shelf,
      lined: round.lined,
      phase: this.started() ? round.phase : 'work',
      treasure: order.treasure,
      royal: order.royal,
      lode: round.lode,
      time: this.timed() && this.started() ? this.oil() : null,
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
    time: null,
  }));
  protected readonly loadWorld = earlyWorld<MineFrame>(() =>
    import('./mine-world').then((m) => m.MineWorld),
  );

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
  private peekTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The lantern's last seconds of oil: the tune hurries.
    this.music.follow(this.lamp, { hurry: () => HURRY_MS / 1000 });
    effect(() => {
      if (this.started()) this.p.explore('tens');
      // The level picker: the mine tune, calm.
      else untracked(() => this.music.play(MINE_MUSIC, 0));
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
  protected paceSeconds(pace: MinePace) {
    return typicalOil(pace, this.level());
  }
  protected pileKey(place: Place, prefix: string) {
    return `${prefix}${PILE_KEYS[place]}` as MineMessageKey;
  }
  protected pileAbove(place: Place) {
    return (place + 1) as Place;
  }
  protected pileBelow(place: Place) {
    return (place - 1) as Place;
  }
  /** A short or empty pile's hint, asking about the pile above when the cart has one. */
  private upKey(place: Place, prefix: 'short' | 'crackEmpty') {
    const key = this.pileKey(place, prefix);
    return place === 2 && this.places() === 4 ? (`${key}Up` as MineMessageKey) : key;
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
    const [gems, bars, blocks, crystals] = this.round().cart;
    const key = (['cartLine2', 'cartLine3', 'cartLine4'] as const)[this.places() - 2];
    return this.t(key, { gems, bars, blocks, crystals });
  }
  protected otherText() {
    const [gems, bars, blocks] = this.round().other;
    return this.t(this.places() === 2 ? 'otherLine2' : 'otherLine3', { gems, bars, blocks });
  }
  /** "Blocks, bars, then gems", with the giant crystal first on the thousand level. */
  private countKey(key: 'askCount' | 'countAgain'): MineMessageKey {
    return this.places() === 4 ? `${key}4` : key;
  }
  protected stepText() {
    const phase = this.round().phase;
    if (this.paper()) return this.t('stepPaper');
    if (phase === 'answer') return this.t('stepAnswer');
    switch (this.kind()) {
      case 'build':
        return this.t('stepBuild');
      case 'step':
        return this.t('stepStep');
      case 'add':
        return this.t(this.pourPlace() === null ? 'stepCount' : 'stepPour');
      case 'tidy':
        return this.t('stepTidy');
      case 'missing':
        return this.t('stepMissing');
      case 'riddle':
        return this.t('stepRiddle');
      case 'check':
        return this.t('stepCheck');
      case 'sub':
        return this.t('stepPay');
      // The scroll says which end comes first.
      case 'line':
        return '';
      default:
        return this.t('stepRound');
    }
  }
  /** Numbers in a line: which end comes first. */
  protected lineText() {
    return this.t(this.order().b > 0 ? 'lineUp' : 'lineDown');
  }
  protected mainLabel() {
    const pour = this.pourPlace();
    if (this.workKind() === 'add')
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
      this.lamp.clear();
      this.round.update((r) => ({ ...r, lantern: 'none' }));
    }
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.freshTreasures.set([]);
    this.started.set(true);
    this.music.play(MINE_MUSIC, 1);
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
      line: order.b > 0 ? 'orderLineUp' : 'orderLineDown',
      tidy: 'orderTidy',
      missing: 'orderMissing',
      riddle: 'orderRiddle',
      check: 'orderCheck',
    };
    this.status.set({
      key: this.paper() ? 'orderPaper' : keys[order.kind],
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
      case 'tidy':
        return this.pour();
      case 'sub':
        return this.pay();
      case 'round':
      case 'check':
        return;
      default:
        return this.sendBuilt();
    }
  }

  private sendBuilt() {
    const round = this.round();
    const wrong = wrongPile(round.cart, target(this.order()));
    if (wrong === null) return this.send();
    // The pile only wobbles once the clue alone has not helped.
    const help: MineHelp = round.slips > 0 ? { kind: 'wobble', place: wrong } : NO_HELP;
    if (this.kind() === 'missing') return this.slip(help, 'missingSlip', true);
    if (this.kind() === 'riddle') {
      const keys = {
        fence: 'riddleFence',
        pieces: 'riddleCount',
        clue: 'riddleClueSlip',
      } as const;
      return this.slip(help, keys[riddleSlip(this.order(), round.cart) ?? 'clue'], true);
    }
    this.slip({ kind: 'wobble', place: wrong }, this.pileKey(wrong, 'look'), true);
  }

  // Adding: pour, fuse, count

  private pour() {
    const round = this.round();
    const place = nextPour(round.other);
    const before = place ?? PLACES.length;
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
      const up = Math.min(this.places() - 1, place + 1) as Place;
      this.slip({ kind: 'shimmer', place: up }, this.upKey(place, 'short'));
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
    const paying = this.paper() ? this.paperPlace() : nextPay(round.owe);
    if (paying === null) return;
    const check = this.paper()
      ? checkPaperCrack(this.work(round), place)
      : checkCrack(round.cart, round.owe, paying, place);
    if (check !== 'ok') {
      const keys = {
        empty: this.upKey(place, 'crackEmpty'),
        enough: 'crackEnough',
        nearer: 'crackNearer',
        below: 'crackBelow',
      } as const;
      const help: MineHelp =
        check === 'empty' && place < this.places() - 1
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

  // On paper

  private work(round: Round): PaperWork {
    return { ...round, kind: this.kind() === 'add' ? 'add' : 'sub' };
  }

  /** A digit under the lit column. */
  protected writeDigit(digit: number) {
    const round = this.round();
    if (!this.working() || !this.paper()) return;
    const work = this.work(round);
    if (round.written.length >= paperWidth(this.order())) return;
    const place = paperColumn(work);
    const check = checkDigit(work, digit);
    switch (check) {
      case 'ok':
        break;
      case 'short':
        return this.slip(
          { kind: 'shimmer', place: Math.min(this.places() - 1, place + 1) as Place },
          this.upKey(place, 'short'),
        );
      case 'carryFirst':
        return this.slip(NO_HELP, 'carryFirst');
      default:
        return this.slip(NO_HELP, check === 'wrong' ? 'wrongDigit' : check);
    }
    this.touch();
    const adding = work.kind === 'add';
    const next: Round = {
      ...round,
      cart: this.withPile(
        round.cart,
        place,
        round.cart[place] + (adding ? round.other[place] : -round.owe[place]),
      ),
      other: this.withPile(round.other, place, 0),
      owe: this.withPile(round.owe, place, 0),
      written: [...round.written, digit],
      help: NO_HELP,
      taps: round.taps + 1,
      lastPlace: place,
    };
    this.round.set(next);
    this.sounds.play('clink', place);
    this.closePeek();
    if (paperDone(this.work(next), this.order())) return this.send();
    this.status.set({ key: 'wroteDigit' });
  }

  /** A small 1 over column `to`: the ten of the column to its right goes up. */
  protected carryTo(to: Place) {
    const round = this.round();
    if (!this.working()) return;
    const work = this.work(round);
    const check = checkCarry(work, to);
    if (check === 'done') return;
    if (check !== 'ok') {
      this.slip(NO_HELP, check === 'later' ? 'paperLater' : 'noTen');
      return;
    }
    this.touch();
    const from = (to - 1) as Place;
    const poured = this.withPile(round.cart, from, round.cart[from] + round.other[from]);
    this.round.set({
      ...round,
      cart: fuse(poured, from),
      other: this.withPile(round.other, from, 0),
      fusedAt: this.withPile(round.fusedAt, from, 1),
      help: NO_HELP,
      fuses: round.fuses + 1,
      regroups: round.regroups + 1,
      lastPlace: from,
    });
    this.status.set({ key: 'carried' });
    this.sounds.play('fuse');
  }

  /** The cloth lifts from the column being worked on, for a moment. */
  protected peek() {
    if (!this.working()) return;
    if (this.peeking()) return this.closePeek();
    this.touch();
    this.peekAt.set(this.paperPlace());
    this.status.set({ key: 'peekOpen' });
    this.sounds.play('tick');
    this.peekTimer = setTimeout(() => this.peekAt.set(null), PEEK_MS);
  }

  private closePeek() {
    clearTimeout(this.peekTimer);
    this.peekAt.set(null);
  }

  // Numbers in a line

  /** The next number for the line; the cart shows the piles of the number tapped. */
  protected pickLine(n: number) {
    const round = this.round();
    if (!this.working() || round.lined.includes(n)) return;
    const wanted = inLine(this.order());
    const shown = { ...round, cart: pilesOf(n) };
    if (n !== wanted[round.lined.length]) {
      this.round.set(shown);
      this.slip(NO_HELP, 'lineSlip', true);
      return;
    }
    this.touch();
    const lined = [...round.lined, n];
    this.round.set({ ...shown, lined, help: NO_HELP, taps: round.taps + 1 });
    this.sounds.play('clink', Math.min(2, round.lined.length));
    if (lined.length === wanted.length) this.send();
    else this.status.set({ key: 'lineNext' });
  }

  // Finding the mistake

  /** The columns a child can point at, biggest first like the digits. */
  protected readonly checkColumns: readonly Place[] = [2, 1, 0];

  /** The column with the wrong digit, or null for a sum that is all right. */
  protected pickColumn(place: Place | null) {
    const round = this.round();
    if (!this.working() || this.kind() !== 'check') return;
    const order = this.order();
    if (place !== wrongColumn(order)) {
      this.slip(NO_HELP, place === null ? 'checkSlip' : 'columnFine');
      return;
    }
    this.touch();
    // The sum is put right, with the small numbers above it that somebody forgot.
    const sum = sumOf(order);
    const marks = (places: readonly Place[]) =>
      places.reduce<Piles>((piles, at) => this.withPile(piles, at, piles[at] + 1), EMPTY);
    this.round.set({
      ...round,
      cart: pilesOf(target(order)),
      fusedAt: sum.kind === 'add' ? marks(fusesFor(sum.a, sum.b)) : EMPTY,
      crackedAt: sum.kind === 'sub' ? marks(cracksFor(sum.a, sum.b)) : EMPTY,
      help: NO_HELP,
      taps: round.taps + 1,
      lastPlace: place ?? 0,
    });
    this.send();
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
    this.status.set({ key: this.countKey('askCount') });
    this.sounds.play('bell');
    this.armIdle();
    this.focusAnswer();
  }

  protected typeDigit(digit: number) {
    if (!this.answering()) return;
    this.round.update((round) =>
      round.typed.length >= Math.max(3, this.places())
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
      slip === 'noFuse' ? 'noFuse' : slip === 'noCrack' ? 'noCrack' : this.countKey('countAgain'),
    );
  }

  protected pickShelf(shelf: number) {
    if (!this.working() || this.kind() !== 'round') return;
    if (shelf === target(this.order())) {
      this.round.update((round) => ({ ...round, shelf }));
      this.send();
      return;
    }
    // A shelf away from the number: find the two it sits between first. A neighbour: the
    // deciding pile shimmers and the rule comes back. Neither names a shelf.
    if (farShelf(this.order(), shelf)) {
      this.slip(NO_HELP, 'roundFar', true);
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
    this.closePeek();
    this.lamp.stop();
    this.stopIdle();
    this.guided.set(this.guidedOrders.add() < GUIDED_ORDERS);
    const firstTry = round.slips === 0;
    const lantern = round.lantern === 'lit';
    const gain =
      orderPoints({ firstTry, lantern, lode: round.lode, royal: order.royal }) +
      this.chain.add(lantern);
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
          text: doneText(order),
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
    const extras: MineMessageKey[] = [];
    if (firstTry) extras.push('firstTryBonus');
    if (lantern) extras.push('lanternBonus');
    if (lodeStarts) extras.push('lodeStart');
    if (comes) extras.push('comesBack');
    const kind = order.kind;
    this.status.set({
      key:
        kind === 'build'
          ? 'rightBuild'
          : kind === 'round'
            ? 'rightRound'
            : kind === 'line'
              ? 'rightLine'
              : kind === 'missing' || kind === 'riddle'
                ? 'rightGap'
                : 'rightSum',
      values: {
        n: order.a,
        sum: doneText(order),
        answer: target(order),
        treasure: this.treasureName(order.treasure),
      },
      extras,
    });
    this.sounds.play('chime', streak);
    this.sounds.play('roll');
    if (round.lantern === 'out') this.sounds.play('light', 0, 0.25);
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

  private startOil() {
    const seconds = oilSeconds(this.pace(), this.order(), this.level());
    this.round.update((round) => ({ ...round, lantern: seconds ? 'lit' : 'none' }));
    this.lamp.start(seconds);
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
    this.closePeek();
    this.lamp.stop();
  }

  /** Digits type the answer, or go under the lit column on paper; Enter sends it. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      this.coaching() ||
      !(this.paper() ? this.working() : this.answering() && this.level().answer === 'pad')
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('textarea, select, input')) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      if (this.paper()) this.writeDigit(Number(event.key));
      else this.typeDigit(Number(event.key));
    } else if (this.paper()) {
      return;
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
    this.lamp.hold('coach');
    this.music.pause();
    this.coaching.set(true);
  }

  protected closeHelp() {
    this.coaching.set(false);
    this.music.resume();
    this.lamp.release('coach');
    const round = this.round();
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
        .querySelector<HTMLElement>(
          '.work-zone .main, .work-zone .keys button, .work-zone button:not([disabled])',
        )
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
    const next = [...piles] as [number, number, number, number];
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
      written: [],
      lined: [],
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
      written: [],
      lined: [],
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
