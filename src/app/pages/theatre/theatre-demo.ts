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
import { type DemoKind, planOf, type StoryNumbers, sumOf, type Told } from './theatre-rounds';
import { TheatrePlan } from './theatre-plan';
import { answerOf, playOf, type PlayId } from './theatre-plays';
import { TheatreScene } from './theatre-scene';
import { performanceOf } from './theatre-script';
import { theatreText } from './theatre-messages';
import { type Plan, type Sum, sum, sumKey, sumText, sumValue } from './theatre-sums';

/** What a film is made of. The story and its numbers are made up and always the same. */
interface DemoSet {
  readonly told: Told;
  readonly plans: readonly Plan[];
  readonly sums: readonly Sum[];
  /** What the child does first: say what happens, or something else that belongs to the level. */
  readonly task: 'plan' | 'make' | 'ask' | 'sum' | 'order' | 'gap';
}
/** The sentences of the film, mixed up as pictures: what is there, what comes, what goes. */
const ORDER = ['away', 'start', 'together'] as const;
const STORY = ['start', 'together', 'away'] as const;

const film = (
  play: PlayId,
  numbers: StoryNumbers,
  plans: readonly Plan[],
  sums: readonly Sum[],
  task: DemoSet['task'] = 'plan',
): DemoSet => ({ told: { play, numbers, sum: sumOf(play, numbers) }, plans, sums, task });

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
  make: film('groupsBalls', { a: 2, b: 3 }, ['together', 'groups', 'away'], [], 'make'),
  ask: film('diffApples', { a: 6, b: 2 }, ['together', 'compare'], [], 'ask'),
  times: film('timesBalls', { a: 2, b: 4 }, [], [plus(2, 4), times(2, 4)], 'sum'),
  rest: film('restBalls', { a: 11, b: 4 }, [], [sum(11, '÷', 4), minus(11, 4)], 'sum'),
  order: film(
    'twoDucks',
    { a: 5, b: 3, c: 2 },
    [],
    [
      { nums: [5, 3, 2], ops: ['+', '−'] },
      { nums: [5, 3, 2], ops: ['−', '+'] },
    ],
    'order',
  ),
  mix: film(
    'mixAcorns',
    { a: 2, b: 3, c: 2 },
    ['together-together', 'groups-together'],
    [
      { nums: [2, 3, 2], ops: ['×', '+'] },
      { nums: [2, 3, 2], ops: ['+', '+'] },
    ],
  ),
  gap: film(
    'gapApples',
    { a: 5, b: 3 },
    ['together', 'away', 'unknown'],
    [minus(5, 3), plus(5, 3)],
    'gap',
  ),
};

export function demoSet(kind: DemoKind): DemoSet {
  return SETS[kind];
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: TheatreDemoKey;
  readonly ms: number;
  /** The move of the story on stage, or another picture of it. */
  readonly beat: number | 'end' | 'given' | 'found';
  /** What the strip under the stage shows, and whether the finger taps the right card. */
  readonly strip: 'none' | 'plans' | 'sums' | 'answer' | 'order';
  /** The picture cards of the story in their places (`order`). */
  readonly placed: number;
  readonly tap: boolean;
  readonly curtain: boolean;
}

