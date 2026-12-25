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
import { type Shot, ShotArt } from './globe-art';
import { GlobeOrder, GlobeStops } from './globe-desk';
import { type Flight, type GlobeFrame, PARKED } from './globe-frame';
import {
  flyTo,
  isTour,
  land,
  type OrderPlay,
  type Play,
  startOf,
  type TourPlay,
} from './globe-game';
import { type Place, spotAt, wrap } from './globe-geo';
import { Glide } from './globe-glide';
import { globeText, type GlobeMessageKey, goalText, subjectName } from './globe-messages';
import { ANIMAL_HOME, type Landmark, LANDMARK_AT } from './globe-places';
import { GlobeScene } from './globe-scene';
import { type GlobeFilm, STANDING, type Task, tripKm } from './globe-stages';
import { globeLayout, holdView, show, type View } from './globe-view';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: GlobeMessageKey;
  readonly ms: number;
  readonly play: Play;
  /** Where the globe turns to. */
  readonly view: View;
  readonly flight: Flight;
  /** The balloon is on its way there in this picture. */
  readonly flies?: boolean;
  readonly shot?: Shot & { readonly name: 'goal' | 'place' };
  /** The finger drags the globe, is on a place, or on the card of a stop. */
  readonly finger?: 'drag' | { readonly place: Place } | { readonly stop: Landmark };
}

const TRIP: readonly Landmark[] = ['pyramids', 'taj', 'wall'];
/** The small tasks of the films. Each film plays the game itself on one of them. */
const TASKS: Readonly<Record<GlobeFilm, Task>> = {
  pins: { kind: 'order', goal: { kind: 'animal', animal: 'lion' } },
  land: { kind: 'order', goal: { kind: 'country', country: 'br' } },
  look: { kind: 'order', goal: { kind: 'animal', animal: 'lion' } },
  tour: {
    kind: 'tour',
    from: LANDMARK_AT.colosseum,
    // On the cards they lie in another order than the one that is flown.
    stops: ['wall', 'pyramids', 'taj'],
    gas: Math.ceil((tripKm(LANDMARK_AT.colosseum, TRIP) * 1.06) / 100) * 100,
  },
};

export function demoSteps(film: GlobeFilm): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startOf(TASKS[film]);
  let view: View = { lat: 18, lon: 104 };
  let flight: Flight = PARKED;
  const add = (caption: GlobeMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, view, flight, ...more });
  const turn = (caption: GlobeMessageKey, to: View) => {
    view = to;
    add(caption, 1700, { finger: 'drag' });
  };
  /** Tap, fly and click. */
  const lands = (tap: GlobeMessageKey, place: Place, click: GlobeMessageKey, ms: number) => {
    add(tap, 1200, { finger: { place } });
    const next = land(play as OrderPlay, place, false);
    const landing = next.landings.at(-1)!;
    flight = { from: null, to: landing.place, share: 1 };
    add(tap, 1100, { flies: true });
    play = next;
    add(click, ms, { shot: { ...landing, name: landing.hit ? 'goal' : 'place' } });
  };
  switch (film) {
    case 'pins':
      add('capWanted', 2000);
      turn('capTurn', { lat: 8, lon: 30 });
      lands('capTapPin', ANIMAL_HOME.lion.at, 'capGot', 2800);
      break;
    case 'land':
      view = { lat: 12, lon: 20 };
      add('capWanted', 2000);
      turn('capTurn', { lat: -4, lon: -52 });
      lands('capTap', { lat: -10, lon: -52 }, 'capGot', 2800);
      break;
    case 'look':
      add('capWanted', 2000);
      lands('capTap', { lat: 31, lon: 106 }, 'capWrong', 2200);
      flight = PARKED;
      turn('capAgain', { lat: 8, lon: 30 });
      lands('capAgain', { lat: -4, lon: 33 }, 'capGot', 2800);
      break;
    case 'tour': {
      const { from } = TASKS.tour as Extract<Task, { kind: 'tour' }>;
      view = holdView(from, 'world');
      flight = { from, to: from, share: 1 };
      add('capThree', 2300);
      for (const [n, stop] of TRIP.entries()) {
        const caption = n ? 'capRest' : 'capNear';
        const before = (play as TourPlay).at;
        const next = flyTo(play as TourPlay, stop);
        add(caption, n ? 800 : 1500, { finger: { stop } });
        view = holdView(next.at, 'world');
        flight = { from: before, to: next.at, share: 1 };
        add(caption, 1400, { flies: true });
        play = next;
        const shot = {
          place: next.at,
          spot: spotAt(next.at),
          subject: stop,
          flag: null,
          name: 'goal',
        } as const;
        add(caption, n === 2 ? 2600 : 900, { shot });
      }
    }
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 300 } as const;
/** The globe takes the upper part, the card or the stops the lower one. */
export const SCENE_HIGH = 216;

