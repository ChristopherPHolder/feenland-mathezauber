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
import { demoFilm } from '../../shared/demo-film';
import { DanceCard, NobodyPicture } from './ball-art';
import { type BallFrame, DANCES, type NoxMood } from './ball-frame';
import {
  type BallPlay,
  dancers,
  goBack,
  type Help,
  isDone,
  judge,
  leave,
  startPlay,
  touch,
  type Verdict,
  type Who,
} from './ball-game';
import { ballLayout, project } from './ball-layout';
import { ballText, type BallMessageKey } from './ball-messages';
import { BallScene } from './ball-scene';
import { answersIn, type BallFilm, type BallTask } from './ball-stages';
import { FEATURES, type Feature, matchOf, type Trio, triosIn, type Wing } from './ball-wings';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: BallMessageKey;
  readonly ms: number;
  readonly play: BallPlay;
  readonly help: Help | null;
  readonly verdict: Verdict | null;
  readonly dance: number | null;
  readonly mood: BallFrame['mood'];
  readonly nox: NoxMood | null;
  /** On a butterfly, or on "Nobody fits". */
  readonly finger?: number | 'answer';
}

const wing = (color: 0 | 1 | 2, wings: 0 | 1 | 2, dots: 0 | 1 | 2 = 0): Wing => [
  color,
  wings,
  dots,
  0,
];
const task = (
  kind: BallTask['kind'],
  field: readonly Wing[],
  more: Partial<Omit<BallTask, 'kind' | 'field'>> = {},
): BallTask => ({
  kind,
  features: FEATURES.slice(0, 2),
  field,
  there: [],
  wrong: [],
  wish: null,
  want: 1,
  refills: false,
  gold: false,
  seconds: 0,
  ...more,
});
const NINE: readonly Wing[] = [
  wing(0, 1),
  wing(2, 0),
  wing(1, 2),
  wing(2, 1),
  wing(0, 0),
  wing(0, 2),
  wing(1, 0),
  wing(1, 1),
  wing(2, 2),
];
/** Three trios for nine. Whoever takes the first one that fits leaves somebody over. */
const PLAN: readonly Wing[] = [
  wing(1, 0, 0),
  wing(1, 0, 1),
  wing(1, 2, 2),
  wing(1, 1, 1),
  wing(2, 0, 0),
  wing(0, 0, 2),
  wing(0, 0, 1),
  wing(2, 1, 2),
  wing(1, 2, 0),
];
/** The small gardens of the films. Each film plays the game itself in one of them. */
const TASKS: Readonly<Record<BallFilm, BallTask>> = {
  third: task('third', [wing(2, 0), wing(2, 1), wing(1, 2)], { there: [wing(0, 1), wing(1, 1)] }),
  partner: task('partner', [wing(0, 0), wing(1, 0), wing(1, 1), wing(2, 2)], {
    there: [wing(0, 1)],
  }),
  swap: task('swap', [wing(0, 1), wing(2, 1), wing(1, 1), wing(0, 0), wing(1, 2), wing(2, 2)], {
    wrong: [0, 2, 4],
  }),
  wish: task('wish', [wing(0, 0), wing(1, 1), wing(2, 0), wing(2, 2), wing(1, 0), wing(0, 1)], {
    wish: { wings: 'same' },
  }),
  plan: task('plan', PLAN, { want: 3, features: FEATURES.slice(0, 3) }),
  gold: task('rival', NINE, { want: 3, gold: true }),
  find: task('find', [wing(0, 0), wing(2, 0), wing(1, 1), wing(2, 2), wing(0, 1)]),
  clear: task('clear', NINE, { want: 3 }),
  rival: task('rival', NINE, { want: 3 }),
  whether: task('whether', [wing(0, 0), wing(0, 1), wing(1, 0), wing(1, 1)], { want: 0 }),
};

