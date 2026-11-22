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
import { CoachDialog, DragonFace, Icon, RewardBurst, StarRating } from '@feenland/ui';
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { localQuestion, questionWords } from '../../core/practice';
import { lessonGameLink, suggestedGame } from '../../core/schoolbook/lesson-games';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { ThreeStage, WorldLoader } from '../../shared/three/three-stage';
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
  duelSprite,
  duelStars,
  EGG_BONUS,
  HEARTS,
  parseDuelPace,
  POWER_STREAK,
  SPRITES,
  startDuel,
  TOTAL_DUELS,
} from './duel';
import { DuelArena } from './duel-arena';
import { DuelDemo } from './duel-demo';
import { lessonAsker, lessonSprite, nextLesson, playableLesson } from './duel-lesson';
import { ArenaFrame, IMPACT_SECONDS, skyFor } from './duel-frame';
import { ATTACK_COLORS } from './duel-looks';
import { duelText, DuelMessageKey } from './duel-messages';
import { DuelQuestion, shownSum } from './duel-questions';
import { DuelSounds, ImpactSound } from './duel-sounds';
import { saved } from '../../core/saved';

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
    RouterLink,
    GameHeader,
    Icon,
    StarRating,
    LevelWinnings,
    DragonFace,
    RewardBurst,
    CoachDialog,
    ThreeStage,
    DuelArena,
    DuelDemo,
  ],
  providers: [DuelSounds, GameMusic],
  templateUrl: './dragon-duel.html',
  styleUrls: ['./dragon-duel.css', './dragon-duel-play.css', './dragon-duel-fx.css'],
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
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  /** The Zahlenreise 2 lesson this duel plays, when the route is one (`/lesson/zr2-31/duel`). */
  protected readonly lesson = computed(() => playableLesson(this.params()?.get('id')));
  protected readonly sprite = computed(() => {
    const lesson = this.lesson();
    return lesson ? lessonSprite(lesson) : (duelSprite(this.params()?.get('id')) ?? SPRITES[0]);
  });
  /** The lesson's own id, so its card shows the stars whichever game played it. */
  protected readonly levelId = computed(
    () => this.lesson()?.id ?? `dragon-duel-${this.sprite().stage}`,
  );
  protected readonly headerTitle = computed(() => {
    const lesson = this.lesson();
    return lesson ? this.i.t(lesson.title) : this.t('title');
  });
  protected readonly headerDetail = computed(() => {
    const lesson = this.lesson();
    return lesson
      ? `${this.i.t('zahlenreiseChapter')} · ${this.i.t('bookPages', { pages: lesson.pages })}`
      : `${this.t('level', { n: this.sprite().stage, total: TOTAL_DUELS })} · ${this.spriteName()}`;
  });
  protected readonly total = TOTAL_DUELS;
  protected readonly heartSlots = Array.from({ length: HEARTS }, (_, index) => index + 1);
  protected readonly streakSlots = Array.from({ length: POWER_STREAK }, (_, index) => index + 1);
  protected readonly tierSlots = [1, 2, 3];
  protected readonly levelLinks = SPRITES.map((sprite) => ({
    stage: sprite.stage,
    route: ['/adventure', `dragon-duel-${sprite.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const lesson = this.lesson();
    if (lesson) {
      const next = nextLesson(lesson.id);
      return next ? lessonGameLink(next.id, suggestedGame(next.id)) : null;
    }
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
  protected readonly answered = signal<{ question: DuelQuestion; value: number } | null>(null);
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
  protected readonly sum = computed(() => this.shown(shownSum(this.question().text)));
  /** A long book question (`45 c + □ c = 1 €`) gets a smaller line that may wrap. */
  protected readonly longSum = computed(() => this.sum().length > 13);
  /** Four sums with their units, like a book's weights: smaller again. */
  protected readonly longerSum = computed(() => this.sum().length > 26);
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
  protected readonly energyShare = computed(() => this.duel().energy / this.sprite().energy);
  protected readonly reward = computed(() => {
    const duel = this.duel();
    if (duel.phase !== 'won' || this.phase() === 'intro' || !this.rewardShown()) return null;
    const stars = this.stars();
    const badges = [this.t('badgeEgg', { n: EGG_BONUS })];
    if (duel.hearts === HEARTS && this.timed()) badges.push(this.t('badgeHearts'));
    if (duel.criticals > 1) badges.push(this.t('badgeCriticals', { n: duel.criticals }));
    return {
      kind: stars === 3 ? ('golden' as const) : ('plain' as const),
      cheer: this.t(stars === 3 ? 'rewardPerfect' : 'rewardWin'),
      points: this.t('rewardStars', { n: stars }),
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
    };
  });
  protected readonly loadWorld: WorldLoader<ArenaFrame> = () =>
    import('./duel-world').then((m) => m.DuelWorld);

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private shownAt = 0;
  private calloutId = 0;
  private flashId = 0;
  private tick?: ReturnType<typeof setInterval>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private timers: ReturnType<typeof setTimeout>[] = [];
  /** Hits in a row since the last slip, for the climbing chime and the band. */
  private streak = 0;

  constructor() {
    this.portraits.load();
    // The intro plays the battle tune calmly; the drums join when the duel starts.
    effect(() => {
      this.sprite();
      untracked(() => this.music.play('duel', 0));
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
  protected paceLabel(pace: DuelPace) {
    return this.t(PACE_LABELS[pace]);
  }
  protected paceSeconds(pace: DuelPace) {
    return chargeSeconds(pace, this.sprite());
  }
  protected tierLabel() {
    return this.t('tierLabel', { n: this.duel().tier + 1 });
  }
  protected streakLabel() {
    return this.t('streakLabel', { n: this.duel().streak, total: POWER_STREAK });
  }
  protected tip() {
    if (this.lesson()) return this.t('tipLesson');
    return this.t(`tip${this.sprite().stage}` as DuelMessageKey);
  }
  /** The sum for screen readers, with the hidden number read as a pause. */
  protected spoken() {
    return this.t('question', { q: this.shown(this.question().text).replace(/[?□]/g, '…') });
  }
  /** Under the sprite on the intro: what it asks, or the lesson's book pages. */
  protected foeHelp() {
    const lesson = this.lesson();
    return lesson ? this.t('lessonHelp', { pages: lesson.pages }) : this.spriteHelp();
  }
  /**
   * A lesson's question as the child's school writes it (`7 · 2`, `35 : 5`, `4 Z 7 E`), each
   * number kept on one line with its unit or place. The duel's own sums show as they are.
   */
  protected shown(text: string): string {
    if (!this.lesson()) return text;
    return localQuestion(
      text,
      questionWords((key) => this.i.t(key)),
    ).replace(/([\d□]) (?=[^\s\d□+−×÷·:=<>≈(),?])/gu, '$1\u00a0');
  }

  protected pick(dragon: Dragon) {
    this.picked.set(dragon.id);
  }

  protected selectPace(pace: DuelPace) {
    this.pace.set(pace);
  }

  protected start() {
    this.stop();
    const lesson = this.lesson();
    this.duel.set(
      startDuel(
        this.sprite(),
        this.dragon().element,
        Math.random,
        lesson ? lessonAsker(lesson.id) : undefined,
      ),
    );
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
    this.music.play('duel', 1);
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
    this.hatchery.warm();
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
    if (this.document.visibilityState === 'hidden') return;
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
      // The duel is lost: once the dragon has yawned, the (comic) sad trombone.
      this.later(() => this.music.lose(), NAP_MS - 300);
      this.later(() => this.finish(), NAP_MS);
    }
  }

  private win() {
    this.stopClock();
    this.stars.set(duelStars(this.duel()));
    this.hatchery.warm(EGG_BONUS);
    this.levelCompletion.record();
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
    this.music.play('duel', 0);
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
