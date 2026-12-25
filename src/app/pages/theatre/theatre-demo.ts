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
} from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { type TheatreDemoKey, theatreDemoText } from './theatre-demo-text';
import type { TheatreFrame } from './theatre-frame';
import type { DemoKind } from './theatre-levels';
import { planOf, type StoryNumbers, sumOf, type Told } from './theatre-rounds';
import { TheatrePlan } from './theatre-plan';
import { playOf, type PlayId } from './theatre-plays';
import { TheatreScene } from './theatre-scene';
import { performanceOf } from './theatre-script';
import { type Plan, type Sum, sum, sumKey, sumText, sumValue } from './theatre-sums';

/** What a film is made of. The story and its numbers are made up and always the same. */
interface DemoSet {
  readonly told: Told;
  readonly plans: readonly Plan[];
  readonly sums: readonly Sum[];
  readonly make: boolean;
}

const film = (
  play: PlayId,
  numbers: StoryNumbers,
  plans: readonly Plan[],
  sums: readonly Sum[],
  make = false,
): DemoSet => ({ told: { play, numbers, sum: sumOf(play, numbers) }, plans, sums, make });

const plus = (a: number, b: number) => sum(a, '+', b);
const minus = (a: number, b: number) => sum(a, '−', b);
const times = (a: number, b: number) => sum(a, '×', b);

const SETS: Readonly<Record<DemoKind, DemoSet>> = {
  together: film('joinDucks', { a: 4, b: 2 }, ['away', 'together'], [minus(4, 2), plus(4, 2)]),
  away: film('awayLadybirds', { a: 5, b: 2 }, ['away', 'together'], [minus(5, 2), plus(5, 2)]),
  before: film('beforeLadybirds', { a: 4, b: 3 }, ['together', 'away'], [plus(4, 3), minus(4, 3)]),
  compare: film(
    'diffApples',
    { a: 6, b: 4 },
    ['together', 'away', 'compare'],
    [plus(6, 4), minus(6, 4)],
  ),
  groups: film(
    'groupsAcorns',
    { a: 3, b: 2 },
    ['together', 'groups', 'away'],
    [plus(3, 2), times(3, 2), minus(3, 2)],
  ),
  share: film(
    'shareCookies',
    { a: 6, b: 2 },
    ['share', 'away', 'groups'],
    [minus(6, 2), sum(6, '÷', 2), plus(6, 2)],
  ),
  two: film(
    'twoDucks',
    { a: 5, b: 3, c: 2 },
    ['away-together', 'together-away'],
    [
      { nums: [5, 3, 2], ops: ['−', '+'] },
      { nums: [5, 3, 2], ops: ['+', '−'] },
    ],
  ),
  make: film('groupsBalls', { a: 2, b: 3 }, ['together', 'groups', 'away'], [], true),
};

export function demoSet(kind: DemoKind): DemoSet {
  return SETS[kind];
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: TheatreDemoKey;
  readonly ms: number;
  /** The move of the story on stage; -1 is the ending. */
  readonly beat: number;
  /** What the strip under the stage shows, and whether the finger taps the right card. */
  readonly strip: 'none' | 'plans' | 'sums' | 'answer';
  readonly tap: boolean;
  readonly curtain: boolean;
}

/** The film's pictures: the story, then the taps, then the ending, where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const { told, make } = SETS[kind];
  const beats = performanceOf(told).story;
  const last = beats.length - 1;
  const step = (
    caption: TheatreDemoKey,
    ms: number,
    beat: number,
    more: Partial<DemoStep> = {},
  ): DemoStep => ({ caption, ms, beat, strip: 'none', tap: false, curtain: false, ...more });
  // The film is brisker than the stage: its numbers are small.
  const acted = beats.map((beat, index) =>
    step('capWatch', Math.round(beat.seconds * (index < last ? 780 : 600)), index),
  );
  const answer = [
    step('capAnswer', 1200, last, { strip: 'answer' }),
    step('capAnswer', 1300, last, { strip: 'answer', tap: true }),
    step('capEnd', 2600, -1, { strip: 'answer', tap: true }),
  ];
  if (make)
    return [
      step('capMake', 1700, 0, { strip: 'plans', curtain: true }),
      step('capMake', 1500, 0, { strip: 'plans', tap: true, curtain: true }),
      ...acted,
      ...answer,
    ];
  return [
    ...acted,
    step('capPlan', 1300, last, { strip: 'plans' }),
    step('capPlan', 1300, last, { strip: 'plans', tap: true }),
    step('capSum', 1300, last, { strip: 'sums' }),
    step('capSum', 1300, last, { strip: 'sums', tap: true }),
    ...answer,
  ];
}

/**
 * A short film of the game played with its own stage: the puppets act a tiny story, a finger taps
 * what happens, the sum and the answer, and the puppets play the ending. It plays once by itself,
 * rests on the last picture and holds while it is scrolled away. Under calm motion it does not
 * play: the button shows the next still picture.
 */
