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
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { FarmFace, FarmRosette, FarmTruck } from './farm-art';
import { TOTAL_STAGES } from './farm-cards';
import { demoOf, FarmDemo } from './farm-demo';
import { FarmDesk, type StallCard } from './farm-desk';
import { FarmForecast, type Outlook } from './farm-forecast';
import { DUSK, type FarmFrame, FULL, NIGHT, PARTY } from './farm-frame';
import {
  act,
  BEST_POINTS,
  CLEAN_POINTS,
  dawn,
  type Deed,
  FARM_PACES,
  type FarmPace,
  forecast,
  FOX,
  load,
  type Match,
  matchStars,
  MINE,
  nextTask,
  openMatch,
  parseFarmPace,
  starsFor,
  SUN_POINTS,
  sunSeconds,
  take,
  type Task,
  think,
  TRUCK_POINTS,
  WIN_POINTS,
} from './farm-game';
import { GUIDE_KEY, GUIDED_TRUCKS, IDLE_GUIDE } from './farm-guide';
import { besideTruck, FarmLabels, givenBy, partsOf } from './farm-labels';
import { layoutFor, project, shapeOf } from './farm-layout';
import { farmText, type FarmMessageKey } from './farm-messages';
import { FARM_MUSIC } from './farm-music';
import {
  buy,
  canBuy,
  covers,
  EMPTY,
  type Farm,
  FENCE_PLACES,
  fits,
  GIVES,
  GOODS,
  grownUp,
  harvestLater,
  hasRoom,
  minus,
  type Offer,
  type Pile,
  plus,
  sleep,
  stuck,
} from './farm-rules';
import { FarmScene } from './farm-scene';
import { FarmScores } from './farm-scores';
import { FarmSounds } from './farm-sounds';
import { farmStage, farmStages } from './farm-stages';
import { herdText, pileText } from './farm-words';
import type { FarmState } from './farm-world';

/** How well a truck was filled. */
type Finish = 'Best' | 'Clean' | 'Free';

