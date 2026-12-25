import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DragonFace, Emblem, Icon, SoundToggle } from '@feenland/ui';
import { type Dragon, dragonById } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LocaleService } from '../../core/locale';
import { localQuestion, questionWords } from '../../core/practice';
import { togetherText } from '../../core/together';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { SpriteFace } from '../../shared/sprite-face';
import { TogetherPicture } from '../../shared/together-picture';
import { SceneLoading, whenSceneShows } from '../../shared/three/scene-loading';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import {
  answerTug,
  grumbling,
  matchOver,
  mayAnswer,
  nextRound,
  pass,
  type Seat,
  SEATS,
  SHOW_SECONDS,
  startTug,
  sumsOf,
  TO_WIN,
  type Tug,
  TUG_SUMS,
  type TugMode,
} from './tug';
import type { TugFrame } from './tug-frame';
import { tugText, type TugMessageKey } from './tug-messages';
import { TUG_MUSIC } from './tug-music';
import { type Solved, TugPanel } from './tug-panel';
import { TugScene } from './tug-scene';
import { TogetherStore } from './tug-setup';
import { TugSounds } from './tug-sounds';

/** The round's clock. */
const TICK_MS = 50;
/** A tab that was away does not play on by itself. */
const MAX_TICK = 0.25;
const COUNT_MS = 700;
/** The splash and the banner have their moment before the next round or the result. */
const ROUND_MS = 3400;
const SPLASH_MS = 700;
const CALLOUT_MS = 1300;
/** The rope is this near the puddle: the band plays everything it has. */
const CLOSE = 0.6;
const KEYS: readonly (readonly string[])[] = [
  ['1', '2', '3', '4'],
  ['7', '8', '9', '0'],
];

type Phase = 'setup' | 'ready' | 'pulling' | 'round-won' | 'finished';

/**
 * Play together: two children, one device, one rope. Each picks a dragon and the sums that suit
 * them, and pulls with every right answer: against each other, or both against Grumble. Nobody
 * is scored: no stars, nothing in the diary of sums, since two children share one player here.
 */