@Component({
  selector: 'app-theatre-demo',
  imports: [FilmCaption, FilmControls, TheatrePlan, TheatreScene],
  template: `
    <div class="film" aria-hidden="true" [attr.data-strip]="step().strip" [attr.data-kind]="kind()">
      <app-theatre-scene class="film-stage" [frame]="frame()" />
      @if (set().make && step().curtain) {
        <span class="film-sum">{{ line(set().told.sum) }}</span>
      }
      <div class="film-strip">
        @switch (step().strip) {
          @case ('plans') {
            @for (plan of set().plans; track plan) {
              <span class="film-card" [class.chosen]="step().tap && plan === right()">
                <app-theatre-plan [plan]="plan" />
              </span>
            }
          }
          @case ('sums') {
            @for (sum of set().sums; track $index) {
              <span class="film-card" [class.chosen]="step().tap && isRight(sum)">{{
                line(sum)
              }}</span>
            }
          }
          @case ('answer') {
            <span class="film-card wide" [class.chosen]="step().tap"
              >{{ line(set().told.sum) }} = <b>{{ step().tap ? answer() : '?' }}</b></span
            >
          }
        }
        @if (step().strip !== 'none' && step().beat >= 0) {
          <svg
            class="finger"
            viewBox="0 0 28 37"
            [class.tapping]="step().tap"
            [style.left.%]="fingerAt()"
          >
            <path
              d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
            />
          </svg>
        }
      </div>
    </div>
    <div class="film-foot">
      <ui-film-caption
        class="film-caption"
        aria-hidden="true"
        [text]="t(step().caption)"
        [all]="captions()"
      />
      <ui-film-controls
        [count]="captions().length - 1"
        [current]="chapter()"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(set().make ? 'summaryMake' : 'summary') }}</p>
  `,
  styleUrl: './theatre-demo.css',
})
export class TheatreDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly set = computed(() => demoSet(this.kind()));
  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly right = computed(() => planOf(this.set().told.play));
  protected readonly answer = computed(() => sumValue(this.set().told.sum));
  protected readonly captions = computed(() =>
    [...new Set(this.steps().map((step) => step.caption))].map((key) => this.t(key)),
  );

  /** One dot per caption, not per picture: watch, choose, answer. */
  protected readonly chapter = computed(
    () => this.captions().indexOf(this.t(this.step().caption)) + 1,
  );

  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((step) => step.ms), {
    autoplay: false,
  });
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly step = computed(() => this.steps()[this.shown()]);

  protected readonly frame = computed<TheatreFrame>(() => {
    const { told } = this.set();
    const { story, ending } = performanceOf(told);
    const step = this.step();
    return {
      story: 0,
      place: playOf(told.play).place,
      tableau: (story[step.beat] ?? ending.at(-1)!).tableau,
      asked: '?',
      curtain: step.curtain,
      patience: null,
      timed: false,
      restless: false,
      golden: false,
      finale: false,
      finished: false,
      cheers: step.beat < 0 ? 1 : 0,
      slips: 0,
    };
  });

  /** The finger waits at the side and moves onto the right card; the numbers are made up. */
  protected readonly fingerAt = computed(() => {
    const step = this.step();
    if (!step.tap) return 92;
    const { plans, sums } = this.set();
    const at = (index: number, count: number) => ((index + 0.5) / count) * 100;
    if (step.strip === 'plans') return at(plans.indexOf(this.right()), plans.length);
    if (step.strip === 'sums')
      return at(
        sums.findIndex((sum) => this.isRight(sum)),
        sums.length,
      );
    return 60;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    let seen: DemoKind | null = null;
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
      const element = this.host.nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      const onMotion = () => this.reduced.set(!!query?.matches);
      onMotion();
      query?.addEventListener?.('change', onMotion);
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
      views?.observe(element);
      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        views?.disconnect();
      });
    });
  }

  protected isRight(choice: Sum) {
    return sumKey(choice) === sumKey(this.set().told.sum);
  }
  protected line(choice: Sum) {
    return sumText(choice, { times: this.i.t('theatreTimes'), share: this.i.t('divide') });
  }
  protected t(key: TheatreDemoKey) {
    return theatreDemoText(this.i.locale(), key);
  }
  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
