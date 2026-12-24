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
import { CoachDialog, DragonFace, Icon, PaceChooser, RewardBurst, StarRating } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { FactMemory } from '../../core/facts/fact-memory';
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { SceneLoading } from '../../shared/three/scene-loading';
import { DragonPortraits } from '../../shared/dragon-portraits';
import { Dragon, DragonElement, dragonById, DRAGONS } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import {
  answer,
  charge,
  chargeSeconds,
  Duel,
  DUEL_PACES,
  DuelPace,
  Hit,
  duelPoints,
  duelSprite,
  duelStars,
  HEARTS,
  parseDuelPace,
  POWER_STREAK,
  SPRITES,
  startDuel,
  TOTAL_DUELS,
} from './duel';
import { DuelArena } from './duel-arena';
import { BookPage, DuelBook } from './duel-book';
import { DuelScores } from './duel-scores';
import { DuelSpritePictures } from './duel-sprite-pictures';
import { DuelDemo } from './duel-demo';
import { ArenaFrame, IMPACT_SECONDS, skyFor } from './duel-frame';
import { ATTACK_COLORS } from './duel-looks';
import { duelText, DuelMessageKey } from './duel-messages';
import { QuickSum, shownSum } from '../../core/facts/quick-sums';
import { DuelSounds, ImpactSound } from './duel-sounds';
import { saved } from '../../core/saved';
import { DUEL_MUSIC } from './duel-music';

const PACE_KEY = 'feenland.duel-pace.v1';
/** Right answers on a device before the "tap one of these" hop only comes back after a wait. */
const GUIDED_ANSWERS = 3;
const GUIDE_KEY = 'feenland.duel-guided.v1';
/** The charge ticks this often while a duel runs. */
const TICK_MS = 100;
/** After a right answer the answered sum stays a moment while the attack flies and lands. */
const LOCK_MS = 950;
/** The knock-out plays out (hit-stop, slow-motion punch-in, the sprite pops) before the reward. */
const REWARD_MS = 1500;
/** The reward shows for a while before the result panel. */
const WIN_MS = 4400;
const NAP_MS = 1800;
/** The band hurries once the sprite's zap is this far charged. */
const HURRY_CHARGE = 0.75;
/** How long a callout stays over the arena. */
const CALLOUT_MS = 1500;
/** Waiting this long without a tap makes the answers show they want a tap again. */
const IDLE_GUIDE = 6000;
/** Wrong tries on one sum before the dragon whispers the sprite's trick. */
const TIP_AFTER = 2;

type Phase = 'intro' | 'fighting' | 'finished';

interface Callout {
  readonly id: number;
  /** `gone` once it has faded: the words stay for the status line only. */
  readonly kind: 'hit' | 'big' | 'power' | 'ko' | 'giggle' | 'zap' | 'storm' | 'gone';
  readonly text: string;
}

const ATTACKS: Readonly<Record<DragonElement, DuelMessageKey>> = {
  fire: 'fireAttack',
  water: 'waterAttack',
  leaf: 'leafAttack',
  star: 'starAttack',
  cloud: 'cloudAttack',
  rainbow: 'rainbowAttack',
};
const ELEMENT_WORDS: Readonly<Record<DragonElement, DuelMessageKey>> = {
  fire: 'fireWord',
  water: 'waterWord',
  leaf: 'leafWord',
  star: 'starWord',
  cloud: 'cloudWord',
  rainbow: 'rainbowWord',
};
const PACE_LABELS: Readonly<Record<DuelPace, DuelMessageKey>> = {
  off: 'paceOff',
  relaxed: 'paceRelaxed',
  normal: 'paceNormal',
  fast: 'paceFast',
};

/**
 * Dragon Duels: the child's own dragon against a cheeky sprite. Each right answer is an
 * attack, a quick first try is a critical hit, a dragon of the sprite's weak element hits
 * harder, and the sprite charges a zap while the child thinks (unless they chose no zaps).
 */
