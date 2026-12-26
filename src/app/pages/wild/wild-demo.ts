import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { seeded } from '../../core/random';
import { demoFilm } from '../../shared/demo-film';
import { type Day, many, runDay } from './wild-day';
import { chainCounts, frameOf, mealSeconds } from './wild-frame';
import { answerOf, change, isLiving, startDay, startPlay, tap, type WildPlay } from './wild-game';
import { GAPS_4, type KindId, type Place, PLACES, WINTERS_4 } from './wild-kinds';
import { onScreen, wildLayout } from './wild-layout';
import { wildText, type WildMessageKey } from './wild-messages';
import { WildPicture } from './wild-picture';
import { WildScene } from './wild-scene';
import { signOf } from './wild-signs';
import { type FilmKind, openRound, type TaskSpec, type WildTask } from './wild-stages';
import { KIND_WORDS } from './wild-words';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: WildMessageKey;
  readonly ms: number;
  readonly play: WildPlay;
  /** On the plus of a kind, on its card, or on the button that begins the day. */
  readonly finger: KindId | 'go' | null;
  readonly day: Day | null;
  readonly meal: number;
  /** The kind that goes is still here. */
  readonly before: boolean;
}

const home = (...kinds: readonly KindId[]): readonly Place[] =>
  PLACES.filter((place) => place.kinds.join() === kinds.join()).slice(0, 1);