export function demoSteps(kind: BallFilm): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startPlay(TASKS[kind]);
  let nox: NoxMood | null = kind === 'rival' || kind === 'gold' ? 'watches' : null;
  let dances = 0;
  const show = (caption: BallMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({
      caption,
      ms,
      play,
      help: null,
      verdict: null,
      dance: null,
      mood: 'play',
      nox,
      ...more,
    });
  const tap = (caption: BallMessageKey, finger: number, ms = 650) => {
    show(caption, 600, { finger });
    play = touch(play, finger);
    show(caption, ms, { finger });
  };
  const dance = (who: Who = 'me', caption: BallMessageKey = 'capDance') => {
    const verdict = judge(play);
    show(caption, 700, { verdict, mood: 'glad' });
    const last = isDone(leave(play, who, Math.random));
    // The last three stay on the floor, for the picture that the film ends with.
    show(caption, last ? 2200 : DANCES * 1000, {
      verdict,
      dance: ++dances,
      mood: last ? 'party' : 'glad',
      ...(last ? { play: { ...play, found: leave(play, who, Math.random).found } } : {}),
    });
    if (!last) play = leave(play, who, Math.random);
  };
  /** The next trio of the garden, one after the other. */
  const trio = () => answersIn(play.task, play.field)[0]!;
  /** Who fits by one feature, as the lantern shows it. */
  const by = (feature: Feature): Help => ({
    feature,
    places: play.field.flatMap((one, n) =>
      one && matchOf([...play.task.there, one] as unknown as Trio, feature) !== 'odd' ? [n] : [],
    ),
  });
  switch (kind) {
    case 'third':
      show('capTwo', 1700);
      show('capSame', 1700, { help: { ...by('wings'), places: [] } });
      show('capSameToo', 1800, { help: by('wings') });
      show('capOther', 1700, { help: { ...by('color'), places: [] } });
      show('capOtherToo', 1800, { help: by('color') });
      tap('capTap', fitting(play), 800);
      dance();
      break;
    case 'partner': {
      const [a, b] = trio() as readonly [number, number];
      show('capAlone', 1700);
      tap('capFirst', a, 900);
      show('capNeeds', 2200);
      tap('capTap', b, 800);
      dance();
      break;
    }
    case 'swap': {
      const good = trio();
      const odd = { verdict: judge(play), mood: 'sad' } as const;
      show('capWrong', 1800, odd);
      show('capCross', 2000, odd);
      tap(
        'capGoes',
        play.picked.find((n) => !good.includes(n))!,
        900,
      );
      tap(
        'capComes',
        good.find((n) => !play.picked.includes(n))!,
        800,
      );
      dance();
      break;
    }
    case 'wish':
      show('capWish', 1800);
      show('capWishSame', 2200);
      for (const place of trio()) tap('capWishFind', place, 550);
      dance();
      break;
    case 'plan': {
      const bad = triosIn(play.field).find((places) => !judge(places.reduce(touch, play))!.good)!;
      for (const place of bad) tap('capFits', place, 350);
      show('capLeft', 2400, { verdict: judge(play), mood: 'sad' });
      play = goBack(play);
      for (const place of trio()) tap('capBetter', place, 250);
      dance('me', 'capBetter');
      for (const caption of ['capNew', 'capAll'] as const) {
        for (const place of trio()) tap(caption, place, 100);
        dance('me', caption);
      }
      break;
    }
    case 'gold': {
      const all = triosIn(play.field);
      const best = all.find((places) => judge(places.reduce(touch, play))!.lights === 2)!;
      for (const place of best) tap('capGold', place, 500);
      dance('me', 'capTwoLamps');
      nox = 'looks';
      show('capNox', 1500);
      nox = 'calls';
      for (const place of trio()) {
        play = touch(play, place);
        show('capNox', 600);
      }
      dance('nox', 'capMore');
      break;
    }
    case 'find': {
      const [a, b, c] = trio() as readonly [number, number, number];
      tap('capAny', a);
      tap('capAny', b);
      show('capCard', 1700);
      show('capThird', 1700);
      tap('capThird', c, 800);
      dance();
      break;
    }
    case 'clear':
      for (const place of trio()) tap('capAny', place, 550);
      dance();
      for (const place of trio()) tap('capNew', place, 450);
      dance('me', 'capNew');
      for (const place of trio()) tap('capAll', place, 400);
      dance('me', 'capAll');
      break;
    case 'rival':
      for (const place of trio()) tap('capMine', place, 500);
      dance('me', 'capMine');
      nox = 'looks';
      show('capNox', 1500);
      nox = 'calls';
      for (const place of trio()) {
        play = touch(play, place);
        show('capNox', 600);
      }
      dance('nox', 'capNox');
      nox = 'watches';
      for (const place of trio()) tap('capMore', place, 400);
      dance('me', 'capMore');
      break;
    case 'whether':
      show('capSearch', 1700);
      for (const place of [0, 1, 2]) tap('capSearch', place, 500);
      show('capNone', 1700, { verdict: judge(play), mood: 'sad' });
      play = goBack(play);
      for (const place of [3, 1, 2]) tap('capNone', place, 350);
      show('capNone', 1300, { verdict: judge(play), mood: 'sad' });
      play = goBack(play);
      show('capNobody', 1100, { finger: 'answer' });
      show('capRight', 2000, { finger: 'answer', mood: 'party' });
      break;
  }
  return steps;
}
/** The one in the garden that fits with the two who dance. */
const fitting = (play: BallPlay): number =>
  play.field.findIndex((_, n) => judge(touch(play, n))?.good);

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The garden takes the upper part, the dance card the lower one. */
export const SCENE_HIGH = 326;