@Component({
  selector: 'app-dragon-duel',
  imports: [
    OutsideBook,
    RouterLink,
    GameHeader,
    Icon,
    PaceChooser,
    StarRating,
    LevelWinnings,
    DragonFace,
    RewardBurst,
    CoachDialog,
    ThreeStage,
    DuelArena,
    DuelBook,
    DuelDemo,
  ],
  providers: [DuelSounds, GameMusic],
  templateUrl: './dragon-duel.html',
  styleUrls: [
    './dragon-duel.css',
    './dragon-duel-play.css',
    './dragon-duel-fx.css',
    './dragon-duel-short.css',
  ],
  host: {
    '(document:visibilitychange)': 'visibilityChanged()',
    '(document:keydown)': 'onKey($event)',
  },
})
export class DragonDuel {
  protected readonly i = inject(LocaleService);
  protected readonly hatchery = inject(HatcheryStore);
  protected readonly portraits = inject(DragonPortraits);
  protected readonly sounds = inject(DuelSounds);
  private readonly music = inject(GameMusic);
  private readonly p = inject(ProgressService);
  private readonly scores = inject(DuelScores);
  private readonly facts = inject(FactMemory);
  protected readonly spritePictures = inject(DuelSpritePictures);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly sprite = computed(() => duelSprite(this.params()?.get('id')) ?? SPRITES[0]);
  protected readonly levelId = computed(() => `dragon-duel-${this.sprite().stage}`);
  protected readonly total = TOTAL_DUELS;
  protected readonly heartSlots = Array.from({ length: HEARTS }, (_, index) => index + 1);
  protected readonly streakSlots = Array.from({ length: POWER_STREAK }, (_, index) => index + 1);
  protected readonly tierSlots = [1, 2, 3];
  /** Best stars per duel level, from the progress save. */
  private readonly levelStars = computed(() => {
    const progress = this.p.progress();
    return SPRITES.map((sprite) => {
      const id = `dragon-duel-${sprite.stage}`;
      const stars = progress.stars?.[id] ?? 0;
      return stars || (progress.completed?.includes(id) ? 1 : 0);
    });
  });
  /** The sprite book: every sprite with its best stars and rematch. */
  protected readonly book = computed<readonly BookPage[]>(() => {
    const rematches = this.scores.rematches();
    return SPRITES.map((sprite, index) => {
      const stars = this.levelStars()[index] ?? 0;
      const rematch = rematches[`dragon-duel-${sprite.stage}`] ?? 0;
      const words = [
        this.t('level', { n: sprite.stage, total: TOTAL_DUELS }),
        this.spriteName(sprite.stage),
        stars ? this.t('starsLabel', { n: stars }) : this.t('bookUnbeaten'),
      ];
      if (stars === 3) words.push(this.t('bookCrown'));
      if (rematch) words.push(this.t('bookRematch'));
      return {
        stage: sprite.stage,
        sprite: sprite.id,
        route: ['/adventure', `dragon-duel-${sprite.stage}`],
        stars,
        rematch,
        label: words.join(' · '),
      };
    });
  });
  /** Rematches open once every sprite has been beaten. */
  protected readonly rematchOpen = computed(() => this.levelStars().every((stars) => stars > 0));
  /** The child chose a rematch; it stays chosen from sprite to sprite. */
  protected readonly rematchPicked = signal(false);
  protected readonly rematch = computed(() => this.rematchOpen() && this.rematchPicked());
  /** The best won duel against this sprite. */
  protected readonly bestDuel = computed(() => this.scores.duels()[this.levelId()]);
  /** The won duel's points and whether they beat the best. */
  protected readonly points = signal<{ n: number; best: boolean } | null>(null);
  protected readonly nextLink = computed(() => {
    const stage = this.sprite().stage;
    return stage < TOTAL_DUELS ? ['/adventure', `dragon-duel-${stage + 1}`] : null;
  });
  protected readonly paces = DUEL_PACES;
  protected readonly pace = saved(PACE_KEY, parseDuelPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');

  /** Hatched dragons in book order; a guest Ember helps until the first egg hatches. */
  protected readonly team = computed(() => {
    const hatched = this.hatchery.hatchery().hatched;
    const found = DRAGONS.filter((dragon) => hatched.includes(dragon.id));
    return found.length ? found : [dragonById('ember')!];
  });
  protected readonly guest = computed(() => !this.hatchery.hatchery().hatched.length);
  private readonly picked = signal<string | null>(null);
  protected readonly dragon = computed<Dragon>(() => {
    const team = this.team();
    const favorite = this.hatchery.hatchery().favorite;
    return (
      team.find((dragon) => dragon.id === this.picked()) ??
      team.find((dragon) => dragon.id === favorite) ??
      team[0]
    );
  });
  protected readonly form = computed(() => this.hatchery.stage(this.dragon()));

  protected readonly phase = linkedSignal<Phase>(() => {
    this.sprite();
    return 'intro';
  });
  protected readonly duel = signal<Duel>(startDuel(SPRITES[0], 'fire'));
  /** The sum just answered right, shown while the attack flies. */
  protected readonly answered = signal<{ question: QuickSum; value: number } | null>(null);
  protected readonly callout = signal<Callout | null>(null);
  /** A flash over the arena for a big hit or a zap; a new id plays it once. */
  protected readonly flash = signal<{ id: number; kind: 'big' | 'power' | 'ko' | 'zap' } | null>(
    null,
  );
  protected readonly stars = signal(0);
  /** The reward card waits until the knock-out has played, so it never hides it. */
  private readonly rewardShown = signal(false);
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: this.stars() === 3,
    ...this.duel().tally,
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly coachOpen = signal(false);
  /** Wrong tries on the sum on screen. */
  private readonly tries = signal(0);
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_ANSWERS);
  private readonly idle = signal(false);

