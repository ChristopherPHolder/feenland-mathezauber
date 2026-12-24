import { BookTrail } from '../../core/schoolbook/book-trail';
import {
  afterNextRender,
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
  viewChildren,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { levelCompletion } from '../../shared/level-completion';
import { LocaleService } from '../../core/locale';
import { COMEBACK_EVERY, drawDue } from '../../core/facts/draw-due';
import { factKey } from '../../core/facts/fact-key';
import { FactMemory } from '../../core/facts/fact-memory';
import { Hero } from '../../core/players/hero';
import { MessageKey } from '../../core/messages';
import { localQuestion, questionWords } from '../../core/practice';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { LevelWinnings } from '../../shared/level-winnings';
import { Icon } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import {
  answer,
  createRace,
  FINAL_STRETCH,
  finalSparkles,
  gapTo,
  inFinalStretch,
  isMastered,
  isPhotoFinish,
  isRainbow,
  LINEUP,
  Pace,
  paces,
  PHOTO_BONUS,
  playerPlace,
  RaceState,
  RacerId,
  racerIds,
  raceStars,
  tick,
} from './race';
import { raceText, RaceMessageKey } from './race-messages';
import {
  cupTracks,
  HeatNumber,
  heats,
  RaceCup,
  raceCups,
  RaceLevel,
  RaceMode,
  questionFor,
  RaceQuestion,
  raceQuestion,
  RaceStage,
  raceSumText,
  raceTrack,
  RaceTrack,
  raceTracks,
  Sky,
  stageFor,
  STRETCH_SHARE,
  TOTAL_HEATS,
  TOTAL_STAGES,
  trackAfter,
  trackPosition,
} from './race-questions';
import { lessonDeck, lessonRaceQuestion, lessonStage, raceLesson } from './race-lesson';
import { planRace, RacePlan } from './race-form';
import { RaceOverview } from './race-overview';
import { MissedSum, missSum, takeDue } from './race-retry';
import { loadRaceWorld, RaceScene } from './race-scene';
import { preloadWorld } from '../../shared/three/three-stage';
import { whenSceneShows } from '../../shared/three/scene-loading';
import { RaceSounds } from './race-sounds';
import { RacerArt } from './racer-art';
import { HorseStable } from './stable/horse-stable';
import { cupTitleKey, outfitEmblem, outfitNameKey } from './outfits';
import { stableText } from './stable/stable-messages';
import { Cup, cupFor, Outfit, OUTFIT_CUP, outfits, RaceStore } from './race-store';
import type { Course } from './race-world';
import type { Horse } from './horse';
import { RACE_MUSIC } from './race-music';
type Phase = 'stable' | 'intro' | 'countdown' | 'racing' | 'finished';
type Feedback =
  | { readonly kind: 'idle' }
  | { readonly kind: 'gallop' }
  | { readonly kind: 'rainbow'; readonly streak: number }
  | { readonly kind: 'wrong' }
  | { readonly kind: 'wrongAgain' }
  | { readonly kind: 'comebackRight' }
  | { readonly kind: 'stretch' };
export const TICK_MS = 100;
const COUNT_MS = 800;
const FEEDBACK_MS = 900;
/** How long the race holds on the finish line, so the winner's rear is seen before the summary. */
export const FINISH_HOLD_MS = 2100;
const LOCK_MS = 350;
const CUP_EMBLEM: Readonly<Record<RaceCup, string>> = {
  meadow: '🌸',
  sky: '☁️',
  star: '🌙',
  castle: '🏰',
  rainbow: '🌈',
};
const MODE_EMBLEM: Readonly<Record<RaceMode, string>> = { race: '🏁', chase: '🗝️', shadow: '👻' };
/**
 * The unicorn race: Lumi gallops to the rainbow castle through four cups of three races.
 * Everyone runs the whole time; right answers speed Lumi up, wrong ones make her stumble. A
 * plain race is against three friends, a chase means catching Storm and the stolen key, and a
 * shadow race means beating Lumi's own best time.
 */
@Component({
  selector: 'app-unicorn-race',
  imports: [
    OutsideBook,
    RouterLink,
    Icon,
    GameHeader,
    RaceScene,
    RaceOverview,
    RacerArt,
    HorseStable,
    LevelWinnings,
  ],
  providers: [RaceSounds, GameMusic],
  templateUrl: './unicorn-race.html',
  styleUrls: ['./unicorn-race.css', './race-intro.css', './race-play.css', './race-themes.css'],
  host: {
    '[class.playing]': 'phase() !== "intro"',
    '[class.in-stable]': 'phase() === "stable"',
    '[class.is-meadow]': 'cup() === "meadow"',
    '[class.is-sky]': 'cup() === "sky"',
    '[class.is-star]': 'cup() === "star"',
    '[class.is-castle]': 'cup() === "castle"',
    '[class.is-rainbow]': 'cup() === "rainbow"',
    '[class.is-dusk]': 'sky() === "dusk"',
    '[class.is-night]': 'sky() === "night"',
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class UnicornRace {
  protected readonly i = inject(LocaleService);
  private readonly hero = inject(Hero);
  protected readonly store = inject(RaceStore);
  protected readonly sounds = inject(RaceSounds);
  private readonly music = inject(GameMusic);
  private readonly progress = inject(ProgressService);
  private readonly router = inject(Router);
  private readonly book = inject(BookTrail);
  private readonly document = inject(DOCUMENT);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly cups = raceCups;
  protected readonly heats = heats;
  /** Under the title: track and heat, or the book pages of a school-book lesson. */
  protected readonly detail = computed(() => {
    const lesson = this.lesson();
    if (lesson)
      return `${this.i.t('zahlenreiseChapter')} · ${this.i.t('bookPages', { pages: lesson.pages })}`;
    return `${this.t('level', { n: trackPosition(this.level()) })} · ${this.t('heatLabel', { n: this.heat() })}`;
  });
  /** The track's name: beside the race number where there is room, for screen readers on phones. */
  protected readonly detailExtra = computed(() =>
    this.lesson() ? '' : this.i.t(this.levelTitle(this.level())),
  );
  protected readonly title = computed(() => {
    const lesson = this.lesson();
    return lesson ? this.i.t(lesson.title) : this.t('title');
  });
  protected readonly totalHeats = TOTAL_HEATS;
  protected readonly paces = paces;
  protected readonly stars = [1, 2, 3] as const;
  protected readonly total = TOTAL_STAGES;
  protected readonly levelId = computed(() => this.params()?.get('id') ?? 'unicorn-race-1');
  /** A school-book lesson played as one race; its questions come from the lesson. */
  protected readonly lesson = computed(() => raceLesson(this.levelId()));
  protected readonly track = computed<RaceTrack>(() => raceTrack(this.levelId()) ?? raceTracks[0]);
  protected readonly level = computed<RaceLevel>(() => this.track().stage);
  /** The heat being run; a new track opens on its first unfinished heat, a lesson has one. */
  protected readonly heat = linkedSignal<string, HeatNumber>({
    source: this.levelId,
    computation: () => untracked(() => (this.lesson() ? 1 : this.store.nextHeat(this.level()))),
  });
  protected readonly stage = computed<RaceStage>(() => {
    const lesson = this.lesson();
    return lesson ? lessonStage(lesson) : stageFor(this.track(), this.heat());
  });
  protected readonly sky = computed<Sky>(() => this.stage().sky);
  protected readonly cup = computed<RaceCup>(() => this.stage().cup);
  protected readonly mode = computed<RaceMode>(() => this.stage().mode);
  protected readonly lineup = computed<readonly RacerId[]>(() => LINEUP[this.mode()]);
  protected readonly course = computed<Course>(() => ({
    cup: this.cup(),
    length: this.stage().length,
    racers: this.lineup(),
    outfit: this.outfit(),
    horse: this.horse(),
    sky: this.sky(),
    hero: this.hero.avatar(),
  }));
  protected readonly outfit = computed(() => this.store.save().outfit);
  /** The child's horse from the Stable, and its name or, until it has one, Lumi's. */
  protected readonly horse = computed<Horse>(() => this.store.save().horse);
  protected readonly horseName = computed(
    () => this.horse().name || raceText(this.i.locale(), 'racerPlayer'),
  );
  /** The keepsake just earned by finishing this race's cup, if any. */
  protected readonly newOutfit = signal<Outfit | null>(null);
  /** The keepsake of this race's cup and the races still to go for it, shown at the finish. */
  protected readonly keepsakeLeft = signal<{ readonly outfit: Outfit; readonly n: number } | null>(
    null,
  );
  /** Rainbow streak pips: how many of the three steps toward a dash are lit. */
  protected readonly pips = computed(() => Math.min(3, this.race().streak));
  /**
   * Every route change (next race, level strip) lands back on that race's intro; the very first
   * visit opens the Stable instead, so a new player starts by making a horse.
   */
  protected readonly phase = linkedSignal<string, Phase>({
    source: this.levelId,
    computation: () => (untracked(() => this.store.save().stableSeen) ? 'intro' : 'stable'),
  });
  protected readonly editLabel = computed(() =>
    stableText(this.i.locale(), 'edit', { name: this.horseName() }),
  );
  private readonly editButton = viewChild<ElementRef<HTMLButtonElement>>('editHorse');
  protected readonly race = signal<RaceState>(createRace('normal', stageFor(raceTracks[0], 1)));
  protected readonly question = signal<RaceQuestion>({ text: '', answer: 0, choices: [] });
  protected readonly struck = signal<readonly number[]>([]);
  /** The sum on screen is one the child missed earlier in this race, back for another go. */
  protected readonly comeback = signal<MissedSum | null>(null);
  /** Missed sums answered right first time when they came back, for the finish card. */
  protected readonly mastered = signal(0);
  /** Missed sums waiting to come back, and how many questions have been shown. */
  private missed: readonly MissedSum[] = [];
  private asked = 0;
  private readonly facts = inject(FactMemory);
  /** Facts asked in this race: a tricky one comes back once, not every third sum. */
  private readonly seen = new Set<string>();
  /** A lesson's sums, drawn round after round for as long as the race runs. */
  private lessonSums?: () => RaceQuestion | undefined;
  /** Auto: how this race's rivals were set from the child's form. */
  private plan?: RacePlan;
  protected readonly feedback = signal<Feedback>({ kind: 'idle' });
  protected readonly countdown = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly finishPlace = signal<1 | 2 | 3 | 4>(4);
  protected readonly finishStars = signal<1 | 2 | 3>(1);
  protected readonly newBest = signal(false);
  /** She ran her best form yet on this track, whichever heat it was. */
  protected readonly personalBest = signal(false);
  /** She won by a nose: the camera flashes on the line and the card shows the bonus. */
  protected readonly photoFinish = signal(false);
  protected readonly photoBonus = PHOTO_BONUS;
  private readonly levelCompletion = levelCompletion(
    () => this.levelId(),
    () => {
      const race = this.race();
      return {
        stars: raceStars(race),
        mastered: isMastered(race),
        ...race.tally,
      };
    },
  );
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  /** Cups and sparkles could not be stored; stars still were, so the party stays open. */
  protected readonly cupsFailed = signal(false);
  protected readonly sparklePop = signal(false);
  protected readonly placePop = signal(false);
  /** The choice that just lit up green, and the sparkles it earned. */
  protected readonly flashRight = signal<number | null>(null);
  protected readonly gain = signal<number | null>(null);
  protected readonly locked = signal(false);
  /** True from crossing the line until the summary slides in. */
  protected readonly crossed = signal(false);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  private readonly answerButtons = viewChildren<ElementRef<HTMLButtonElement>>('answerButton');
  private ticker?: ReturnType<typeof setInterval>;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private lastPlace: 1 | 2 | 3 | 4 = 1;
  private gainBase = 0;
  private gainTimer?: ReturnType<typeof setTimeout>;
  protected readonly gainKey = signal(0);
  protected readonly pace = computed(() => this.store.save().pace);
  protected readonly racing = computed(() => this.phase() === 'racing');
  protected readonly rainbow = computed(() => isRainbow(this.race()));
  protected readonly stumbling = computed(() => this.race().stumbleMs > 0);
  protected readonly place = computed(() => playerPlace(this.race()));
  protected readonly placeKey = computed(() => `place${this.place()}` as RaceMessageKey);
  protected readonly placeLabels = computed<Readonly<Record<1 | 2 | 3 | 4, string>>>(() => ({
    1: this.t('place1'),
    2: this.t('place2'),
    3: this.t('place3'),
    4: this.t('place4'),
  }));
  protected readonly cupBadge = computed<Cup>(() => cupFor(this.finishPlace()));
  protected readonly sparkles = computed(() =>
    this.phase() === 'finished' ? finalSparkles(this.race()) : this.race().sparkles,
  );
  protected readonly seconds = computed(() => Math.round(this.race().elapsedMs / 1000));
  /** "24 right · 1 stumble · 16 seconds", with each count in the singular or plural it needs. */
  protected readonly summaryLine = computed(() => {
    const plural = new Intl.PluralRules(this.i.locale());
    const part = (key: 'summaryRight' | 'summaryStumbles' | 'summarySeconds', n: number) =>
      this.t(plural.select(n) === 'one' ? `${key}One` : key, { n });
    const race = this.race();
    return [
      part('summaryRight', race.correct),
      part('summaryStumbles', race.mistakes),
      part('summarySeconds', this.seconds()),
    ].join(' · ');
  });
  /** "2 tricky sums mastered": missed sums the child got right when they came back. */
  protected readonly masteredText = computed(() => {
    const n = this.mastered();
    const one = new Intl.PluralRules(this.i.locale()).select(n) === 'one';
    return this.t(one ? 'trickyMasteredOne' : 'trickyMastered', { n });
  });
  /** A missing-number question already carries its equals sign. */
  protected readonly equation = computed(() => this.withAnswerSlot(this.question().text));
  protected readonly exampleEquation = computed(() => this.withAnswerSlot(this.stage().example));
  protected readonly questionLabel = computed(() =>
    this.t(/[=□]/.test(this.question().text) ? 'missing' : 'question', {
      text: this.sumText(this.question().text).replaceAll('□', '?'),
    }),
  );
  /** Book sums can be long (`45 c + □ c = 1 €`), so they get a smaller size that may wrap. */
  protected readonly longEquation = computed(() => this.equation().length > 11);
  protected readonly names = computed<Readonly<Record<RacerId, string>>>(() => ({
    player: this.horseName(),
    cloud: this.t('racerCloud'),
    mint: this.t('racerMint'),
    peach: this.t('racerPeach'),
    storm: this.t('racerStorm'),
    shadow: this.t('racerShadow'),
  }));
  protected readonly labels = computed<Readonly<Record<RacerId, string>>>(
    () =>
      Object.fromEntries(
        racerIds.map((id) => {
          const state = this.race().racers.find((current) => current.id === id);
          return [
            id,
            this.t('racerAt', {
              name: this.names()[id],
              n: Math.round((100 * (state?.position ?? 0)) / this.race().length),
            }),
          ];
        }),
      ) as Record<RacerId, string>,
  );
  /** The chase shows the gap to Storm, the shadow race its time; a plain race needs neither. */
  protected readonly rivalChip = computed(() => {
    const race = this.race();
    if (race.mode === 'chase') {
      const gap = gapTo(race, 'storm');
      return this.t(gap >= 0 ? 'gapAhead' : 'gapBehind', { n: Math.abs(gap) });
    }
    if (race.mode === 'shadow')
      return this.t('shadowTime', { seconds: Math.round((race.shadowMs ?? 0) / 1000) });
    return null;
  });
  protected readonly status = computed(() => {
    const feedback = this.feedback();
    switch (feedback.kind) {
      case 'gallop':
        return this.t('gallop');
      case 'rainbow':
        return this.t('rainbow', { n: feedback.streak });
      case 'wrong':
        return this.t('wrong');
      case 'wrongAgain':
        return this.t('wrongAgain');
      case 'comebackRight':
        return this.t('comebackRight');
      case 'stretch':
        return this.t('finalStretch');
      default:
        return this.comeback()
          ? this.t('comeback')
          : this.t('youAre', { place: this.t(this.placeKey()) });
    }
  });
  protected readonly introKey = computed<RaceMessageKey>(() =>
    this.mode() === 'chase' ? 'introChase' : this.mode() === 'shadow' ? 'introShadow' : 'intro',
  );
  protected readonly modeRule = computed<RaceMessageKey | null>(() =>
    this.mode() === 'chase'
      ? 'ruleChase'
      : this.mode() === 'shadow'
        ? 'ruleShadow'
        : this.stage().final
          ? 'ruleFinal'
          : null,
  );
  protected readonly outcomeKey = computed<RaceMessageKey>(() => {
    const place = this.finishPlace();
    const mode = this.race().mode;
    if (mode === 'chase') return place === 1 ? 'caught' : 'escaped';
    if (mode === 'shadow') return place === 1 ? 'beatShadow' : 'shadowWon';
    return place === 1 ? 'won' : place === 2 ? 'second' : place === 3 ? 'third' : 'fourth';
  });
  /** A lesson is one race: the finish offers it again rather than another heat or track. */
  protected readonly nextHeat = computed<HeatNumber | undefined>(() =>
    !this.lesson() && this.heat() < TOTAL_HEATS ? ((this.heat() + 1) as HeatNumber) : undefined,
  );
  protected position(level: RaceLevel): number {
    return trackPosition(level);
  }
  protected readonly nextLevel = computed<RaceLevel | undefined>(() =>
    this.lesson() ? undefined : trackAfter(this.level()),
  );
  protected readonly cupsComplete = computed(() => {
    this.store.save();
    return this.store.completedCups();
  });
  private stretchCalled = false;
  /** The band's intensity during the race: 2 for a rainbow dash or a close finish. */
  private bandLevel = 1;
  /** The round's first moment waits until the 3D scene is out from behind its loader. */
  private readonly whenSceneShows = whenSceneShows();

  constructor() {
    this.progress.explore('tens');
    afterNextRender(() => preloadWorld(this.document, loadRaceWorld));
    inject(DestroyRef).onDestroy(() => this.stopTimers());
    // Leaving a race for another one through the level strip must not keep its clock running.
    effect(() => {
      this.levelId();
      this.stopTimers();
      this.countdown.set(null);
      // The menus play the race tune calmly; the band joins in when the race starts.
      untracked(() => this.music.play(RACE_MUSIC, 0));
    });
    effect(() => {
      if (this.phase() === 'finished')
        requestAnimationFrame(() => this.summary()?.nativeElement.focus({ preventScroll: true }));
    });
  }
  protected t(key: RaceMessageKey, values: Record<string, string | number> = {}): string {
    const formatted = Object.fromEntries(
      Object.entries(values).map(([name, value]) => [
        name,
        typeof value === 'number' ? this.i.format(value) : value,
      ]),
    );
    return raceText(this.i.locale(), key, {
      total: TOTAL_STAGES,
      name: this.horseName(),
      ...formatted,
    });
  }
  protected levelTitle(level: RaceLevel): MessageKey {
    return `race${level}` as MessageKey;
  }
  protected levelHelp(level: RaceLevel): MessageKey {
    return `race${level}Help` as MessageKey;
  }
  protected tracksOf(cup: RaceCup): readonly RaceTrack[] {
    return cupTracks(cup);
  }
  protected heatTitle(heat: HeatNumber): RaceMessageKey {
    return `heat${heat}` as RaceMessageKey;
  }
  protected heatMode(heat: HeatNumber): RaceMode {
    return stageFor(this.track(), heat).mode;
  }
  protected heatCup(heat: HeatNumber) {
    this.store.save();
    return this.store.record(this.level(), heat)?.cup;
  }
  protected heatBest(heat: HeatNumber): number | undefined {
    this.store.save();
    return this.store.record(this.level(), heat)?.bestMs;
  }
  protected heatsDone(level: RaceLevel): number {
    this.store.save();
    return this.store.heatsDone(level);
  }
  protected bestCup(level: RaceLevel): Cup | undefined {
    this.store.save();
    return this.store.bestCup(level);
  }
  protected chooseHeat(heat: HeatNumber) {
    this.heat.set(heat);
  }
  protected cupTitle(cup: RaceCup): RaceMessageKey {
    return cupTitleKey(cup);
  }
  protected cupEmblem(cup: RaceCup): string {
    return CUP_EMBLEM[cup];
  }
  protected modeTitle(mode: RaceMode): RaceMessageKey {
    return `mode${mode.charAt(0).toUpperCase()}${mode.slice(1)}` as RaceMessageKey;
  }
  protected modeEmblem(mode: RaceMode): string {
    return MODE_EMBLEM[mode];
  }
  protected paceLabel(pace: Pace): RaceMessageKey {
    return `pace${pace.charAt(0).toUpperCase()}${pace.slice(1)}` as RaceMessageKey;
  }
  protected outfitName(outfit: Outfit | null): RaceMessageKey {
    return outfitNameKey(outfit);
  }
  protected outfitEmblem(outfit: Outfit): string {
    return outfitEmblem(outfit);
  }
  protected starsOf(level: RaceLevel): number {
    return this.progress.progress().stars?.[`unicorn-race-${level}`] ?? 0;
  }
  protected cupKey(cup: Cup | undefined): RaceMessageKey {
    return cup ? (`cup${cup.charAt(0).toUpperCase()}${cup.slice(1)}` as RaceMessageKey) : 'cupNone';
  }
  /** "One more race of this cup wins Rainbow cape!", in the singular or plural it needs. */
  protected keepsakeText(left: { readonly outfit: Outfit; readonly n: number }): string {
    const one = new Intl.PluralRules(this.i.locale()).select(left.n) === 'one';
    return this.t(one ? 'keepsakeLeftOne' : 'keepsakeLeft', {
      n: left.n,
      name: this.t(this.outfitName(left.outfit)),
    });
  }
  protected toSeconds(ms: number): number {
    return Math.round(ms / 1000);
  }
  protected example(track: RaceTrack): string {
    return this.withAnswerSlot(track.example);
  }
  /**
   * Halves are worded, so they read in the child's language. A book sum is written the way the
   * child's school writes it (`7 · 2`, `35 : 5`, `4 Z 7 E`), and a number keeps its unit on its
   * line, so a long sum never wraps between "20" and "dag".
   */
  private sumText(text: string): string {
    if (this.lesson())
      return localQuestion(
        text,
        questionWords((key) => this.i.t(key)),
      ).replace(/([\d□]) (?=[^\s\d□+−×÷·:=<>≈(),])/gu, '$1 ');
    return raceSumText(text, (n) => this.i.t('raceHalfOf', { n }), this.i.t('divide'));
  }
  /** A book sum already shows its box, wherever it sits (`54, 58, 62, □`). */
  private withAnswerSlot(text: string): string {
    const shown = this.sumText(text);
    return text.includes('=') || text.includes('□') ? shown : `${shown} = ?`;
  }
  protected choosePace(pace: Pace) {
    this.store.setPace(pace);
  }
  /** Form is kept per track, and per lesson for the school-book lessons. */
  private formKey(): string {
    return this.lesson()?.id ?? String(this.level());
  }
  protected start() {
    this.stopTimers();
    this.sounds.unlock();
    const pace = this.pace();
    const lesson = this.lesson();
    const form = this.store.save().form;
    // Auto sets the rivals from how she has been racing; a fixed pace runs them as it always did.
    this.plan = pace === 'auto' ? planRace(form, this.formKey(), this.stage()) : undefined;
    this.race.set(
      createRace(
        pace,
        this.stage(),
        lesson ? undefined : this.store.record(this.level(), this.heat())?.bestMs,
        { rivalMs: this.plan?.rivalMs },
      ),
    );
    // From the school book the round is the book's own: the pace sets the rivals, not the sums.
    this.lessonSums = lesson
      ? lessonDeck(lesson.id, this.book.stop() ? 'normal' : pace, Math.random, form.overall)
      : undefined;
    this.struck.set([]);
    this.missed = [];
    this.asked = 0;
    this.seen.clear();
    this.facts.startRound();
    this.comeback.set(null);
    this.mastered.set(0);
    this.feedback.set({ kind: 'idle' });
    this.announcement.set('');
    this.newBest.set(false);
    this.personalBest.set(false);
    this.photoFinish.set(false);
    this.levelCompletion.reset();
    this.crossed.set(false);
    this.flashRight.set(null);
    this.gain.set(null);
    this.locked.set(false);
    this.sparklePop.set(false);
    this.placePop.set(false);
    this.lastPlace = playerPlace(this.race());
    this.gainBase = 0;
    this.newOutfit.set(null);
    this.keepsakeLeft.set(null);
    this.stretchCalled = false;
    this.bandLevel = 1;
    this.music.play(RACE_MUSIC, 1);
    this.phase.set('countdown');
    // The count starts once the track is in view, so nobody races behind a loader.
    this.whenSceneShows(() => {
      if (this.phase() === 'countdown') this.countIn();
    });
  }
  private countIn() {
    const steps = ['3', '2', '1', this.t('go')];
    steps.forEach((step, index) =>
      this.timers.push(
        setTimeout(() => {
          this.countdown.set(step);
          this.announcement.set(step);
          this.sounds.play(index === steps.length - 1 ? 'go' : 'count');
        }, index * COUNT_MS),
      ),
    );
    this.timers.push(
      setTimeout(
        () => {
          this.countdown.set(null);
          this.nextQuestion();
          this.phase.set('racing');
          if (!this.document.hidden) this.startTicker();
          requestAnimationFrame(() =>
            this.answerButtons()[0]?.nativeElement.focus({ preventScroll: true }),
          );
        },
        steps.length * COUNT_MS + 300,
      ),
    );
  }
  /** Everything plays for a rainbow dash or when anyone is close to the finish. */
  private setBandLevel(race: RaceState) {
    const close = race.racers.some((racer) => racer.position >= race.length * FINAL_STRETCH);
    const level = isRainbow(race) || close ? 2 : 1;
    if (level === this.bandLevel) return;
    this.bandLevel = level;
    this.music.intensity(level);
  }
  /**
   * A missed sum comes back after two others, with its choices in a new order. Until then, fresh
   * sums leave it out, so it does not turn up early as if it were new.
   */
  private nextQuestion() {
    const skill = this.stage().skill;
    this.asked++;
    const { sum, queue } = takeDue(this.missed, this.asked);
    this.missed = queue;
    this.comeback.set(sum ?? null);
    // A lesson asks its own sums with near-miss choices; a track draws from its skill.
    const lessonSum = this.lessonSums && (sum ? lessonRaceQuestion(sum) : this.lessonSums());
    // Once the rivals cannot keep up, a share of the sums comes from the hard end of the skill.
    const stretch = !!this.plan?.stretch && Math.random() < STRETCH_SHARE;
    const avoid = [this.question().text, ...this.missed.map((missed) => missed.text)];
    const draw = () => raceQuestion(skill, Math.random, avoid, stretch);
    const question =
      lessonSum ?? (sum ? questionFor(sum, skill) : (this.trickySum(draw) ?? draw()));
    this.seen.add(factKey(question.text));
    this.question.set(question);
    this.struck.set([]);
  }
  /** Now and then a sum that is tricky for this child, from any game, if this track asks it. */
  private trickySum(draw: () => RaceQuestion) {
    if (this.asked % COMEBACK_EVERY) return undefined;
    return drawDue(draw, new Set(this.facts.due().filter((key) => !this.seen.has(key))));
  }
  protected choose(value: number) {
    if (
      this.phase() !== 'racing' ||
      this.race().done ||
      this.locked() ||
      this.struck().includes(value)
    )
      return;
    const correct = value === this.question().answer;
    const next = answer(this.race(), correct, !!this.comeback());
    this.race.set(next);
    if (!this.struck().length) {
      const { text } = this.question();
      if (!correct) this.facts.missed(text);
      else if (!this.comeback()) this.facts.known(text);
    }
    if (correct) {
      this.setBandLevel(next);
      const rainbow = isRainbow(next);
      this.sounds.play(rainbow ? 'rainbow' : 'gallop', next.streak - 1);
      const mastered = !!this.comeback() && !this.struck().length;
      if (mastered) this.mastered.update((n) => n + 1);
      this.flashFeedback(
        mastered
          ? { kind: 'comebackRight' }
          : rainbow
            ? { kind: 'rainbow', streak: next.streak }
            : { kind: 'gallop' },
      );
      this.flash(this.sparklePop, 500);
      // A double tap must not answer the next question blindly.
      this.flash(this.locked, LOCK_MS);
      this.gain.set(next.sparkles - this.gainBase);
      this.gainKey.update((key) => key + 1);
      this.gainBase = next.sparkles;
      clearTimeout(this.gainTimer);
      this.gainTimer = setTimeout(() => this.gain.set(null), 700);
      this.timers.push(this.gainTimer);
      this.flashRight.set(value);
      this.timers.push(setTimeout(() => this.flashRight.set(null), 400));
      this.nextQuestion();
    } else {
      this.sounds.play('stumble');
      this.setBandLevel(next);
      if (!this.struck().length)
        this.missed = missSum(
          this.missed,
          this.question(),
          this.asked,
          this.comeback() ?? undefined,
        );
      this.struck.update((struck) => [...struck, value]);
      this.flashFeedback({ kind: this.struck().length > 1 ? 'wrongAgain' : 'wrong' }, 1600);
      requestAnimationFrame(() => this.focusOpenAnswer());
    }
  }
  private startTicker() {
    if (this.ticker) return;
    this.ticker = setInterval(() => this.step(), TICK_MS);
  }
  private stopTicker() {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = undefined;
  }
  private step() {
    const next = tick(this.race(), TICK_MS);
    this.race.set(next);
    const place = playerPlace(next);
    if (place !== this.lastPlace) {
      if (place < this.lastPlace) this.sounds.play('overtake');
      this.lastPlace = place;
      this.flash(this.placePop, 500);
      this.announcement.set(this.t('youAre', { place: this.t(`place${place}` as RaceMessageKey) }));
    }
    this.setBandLevel(next);
    if (!this.stretchCalled && !next.done && inFinalStretch(next)) {
      this.stretchCalled = true;
      this.sounds.play('stretch');
      this.flashFeedback({ kind: 'stretch' }, 1400);
      this.announcement.set(this.t('finalStretch'));
    }
    if (next.done && !this.crossed()) this.finish();
  }
  private finish() {
    this.stopTimers();
    const race = this.race();
    const place = playerPlace(race);
    const stars = raceStars(race);
    this.finishPlace.set(place);
    this.finishStars.set(stars);
    const sparkles = finalSparkles(race);
    const photo = isPhotoFinish(race);
    this.photoFinish.set(photo);
    if (this.lesson()) {
      // A lesson is not one of the race's tracks: its sparkles go to the Stable, while its stars
      // and cups count for the lesson's own card.
      this.store.earnSparkles(sparkles);
    } else {
      const level = this.level();
      const cup = this.cup();
      const hadCup = this.store.cupComplete(cup);
      this.newBest.set(
        this.store.recordRace(level, this.heat(), cupFor(place), sparkles, race.elapsedMs),
      );
      if (!hadCup && this.store.cupComplete(cup)) {
        const keepsake = outfits.find((outfit) => OUTFIT_CUP[outfit] === cup) ?? null;
        this.newOutfit.set(keepsake);
        // The new keepsake goes straight on, so the next race shows it off.
        this.store.wear(keepsake);
      }
      const left = this.store.tracksToKeepsake(cup);
      const prize = outfits.find((outfit) => OUTFIT_CUP[outfit] === cup);
      this.keepsakeLeft.set(left > 0 && prize ? { outfit: prize, n: left } : null);
    }
    // Her time over par goes into her form, which sets the next Auto race.
    this.personalBest.set(
      this.store.recordForm(this.formKey(), {
        stage: this.stage(),
        elapsedMs: race.elapsedMs,
        longestWaitMs: race.longestWaitMs,
        won: place === 1,
        auto: race.pace === 'auto',
        capped: this.plan?.capped,
      }),
    );
    this.levelCompletion.record();
    this.cupsFailed.set(this.store.saveFailed());
    if (photo) this.sounds.play('photo');
    this.sounds.play(place === 1 ? 'win' : 'finish');
    // The winner's fanfare by stars; a lost chase, a lost shadow race or last place gets the
    // (comic) sad trombone. A new best rings out once the fanfare has had its moment.
    const lost = place === 4 || (place > 1 && race.mode !== 'race');
    const ms = lost ? this.music.lose() : this.music.win(stars);
    if (this.newBest() || this.personalBest())
      this.sounds.play('best', 0, Math.min(ms, 2200) / 1000);
    this.announcement.set(
      photo ? `${this.t('photoFinish')} ${this.t(this.outcomeKey())}` : this.t(this.outcomeKey()),
    );
    // Hold on the finish line for a moment: confetti, a cheering castle, then the podium.
    this.crossed.set(true);
    this.countdown.set(this.t(photo ? 'photoFinish' : 'finish'));
    this.timers.push(
      setTimeout(() => {
        this.countdown.set(null);
        this.phase.set('finished');
      }, FINISH_HOLD_MS),
    );
  }
  protected playAgain() {
    this.start();
  }
  protected goTo(level: RaceLevel) {
    void this.router.navigate(['/adventure', `unicorn-race-${level}`]);
  }
  /** The next heat of this track starts straight away; after the last heat, the next track. */
  protected goOn() {
    const heat = this.nextHeat();
    if (heat === undefined) {
      const level = this.nextLevel();
      if (level !== undefined) this.goTo(level);
      return;
    }
    this.heat.set(heat);
    this.start();
  }
  protected openStable() {
    this.stopTimers();
    this.countdown.set(null);
    this.music.play(RACE_MUSIC, 0);
    this.phase.set('stable');
  }
  /** Back to the intro, with focus on the horse the child just made. */
  protected closeStable() {
    this.store.leaveStable();
    this.phase.set('intro');
    requestAnimationFrame(() => this.editButton()?.nativeElement.focus({ preventScroll: true }));
  }
  protected chooseRace() {
    this.stopTimers();
    this.countdown.set(null);
    this.music.play(RACE_MUSIC, 0);
    this.phase.set('intro');
  }
  protected visibilityChanged() {
    if (this.phase() !== 'racing' || this.race().done) return;
    if (this.document.hidden) this.stopTicker();
    else this.startTicker();
  }
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || this.phase() !== 'racing' || event.metaKey || event.ctrlKey || event.altKey)
      return;
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
    const index = Number(event.key) - 1;
    const choice = this.question().choices[index];
    if (/^[1-4]$/.test(event.key) && choice !== undefined) {
      this.choose(choice);
      event.preventDefault();
    }
  }
  private focusOpenAnswer() {
    const buttons = this.answerButtons().map((ref) => ref.nativeElement);
    const active = this.document.activeElement;
    const open =
      buttons.find(
        (button) => button === active && button.getAttribute('aria-disabled') !== 'true',
      ) ?? buttons.find((button) => button.getAttribute('aria-disabled') !== 'true');
    open?.focus({ preventScroll: true });
  }
  private flashFeedback(feedback: Feedback, ms = FEEDBACK_MS) {
    this.feedback.set(feedback);
    this.timers.push(
      setTimeout(() => {
        if (this.feedback() === feedback) this.feedback.set({ kind: 'idle' });
      }, ms),
    );
  }
  private flash(flag: { set(value: boolean): void }, ms: number) {
    flag.set(true);
    this.timers.push(setTimeout(() => flag.set(false), ms));
  }
  private stopTimers() {
    this.whenSceneShows.cancel();
    this.stopTicker();
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
  }
}