/** The film's pictures: the story, then the taps, then the ending, where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const { told, task } = SETS[kind];
  const beats = performanceOf(told).story;
  const last = beats.length - 1;
  const step = (
    caption: TheatreDemoKey,
    ms: number,
    beat: DemoStep['beat'],
    more: Partial<DemoStep> = {},
  ): DemoStep => ({
    caption,
    ms,
    beat,
    strip: 'none',
    placed: 0,
    tap: false,
    curtain: false,
    ...more,
  });
  // The film is brisker than the stage: its numbers are small.
  const acted = beats.map((beat, index) =>
    step(captionOf(kind, beat.line), Math.round(beat.seconds * (index < last ? 780 : 600)), index),
  );
  const answer = [
    step('capAnswer', 1200, last, { strip: 'answer' }),
    step('capAnswer', 1300, last, { strip: 'answer', tap: true }),
    step('capEnd', 2600, 'end', { strip: 'answer', tap: true }),
  ];
  const taps = (
    caption: TheatreDemoKey,
    strip: DemoStep['strip'],
    beat: DemoStep['beat'] = last,
  ) => [step(caption, 1300, beat, { strip }), step(caption, 1300, beat, { strip, tap: true })];
  if (task === 'ask')
    return [...acted.slice(0, -1), ...taps('capAsk', 'plans', 'given'), ...answer];
  if (task === 'sum') return [...acted, ...taps('capSum', 'sums'), ...answer];
  if (task === 'gap')
    return [
      ...acted,
      ...taps('capPlan', 'plans'),
      step('capMissing', 2200, 'found'),
      ...taps('capSum', 'sums', 'found'),
      step('capAnswer', 1000, 'found', { strip: 'answer' }),
      step('capAnswer', 1200, 'found', { strip: 'answer', tap: true }),
      ...answer.slice(-1),
    ];
  if (task === 'order') {
    // Each picture that is tapped into its place is acted at once.
    const rows = ORDER.map((_, line) =>
      acted
        .filter(({ beat }) => beats[beat as number]!.line === line)
        .map((move) => ({ ...move, strip: 'order' as const, placed: line + 1, tap: true })),
    );
    return [
      step('capOrder', 1700, 0, { strip: 'order', curtain: true }),
      ...rows.flat(),
      ...taps('capSum', 'sums'),
      ...answer,
    ];
  }
  if (task === 'make')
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

/** The one sentence that is new in a level gets a caption of its own. */
function captionOf(kind: DemoKind, line: number | 'ask' | 'end'): TheatreDemoKey {
  if (kind === 'order') return line === 0 ? 'capOrder' : 'capNext';
  if (kind === 'times' && line === 1) return 'capTimes';
  if (kind === 'rest' && line === 'ask') return 'capRest';
  if (kind === 'mix' && line === 2) return 'capThen';
  return 'capWatch';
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
      @if (set().task === 'make' && step().curtain) {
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
          @case ('order') {
            @for (picture of order; track picture) {
              <span class="film-card" [class.chosen]="placeOf($index) <= step().placed">
                <app-theatre-plan [plan]="picture" />
                @if (placeOf($index) <= step().placed) {
                  <b class="film-place">{{ placeOf($index) }}</b>
                }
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
              >{{ step().tap ? solved() : line(set().told.sum) + (uneven() ? '' : ' =') }}
              @if (!step().tap) {
                <b>?</b>
              }
            </span>
          }
        }
        @if (step().strip !== 'none' && step().beat !== 'end') {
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
    <p class="sr-only">{{ t(summary()) }}</p>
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
  protected readonly order = ORDER;
  protected readonly uneven = computed(() => !Number.isInteger(sumValue(this.set().told.sum)));
  protected readonly solved = computed(() => {
    const { told } = this.set();
    const [whole, by] = told.sum.nums as [number, number];
    const line = this.line(told.sum);
    return this.uneven()
      ? theatreText(this.i.locale(), 'restSum', {
          sum: line,
          n: Math.floor(whole / by),
          r: whole % by,
        })
      : `${line} = ${answerOf(told)}`;
  });
  protected readonly summary = computed<TheatreDemoKey>(() => {
    const keys = {
      plan: 'summary',
      make: 'summaryMake',
      ask: 'summaryAsk',
      sum: 'summarySum',
      order: 'summaryOrder',
      gap: 'summaryGap',
    } as const;
    return keys[this.set().task];
  });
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
    const { story, ending, given, found } = performanceOf(told);
    const step = this.step();
    const tableau =
      step.beat === 'end'
        ? ending.at(-1)!.tableau
        : step.beat === 'given'
          ? given!
          : step.beat === 'found'
            ? found!
            : story[step.beat]!.tableau;
    return {
      story: 0,
      place: playOf(told.play).place,
      tableau,
      asked: '?',
      curtain: step.curtain,
      patience: null,
      timed: false,
      restless: false,
      golden: false,
      finale: false,
      finished: false,
      cheers: step.beat === 'end' ? 1 : 0,
      slips: 0,
    };
  });

  /** The finger waits at the side and moves onto the right card; the numbers are made up. */
  protected readonly fingerAt = computed(() => {
    const step = this.step();
    if (!step.tap) return 92;
    const { plans, sums } = this.set();
    const at = (index: number, count: number) => ((index + 0.5) / count) * 100;
    if (step.strip === 'order') return at(ORDER.indexOf(STORY[step.placed - 1]!), ORDER.length);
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

  /** The place of a picture card in the story, from 1. */
  protected placeOf(card: number) {
    return STORY.indexOf(ORDER[card]!) + 1;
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