  protected readonly fighting = computed(
    () => this.phase() === 'fighting' && this.duel().phase === 'fighting',
  );
  protected readonly question = computed(() => this.answered()?.question ?? this.duel().question);
  protected readonly sum = computed(() => shownSum(this.question().text));
  protected readonly showTip = computed(() => this.fighting() && this.tries() >= TIP_AFTER);
  /**
   * The answers hop to say "tap one of these": always while learning, else after a wait. Not
   * once one is struck, or the halo would ring only the answers left, down to the right one.
   */
  protected readonly guideOn = computed(
    () =>
      this.fighting() &&
      !this.answered() &&
      !this.coachOpen() &&
      guideMayRingChoices(this.duel().struck) &&
      (this.learning() || this.idle()),
  );
  protected readonly energyShare = computed(() => this.duel().energy / this.duel().full);
  protected readonly reward = computed(() => {
    const duel = this.duel();
    if (duel.phase !== 'won' || this.phase() === 'intro' || !this.rewardShown()) return null;
    const stars = this.stars();
    const badges: string[] = [];
    const points = this.points();
    if (points?.best) badges.unshift(this.t('newBest'));
    if (duel.hearts === HEARTS && this.timed()) badges.push(this.t('badgeHearts'));
    if (duel.criticals > 1) badges.push(this.t('badgeCriticals', { n: duel.criticals }));
    return {
      kind: stars === 3 ? ('golden' as const) : ('plain' as const),
      cheer: this.t(duel.rematch ? 'rematchTitle' : stars === 3 ? 'rewardPerfect' : 'rewardWin'),
      points: points
        ? `${this.t('rewardStars', { n: stars })} · ${this.t('points', { n: points.n })}`
        : this.t('rewardStars', { n: stars }),
      badges,
    };
  });

  protected readonly frame = computed<ArenaFrame>(() => {
    const duel = this.duel();
    const hit = duel.lastHit;
    const sprite = this.sprite();
    return {
      dragon: this.dragon(),
      form: this.form(),
      outfit: this.hatchery.outfit(this.dragon()),
      sprite: sprite.id,
      sky: skyFor(sprite.stage),
      phase: this.phase() === 'intro' ? 'intro' : duel.phase,
      charge: duel.charge,
      hits: duel.hits,
      zaps: duel.zaps,
      giggles: duel.giggles,
      big: !!hit && (hit.critical || hit.weakSpot || hit.power),
      hit,
      storm: duel.storm,
      rematch: duel.rematch,
    };
  });
  protected readonly loadWorld = earlyWorld<ArenaFrame>(() =>
    import('./duel-world').then((m) => m.DuelWorld),
  );

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private shownAt = 0;
  private calloutId = 0;
  private flashId = 0;
  private tick?: ReturnType<typeof setInterval>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private timers: ReturnType<typeof setTimeout>[] = [];
  /** Hits in a row since the last slip, for the climbing chime and the band. */
  private streak = 0;
  private readonly scenes = inject(SceneLoading);

