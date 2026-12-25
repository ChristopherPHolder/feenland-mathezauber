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
import { FactSign, PlanetArt, ZipArt } from './planets-art';
import type { PlanetsFrame } from './planets-frame';
import {
  type FlyPlay,
  flyTo,
  isDone,
  isFlight,
  type PlacePlay,
  type Play,
  putInto,
  startOf,
} from './planets-game';
import { sizeLayout, skyLayout } from './planets-layout';
import { planetsText, type PlanetsMessageKey } from './planets-messages';
import { PlanetsScene } from './planets-scene';
import { type Body, type Planet, PLANETS } from './planets-sky';
import type { PlanetsStage, Task } from './planets-stages';

/** The films: put them back on their paths, into their rings, fly to them, and plan a tour. */
export type DemoKind = 'path' | 'size' | 'fly' | 'tour';
export function demoOf({ tasks }: Pick<PlanetsStage, 'tasks'>): DemoKind {
  const [first] = tasks;
  return first!.kind === 'fly' && first!.plan ? 'tour' : first!.kind;
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: PlanetsMessageKey;
  readonly ms: number;
  readonly play: Play;
  /** Everybody is still at home. */
  readonly look?: boolean;
  readonly held?: Body;
  /** The rocket is on its way there. */
  readonly flying?: Planet;
  /** The finger is on the button for the comet, on a planet in the box, on a place, or on a wish. */
  readonly finger?:
    | 'ready'
    | { readonly body: Body }
    | { readonly place: number }
    | { readonly wish: number };
}

const four: readonly Planet[] = PLANETS.slice(0, 4);
/** The small tasks of the films. Each film plays the game itself on one of them. */
const TASKS: Readonly<Record<DemoKind, Task>> = {
  path: { kind: 'path', planets: four, loose: ['mars', 'mercury', 'earth', 'venus'], look: true },
  size: {
    kind: 'size',
    rings: ['mercury', 'earth', 'jupiter'],
    loose: ['jupiter', 'mercury', 'earth'],
  },
  fly: {
    kind: 'fly',
    from: 'earth',
    wishes: [
      { kind: 'fact', fact: 'red' },
      { kind: 'fact', fact: 'rings' },
    ],
    fuel: 8,
    names: true,
  },
  tour: {
    kind: 'fly',
    from: 'mars',
    wishes: [
      { kind: 'name', planet: 'neptune' },
      { kind: 'name', planet: 'earth' },
    ],
    fuel: 6,
    names: false,
  },
};

export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startOf(TASKS[kind]);
  const show = (caption: PlanetsMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, ...more });
  /** The finger takes somebody and puts it into a place. */
  const puts = (caption: PlanetsMessageKey, body: Body, place: number, ms: number) => {
    show(caption, ms, { held: body, finger: { place } });
    play = putInto(play as PlacePlay, body, place);
  };
  const flies = (caption: PlanetsMessageKey, to: Planet) => {
    show(caption, 1000, { finger: { place: PLANETS.indexOf(to) } });
    show(caption, 1100, { flying: to });
    play = flyTo(play as FlyPlay, to);
  };
  switch (kind) {
    case 'path':
      show('capLook', 2000, { look: true });
      show('capLook', 900, { look: true, finger: 'ready' });
      show('capZip', 1600);
      show('capTake', 1100, { finger: { body: 'mars' } });
      puts('capTake', 'mars', 1, 700);
      show('capTooHot', 1700, { held: 'mars' });
      puts('capThere', 'mars', 3, 800);
      show('capThere', 1100);
      for (const body of ['mercury', 'earth', 'venus'] as const) {
        show('capThere', 450, { finger: { body } });
        puts('capThere', body, PLANETS.indexOf(body), 450);
      }
      show('capTurn', 4200);
      break;
    case 'size':
      show('capSame', 2000);
      show('capTake', 1000, { finger: { body: 'jupiter' } });
      puts('capTake', 'jupiter', 1, 700);
      show('capTight', 1700, { held: 'jupiter' });
      puts('capSwell', 'jupiter', 2, 800);
      show('capSwell', 1900);
      for (const [place, body] of (['mercury', 'earth'] as const).entries()) {
        show('capFits', 600, { finger: { body } });
        puts('capFits', body, place, 700);
      }
      show('capFits', 2600);
      break;
    case 'fly':
      show('capRead', 2000, { finger: { wish: 0 } });
      flies('capTap', 'mars');
      show('capFuel', 1900);
      show('capNext', 1200, { finger: { wish: 1 } });
      flies('capNext', 'saturn');
      show('capFits', 2600);
      break;
    case 'tour':
      show('capFuel', 2200);
      show('capNear', 1400, { finger: { wish: 1 } });
      flies('capNear', 'earth');
      show('capFar', 1200, { finger: { wish: 0 } });
      flies('capFar', 'neptune');
      show('capFits', 2600);
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 300 } as const;
/** The sky takes the upper part, the box or the list the lower one. */
export const SCENE_HIGH = 222;