@Component({
  selector: 'app-together',
  imports: [
    DragonFace,
    Emblem,
    GameHeader,
    Icon,
    RouterLink,
    SoundToggle,
    SpriteFace,
    ThreeStage,
    TogetherPicture,
    TugPanel,
    TugScene,
  ],
  providers: [GameMusic, TugSounds],
  templateUrl: './together.html',
  styleUrls: ['./together.css', './together-play.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class Together {
  protected readonly i = inject(LocaleService);
  protected readonly store = inject(TogetherStore);
  protected readonly sounds = inject(TugSounds);
  private readonly hatchery = inject(HatcheryStore);
  private readonly music = inject(GameMusic);
  private readonly scenes = inject(SceneLoading);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly whenSceneShows = whenSceneShows();

  protected readonly title = computed(() => togetherText(this.i.locale(), 'title'));
  protected readonly seats = SEATS;
  protected readonly keys = KEYS;
  protected readonly roundSlots = Array.from({ length: TO_WIN }, (_, index) => index + 1);
  protected readonly stepSlots = TUG_SUMS.map((_, index) => index);

  protected readonly mode = computed(() => this.store.setup().mode);
  protected readonly dragons = computed<readonly [Dragon, Dragon]>(() => {
    const [left, right] = this.store.setup().seats;
    return [dragonById(left.dragon)!, dragonById(right.dragon)!];
  });
  protected readonly names = computed(() =>
    this.dragons().map((dragon) => this.hatchery.name(dragon)),
  );
  protected readonly steps = computed(() =>
    this.store.setup().seats.map(({ kind }) => TUG_SUMS.findIndex((sums) => sums.kind === kind)),
  );
  private readonly signs = computed(() => questionWords((key) => this.i.t(key)));
  /** A sum with the signs of the child's school. */
  protected readonly words = computed(() => {
    const signs = this.signs();
    return (text: string) => localQuestion(text, signs);
  });

  protected readonly phase = signal<Phase>('setup');
  protected readonly tug = signal<Tug>(this.fresh());
  /** The sum each side has just solved, on show for a moment. */
  protected readonly solved = signal<readonly [Solved | null, Solved | null]>([null, null]);
  protected readonly counting = signal(0);
  protected readonly callout = signal<TugMessageKey | null>(null);
  protected readonly paused = signal(false);
  protected readonly playing = computed(() => this.phase() !== 'setup');
  protected readonly pulls = computed(
    () => [this.tug().sides[0].right, this.tug().sides[1].right] as const,
  );

  /** Changes only when something moves, not with every tick of the clock. */
  protected readonly frame = computed<TugFrame>(
    () => {
      const tug = this.tug();
      const phase = this.phase();
      const dragons = this.dragons();
      const puller = (seat: Seat) => ({
        dragon: dragons[seat],
        form: this.hatchery.stage(dragons[seat]),
        outfit: this.hatchery.outfit(dragons[seat]),
      });
      const over = phase === 'round-won' || phase === 'finished';
      return {
        mode: this.mode(),
        phase: over ? 'won' : phase,
        pullers: [puller(0), puller(1)],
        rope: tug.rope,
        pulls: this.pulls(),
        slips: [tug.sides[0].slips, tug.sides[1].slips],
        together: tug.together,
        grumbling: grumbling(tug.time),
        winner: tug.winner,
      };
    },
    { equal: sameFrame },
  );
  protected readonly loadWorld = earlyWorld<TugFrame>(() =>
    import('./tug-world').then((m) => m.TugWorld),
  );

  protected readonly result = computed<{ title: string; help: string } | null>(() => {
    const tug = this.tug();
    if (tug.winner === null || (this.phase() !== 'round-won' && this.phase() !== 'finished'))
      return null;
    const over = matchOver(tug);
    const name = this.names()[tug.winner];
    const team = tug.mode === 'team';
    const title = over
      ? team
        ? this.t(tug.winner === 0 ? 'matchUs' : 'matchGrumble')
        : this.t('matchTo', { name })
      : team
        ? this.t(tug.winner === 0 ? 'roundUs' : 'roundGrumble')
        : this.t('roundTo', { name });
    const help =
      !over && tug.wins[0] === tug.wins[1]
        ? this.t('tie')
        : over && team && tug.winner === 1
          ? this.t('matchGrumbleHelp')
          : '';
    return { title, help };
  });

  private readonly again = viewChild<ElementRef<HTMLElement>>('again');
  private readonly goOn = viewChild<ElementRef<HTMLElement>>('goOn');
  private clock?: ReturnType<typeof setInterval>;
  private last = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private calloutTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
    effect(() => {
      if (this.paused()) this.music.pause();
      else this.music.resume();
    });
    effect(() => {
      const close = this.phase() === 'pulling' && Math.abs(this.tug().rope) > CLOSE;
      const phase = this.phase();
      // The fanfare stopped the band; it starts again with the next match or the setup.
      if (phase === 'finished') return;
      const level = close ? 2 : phase === 'setup' ? 0 : 1;
      untracked(() => this.music.play(TUG_MUSIC, level));
    });
  }

  protected t(key: TugMessageKey, values: Record<string, string | number> = {}) {
    return tugText(this.i.locale(), key, values);
  }
  protected example(seat: Seat) {
    return this.words()(sumsOf(this.store.setup().seats[seat].kind).example);
  }
  /** The sum for a screen reader, a hidden number read as a pause. */
  protected spoken(seat: Seat) {
    const { text } = this.tug().sides[seat].sum;
    return `${this.names()[seat]}. ${this.t('question', { q: this.words()(text).replace('?', '…') })}`;
  }
  /** Whether a side may answer now: never while the sum it has just solved is still on show. */
  protected open(seat: Seat) {
    if (this.phase() !== 'pulling' || this.paused() || this.solved()[seat]) return false;
    return mayAnswer(this.tug(), seat);
  }
  /** The very first sum hops, for a child who has never seen this. */
  protected hint(seat: Seat) {
    const side = this.tug().sides[seat];
    return this.phase() === 'pulling' && !side.right && !side.slips;
  }
  protected winsLabel(end: Seat) {
    const team = this.mode() === 'team';
    const name = team ? this.t(end === 0 ? 'us' : 'grumble') : this.names()[end];
    return this.t('roundsWon', { name, n: this.tug().wins[end], total: TO_WIN });
  }

  protected chooseMode(mode: TugMode) {
    this.store.choose(mode);
    this.sounds.play('pick');
  }
  protected turnDragon(seat: Seat, by: 1 | -1) {
    this.store.turnDragon(seat, by);
    this.sounds.play('pick');
  }
  protected turnSums(seat: Seat, by: 1 | -1) {
    this.store.turnSums(seat, by);
    this.sounds.play('pick');
  }

  protected start() {
    this.stop();
    this.paused.set(false);
    this.tug.set(this.fresh());
    this.countIn();
    this.document.defaultView?.scrollTo?.({ top: 0 });
  }

  protected toSetup() {
    this.stop();
    this.paused.set(false);
    this.tug.set(this.fresh());
    this.phase.set('setup');
  }

  protected pause() {
    if (this.phase() !== 'pulling' && this.phase() !== 'ready') return;
    this.stop();
    this.solved.set([null, null]);
    this.callout.set(null);
    this.paused.set(true);
    this.focus(() => this.goOn());
  }

  protected resume() {
    this.paused.set(false);
    // Both get ready again; the rope stands where it stood.
    this.countIn();
  }

  protected answer(seat: Seat, value: number) {
    const before = this.tug();
    if (!this.open(seat)) return;
    const next = answerTug(before, seat, value);
    if (next === before) return;
    const side = next.sides[seat];
    if (side.right > before.sides[seat].right) {
      this.show(seat, { sum: before.sides[seat].sum });
      this.after(SHOW_SECONDS * 1000, () => this.show(seat, null));
      if (next.together > before.together) {
        this.sounds.play('together');
        this.say('together');
      } else this.sounds.pull(seat, side.row);
    } else this.sounds.slip(seat);
    this.move(next);
  }

  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape' && this.playing()) {
      if (this.paused()) this.resume();
      else this.pause();
      return;
    }
    for (const seat of SEATS) {
      const at = KEYS[seat].indexOf(event.key);
      if (at < 0 || !this.open(seat)) continue;
      event.preventDefault();
      this.answer(seat, this.tug().sides[seat].sum.choices[at]);
    }
  }

  protected visibilityChanged() {
    if (this.document.visibilityState === 'hidden') this.pause();
  }

  private fresh() {
    const { mode, seats } = this.store.setup();
    return startTug(mode, [seats[0], seats[1]]);
  }

  private countIn() {
    this.phase.set('ready');
    this.solved.set([null, null]);
    this.callout.set(null);
    this.counting.set(3);
    if (this.document.visibilityState === 'hidden') {
      this.pause();
      return;
    }
    this.whenSceneShows(() => this.count(3));
  }

  private count(n: number) {
    this.counting.set(n);
    this.sounds.countIn(n === 0);
    if (n > 0) {
      this.after(COUNT_MS, () => this.count(n - 1));
      return;
    }
    this.phase.set('pulling');
    this.say('go');
    this.last = Date.now();
    this.clock = setInterval(() => this.tick(), TICK_MS);
  }

  private tick() {
    const now = Date.now();
    const seconds = Math.min(MAX_TICK, (now - this.last) / 1000);
    this.last = now;
    if (this.scenes.active()) return;
    const before = this.tug();
    const next = pass(before, seconds);
    const mood = grumbling(next.time);
    if (next.mode === 'team' && mood !== grumbling(before.time) && mood !== 'rest') {
      this.sounds.play(mood);
      this.say(mood);
    }
    this.move(next);
  }

  /** The rope moved; somebody may be in the puddle now. */
  private move(next: Tug) {
    this.tug.set(next);
    if (next.winner === null || this.phase() !== 'pulling') return;
    clearInterval(this.clock);
    const over = matchOver(next);
    this.phase.set('round-won');
    this.callout.set(null);
    this.after(SPLASH_MS, () => this.sounds.play('splash'));
    if (!over) {
      this.after(ROUND_MS, () => {
        this.tug.set(nextRound(this.tug()));
        this.countIn();
      });
      return;
    }
    this.after(SPLASH_MS + 400, () => {
      if (next.mode === 'team' && next.winner === 1) this.music.nearly();
      else this.music.win(3);
      this.phase.set('finished');
      this.solved.set([null, null]);
      this.focus(() => this.again());
    });
  }

  private show(seat: Seat, solved: Solved | null) {
    this.solved.update(([left, right]) => (seat === 0 ? [solved, right] : [left, solved]));
  }

  private say(key: TugMessageKey) {
    clearTimeout(this.calloutTimer);
    this.callout.set(key);
    this.calloutTimer = setTimeout(() => this.callout.set(null), CALLOUT_MS);
  }

  private focus(target: () => ElementRef<HTMLElement> | undefined) {
    afterNextRender(() => target()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }

  private after(ms: number, run: () => void) {
    this.timers.push(setTimeout(run, ms));
  }

  private stop() {
    clearInterval(this.clock);
    clearTimeout(this.calloutTimer);
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
    this.whenSceneShows.cancel();
  }
}

/** Two frames the scene would draw the same. */
function sameFrame(a: TugFrame, b: TugFrame): boolean {
  const same = (key: keyof TugFrame) => a[key] === b[key];
  return (
    (['mode', 'phase', 'rope', 'together', 'grumbling', 'winner'] as const).every(same) &&
    SEATS.every(
      (seat) =>
        a.pulls[seat] === b.pulls[seat] &&
        a.slips[seat] === b.slips[seat] &&
        a.pullers[seat].dragon === b.pullers[seat].dragon &&
        a.pullers[seat].form === b.pullers[seat].form &&
        a.pullers[seat].outfit === b.pullers[seat].outfit,
    )
  );
}