  constructor() {
    this.portraits.load();
    this.spritePictures.load();
    // The intro plays the battle tune calmly; the drums join when the duel starts.
    effect(() => {
      this.sprite();
      untracked(() => this.music.play(DUEL_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected t(key: DuelMessageKey, values: Record<string, string | number> = {}) {
    return duelText(this.i.locale(), key, values);
  }
  protected spriteName(stage = this.sprite().stage) {
    return this.i.t(`duel${stage}` as MessageKey);
  }
  protected spriteHelp() {
    return this.i.t(`duel${this.sprite().stage}Help` as MessageKey);
  }
  protected dragonName(dragon = this.dragon()) {
    return this.hatchery.name(dragon);
  }
  protected elementWord(element: DragonElement) {
    return this.t(ELEMENT_WORDS[element]);
  }
  protected elementColor(element: DragonElement) {
    return ATTACK_COLORS[element][0];
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((pace) => {
      const seconds = chargeSeconds(pace, this.sprite(), false, this.rematch());
      return {
        id: pace,
        title: this.t(PACE_LABELS[pace]),
        detail: seconds ? this.t('paceSeconds', { n: seconds }) : undefined,
      };
    }),
  );
  protected tierLabel() {
    return this.t('tierLabel', { n: this.duel().tier + 1 });
  }
  protected streakLabel() {
    return this.t('streakLabel', { n: this.duel().streak, total: POWER_STREAK });
  }
  protected tip() {
    return this.t(`tip${this.sprite().stage}` as DuelMessageKey);
  }
  /** The sum for screen readers, with the hidden number read as a pause. */
  protected spoken() {
    return this.t('question', { q: this.question().text.replace('?', '…') });
  }

  protected pick(dragon: Dragon) {
    this.picked.set(dragon.id);
  }

  protected selectPace(pace: DuelPace) {
    this.pace.set(pace);
  }

  protected toggleRematch() {
    this.rematchPicked.update((on) => !on);
  }

  protected start() {
    this.stop();
    this.facts.startRound();
    this.duel.set(
      startDuel(
        this.sprite(),
        this.dragon().element,
        Math.random,
        this.rematch(),
        this.facts.due(),
      ),
    );
    this.points.set(null);
    this.phase.set('fighting');
    this.answered.set(null);
    this.callout.set(null);
    this.tries.set(0);
    this.stars.set(0);
    this.levelCompletion.reset();
    this.coachOpen.set(false);
    this.flash.set(null);
    this.rewardShown.set(false);
    this.shownAt = Date.now();
    this.p.explore('tens');
    this.streak = 0;
    this.music.hurry(false);
    this.music.play(DUEL_MUSIC, 1);
    this.sounds.play('start');
    this.tick = setInterval(() => this.onTick(), TICK_MS);
    this.armIdle();
    this.focusAnswers();
  }

  protected choose(value: number) {
    if (!this.fighting() || this.answered() || this.coachOpen()) return;
    const before = this.duel();
    const seconds = (Date.now() - this.shownAt) / 1000;
    const next = answer(before, value, seconds, this.pace());
    if (next === before) return;
    this.duel.set(next);
    if (!before.struck.length) {
      const { text } = before.question;
      if (next.hits === before.hits) this.facts.missed(text);
      else if (!before.isBack) this.facts.known(text);
    }
    this.armIdle();
    if (next.hits > before.hits) {
      this.hit(before, next, value);
      return;
    }
    this.tries.update((n) => n + 1);
    this.streak = 0;
    this.followCharge();
    if (next.zaps > before.zaps) this.zapped(next);
    else {
      this.say('giggle', this.t('giggle'));
      this.sounds.play('giggle');
    }
    this.focusAnswers();
  }

  private hit(before: Duel, next: Duel, value: number) {
    if (this.learning()) this.learning.set(this.guide.add() < GUIDED_ANSWERS);
    const hit = next.lastHit!;
    const words = [this.t(ATTACKS[this.dragon().element])];
    if (hit.critical) words.push(this.t('critical'));
    if (hit.weakSpot) words.push(this.t('weakHit'));
    if (hit.power) words.push(this.t('powerHit'));
    if (hit.ko) words.push(this.t('knockOut'));
    const impact = impactOf(hit);
    this.say(impact === 'plain' ? 'hit' : impact === 'big' ? 'big' : impact, words.join(' '));
    this.streak++;
    this.sounds.hum(0);
    this.sounds.attack(this.dragon().element, impact, this.streak - 1);
    if (impact !== 'plain') this.flashLater(impact);
    this.followCharge();
    this.answered.set({ question: before.question, value });
    this.tries.set(0);
    if (next.storm && !before.storm) {
      this.later(() => {
        this.say('storm', this.t('storm', { name: this.spriteName() }));
        this.sounds.play('storm');
      }, LOCK_MS);
    }
    if (next.phase === 'won') {
      this.win();
      return;
    }
    this.later(() => {
      this.answered.set(null);
      this.shownAt = Date.now();
      this.armIdle();
      this.focusAnswers();
    }, LOCK_MS);
  }

  private onTick() {
    if (!this.fighting() || this.answered() || this.coachOpen()) return;
    if (this.document.visibilityState === 'hidden' || this.scenes.active()) return;
    const before = this.duel();
    const next = charge(before, TICK_MS / 1000, this.pace());
    if (next === before) return;
    this.duel.set(next);
    this.sounds.hum(next.charge);
    this.followCharge();
    if (next.zaps > before.zaps) this.zapped(next);
  }

  /** Keys 1 to 4 pick the answers in reading order. */
  protected onKey(event: KeyboardEvent) {
    const index = Number(event.key) - 1;
    if (!Number.isInteger(index) || index < 0 || index > 3) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const choice = this.question().choices[index];
    if (choice === undefined || !this.fighting() || this.answered() || this.coachOpen()) return;
    if (this.duel().struck.includes(choice)) return;
    event.preventDefault();
    this.choose(choice);
  }

  /** The flash waits for the attack to land. */
  private flashLater(kind: 'big' | 'power' | 'ko' | 'zap', ms = IMPACT_SECONDS * 1000) {
    const id = ++this.flashId;
    this.later(() => this.flash.set({ id, kind }), ms);
  }

  private zapped(next: Duel) {
    this.say('zap', this.t('zapped', { name: this.dragonName() }));
    this.streak = 0;
    this.sounds.hum(0);
    this.flashLater('zap', 0);
    this.sounds.play(next.phase === 'napping' ? 'nap' : 'zap');
    if (next.phase === 'napping') {
      this.stopClock();
      // A lost duel earns no stars, but its sums were practice.
      this.levelCompletion.recordPlay();
      // The duel is lost: once the dragon has yawned, the (comic) sad trombone.
      this.later(() => this.music.lose(), NAP_MS - 300);
      this.later(() => this.finish(), NAP_MS);
    }
  }

  private win() {
    this.stopClock();
    const duel = this.duel();
    this.stars.set(duelStars(duel));
    this.levelCompletion.record();
    const n = duelPoints(duel, this.timed());
    const best = this.scores.record(this.levelId(), {
      points: n,
      hearts: this.timed() ? duel.hearts : 0,
      criticals: duel.criticals,
      stars: this.stars(),
      rematch: duel.rematch,
    });
    this.points.set({ n, best });
    // The knock-out lands, the sprite goes poof, then the winner's fanfare.
    this.later(() => this.sounds.play('poof'), IMPACT_SECONDS * 1000 + 350);
    this.later(() => this.music.win(this.stars()), IMPACT_SECONDS * 1000 + 600);
    this.later(() => this.rewardShown.set(true), REWARD_MS);
    this.later(() => this.finish(), WIN_MS);
  }

  private finish() {
    this.answered.set(null);
    this.phase.set('finished');
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  protected backToIntro() {
    this.stop();
    this.music.play(DUEL_MUSIC, 0);
    this.phase.set('intro');
  }

  /** Opens "how to duel"; the sprite holds its charge until the child closes it. */
  protected openCoach() {
    if (!this.fighting() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.coachOpen.set(true);
    // The charge holds while the coach talks, so the band stops hurrying.
    this.music.hurry(false);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.armIdle();
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.help')?.focus({ preventScroll: true }),
    );
  }

  protected visibilityChanged() {
    // The charge only ticks while the page shows; nothing else needs doing.
    if (this.document.hidden) clearTimeout(this.idleTimer);
    else if (this.fighting()) this.armIdle();
  }

  /** Shows a callout over the arena for a moment; the status line keeps the words. */
  private say(kind: Callout['kind'], text: string) {
    const id = ++this.calloutId;
    this.callout.set({ id, kind, text });
    this.later(() => {
      if (this.callout()?.id === id) this.callout.set({ id, kind: 'gone', text });
    }, CALLOUT_MS);
  }

  /**
   * The band follows the fight: everything plays on a hot streak or when the sprite is nearly
   * out of puff, and it hurries while the sprite's zap is nearly charged.
   */
  private followCharge() {
    const duel = this.duel();
    const fighting = duel.phase === 'fighting';
    this.music.hurry(fighting && this.timed() && duel.charge >= HURRY_CHARGE);
    if (fighting) this.music.intensity(this.streak >= 3 || this.energyShare() <= 1 / 3 ? 2 : 1);
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  private focusAnswers() {
    requestAnimationFrame(() => {
      const active = this.document.activeElement;
      if (
        active &&
        active !== this.document.body &&
        this.host.nativeElement.contains(active) &&
        !(active as HTMLButtonElement).disabled
      )
        return;
      this.host.nativeElement
        .querySelector<HTMLElement>('.answer:not([disabled])')
        ?.focus({ preventScroll: true });
    });
  }

  private later(callback: () => void, ms: number) {
    this.timers.push(setTimeout(callback, ms));
  }

  private stopClock() {
    this.sounds.hum(0);
    clearInterval(this.tick);
    this.tick = undefined;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.music.hurry(false);
  }

  private stop() {
    this.stopClock();
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
  }
}

function impactOf(hit: Hit): ImpactSound {
  if (hit.ko) return 'ko';
  if (hit.power) return 'power';
  return hit.critical || hit.weakSpot ? 'big' : 'plain';
}