export function demoFrame(step: DemoStep, view: View, share: number): GlobeFrame {
  const { play, flight, flies, shot } = step;
  const task = play.task;
  const pins =
    task.kind === 'tour'
      ? task.stops.map((subject) => ({
          subject,
          at: LANDMARK_AT[subject],
          done: (play as TourPlay).done.includes(subject),
        }))
      : task.goal.kind === 'animal' && step.caption !== 'capWrong'
        ? STANDING.map((subject) => ({ subject, at: ANIMAL_HOME[subject].at, done: false }))
        : [];
  return {
    game: 5,
    zoom: 'world',
    view,
    lines: 'none',
    pins,
    flight: flies ? { ...flight, share } : flight,
    photos: 0,
    hit: !!shot,
    dark: 0,
    mood: shot ? 'photo' : flies ? 'fly' : 'seek',
  };
}

const SUMMARY: Readonly<Record<GlobeFilm, GlobeMessageKey>> = {
  pins: 'summaryPins',
  land: 'summaryLand',
  look: 'summaryLook',
  tour: 'summaryTour',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-globe-demo',
  imports: [FilmCaption, FilmControls, GlobeOrder, GlobeScene, GlobeStops, ShotArt],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" inert [style.--k]="scale()">
        <app-globe-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        @if (step().shot; as shot) {
          <div class="photo">
            <svg [appShot]="shot" />
            <p>{{ shotName() }}</p>
          </div>
        }
        <div class="desk">
          @if (tour(); as play) {
            <app-globe-stops [play]="play" />
          } @else {
            <app-globe-order [goal]="goal()!" />
          }
        </div>
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.600-3L1 26a3 3 0 0 1 4.600-3.900L10 26z"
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
  styleUrl: './globe-demo.css',
})
export class GlobeDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<GlobeFilm>();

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

  /** How far the picture on screen has come, and how the globe was turned before it. */
  private readonly glide = new Glide();
  private readonly share = signal(1);
  private readonly from = signal<View | null>(null);
  private readonly view = computed((): View => {
    const [from, to, share] = [this.from(), this.step().view, this.share()];
    if (!from || share >= 1) return to;
    return {
      lat: from.lat + (to.lat - from.lat) * share,
      lon: wrap(from.lon + wrap(to.lon - from.lon) * share),
    };
  });
  protected readonly frame = computed(() => demoFrame(this.step(), this.view(), this.share()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly tour = computed(() => {
    const { play } = this.step();
    return isTour(play) ? play : null;
  });
  protected readonly goal = computed(() => {
    const { play } = this.step();
    return isTour(play) ? null : play.task.goal;
  });
  protected readonly shotName = computed(() => {
    const { shot, play } = this.step();
    const locale = this.i.locale();
    if (!shot) return '';
    return isTour(play) || shot.name === 'place'
      ? subjectName(locale, shot.subject!)
      : goalText(locale, play.task.goal);
  });
  protected readonly finger = computed(() => {
    const { finger, play } = this.step();
    const place = (x: number, y: number) => `${x - 13}px ${y}px`;
    if (!finger) return place(385, STAGE.height + 30);
    if (finger === 'drag') {
      // It pulls the globe the way it turns.
      const from = this.from() ?? this.view();
      const way = wrap(this.step().view.lon - from.lon) > 0 ? -1 : 1;
      return place(200 + way * (this.share() * 150 - 75), 118);
    }
    if ('stop' in finger) {
      const n = isTour(play) ? play.task.stops.indexOf(finger.stop) : 0;
      return place(70 + n * 131, SCENE_HIGH + 48);
    }
    const at = globeLayout(STAGE.width, SCENE_HIGH);
    const { x, y } = show(finger.place, this.view(), at);
    return place(x + 4, y - 4);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: GlobeFilm | null = null;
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
    // Between two pictures the globe turns, the balloon flies and the finger moves.
    effect(() => {
      const [step, calm] = [this.step(), this.calm()];
      untracked(() => {
        this.from.set(this.view());
        this.share.set(0);
        const seconds = Math.min(1.3, step.ms / 1000);
        this.glide.start(calm ? 0 : seconds, (share) => this.share.set(share));
      });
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
        this.glide.stop();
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
  protected t(key: GlobeMessageKey) {
    return globeText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