export function demoFrame({ play, help, dance, mood, nox }: DemoStep): BallFrame {
  const { task: one, field, picked, found } = play;
  return {
    game: 1,
    there: one.there,
    field,
    picked,
    dance,
    want: one.want || 1,
    found,
    nox,
    cursor: null,
    help,
    clouds: 0,
    near: null,
    mood,
  };
}

const SUMMARY: Readonly<Record<BallFilm, BallMessageKey>> = {
  third: 'summaryThird',
  partner: 'summaryPartner',
  swap: 'summarySwap',
  wish: 'summaryWish',
  plan: 'summaryPlan',
  gold: 'summaryGold',
  find: 'summaryFind',
  clear: 'summaryClear',
  rival: 'summaryRival',
  whether: 'summaryWhether',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-ball-demo',
  imports: [BallScene, DanceCard, FilmCaption, FilmControls, NobodyPicture],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-ball-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        <div class="desk">
          <app-ball-card
            [flat]="true"
            [features]="task().features"
            [wish]="task().wish"
            [wings]="floor()"
            [matches]="step().verdict?.matches ?? null"
            [odd]="step().verdict?.odd ?? null"
            [lit]="step().help?.feature ?? null"
          />
          @if (kind() === 'whether') {
            <span class="answer" [class.on]="step().finger === 'answer'"
              ><app-nobody />{{ t('nobody') }}</span
            >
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
  styleUrl: './ball-demo.css',
})
export class BallDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<BallFilm>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
  protected readonly task = computed(() => TASKS[this.kind()]);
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
  protected readonly frame = computed(() => demoFrame(this.step()));
  protected readonly floor = computed(() => dancers(this.step().play));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  private readonly layout = computed(() => {
    const { field, want } = this.task();
    return ballLayout(STAGE.width, SCENE_HIGH, {
      places: field.length,
      want: want || 1,
      rival: this.task().kind === 'rival',
      timed: false,
    });
  });
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const place = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (finger === undefined) return place(STAGE.width - 40, STAGE.height + 30);
    if (finger === 'answer') return place(STAGE.width - 90, SCENE_HIGH + 52);
    const { floor, places } = this.layout();
    // Who dances from the beginning is tapped on the floor.
    const k = this.task().wrong.indexOf(finger);
    const { x, y } = project(this.layout(), k < 0 ? places[finger]! : floor[k]!);
    return place(x, y + 4);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: BallFilm | null = null;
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
  protected t(key: BallMessageKey) {
    return ballText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