interface Round {
  /** A number of its own for every farm the scene has to put up afresh. */
  readonly number: number;
  /** The how-manieth truck, and how many there are. */
  readonly n: number;
  readonly count: number;
  readonly task: Task | null;
  readonly match: Match | null;
  /** The farm as it is now. In a match the match holds it. */
  readonly farm: Farm;
  /** What the trucks on the road still take; null: filled and gone. In a match the match has them. */
  readonly waiting: readonly (Pile | null)[];
  /** The child's day; the fox's turn; night; a truck is loaded; the end. */
  readonly phase: 'day' | 'fox' | 'night' | 'full' | 'party';
  /** Nights since the truck came. */
  readonly nights: number;
  /** All the nights of the round: the scene gets dark once for each. */
  readonly dark: number;
  /** Bought today. */
  readonly today: number;
  /** The truck was started again from the beginning. */
  readonly again: boolean;
  /** Which page of the forecast the lamp shows: 0 none, then one animal after the other. */
  readonly lamp: number;
  readonly leaves: FarmFrame['leaves'];
  readonly noes: number;
  /** What was just tried, or what has just happened. */
  readonly said: string | null;
  readonly finishes: readonly Finish[];
  /** The sun has set: its bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.farm-pace.v1';
const BANNER_TIME = 1900;
/** The band speeds up for the sun's last seconds (at most its last third). */
const HURRY_SECONDS = 6;
/** The fox looks round before every deed. */
const THINKS = 0.9;
/** The lamp shows so many mornings. */
const MORNINGS = 5;

let farms = 0;
let loads = 0;

@Component({
  selector: 'app-farm',
  imports: [
    CoachDialog,
    CollectionRow,
    FarmDemo,
    FarmDesk,
    FarmFace,
    FarmForecast,
    FarmLabels,
    FarmRosette,
    FarmScene,
    FarmTruck,
    GameHeader,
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
  providers: [GameMusic, FarmSounds],
  templateUrl: './farm.html',
  styleUrls: ['./farm.css', './farm-play.css', './farm-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class GrowingFarm {
  /** Trucks filled before sunset, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly sunBase = SUN_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(FarmSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(FarmScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => farmStage(this.params()?.get('id')) ?? farmStages[0]!);
  /** The number in the level's id, and its place in the row, which is what the child reads. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => farmStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `farm-${this.number()}`);
  protected readonly levelLinks = farmStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `farm-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseFarmPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly sun = countdown(() => this.sunset());
  protected readonly secondsLeft = this.sun.secondsLeft;
  protected readonly sunShare = this.sun.share;
  protected readonly banner = signal<FarmMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newPrize = signal(false);

  protected readonly coachOpen = signal(false);
  /** With the first trucks of a device the stall hops, and then "good night". */
  private readonly guide = guideCounter(GUIDE_KEY);
  protected readonly learning = signal(this.guide.count() < GUIDED_TRUCKS);
  /** The child has waited a while without doing anything. */
  private readonly idle = signal(false);

  private readonly match = computed(() => this.round().match);
  protected readonly farm = computed(() => this.match()?.farms[MINE] ?? this.round().farm);
  protected readonly versus = computed(() => this.stage().kind === 'match');
  /** Everything the trucks still take, together. */
  private readonly wish = computed(() =>
    this.round().waiting.reduce<Pile>((sum, order) => (order ? plus(sum, order) : sum), EMPTY),
  );
  /** With more than one truck on the road the child sends each of them off. */
  private readonly road = computed(() => this.match()?.trucks ?? this.round().waiting);
  protected readonly many = computed(() => this.road().length > 1);
  private readonly fillable = computed(() => {
    const { goods } = this.farm();
    return this.road().map((order) => this.many() && !!order && covers(goods, order));
  });
  protected readonly locked = computed(() => this.round().phase !== 'day');
  protected readonly stars = computed(() => {
    const { match, finishes } = this.round();
    if (match) return matchStars(match.won[MINE], match.won[FOX]);
    return starsFor(finishes.map((one) => one !== 'Free'));
  });
  protected readonly won = computed(() => {
    const match = this.match();
    return !!match && match.won[MINE] > match.won[FOX];
  });

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { finishes, match } = this.round();
    const stage = this.stage();
    const [right, all] =
      match && stage.kind === 'match'
        ? [match.won[MINE], stage.need]
        : [finishes.filter((one) => one !== 'Free').length, finishes.length];
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(right, all),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  // ---- The bar on top -------------------------------------------------------------------------------------

  /** The trucks of the round; those still to come are only a shape. */
  protected readonly beads = computed(() => {
    const { count, n, finishes, waiting } = this.round();
    const each = waiting.length;
    const gone = finishes.length === n ? waiting.filter((order) => !order).length : 0;
    return Array.from({ length: count * each }, (_, k) => {
      const finish = finishes[Math.floor(k / each)];
      return {
        done: !!finish || k < n * each + gone,
        clean: !!finish && finish !== 'Free',
        now: !finish && k >= n * each + gone && k < (n + 1) * each,
      };
    });
  });
  /** In a match: the trucks of each of the two, with room for as many as it takes to win. */
  protected readonly rows = computed(() => {
    const match = this.match();
    const stage = this.stage();
    if (!match || stage.kind !== 'match') return null;
    const { phase } = this.round();
    return match.won.map((won, who) => ({
      who,
      turn: phase === (who ? 'fox' : 'day'),
      slots: Array.from({ length: stage.need }, (_, n) => n < won),
    }));
  });
  /** So many trucks fit into the bar on top. */
  protected readonly places = computed(() => {
    const stage = this.stage();
    return stage.kind === 'match' ? stage.need : stage.nights.length * (stage.pair ? 2 : 1);
  });
  protected readonly beadsText = computed(() => {
    const { match } = this.round();
    const stage = this.stage();
    if (!match || stage.kind !== 'match') {
      const beads = this.beads();
      const now = beads.findIndex(({ done }) => !done);
      return this.t('truckOf', { n: now < 0 ? beads.length : now + 1, total: beads.length });
    }
    const [mine, theirs] = match.won;
    return this.t('scoreOf', { mine, theirs, need: stage.need });
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly trackState = computed(() => {
    const { late, phase, leaves } = this.round();
    if (late) return 'over';
    const all = this.versus() || !this.round().waiting.some(Boolean);
    return phase === 'full' && leaves?.who === MINE && all ? 'won' : 'running';
  });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');

  /** So many trays for each good: enough for what the truck takes, and one for what only pays. */
  private readonly trays = computed<Pile>(() => {
    const { task } = this.round();
    const { stall, herd, kind } = this.stage();
    const used = (k: number) =>
      [...herd, ...stall.flatMap(({ ware }) => (ware === 'fence' ? [] : ware))].some(
        (beast) => GIVES[grownUp(beast)][k],
      );
    const trays = GOODS.map((_, k) =>
      !used(k) ? 0 : kind === 'match' ? (k ? 1 : 2) : Math.max(1, Math.ceil(task!.order[k]! / 10)),
    );
    return trays as unknown as Pile;
  });
  /** A truck that was full in time brings the morning back. */
  private readonly evening = computed(() => {
    if (!this.timed() || !this.sun.total()) return null;
    const state = this.trackState();
    return state === 'won' ? null : state === 'over' ? 1 : 1 - this.sunShare();
  });
  protected readonly frame = computed<FarmFrame>(() => {
    const { number, phase, dark, late, leaves, noes, match, farm } = this.round();
    const mood = phase === 'fox' ? 'play' : phase === 'day' ? 'play' : phase;
    return {
      number,
      farms: match ? match.farms : [farm],
      trays: this.trays(),
      trucks: this.road(),
      leaves,
      nights: dark,
      late: late && phase !== 'party',
      gone: this.evening(),
      noes,
      mood,
      glad: phase === 'party' ? (match && !this.won() ? FOX : MINE) : (leaves?.who ?? MINE),
    };
  });
  protected readonly view = computed<FarmState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<FarmState>(() =>
    import('./farm-world').then((m) => m.FarmWorld),
  );
  private readonly shape = computed(() => shapeOf(this.frame()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  protected readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.shape(), { timed: this.timed() });
  });
  /** "The truck is full!" stands beside the only truck, so the child sees it being filled. */
  protected readonly bannerSpot = computed(() => {
    if (this.many() || this.banner() !== 'fullBanner') return null;
    const { x, y } = besideTruck(this.layout());
    return { x: Math.round(x), y: Math.round(y) };
  });
  /** Where several wait, every truck is a button. */
  protected readonly trucks = computed(() => {
    if (!this.many()) return [];
    const at = this.layout();
    return this.road().flatMap((order, n) => {
      if (!order) return [];
      const { x, z } = at.trucks[n]!;
      const spot = project(at, x, 0.42, z);
      const ready = !this.locked() && this.fillable()[n]!;
      const what = this.t('fillTruck', { n: n + 1, what: pileText(this.i.locale(), order) });
      return [{ n, ready, x: spot.x, y: spot.y, width: 1.95 * at.scale, height: Math.max(44, 1.05 * at.scale), label: ready ? `${what} ${this.t('canFill')}` : what }]; // prettier-ignore
    });
  });
  /** The whole farm in words. */
  protected readonly sceneText = computed(() => {
    const locale = this.i.locale();
    const { match, farm, waiting } = this.round();
    const say = (key: FarmMessageKey, { herd, goods }: Farm) =>
      this.t(key, { herd: herdText(locale, herd), goods: pileText(locale, goods) });
    if (match) return `${say('farmNow', match.farms[MINE])} ${say('foxNow', match.farms[FOX])}`;
    return `${say('farmNow', farm)} ${waiting.flatMap((order) => (order ? this.t('truckNow', { what: pileText(locale, order) }) : [])).join(' ')}`; // prettier-ignore
  });

  // ---- The desk --------------------------------------------------------------------------------------------

  private readonly offers = computed<readonly (Offer | null)[]>(
    () => this.match()?.stall ?? this.stage().stall,
  );
  protected readonly cards = computed<readonly StallCard[]>(() => {
    const locale = this.i.locale();
    const farm = this.farm();
    return this.offers().map((offer, slot) => {
      if (!offer)
        return { slot, ware: null, price: [], swaps: null, gives: null, grows: null, room: 0, can: false, label: this.t('sold') }; // prettier-ignore
      const { ware, price, swaps } = offer;
      const can = canBuy(farm, offer);
      const label = this.t(swaps ? 'swapgoose' : `buy${ware}`, {
        price: pileText(locale, price),
        gives: ware === 'fence' ? FENCE_PLACES : pileText(locale, GIVES[grownUp(ware)]),
      });
      return {
        slot,
        ware,
        price: partsOf(price),
        swaps: swaps ?? null,
        gives: ware === 'fence' ? null : givenBy(ware),
        grows: ware === 'chick' ? { nights: [1, 2], into: grownUp(ware) } : null,
        room: ware === 'fence' ? FENCE_PLACES : 0,
        can,
        label: can ? label : `${label} ${this.t('notYet')}`,
      };
    });
  });
  /** This farm can never fill the truck any more. */
  private readonly lost = computed(() => {
    const { task, farm } = this.round();
    return !!task && stuck(farm, this.stage().stall, this.wish());
  });

  // ---- The lamp --------------------------------------------------------------------------------------------

  /** The pages of the forecast: one for every animal the child could pay for. A fence gives nothing. */
  private readonly pages = computed(() => {
    const farm = this.farm();
    const seen = new Set<string>();
    return this.offers().flatMap((offer) => {
      if (!offer || offer.ware === 'fence' || seen.has(offer.ware) || !canBuy(farm, offer)) return []; // prettier-ignore
      seen.add(offer.ware);
      return [offer];
    });
  });
  /** There is something at the stall that can be bought today. */
  private readonly payable = computed(() =>
    this.offers().some((offer) => offer && canBuy(this.farm(), offer)),
  );
  protected readonly outlook = computed<Outlook | null>(() => {
    const { lamp, phase, waiting } = this.round();
    if (!lamp || phase !== 'day') return null;
    const farm = this.farm();
    const offer = this.pages()[lamp - 1];
    const order = this.wish();
    const beast = offer && offer.ware !== 'fence' ? offer.ware : null;
    // The good that this animal gives; otherwise one that the farm brings, best what the truck lacks.
    const brings = harvestLater(farm.herd);
    const lacks = order.map((need, k) => (brings[k] ? need - farm.goods[k]! : -Infinity));
    const k = beast
      ? GOODS.indexOf(givenBy(beast).good)
      : Math.max(0, lacks.indexOf(Math.max(...lacks)));
    const counts = (one: Farm) => forecast(one, MORNINGS).map((goods) => goods[k]!);
    const row = (one: Farm, more: typeof beast) => ({
      beast: more,
      label: more ? this.t(`${more}1`) : this.t('asNow'),
      counts: counts(one),
    });
    return {
      good: GOODS[k]!,
      // What two trucks take together is for the child to find out.
      need: waiting.filter(Boolean).length > 1 ? 0 : order[k]!,
      rows: [row(farm, null), ...(offer ? [row(buy(farm, offer), beast)] : [])],
    };
  });

  protected readonly reward = computed(() => {
    const { phase, complete, match } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    if (match) {
      const [mine, theirs] = match.won;
      return {
        big: this.won(),
        cheer: this.t(this.won() ? 'rewardWon' : 'rewardLost'),
        points: this.t('rewardMatch', { mine, theirs }),
      };
    }
    return {
      big: stars === 3,
      cheer: this.t(`rewardStars${stars}` as FarmMessageKey),
      points: this.t('rewardTrucks', { n: this.beads().length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything at the
   * party. Null once the round is done: the fanfare's turn.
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
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;
  /** The fox wanted to go on while the film was open. */
  private foxAfterCoach: (() => void) | null = null;

  constructor() {
    this.music.follow(this.sun, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(FARM_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the farm follow the scene's size, like the camera does.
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

  protected t(key: FarmMessageKey, values: Record<string, string | number> = {}) {
    return farmText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `farm${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as FarmMessageKey;
  }
  protected prizeName(kind: number) {
    return this.t(`prize${kind}` as FarmMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const stage = this.stage();
    const versus = stage.kind === 'match';
    const usual = versus
      ? 1
      : stage.nights.reduce((sum, [from, to]) => sum + (from + to) / 2, 0) / stage.nights.length;
    return FARM_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t(versus ? 'paceDay' : 'paceSeconds', { n: Math.round(sunSeconds(id, usual) / 5) * 5 }), // prettier-ignore
    }));
  });
  protected selectPace(pace: FarmPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.sun.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.sun.release('moves');
    this.endAfterCoach = false;
    this.foxAfterCoach = null;
    this.sun.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newPrize.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(FARM_MUSIC, 1);
    this.sounds.play('start');
    this.begin();
  }

  // ---- A day on the farm --------------------------------------------------------------------------------

  protected buyAt(slot: number) {
    const offer = this.offers()[slot];
    if (this.locked() || !offer) return;
    const { match, farm, today } = this.round();
    if (!canBuy(this.farm(), offer)) {
      const locale = this.i.locale();
      const full = offer.ware === 'fence' ? 'bigEnough' : offer.swaps ? 'noSwap' : 'noRoom';
      return this.refuse(
        fits(this.farm(), offer)
          ? this.t('tooDear', { price: pileText(locale, offer.price) })
          : this.t(full),
      );
    }
    this.sounds.play(offer.ware, today);
    this.patch({
      ...(match ? { match: take(match, MINE, slot) } : { farm: buy(farm, offer) }),
      today: today + 1,
      lamp: 0,
      said: this.t(offer.ware === 'fence' ? 'fenced' : offer.ware === 'chick' ? 'boughtChick' : 'bought'), // prettier-ignore
    });
    this.armIdle();
  }
  private refuse(said: string) {
    this.sounds.play('no');
    this.patch({ noes: this.round().noes + 1, said });
    this.armIdle();
  }
  /** A tap on one of several trucks. */
  protected loadAt(truck: number) {
    const { match } = this.round();
    const order = this.road()[truck];
    if (this.locked() || !order) return;
    if (!this.fillable()[truck])
      return this.refuse(this.t('truckDear', { what: pileText(this.i.locale(), order) }));
    if (match) this.filled(load(match, MINE, truck), truck, MINE);
    else this.sendOff(truck);
  }

  /** The child has done enough for today. */
  protected goodNight() {
    if (this.locked()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sun.hold('moves');
    if (!this.versus()) return this.night();
    // Then the fox does what it wants, one thing after the other, and night comes for both.
    this.sun.clear();
    const stage = this.stage();
    const { match } = this.round();
    if (stage.kind !== 'match' || !match) return;
    this.patch({ phase: 'fox', lamp: 0, said: null });
    this.foxDoes(think(match, FOX, stage.mind));
  }
  private foxDoes(deeds: readonly Deed[]) {
    const [deed, ...rest] = deeds;
    this.later(THINKS, () => {
      const go = () => {
        const { match } = this.round();
        if (!match) return;
        if (!deed) return this.night();
        const next = act(match, FOX, deed);
        if (deed.what === 'load') return this.filled(next, deed.truck, FOX, rest);
        this.sounds.play(match.stall[deed.slot]?.ware ?? 'hen', 1);
        this.patch({ match: next });
        this.foxDoes(rest);
      };
      if (this.coachOpen()) this.foxAfterCoach = go;
      else go();
    });
  }
  private night() {
    this.sounds.play('night');
    this.patch({
      phase: 'night',
      dark: this.round().dark + 1,
      nights: this.round().nights + 1,
      lamp: 0,
      said: null,
    });
    // In the middle of the night the animals give what they can.
    this.later(DUSK, () => {
      const { match, farm } = this.round();
      const stage = this.stage();
      this.sounds.play('gives', this.round().nights);
      if (match && stage.kind === 'match') this.patch({ match: dawn(stage, match) });
      else this.patch({ farm: sleep(farm) });
      this.later(NIGHT - DUSK, () => this.morning());
    });
  }
  private morning() {
    const { task, farm, match } = this.round();
    this.sounds.play('morning');
    if (task && !this.many() && covers(farm.goods, task.order)) return this.sendOff(0);
    this.patch({ phase: 'day', today: 0, late: match ? false : this.round().late });
    this.sun.release('moves');
    if (match) this.startSun(1);
    this.armIdle();
  }

  // ---- A truck is full ------------------------------------------------------------------------------------

  /** Everything the truck takes is there: it is loaded and drives off. */
  private sendOff(truck: number) {
    const round = this.round();
    const { task, nights, again, farm } = round;
    if (!task) return;
    const change = {
      farm: { ...farm, goods: minus(farm.goods, round.waiting[truck]!) },
      waiting: round.waiting.map((order, n) => (n === truck ? null : order)),
      leaves: { n: ++loads, truck, who: MINE },
    } as const;
    if (change.waiting.some(Boolean)) {
      // The other one still waits: the day goes on.
      this.sun.hold('moves');
      this.sounds.play('truck');
      this.patch({ ...change, phase: 'full', lamp: 0, said: null, score: round.score + TRUCK_POINTS }); // prettier-ignore
      this.showBanner('fullBanner');
      return this.later(FULL, () => {
        this.patch({ phase: 'day' });
        this.sun.release('moves');
        this.armIdle();
      });
    }
    const finish: Finish =
      nights > task.goal ? 'Free' : nights <= task.best && !again ? 'Best' : 'Clean';
    const points = (finish === 'Free' ? 0 : CLEAN_POINTS) + (finish === 'Best' ? BEST_POINTS : 0);
    if (finish !== 'Free') this.sounds.play('clean', 0, 0.9);
    this.reap(points, {
      ...change,
      finishes: [...round.finishes, finish],
    });
    this.showBanner('fullBanner');
    this.later(FULL, () => this.nextTruck());
  }
  /** Points for a truck of the child's, and the bonus as long as the sun is up. */
  private reap(points: number, change: Partial<Round>) {
    const { late, quick, score, finishes } = this.round();
    const inTime = this.timed() && this.sun.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    if (!this.versus()) this.sun.stop();
    this.sounds.play('truck', finishes.length);
    this.patch({
      ...change,
      phase: 'full',
      lamp: 0,
      said: null,
      quick: quick + (inTime ? 1 : 0),
      score: score + TRUCK_POINTS + points + (inTime ? SUN_POINTS : 0) + extra,
    });
    if (this.guide.add() >= GUIDED_TRUCKS) this.learning.set(false);
  }
  private nextTruck() {
    const { n, count, farm, number } = this.round();
    const stage = this.stage();
    if (n + 1 >= count || stage.kind !== 'order') return this.party();
    const task = nextTask(stage, n + 1, farm);
    this.patch({
      number: stage.grows ? number : ++farms,
      n: n + 1,
      task,
      waiting: task.trucks,
      farm: task.farm,
      phase: 'day',
      nights: 0,
      today: 0,
      again: false,
      late: false,
    });
    this.sounds.play('next');
    this.begin();
  }
  private filled(next: Match, truck: number, who: 0 | 1, deeds: readonly Deed[] = []) {
    const change = { match: next, leaves: { n: ++loads, truck, who } } as const;
    this.sun.hold('moves');
    if (who === MINE) {
      this.reap(0, change);
      this.showBanner('fullBanner');
    } else {
      this.sounds.play('fox');
      this.showBanner('foxBanner');
      this.patch({ ...change, phase: 'full' });
    }
    this.later(FULL, () => {
      const stage = this.stage();
      if (stage.kind === 'match' && next.won[who] >= stage.need) {
        if (who === MINE) this.patch({ score: this.round().score + WIN_POINTS });
        return this.party();
      }
      if (who === FOX) {
        this.patch({ phase: 'fox' });
        return this.foxDoes(deeds);
      }
      this.patch({ phase: 'day' });
      this.sun.release('moves');
      this.armIdle();
    });
  }

  // ---- The lamp, back to the start, and the sun ------------------------------------------------------

  /** The farm as it was when the truck came. */
  protected restart() {
    const { task, nights, today } = this.round();
    if (this.locked() || !task || (!nights && !today)) return;
    this.sounds.play('back');
    this.patch({ farm: task.farm, waiting: task.trucks, number: ++farms, nights: 0, today: 0, lamp: 0, said: null, again: true }); // prettier-ignore
    this.armIdle();
  }
  /** Turns the pages of the forecast, and puts it away after the last one. */
  protected shine() {
    if (this.locked()) return;
    const { lamp } = this.round();
    this.sounds.play('lamp');
    this.patch({ lamp: lamp >= Math.max(1, this.pages().length) ? 0 : lamp + 1, said: null });
    this.armIdle();
  }
  private sunset() {
    this.sounds.play('sunset');
    if (!this.versus()) this.chain.add(false);
    this.showBanner('sunBanner');
    this.patch({ late: true });
    // Against the fox the day is over then.
    if (this.versus() && this.round().phase === 'day') this.goodNight();
  }

  /** All the animals dance; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', late: false });
    this.sun.clear();
    this.sounds.play(this.versus() && !this.won() ? 'lost' : 'party', 0, 0.3);
    this.focus('.after .primary');
    this.later(PARTY, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newPrize.set(result.first);
    // The winner's fanfare by stars, then the new best and the new rosette.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Enter goes on at the end. Everything else is a button. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.key !== 'Enter' ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete ||
      this.round().phase !== 'party'
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.closest('button, a, input, textarea, select')) this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, finishes, task, nights, leaves, said, match, waiting } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'night') return this.t('statusNight');
    if (phase === 'fox') return this.t('foxTurn');
    if (phase === 'full')
      return this.t(match || waiting.some(Boolean) ? (leaves?.who === FOX ? 'statusTheirs' : 'statusMine') : `status${finishes.at(-1)!}`); // prettier-ignore
    if (this.lost()) return this.t('isStuck');
    if (said) return said;
    const farm = this.farm();
    if (this.fillable().some(Boolean)) return this.t('askFill');
    if (task && nights > task.goal) return this.t('nightsOver', { goal: task.goal });
    // The sign beside the truck shows it all: only the first look at one kind of thing says it, too.
    if (task && !this.many() && !nights && partsOf(task.order).length === 1)
      return this.t('ask', { what: pileText(this.i.locale(), task.order) });
    if (!hasRoom(farm) && !this.offers().some((offer) => offer && fits(farm, offer)))
      return this.t('askFull');
    if (!this.payable()) return this.t('askSleep');
    return this.t(task ? 'askToday' : 'askMatch');
  });
  protected readonly nightsText = computed(() => {
    const { nights, task } = this.round();
    if (!task) return '';
    const { goal } = task;
    const key = !nights ? 'nightsNone' : nights === 1 ? 'nightsOne' : nights > goal ? 'nightsOver' : 'nightsLong'; // prettier-ignore
    return this.t(key, { n: nights, goal });
  });
  /** What hops to say "use me next": the whole stall, never one animal of it. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.coachOpen() || this.locked()) return null;
    if (this.lost()) return 'restart';
    const { today, lamp } = this.round();
    if (this.fillable().some(Boolean)) return 'truck';
    if (this.idle()) return lamp ? 'night' : 'lamp';
    if (!this.learning()) return null;
    return this.payable() && !today ? 'stall' : 'night';
  });

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { finishes, count, match, waiting } = this.round();
    const stars = this.stars();
    if (match)
      return {
        title: (this.won() ? 'matchWon' : 'matchLost') as FarmMessageKey,
        help: (['matchOne', 'matchTwo', 'matchThree'] as const)[stars - 1]!,
        tiles: [[match.won.join(' : '), 'tileMatch']] as const,
      };
    const clean = finishes.filter((one) => one !== 'Free').length;
    const best = finishes.filter((one) => one === 'Best').length;
    const trucks = waiting.length;
    return {
      title: (stars < 3 ? 'done' : 'perfectRound') as FarmMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
      tiles: [
        [`${clean * trucks}/${count * trucks}`, 'tileGoal'],
        [`${best * trucks}`, 'tileBest'],
      ] as const,
    };
  });
  /** The rosette of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return farmStages.map(({ stage }, n) => {
      const mine = found.includes(`farm-${stage}`);
      const values = { n: n + 1, name: this.prizeName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  /** A new truck has come. */
  private begin() {
    this.sun.release('moves');
    this.startSun(this.round().task?.best ?? 1);
    this.armIdle();
    this.focus('.card.can');
  }
  private startSun(days: number) {
    this.sun.start(this.timed() ? sunSeconds(this.pace(), days) : 0);
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }
  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }
  /** After a quiet spell the lamp hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The sun waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sun.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }
  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.sun.release('coach');
    this.armIdle();
    this.focus('.help');
    const go = this.foxAfterCoach;
    this.foxAfterCoach = null;
    go?.();
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: FarmMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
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

  private fresh(): Round {
    const stage = this.stage();
    const base = {
      number: ++farms,
      n: 0,
      phase: 'day',
      nights: 0,
      dark: 0,
      today: 0,
      again: false,
      lamp: 0,
      leaves: null,
      noes: 0,
      said: null,
      finishes: [],
      late: false,
      quick: 0,
      score: 0,
      complete: false,
    } as const;
    if (stage.kind === 'match') {
      const match = openMatch(stage);
      return { ...base, count: 0, task: null, waiting: [], match, farm: match.farms[MINE] };
    }
    const task = nextTask(stage, 0, null);
    return { ...base, count: stage.nights.length, task, waiting: task.trucks, match: null, farm: task.farm }; // prettier-ignore
  }
}