const MEADOW = home('clover', 'hare', 'fox');
const FROGS = home('grass', 'grasshopper', 'frog', 'snake');
const TASKS: Readonly<Record<FilmKind, TaskSpec>> = {
  settle: { kind: 'settle', from: MEADOW, hunters: 1, spare: 1 },
  eats: { kind: 'settle', from: home('grass', 'zebra', 'lion'), hunters: 1, spare: 1, eats: 2 },
  fix: { kind: 'fix', from: MEADOW, changes: 1 },
  chain: { kind: 'chain', from: home('grass', 'grasshopper', 'frog') },
  gone: { kind: 'gone', from: FROGS, asks: 'hungry' },
  more: { kind: 'gone', from: FROGS, asks: 'more' },
  gap: { kind: 'gap', from: GAPS_4.filter(({ gap }) => gap === 'grasshopper') },
  between: { kind: 'between', from: MEADOW, hunters: 1, slack: 0 },
  guest: { kind: 'guest', from: MEADOW, spare: 0 },
  bees: { kind: 'settle', from: home('clover', 'bee', 'hare'), hunters: 3, spare: 0 },
  winter: { kind: 'winter', from: WINTERS_4.slice(0, 1) },
};
/** A place like those of the levels, always the same one: the one the captions talk about. */
export function demoTask(kind: FilmKind): WildTask {
  for (let seed = 3; ; seed++) {
    const [task] = openRound({ tasks: [TASKS[kind]] }, seeded(seed));
    if (task!.kind === 'gone' && task!.lost !== 'frog') continue;
    if (task!.kind === 'fix' && many(task!.start, 'hare') !== 1) continue;
    return task!;
  }
}

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startPlay(demoTask(kind));
  let day: Day | null = null;
  let meal = -1;
  const show = (
    caption: WildMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    before = false,
  ) => steps.push({ caption, ms, play, finger, day, meal, before });
  const adds = (caption: WildMessageKey, one: KindId, n: number) => {
    show(caption, 900, one);
    for (let i = 0; i < n; i++) {
      const next = change(play, one, 1);
      if (typeof next !== 'string') play = next;
      show(caption, i < n - 1 ? 450 : 800, one);
    }
  };
  const passes = (today: Day, after: WildMessageKey) => {
    day = today;
    today.meals.forEach((_, n) => {
      meal = n;
      show('capDay', mealSeconds(today, n) * 1000);
    });
    meal = today.meals.length;
    show(after, 2600);
  };
  const goes = () => {
    show('capGo', 1000, 'go');
    const begun = startDay(play);
    play = begun.play;
    passes(begun.day, 'capGood');
  };
  const taps = (caption: WildMessageKey, card: KindId) => {
    show(caption, 1100, card);
    play = tap(play, card).play;
  };
  switch (kind) {
    case 'settle':
      show('capHunter', 1700);
      adds('capPrey', 'hare', 2);
      adds('capPlant', 'clover', 3);
      goes();
      break;
    case 'eats':
      show('capEats', 1900);
      adds('capEatsPrey', 'zebra', 3);
      adds('capGrass', 'grass', 4);
      goes();
      break;
    case 'fix':
      show('capWrong', 1700);
      show('capLook', 2000);
      adds('capChange', 'hare', 1);
      goes();
      break;
    case 'chain':
      show('capGrows', 1300);
      taps('capGrows', 'grass');
      show('capWho', 1100);
      taps('capWho', 'grasshopper');
      show('capWho', 900);
      taps('capWho', 'frog');
      passes(runDay(play.task.kinds, chainCounts(play.task)), 'capChain');
      break;
    case 'gone':
      show('capGone', 1500, null, true);
      show('capGone', 1100);
      taps('capAte', 'snake');
      show('capHungry', 2800);
      break;
    case 'more':
      show('capGone', 1500, null, true);
      show('capGone', 1100);
      taps('capEaten', 'grasshopper');
      show('capMore', 2800);
      break;
    case 'gap':
      show('capGap', 1700);
      show('capGapEats', 2200);
      taps('capGapEats', 'grasshopper');
      passes(runDay(play.task.kinds, chainCounts(play.task)), 'capChain');
      break;
    case 'between':
      show('capScarce', 2000);
      adds('capBetween', 'hare', 2);
      goes();
      break;
    case 'guest':
      show('capHome', 1900, null, true);
      show('capGuest', 1700);
      adds('capGuestPrey', 'hare', 1);
      adds('capGuestPlant', 'clover', 1);
      goes();
      break;
    case 'bees':
      adds('capPlant', 'clover', 4);
      adds('capBee', 'bee', 1);
      adds('capBeeMore', 'bee', 1);
      goes();
      break;
    case 'winter':
      show('capAutumn', 1500);
      taps('capFlies', 'swallow');
      show('capFlies', 1500);
      taps('capSleeps', 'hedgehog');
      show('capSnow', 3200);
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The land takes the upper part, the desk the lower one. */
export const SCENE_HIGH = 278;

const SUMMARY: Readonly<Record<FilmKind, WildMessageKey>> = {
  settle: 'filmSettle',
  eats: 'filmEats',
  chain: 'filmChain',
  gone: 'filmGone',
  more: 'filmMore',
  fix: 'filmFix',
  gap: 'filmGap',
  between: 'filmBetween',
  guest: 'filmGuest',
  bees: 'filmBees',
  winter: 'filmWinter',
};
/** Another film is another place. */
const KINDS = Object.keys(SUMMARY);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-wild-demo',
  imports: [FilmCaption, FilmControls, WildPicture, WildScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-wild-scene [frame]="frame()" [layout]="layout()" [zoom]="1.4" />
        @for (one of bubbles(); track one.key) {
          <div
            class="bubble"
            [class.sign]="one.sign"
            [class.gap]="one.sign === '?'"
            [style.left.px]="one.x"
            [style.top.px]="one.y"
          >
            @if (one.sign) {
              {{ one.sign }}
            } @else {
              <app-wild-picture [kind]="one.food" />
            }
          </div>
        }
        <div class="desk">
          @for (one of cards(); track one.kind) {
            <div
              class="card"
              [class.living]="one.n !== null"
              [class.right]="one.right"
              [style.left.px]="one.x"
              [style.width.px]="one.wide"
            >
              <app-wild-picture [kind]="one.kind" />
              @if (one.n !== null) {
                <b>{{ one.n }}</b>
                @if (!one.fixed) {
                  <i>+</i>
                }
              } @else {
                {{ one.name }}
              }
            </div>
          }
          @if (living()) {
            <div class="go" [class.on]="step().day">
              <svg viewBox="0 0 32 24">
                <path d="M8 20a8 8 0 0 1 16 0zM16 3v4M4.5 8l3 3M27.5 8l-3 3M1 20h3M28 20h3" />
              </svg>
            </div>
          }
        </div>
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </svg>
      </div>
    </div>
    <div class="controls">
      <ui-film-caption
        class="caption"
        aria-hidden="true"
        [all]="captions()"
        [text]="t(step().caption)"
      />
      <ui-film-controls
        [count]="shot(steps().length - 1)"
        [current]="shot(shown())"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './wild-demo.css',
})
export class WildDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);
  protected readonly captions = computed(() => [
    ...new Set(this.steps().map(({ caption }) => this.t(caption))),
  ]);

  /** The device asks for less motion (the Settings switch is `MotionPreference`). */
  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((step) => step.ms), {
    autoplay: false,
  });
  /** Under calm motion the film is a row of stills: this is the one on screen. */
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly step = computed(() => this.steps()[this.shown()]!);
  protected readonly living = computed(() => isLiving(this.step().play.task));
  protected readonly frame = computed(() => {
    const { play, day, meal, before } = this.step();
    const over = !!day && meal >= day.meals.length;
    return frameOf(play, {
      number: KINDS.indexOf(this.kind()),
      // Every meal is a movement of its own, and what comes after it.
      step: meal + 1,
      day,
      meal,
      before,
      mood: over ? 'good' : day ? 'day' : 'calm',
    });
  });
  protected readonly bubbles = computed(() =>
    this.frame().bubbles.map(({ key, food, at }) => {
      const [x, y] = onScreen(this.layout(), [at[0], at[1] + 0.35, at[2]]);
      return { key, x, y, ...signOf(food) };
    }),
  );
  /** The kinds with their plus, or the cards. */
  protected readonly cards = computed(() => {
    const { task, counts, placed, solved } = this.step().play;
    const words = KIND_WORDS[this.i.locale()];
    const alive = isLiving(task);
    const kinds = alive ? task.kinds : task.cards;
    const middle = STAGE.width / 2 - (alive ? 70 : 0);
    // Four of them fit when they stand a little closer.
    const step = Math.min(134, (STAGE.width - (alive ? 140 : 0) - 8) / kinds.length);
    return kinds.map((kind, n) => ({
      kind,
      name: words[kind].name,
      n: alive ? many(counts, kind) : null,
      fixed: alive && !!task.fixed[kind],
      right: placed.includes(kind) || (solved && !alive && answerOf(this.step().play) === kind),
      wide: step - 8,
      x: middle + (n - (kinds.length - 1) / 2) * step,
    }));
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    wildLayout(STAGE.width, SCENE_HIGH, {
      tiers: this.frame().tiers,
      timed: this.kind() === 'gone' || this.kind() === 'gap',
    }),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const point = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (!finger) return point(STAGE.width - 40, STAGE.height + 30);
    if (finger === 'go') return point(STAGE.width - 66, SCENE_HIGH + 76);
    const card = this.cards().find(({ kind }) => kind === finger)!;
    return point(card.x, SCENE_HIGH + (card.n === null ? 60 : 20));
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: FilmKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (seen !== null && seen !== kind) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = kind;
    });
    // Calm motion switched on while the film runs: it stops where it is, as a still.
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        this.still.set(this.player.step());
        if (this.player.playing()) this.player.toggle();
      });
    });
    afterNextRender(() => {
      const element = this.film().nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.reduced.set(!!query?.matches);
      const onMotion = () => this.reduced.set(!!query?.matches);
      query?.addEventListener?.('change', onMotion);

      const measure = (width: number) => {
        if (width > 0) this.scale.set(width / STAGE.width);
      };
      measure(element.getBoundingClientRect().width);
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(([entry]) => measure(entry?.contentRect.width ?? 0));
      sizes?.observe(element);

      // Scrolled out of view the film holds, and plays on when it is back.
      let held = false;
      const views =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              const visible = entry?.isIntersecting ?? true;
              if (!visible && this.player.playing()) {
                held = true;
                this.player.toggle();
              } else if (visible && held) {
                held = false;
                if (!this.calm()) this.player.play();
              }
            });
      views?.observe(this.host.nativeElement);

      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        sizes?.disconnect();
        views?.disconnect();
      });
    });
  }

  /** What happens under one caption is one dot, however much happens. */
  protected shot(step: number) {
    const steps = this.steps();
    return steps.filter(({ caption }, n) => n && n <= step && caption !== steps[n - 1]!.caption)
      .length;
  }
  protected t(key: WildMessageKey) {
    return wildText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
