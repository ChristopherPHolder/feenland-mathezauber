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
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
import { fractionWords } from '../../core/fraction-words';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { CollectionRow, Icon, LevelRow, PaceChooser, PlayBar, TimeTrack } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { whenSceneShows } from '../../shared/three/scene-loading';
import { StarBridge } from './star-bridge';
import { readFraction, StarNumber } from './star-number';
import type { ConstellationId } from './star-constellations';
import { BRIDGE, FrameTick, StarFrame } from './star-frame';
import {
  catchPoints,
  COMET_STREAK,
  createRound,
  encoreItem,
  fallSeconds,
  hasSmallNet,
  FINALE_LENGTH,
  isMastered,
  landmarkHint,
  MAX_ENCORES,
  middleOf,
  roundStars,
  share,
  STAR_PACES,
  StarItem,
  StarPace,
  starPosition,
  starStage,
  starStages,
  stardust,
  tryCatch,
  whereabouts,
  withEncore,
  ALL_CONSTELLATIONS,
  numberText,
} from './star-levels';
import { pictureName, starText, StarMessageKey } from './star-messages';
import { StarDemo } from './star-demo';
import { GUIDE_KEY, GUIDED_CATCHES, IDLE_GUIDE } from './star-guide';
import { StarPicture } from './star-picture';
import { StarReward } from './star-reward';
import { StarScores } from './star-scores';
import { StarSounds } from './star-sounds';
import { STARS_MUSIC } from './stars-music';

type Phase = 'falling' | 'caught' | 'bounced' | 'complete';

/** Which way the last miss was off, and whether it was a near miss or far off. */
interface Cue {
  readonly direction: 'further' | 'back';
  readonly far: boolean;
}

/** Where a missed catch landed on the bridge, and which way the star was from there. */
interface Try {
  readonly at: number;
  readonly direction: 'further' | 'back';
}

interface Round {
  readonly items: readonly StarItem[];
  readonly index: number;
  /** Nova's lantern net along the bridge, from 0 to 1. */
  readonly net: number;
  /** Misses on this star: they bring the direction cue, then the landmark card. */
  readonly misses: number;
  readonly cue: Cue | null;
  /** Where the missed catches on this star landed: marks on the bridge to close in from. */
  readonly tries: readonly Try[];
  /** Stars that came back this round after taking several tries. */
  readonly encores: number;
  /** Options already tried on a landed star or a pair: they stay greyed out. */
  readonly wrong: readonly number[];
  /** How far this star has fallen, from 0 to 1. */
  readonly fall: number;
  readonly firstTries: number;
  readonly score: number;
  readonly gain: number;
  readonly golden: boolean;
  readonly goldenCount: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly phase: Phase;
  readonly lit: number;
  readonly catches: number;
  readonly goldens: number;
  readonly bounces: number;
  /** Nova has moved since this star appeared: the hop moves on to Catch!. */
  readonly moved: boolean;
  readonly drained: number;
  readonly completes: number;
}

interface Status {
  readonly key: StarMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly StarMessageKey[];
}

/** How long a catch, a bounce and the finished picture stay on screen before moving on. */
const CATCH_DELAY = 1500;
const BOUNCE_DELAY = 900;
const COMPLETE_DELAY = 2400;
/** Keyboard steps along the bridge: 1/50 of it, or 1/10 with Shift. */
const STEP = 1 / 50;
const BIG_STEP = 1 / 10;
/** The stardust runs low once a star has used this share of it, and is nearly gone at the next. */
const LOW_DUST = 0.75;
const LAST_DUST = 0.9;