export function demoFrame(step: DemoStep): PlanetsFrame {
  const { play, look = false, flying } = step;
  const fly = isFlight(play) ? play : null;
  const put = isFlight(play) ? null : play;
  const { task } = play;
  const last = put?.last ?? null;
  return {
    game: 5,
    kind: task.kind === 'size' ? 'sizes' : 'sky',
    seats: fly
      ? PLANETS.map((body) => ({ body, open: false }))
      : look && task.kind === 'path'
        ? task.planets.map((body) => ({ body, open: false }))
        : put!.places.map((body) => ({ body, open: !body })),
    rings: task.kind === 'size' ? task.rings : [],
    look,
    sweeps: look || task.kind !== 'path' ? 0 : 1,
    misses: put?.misses ?? 0,
    miss: last && last.verdict !== 'fits' ? last : null,
    put: last?.verdict === 'fits' ? last.place : null,
    rocket: fly ? (flying ?? fly.at) : null,
    flights: fly ? fly.trip.length - 1 + (flying ? 1 : 0) : 0,
    hit: fly?.last?.hit ?? false,
    near: null,
    mood: look ? 'look' : isDone(play) && !fly ? 'done' : 'play',
  };
}

const SUMMARY: Readonly<Record<DemoKind, PlanetsMessageKey>> = {
  path: 'summaryPath',
  size: 'summarySize',
  fly: 'summaryFly',
  tour: 'summaryTour',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-planets-demo',
  imports: [FactSign, FilmCaption, FilmControls, PlanetArt, PlanetsScene, ZipArt],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-planets-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        <div class="desk">
          @if (flight(); as play) {
            @for (wish of play.task.wishes; track $index) {
              <span class="wish" [class.done]="play.done[$index]" [style.left.px]="wishAt($index)">
                @if (wish.kind === 'fact') {
                  <app-fact-sign [fact]="wish.fact" />
                } @else if (wish.kind === 'name') {
                  <app-planet [body]="wish.planet" />
                }
                @if (play.done[$index]) {
                  <svg class="tick" viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" /></svg>
                }
              </span>
            }
            <span class="fuel">
              <svg viewBox="0 0 24 24"><path d="M12 2q7 9 7 14a7 7 0 0 1-14 0q0-5 7-14z" /></svg>
              @for (cell of cells(); track $index) {
                <i [class.full]="cell"></i>
              }
            </span>
          } @else if (step().look) {
            <span class="go"><app-zip />{{ t('ready') }}</span>
          } @else {
            @for (one of box(); track one.body) {
              <app-planet
                class="one"
                [class.held]="one.held"
                [body]="one.body"
                [style.left.px]="one.x"
              />
            }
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
  styleUrl: './planets-demo.css',
})
export class PlanetsDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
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

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly flight = computed(() => {
    const { play } = this.step();
    return isFlight(play) ? play : null;
  });
  protected readonly cells = computed(() => {
    const play = this.flight();
    return play ? Array.from({ length: play.task.fuel }, (_, n) => n < play.fuel) : [];
  });
  /** Everybody keeps the place it had in the box at the start. */
  protected readonly box = computed(() => {
    const { play, held } = this.step();
    if (isFlight(play)) return [];
    const { loose } = play.task;
    return loose
      .map((body: Body, n) => ({ body, held: body === held, x: this.boxAt(n, loose.length) }))
      .filter(({ body }) => play.box.includes(body));
  });
  private boxAt(n: number, count: number) {
    return STAGE.width / 2 + (n - (count - 1) / 2) * 78;
  }
  protected wishAt(n: number) {
    return 46 + n * 82;
  }
  protected readonly finger = computed(() => {
    const { finger, play } = this.step();
    const place = (x: number, y: number) => `${x - 13}px ${y}px`;
    if (!finger) return place(385, STAGE.height + 30);
    if (finger === 'ready') return place(300, SCENE_HIGH + 40);
    if ('wish' in finger) return place(this.wishAt(finger.wish) + 6, SCENE_HIGH + 42);
    const { task } = play;
    if ('body' in finger) {
      const loose: readonly Body[] = task.kind === 'fly' ? [] : task.loose;
      return place(this.boxAt(loose.indexOf(finger.body), loose.length) + 4, SCENE_HIGH + 42);
    }
    const { spots } =
      task.kind === 'size'
        ? sizeLayout(STAGE.width, SCENE_HIGH, task.rings)
        : skyLayout(STAGE.width, SCENE_HIGH, task.kind === 'path' ? task.planets.length : 8);
    const { x, y } = spots[finger.place]!;
    return place(x + 4, y + 4);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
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
  protected t(key: PlanetsMessageKey) {
    return planetsText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