@Component({
  selector: 'app-star-catcher',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    GameHeader,
    ThreeStage,
    StarBridge,
    StarDemo,
    StarNumber,
    StarPicture,
    StarReward,
    PaceChooser,
    PlayBar,
    TimeTrack,
  ],
  providers: [GameMusic, StarSounds],
  templateUrl: './star-catcher.html',
  styleUrls: ['./star-catcher.css', './star-catcher-play.css', './star-catcher-guide.css'],
  host: { '(document:visibilitychange)': 'visibilityChanged()' },
})
export class StarCatcher {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(StarSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(StarScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = starStages.length;
  protected readonly bridge = BRIDGE;
  protected readonly stage = computed(
    () => starStage(this.params()?.get('id')) ?? starStage('star-catcher-1')!,
  );
  protected readonly levelId = computed(() => `star-catcher-${this.stage().stage}`);
  protected readonly position = computed(() => starPosition(this.stage()));
  protected readonly levelLinks = starStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `star-catcher-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = starStages[this.position()];
    return next ? ['/adventure', `star-catcher-${next.stage}`] : null;
  });
  /** Stars before the finale: the level's own, and any that came back after a miss. */
  protected readonly count = computed(
    () => this.round().items.filter((item) => !item.finale).length,
  );
  protected readonly finaleLength = FINALE_LENGTH;

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** The finish card is up: the round is over and the picture has been admired. */
  protected readonly finished = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = STAR_PACES;
  protected readonly pace = signal<StarPace>(this.scores.pace());
  protected readonly timed = computed(() => this.pace() !== 'off');
  protected readonly status = signal<Status | null>(null);
  protected readonly newBest = signal(false);
  /** The first few catches on a device, and any wait of 6 s, show what to tap next. */
  private readonly guidedCatches = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guidedCatches.count() < GUIDED_CATCHES);
  private readonly idle = signal(false);
  /** The "how to play" film is open in its dialog: the star holds still. */
  protected readonly howToOpen = signal(false);
  /** What hops next: Nova's handle, then Catch!, or the answer buttons. Never one answer. */
  protected readonly guide = computed<'handle' | 'catch' | 'options' | null>(() => {
    if (!(this.learning() || this.idle()) || !this.falling() || this.howToOpen()) return null;
    // After a slip the buttons left could be just the answer, so they stop hopping.
    if (this.item().kind !== 'place')
      return guideMayRingChoices(this.round().wrong) ? 'options' : null;
    return this.round().moved ? 'catch' : 'handle';
  });

  protected readonly item = computed(() => {
    const round = this.round();
    return round.items[Math.min(round.index, round.items.length - 1)];
  });
  protected readonly line = computed(() => this.item().line);
  /** The rules of this star: the level's, or on the last level those of its own bridge. */
  protected readonly rule = computed(() => this.item().as ?? this.stage());
  protected readonly falling = computed(
    () => this.started() && !this.finished() && this.round().phase === 'falling',
  );
  protected readonly finale = computed(() => this.item().finale);
  /** This round is played with the small net: the level had three stars when it began. */
  protected readonly sharp = linkedSignal<boolean>(() => {
    this.stage();
    return untracked(() => this.hasThreeStars());
  });
  /** Nova holds the small net for this try. */
  protected readonly smallNet = computed(
    () => this.item().kind === 'place' && hasSmallNet(this.sharp(), this.round().misses),
  );
  protected readonly comet = computed(() => this.round().streak >= COMET_STREAK);
  protected readonly stardustLeft = computed(() =>
    this.timed() ? stardust(this.round().fall) : 0,
  );
  /** The stardust is nearly spent: the trail flickers. */
  protected readonly low = computed(
    () => this.timed() && this.round().fall >= LOW_DUST && this.stardustLeft() > 0,
  );
  /** Seconds until the star reaches the bridge. */
  protected readonly secondsLeft = computed(() =>
    Math.ceil((1 - this.round().fall) * fallSeconds(this.pace(), this.rule().sums)),
  );
  protected readonly stars = computed(() =>
    roundStars(this.round().firstTries, this.round().items.length),
  );
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stars()),
    ...roundCounts(this.round().firstTries, this.round().items.length),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly starSlots = [1, 2, 3];
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly collection = computed(() => this.scores.constellations());
  protected readonly allConstellations = ALL_CONSTELLATIONS;
  protected readonly progressDots = computed(() =>
    Array.from({ length: this.round().items.length }, (_, index) => index),
  );

  /** The posts on this star's bridge, with faded ones back after the second miss. */
  protected readonly ticks = computed<readonly FrameTick[]>(() => {
    const line = this.line();
    const ticks: FrameTick[] = line.ticks.map((tick) => ({
      at: share(line, tick.value),
      label: tick.labelled ? this.say(tick.value) : line.look === 'steps' ? '' : null,
      hint: false,
    }));
    if (line.mystery) ticks.push({ at: 1, label: '?', hint: false });
    if (this.round().misses >= 2 && this.item().kind === 'place')
      for (const value of line.hintTicks)
        ticks.push({ at: share(line, value), label: null, hint: true });
    return ticks;
  });

  /** What the star asks beside the board, with the star's number or sum shown big. */
  protected readonly question = computed(() => {
    const item = this.item();
    const plain = (lead: string, help: string) => ({ before: lead, big: '', after: '', help });
    if (item.kind === 'landed') return plain(this.t('askLanded'), this.t('askLandedHelp'));
    if (item.kind === 'compare') return plain(this.t('askCompare'), this.t('askCompareHelp'));
    if (item.between) {
      const values = { a: item.between[0], b: item.between[1] };
      return plain(this.t('askMiddle', values), this.t('askMiddleHelp', values));
    }
    const sums = this.rule().sums;
    const jump = item.from !== undefined;
    const ask = jump ? 'askJump' : sums ? 'askSum' : 'askPlace';
    const [before, after = ''] = this.t(ask, jump ? { a: item.from! } : {}).split('{n}');
    return { before, big: item.label, after, help: this.askHelp() };
  });

  /** The line under the question: what is special about this bridge, never what to answer. */
  private askHelp() {
    const { line } = this.item();
    const ends = { a: this.say(line.min), b: this.say(line.max) };
    if (line.mystery) return this.t('mysteryEnd', { n: this.i.format(line.unit) });
    switch (line.look) {
      case 'frog':
        return this.t('askJumpHelp');
      case 'piece':
        return this.t('askPieceHelp', ends);
      case 'zoom':
        return this.t('askZoomHelp', ends);
      case 'steps':
        return this.t('askStepsHelp');
      case 'parts':
        return this.t('askPartsHelp');
    }
    return this.rule().sums ? this.t('askSumHelp') : '';
  }

  /** A number of this star's bridge as the child reads it: 1 000, −4 or 3/4. */
  protected say(value: number) {
    return numberText(this.line(), value, (n) => this.i.format(n));
  }

  /** The same for the live text: a fraction in words, because "3 slash 4" says nothing. */
  private sayAloud(value: number) {
    const fraction = readFraction(this.say(value));
    return fraction ? fractionWords(this.i.locale(), fraction) : this.say(value);
  }

  protected readonly landedOptions = computed(() => {
    const item = this.item();
    return item.kind === 'landed' ? item.options : [];
  });
  /** What the two stars of a pair carry. */
  protected readonly pairTexts = computed(() => {
    const item = this.item();
    if (item.kind !== 'compare') return null;
    return item.labels ?? ([this.say(item.pair[0]), this.say(item.pair[1])] as const);
  });
  /** Over Nova, but kept clear of the board's edges so the bubble never squeezes. */
  protected readonly cueLeft = computed(() => {
    const at = (BRIDGE.left + (BRIDGE.right - BRIDGE.left) * this.round().net) * 100;
    return `clamp(120px, ${at}%, calc(100% - 120px))`;
  });
  /** "Nearly! A bit further" or "Much further along!": which way, and roughly how far. */
  protected readonly cueText = computed(() => {
    const cue = this.round().cue;
    return cue ? this.t(cueKey(cue)) : '';
  });

  /** A coarse slider value (0 to 10) so the exact spot is never read out. */
  protected readonly valueStep = computed(() => Math.round(this.round().net * 10));

  /** Where Nova is, for screen readers: about a numbered post, or only a coarse zone. */
  protected readonly valueText = computed(() => {
    const where = whereabouts(this.line(), this.round().net);
    if (where.kind === 'about') return this.t('about', { n: this.say(where.value) });
    const keys = {
      start: 'zoneStart',
      nearStart: 'zoneNearStart',
      beforeHalf: 'zoneBeforeHalf',
      half: 'zoneHalf',
      pastHalf: 'zonePastHalf',
      nearEnd: 'zoneNearEnd',
      end: 'zoneEnd',
    } as const;
    return this.t(keys[where.zone]);
  });

  /** The help card after the second miss: the rule or a landmark question, never the spot. */
  protected readonly help = computed(() => {
    const round = this.round();
    const item = this.item();
    if (round.misses < 2 || round.phase === 'caught' || round.phase === 'complete') return null;
    const line = item.line;
    const ends = { a: this.say(line.min), b: this.say(line.max) };
    if (item.kind === 'landed') {
      const key =
        line.look === 'steps' ? 'hintSteps' : line.look === 'piece' ? 'hintPiece' : 'hintLanded';
      return { text: this.t(key, ends), extras: [] as string[] };
    }
    if (item.kind === 'compare') return { text: this.t(compareHint(item)), extras: [] as string[] };
    const mid = this.say(middleOf(line));
    const text = item.between
      ? this.t('hintMiddleStar', { a: item.between[0], b: item.between[1] })
      : this.t(landmarkHint(this.rule(), line, round.misses), {
          n: item.label,
          mid,
          ...ends,
          ...(item.from !== undefined && { a: item.from }),
        });
    const extras: string[] = [];
    if (line.hintTicks.length) extras.push(this.t('hintTicks'));
    if (round.misses >= 3) extras.push(this.t('hintWider'));
    return { text, extras };
  });

  protected readonly frame = computed<StarFrame>(() => {
    const round = this.round();
    const item = this.item();
    const answered = round.phase === 'caught' || round.phase === 'complete';
    return {
      item: round.index,
      kind: item.kind,
      ticks: this.ticks(),
      label: item.kind === 'place' ? item.label : '',
      pair: this.pairTexts(),
      look: item.line.look,
      frog: this.frog(answered),
      parts: answered ? this.parts() : null,
      landed:
        item.kind === 'landed'
          ? [share(item.line, item.target)]
          : item.kind === 'compare' && answered
            ? item.pair.map((value) => share(item.line, value))
            : [],
      net: round.net,
      fall: round.fall,
      hover: !this.timed(),
      timed: this.timed(),
      stardust: this.timed() ? Math.max(0, 1 - round.fall) : 0.35,
      phase: round.phase,
      golden: round.golden,
      comet: this.comet(),
      small: this.smallNet(),
      low: this.low(),
      finale: item.finale,
      queued: item.finale ? round.items.length - round.index - 1 : 0,
      gain: round.gain,
      constellation: this.stage().constellation,
      lit: round.lit,
      complete: round.phase === 'complete',
      collection: this.collection().filter((id) => id !== this.stage().constellation),
      catches: round.catches,
      goldens: round.goldens,
      bounces: round.bounces,
      drained: round.drained,
      completes: round.completes,
    };
  });
  /** The frog sits where its jump begins; a caught star takes it to where the jump lands. */
  private frog(answered: boolean): StarFrame['frog'] {
    const item = this.item();
    if (item.kind !== 'place' || item.from === undefined) return null;
    const value = answered ? item.target : item.from;
    return { at: share(item.line, value), label: this.say(value) };
  }
  /** What a fraction means on the bridge, to look at once the star is caught. */
  private parts(): StarFrame['parts'] {
    const item = this.item();
    if (item.line.look !== 'parts' || item.kind === 'compare') return null;
    const text = item.kind === 'place' ? item.label : this.say(item.target);
    const fraction = readFraction(text);
    return fraction && { cut: fraction.d, lit: fraction.n };
  }
  protected readonly loadWorld = earlyWorld<StarFrame>(() =>
    import('./star-world').then((m) => m.StarWorld),
  );

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private tick?: ReturnType<typeof setInterval>;
  /** Milliseconds this star has been falling, and when the current stretch started. */
  private fallen = 0;
  private fallFrom = 0;
  private dragging = false;
  private idleTimer?: ReturnType<typeof setTimeout>;
  /** The round's first moment waits until the 3D scene is out from behind its loader. */
  private readonly whenSceneShows = whenSceneShows();

  constructor() {
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    // The lullaby plays softly on the level page.
    effect(() => {
      if (!this.started()) untracked(() => this.music.play(STARS_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.idleTimer);
      clearInterval(this.tick);
    });
  }

  protected t(key: StarMessageKey, values: Record<string, string | number> = {}) {
    return starText(this.i.locale(), key, values);
  }
  protected pictureName(id: ConstellationId) {
    return pictureName(this.i.locale(), id);
  }
  protected levelKey(stage: number) {
    return `starCatcher${stage}` as MessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceHover')
          : this.t('paceSeconds', { n: this.paceSeconds(option.id) }),
    })),
  );

  protected paceSeconds(pace: StarPace) {
    return fallSeconds(pace, this.stage().sums);
  }

  protected selectPace(pace: StarPace) {
    this.pace.set(pace);
    this.scores.rememberPace(pace);
    if (!this.started()) return;
    if (pace === 'off') this.stopFall();
    else if (this.falling()) this.startFall(false);
  }

  protected play() {
    clearTimeout(this.timer);
    this.stopFall();
    this.sharp.set(this.hasThreeStars());
    this.round.set(this.fresh());
    this.status.set(this.sharp() ? { key: 'smallNetStart' } : null);
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.finished.set(false);
    this.started.set(true);
    this.music.play(STARS_MUSIC, 1);
    this.sounds.play('start');
    this.startFall(true);
    this.restartIdle();
    this.focusControl();
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Moving Nova                                                                                */
  /* ---------------------------------------------------------------------------------------- */

  protected setNet(value: number) {
    if (!this.falling() && this.round().phase !== 'bounced') return;
    const net = Math.max(0, Math.min(1, value));
    this.round.update((round) => ({ ...round, net, cue: null, moved: true }));
    this.restartIdle();
  }

  protected pointerDown(event: PointerEvent) {
    if (this.item().kind !== 'place' || event.button > 0) return;
    const track = event.currentTarget as HTMLElement;
    this.dragging = true;
    track.setPointerCapture?.(event.pointerId);
    this.moveTo(event, track);
    track.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true });
    event.preventDefault();
  }

  protected pointerMove(event: PointerEvent) {
    if (!this.dragging) return;
    this.moveTo(event, event.currentTarget as HTMLElement);
  }

  protected pointerUp(event: PointerEvent) {
    this.dragging = false;
    (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
  }

  private moveTo(event: PointerEvent, track: HTMLElement) {
    const rect = track.getBoundingClientRect();
    if (!rect.width) return;
    this.setNet((event.clientX - rect.left) / rect.width);
  }

  /** Arrows move Nova by 1/50 of the bridge, Shift+arrows by 1/10; Enter or Space catches. */
  protected sliderKey(event: KeyboardEvent) {
    const net = this.round().net;
    const step = event.shiftKey ? BIG_STEP : STEP;
    const moves: Record<string, number> = {
      ArrowLeft: net - step,
      ArrowDown: net - step,
      ArrowRight: net + step,
      ArrowUp: net + step,
      PageDown: net - BIG_STEP,
      PageUp: net + BIG_STEP,
      Home: 0,
      End: 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      this.setNet(moves[event.key]);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.catchStar();
    }
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Catching                                                                                   */
  /* ---------------------------------------------------------------------------------------- */

  protected catchStar() {
    const item = this.item();
    const round = this.round();
    if (!this.falling() || item.kind !== 'place') return;
    const result = tryCatch(
      this.rule(),
      item.line,
      item.target,
      round.net,
      round.misses,
      this.sharp(),
    );
    if (result.caught) {
      this.caught({ golden: result.golden, closeness: result.closeness });
      return;
    }
    const cue = { direction: result.direction, far: result.far };
    this.missed(cue);
    this.status.set({ key: cueKey(cue) });
  }

  /** Picks a number for a landed star. */
  protected pickLanded(value: number) {
    const item = this.item();
    if (!this.falling() || item.kind !== 'landed' || this.round().wrong.includes(value)) return;
    if (value === item.target) {
      this.caught({ golden: false, closeness: 0.5 }, { key: 'rightLanded', n: value });
      return;
    }
    this.missed(null, value);
    this.status.set({ key: 'missedLanded' });
  }

  /** Picks the star of a pair that lands further along. */
  protected pickPair(index: number) {
    const item = this.item();
    if (!this.falling() || item.kind !== 'compare' || this.round().wrong.includes(index)) return;
    const further = item.pair[0] > item.pair[1] ? 0 : 1;
    if (index === further) {
      this.caught({ golden: false, closeness: 0.5 }, { key: 'rightCompare', n: item.pair[index] });
      return;
    }
    this.missed(null, index);
    // Of two negative numbers or two fractions the bigger-looking one is often the smaller.
    this.status.set({ key: compareHint(item) === 'hintCompare' ? 'missedCompare' : 'missedPair' });
  }

  private caught(
    result: { golden: boolean; closeness: number },
    news?: { key: 'rightLanded' | 'rightCompare'; n: number },
  ) {
    this.stopFall();
    const round = this.round();
    const item = this.item();
    const firstTry = round.misses === 0;
    const streak = firstTry ? round.streak + 1 : 0;
    // A star that took several tries comes back as a close neighbour a little later.
    const encore = round.misses > 0 && !item.finale && !item.encore && round.encores < MAX_ENCORES;
    const gain = catchPoints({
      firstTry,
      golden: result.golden,
      closeness: result.closeness,
      comet: round.streak >= COMET_STREAK && firstTry,
      finale: item.finale,
      stardust: this.timed() ? stardust(round.fall) : 0,
      small: this.smallNet(),
    });
    this.round.set({
      ...round,
      items: encore
        ? withEncore(round.items, round.index, encoreItem(this.stage(), item))
        : round.items,
      encores: round.encores + (encore ? 1 : 0),
      phase: 'caught',
      firstTries: round.firstTries + (firstTry ? 1 : 0),
      score: round.score + gain,
      gain,
      golden: result.golden,
      goldenCount: round.goldenCount + (result.golden ? 1 : 0),
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      lit: round.lit + 1,
      catches: round.catches + 1,
      goldens: round.goldens + (result.golden ? 1 : 0),
      cue: null,
    });
    if (this.learning()) this.learning.set(this.guidedCatches.add() < GUIDED_CATCHES);
    this.idle.set(false);
    clearTimeout(this.idleTimer);
    const extras: StarMessageKey[] = [];
    if (streak === COMET_STREAK) extras.push('cometLit');
    if (encore) extras.push('encoreNext');
    this.status.set(
      news
        ? { key: news.key, values: { n: this.sayAloud(news.n), p: gain }, extras }
        : { key: result.golden ? 'caughtGolden' : 'caught', values: { n: gain }, extras },
    );
    if (result.golden) this.sounds.play('golden');
    else this.sounds.play('catch', { closeness: result.closeness, streak });
    if (streak === COMET_STREAK) {
      this.sounds.play('comet', { delay: 0.25 });
      this.music.intensity(2);
    }
    this.timer = setTimeout(() => this.advance(), CATCH_DELAY);
    this.focusNext();
  }

  /** A miss keeps the same star: it bounces off the rim and floats back up. */
  private missed(cue: Cue | null, tried?: number) {
    this.restartIdle();
    this.round.update((round) => ({
      ...round,
      phase: 'bounced',
      misses: round.misses + 1,
      cue,
      tries: cue ? [...round.tries, { at: round.net, direction: cue.direction }] : round.tries,
      wrong: tried === undefined ? round.wrong : [...round.wrong, tried],
      streak: 0,
      bounces: round.bounces + 1,
    }));
    this.sounds.play('bounce');
    this.music.intensity(this.finale() ? 2 : 1);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.round.update((round) =>
        round.phase === 'bounced' ? { ...round, phase: 'falling' } : round,
      );
      this.focusControl();
    }, BOUNCE_DELAY);
  }

  /** Moves on to the next star, or finishes the round with the whole picture in the sky. */
  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'caught') return;
    if (round.index + 1 < round.items.length) {
      const index = round.index + 1;
      this.round.set({
        ...round,
        index,
        misses: 0,
        cue: null,
        tries: [],
        wrong: [],
        fall: 0,
        golden: false,
        moved: false,
        phase: 'falling',
      });
      if (index === round.items.findIndex((item) => item.finale)) {
        this.status.set({ key: 'finaleStart' });
        this.sounds.play('finale');
        this.music.intensity(2);
      } else if (round.items[index].encore) {
        this.status.set({ key: 'encoreCount', values: { n: index + 1, total: this.count() } });
        this.sounds.play('appear');
      } else {
        this.status.set(null);
        this.sounds.play('appear');
      }
      this.startFall(true);
      this.restartIdle();
      this.focusControl();
      return;
    }
    this.round.set({ ...round, phase: 'complete', completes: round.completes + 1 });
    this.status.set({
      key: 'drew',
      values: { name: this.t(this.stage().constellation) },
    });
    // The picture draws itself over the winner's fanfare.
    this.sounds.play('constellation');
    const fanfare = this.music.win(this.stars()) / 1000;
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.levelId(), round.score));
    if (this.newBest()) this.sounds.play('best', { delay: fanfare });
    this.scores.draw(this.stage().constellation);
    this.timer = setTimeout(() => this.finish(), COMPLETE_DELAY);
  }

  /** Shows the finish card now instead of waiting. */
  protected finish() {
    clearTimeout(this.timer);
    if (this.round().phase !== 'complete') return;
    this.finished.set(true);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /* ---------------------------------------------------------------------------------------- */
  /* The fall                                                                                   */
  /* ---------------------------------------------------------------------------------------- */

  private hasThreeStars() {
    return this.p.progress().stars?.[this.levelId()] === 3;
  }

  /** The star falls once the sky is in view, not behind its loader. */
  private startFall(fresh: boolean) {
    this.stopFall();
    this.whenSceneShows(() => this.fall(fresh));
  }

  private fall(fresh: boolean) {
    const seconds = fallSeconds(this.pace(), this.rule().sums);
    if (fresh) this.fallen = 0;
    if (!seconds) return;
    if (!fresh) this.fallen = this.round().fall * seconds * 1000;
    this.fallFrom = Date.now();
    const step = () => {
      const round = this.round();
      if (round.phase === 'caught' || round.phase === 'complete') return;
      const fall = Math.min(1, (this.fallen + Date.now() - this.fallFrom) / (seconds * 1000));
      if (fall >= 1 && round.fall < 1) {
        // The star reached the bridge: its stardust is gone, and it waits there to be caught.
        this.round.set({ ...round, fall: 1, drained: round.drained + 1 });
        this.status.set({ key: 'drained' });
        this.sounds.play('drain');
        this.stopFall();
        return;
      }
      // The last of the stardust: the band hurries and the trail sputters, twice.
      this.music.hurry(fall >= LOW_DUST);
      for (const mark of [LOW_DUST, LAST_DUST])
        if (fall >= mark && round.fall < mark) this.sounds.play('low');
      if (fall !== round.fall) this.round.set({ ...round, fall });
    };
    this.tick = setInterval(step, 250);
  }

  private stopFall() {
    this.whenSceneShows.cancel();
    if (this.tick) this.fallen += Date.now() - this.fallFrom;
    clearInterval(this.tick);
    this.tick = undefined;
    this.music.hurry(false);
  }

  /** Opens the "how to play" film; the falling star waits until it is closed. */
  protected openHowTo(dialog: HTMLDialogElement) {
    this.howToOpen.set(true);
    this.stopFall();
    this.music.pause();
    dialog.showModal();
  }

  protected howToClosed() {
    this.howToOpen.set(false);
    this.music.resume();
    if (this.timed() && this.falling() && this.round().fall < 1) this.startFall(false);
    this.restartIdle();
  }

  /** After a quiet 6 s the hop comes back to show what to tap next. */
  private restartIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  protected visibilityChanged() {
    if (!this.timed() || !this.started() || this.finished() || this.howToOpen()) return;
    if (this.document.hidden) this.stopFall();
    else if (this.round().phase !== 'caught' && this.round().fall < 1) this.startFall(false);
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Finishing                                                                                  */
  /* ---------------------------------------------------------------------------------------- */

  protected statusText() {
    const status = this.status();
    if (!status) return '';
    return [status.key, ...(status.extras ?? [])]
      .map((key) => this.t(key, status.values))
      .join(' ');
  }

  protected goldenText() {
    const n = this.round().goldenCount;
    return n === 0
      ? this.t('goldenNone')
      : n === 1
        ? this.t('goldenOne')
        : this.t('goldenMany', { n });
  }

  /** Catch! turns into Next star: focus follows it instead of falling back to the page. */
  private focusNext() {
    requestAnimationFrame(() => {
      const root = this.host.nativeElement;
      const active = this.document.activeElement;
      if (active && active !== this.document.body && root.contains(active)) return;
      root.querySelector<HTMLElement>('.next')?.focus({ preventScroll: true });
    });
  }

  /** Keeps focus on the lantern slider, or on the first answer button for the other stars. */
  private focusControl() {
    requestAnimationFrame(() => {
      const root = this.host.nativeElement;
      const active = this.document.activeElement as HTMLElement | null;
      if (
        active &&
        root.contains(active) &&
        active.matches('[role="slider"], .option:not([disabled])')
      )
        return;
      root
        .querySelector<HTMLElement>('[role="slider"], .option:not([disabled])')
        ?.focus({ preventScroll: true });
    });
  }

  private fresh(): Round {
    return {
      items: createRound(this.stage()),
      index: 0,
      net: 0.5,
      misses: 0,
      cue: null,
      tries: [],
      encores: 0,
      wrong: [],
      fall: 0,
      firstTries: 0,
      score: 0,
      gain: 0,
      golden: false,
      goldenCount: 0,
      streak: 0,
      bestStreak: 0,
      phase: 'falling',
      lit: 0,
      catches: 0,
      goldens: 0,
      bounces: 0,
      drained: 0,
      completes: 0,
      moved: false,
    };
  }
}

/** How to tell two stars apart, by what they carry. */
function compareHint(item: StarItem): StarMessageKey {
  if (item.line.look === 'frost') return 'hintCompareFrost';
  if (item.line.look === 'parts') return 'hintCompareParts';
  return item.kind === 'compare' && item.labels ? 'hintCompareTimes' : 'hintCompare';
}

function cueKey(cue: Cue): StarMessageKey {
  if (!cue.far) return cue.direction;
  return cue.direction === 'further' ? 'furtherFar' : 'backFar';
}
