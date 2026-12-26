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
import { frameOf } from './paint-frame';
import { again, chooseStreet, helpFor, paint, type PaintPlay, standAt, startPlay, turnTo } from './paint-game'; // prettier-ignore
import { paintLayout, pointOn } from './paint-layout';
import { type PaintMessageKey, paintText } from './paint-messages';
import { goesTo, openStreets, type Town } from './paint-net';
import { PLAIN } from './paint-pots';
import { PaintScene } from './paint-scene';
import type { FilmKind } from './paint-stages';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: PaintMessageKey;
  readonly ms: number;
  readonly play: PaintPlay;
  /** Where the finger is: at a corner, on a street or on the button that goes back. */
  readonly finger: { readonly corner: number } | { readonly street: number } | 'back' | null;
}

type Place = readonly [x: number, y: number];
/** `AB` is a street from the first corner to the second, `A>B` one that only goes that way. */
const town = (corners: readonly Place[], streets: string, more: Partial<Town> = {}): Town => ({
  cols: 1 + Math.max(...corners.map(([x]) => x)),
  rows: 1 + Math.max(...corners.map(([, y]) => y)),
  corners: corners.map(([x, y]) => ({ x, y })),
  streets: streets.split(' ').map((name, n, all) => {
    const twin = all.indexOf(name) !== all.lastIndexOf(name);
    return {
      a: name.charCodeAt(0) - 65,
      b: name.charCodeAt(name.length - 1) - 65,
      ...(name.includes('>') ? { oneWay: true } : {}),
      ...(twin ? { bend: n === all.indexOf(name) ? 0.2 : -0.2 } : {}),
    };
  }),
  starts: [0],
  tank: null,
  shops: [],
  choice: null,
  lake: false,
  ...more,
});

/** What is said, and the corners the truck drives to one after the other. */
type Shot =
  | { readonly says: PaintMessageKey; readonly drives?: readonly number[] }
  | { readonly says: PaintMessageKey; readonly start: number }
  | { readonly says: PaintMessageKey; readonly street: number }
  | { readonly says: PaintMessageKey; readonly truck: number }
  | { readonly says: PaintMessageKey; readonly counts: true }
  | 'again';
interface Film {
  readonly town: Town;
  readonly shots: readonly Shot[];
}
const SQUARE: readonly Place[] = [[0, 0], [1, 0], [1, 1], [0, 1], [2, 0]]; // prettier-ignore
const LADDER: readonly Place[] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]; // prettier-ignore

/** A small town for every kind of level, always the same one; no level ever has it. */
export const FILMS: Readonly<Record<FilmKind, Film>> = {
  // A square with a street that leads out of it: whoever takes that one first is stuck.
  all: {
    town: town(SQUARE, 'AB BC CD DA BE', { starts: [1] }),
    shots: [
      { says: 'capGoal' },
      { says: 'capGoal', drives: [4] },
      { says: 'capWet' },
      'again',
      { says: 'capOther', drives: [2, 3, 0, 1, 4] },
    ],
  },
  // From a corner with two streets it does not work, from one with three it does.
  start: {
    town: town(SQUARE, 'AB BC CD DA BE EC', { starts: [null] }),
    shots: [
      { says: 'capStart', start: 0 },
      { says: 'capGoal', drives: [1, 4, 2, 1] },
      { says: 'capStuck' },
      'again',
      { says: 'capOdd', counts: true },
      { says: 'capOther', start: 1 },
      { says: 'capOther', drives: [0, 3, 2, 1, 4, 2] },
    ],
  },
  arrows: {
    town: town(SQUARE, 'AB B>C CD DA BE', { starts: [1] }),
    shots: [
      { says: 'capGoal', drives: [0, 3, 2] },
      { says: 'capArrow' },
      'again',
      { says: 'capOther', drives: [2, 3, 0, 1, 4] },
    ],
  },
  // The shop is on the way only when the truck goes round the other way.
  tank: {
    town: town(SQUARE, 'AB BC CD DA BE', { starts: [1], tank: 3, shops: [0] }),
    shots: [
      { says: 'capGoal', drives: [0, 3, 2, 1] },
      { says: 'capTank' },
      'again',
      { says: 'capShop', drives: [2, 3, 0] },
      { says: 'capOther', drives: [1, 4] },
    ],
  },
  trucks: {
    town: town(LADDER, 'AB BC CF DE BE', { starts: [0, 3] }),
    shots: [
      { says: 'capTrucks', drives: [1, 2, 5] },
      { says: 'capSwitch', truck: 1 },
      { says: 'capGoal', drives: [4, 1] },
    ],
  },
  build: {
    town: town(LADDER, 'AB BC DE EF BE AD CF', { choice: { kind: 'build', streets: [4, 5, 6] } }),
    shots: [
      { says: 'capBuild' },
      { says: 'capBuild', street: 4 },
      { says: 'capGoal', drives: [1, 2] },
      { says: 'capStuck' },
      'again',
      { says: 'capOther', street: 6 },
      { says: 'capGoal', drives: [1, 2, 5, 4, 3] },
    ],
  },
  close: {
    town: town(LADDER, 'AB BC CF FE ED DA BE', { choice: { kind: 'close', streets: [1, 3, 6] } }),
    shots: [
      { says: 'capClose' },
      { says: 'capClose', street: 1 },
      { says: 'capGoal', drives: [1, 4, 5, 2] },
      { says: 'capStuck' },
      'again',
      { says: 'capOther', street: 6 },
      { says: 'capGoal', drives: [1, 2, 5, 4, 3, 0] },
    ],
  },
  lake: {
    town: town([[0, 0.5], [1, 0.5], [2, 0], [2, 1]], 'AB AB BC CD DB', { rows: 2, lake: true }), // prettier-ignore
    shots: [
      { says: 'capLake', drives: [1, 0] },
      { says: 'capStuck' },
      'again',
      { says: 'capOther', drives: [1, 2, 3, 1, 0] },
    ],
  },
  // Behind the wrong street there is only the golden one left, and it is not its turn yet.
  last: {
    town: town(SQUARE, 'AB BC CD DA BE EC', { starts: [1], last: 5 }),
    shots: [
      { says: 'capLast' },
      { says: 'capLast', drives: [4] },
      { says: 'capStuck' },
      'again',
      { says: 'capOther', drives: [0, 3, 2, 1] },
      { says: 'capLast', drives: [4, 2] },
    ],
  },
  // Everything has its colour, but the truck is not at the flag: begin somewhere else.
  goal: {
    town: town(SQUARE, 'AB BC CD DA BE', { starts: [null], goal: 1 }),
    shots: [
      { says: 'capStart', start: 1 },
      { says: 'capGoal', drives: [0, 3, 2, 1, 4] },
      { says: 'capFlag' },
      'again',
      { says: 'capOther', start: 4 },
      { says: 'capFlag', drives: [1, 2, 3, 0, 1] },
    ],
  },
  colors: {
    town: town(SQUARE, 'AB BC CD DA BE', { starts: [1], colors: [0, 1, 0, 1, 0] }),
    shots: [
      { says: 'capColors' },
      { says: 'capColors', drives: [4] },
      { says: 'capStuck' },
      'again',
      { says: 'capColors', drives: [0, 3, 2, 1, 4] },
    ],
  },
  key: {
    town: town(LADDER, 'AB BC CF FE ED DA BE', { starts: [1], gate: { street: 2, key: 3 } }),
    shots: [
      { says: 'capGoal', drives: [2] },
      { says: 'capGate' },
      'again',
      { says: 'capKey', drives: [0, 3] },
      { says: 'capOther', drives: [4, 1, 2, 5, 4] },
    ],
  },
  // The first half goes in the middle of the way: out of the tunnel at last, and home.
  tunnel: {
    town: town([[0, 0.5], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1]], 'AB BC CA DE EF FD', { tunnel: [1, 3], river: 1.5 }), // prettier-ignore
    shots: [
      { says: 'capGoal', drives: [1, 2, 0] },
      { says: 'capStuck' },
      'again',
      { says: 'capOther', drives: [1] },
      { says: 'capTunnel', drives: [4, 5, 3] },
      { says: 'capGoal', drives: [2, 0] },
    ],
  },
  plank: {
    town: town([...SQUARE, [2, 1]], 'AB BC CD DA BE CF', { starts: [2], planks: 1 }),
    shots: [
      { says: 'capGoal', drives: [5] },
      { says: 'capPlank', drives: [2] },
      { says: 'capGoal', drives: [1, 4] },
      { says: 'capStuck' },
      'again',
      { says: 'capOther', drives: [3, 0, 1, 4] },
      { says: 'capPlank', drives: [1] },
      { says: 'capGoal', drives: [2, 5] },
    ],
  },
};

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const { town, shots } = FILMS[kind];
  const steps: DemoStep[] = [];
  let play = startPlay(town);
  const show = (caption: PaintMessageKey, ms: number, finger: DemoStep['finger'] = null) =>
    steps.push({ caption, ms, play, finger });
  for (const shot of shots) {
    if (shot === 'again') {
      show('capBack', 1100, 'back');
      play = again(play);
      show('capBack', 700);
    } else if ('start' in shot) {
      show(shot.says, 1500, { corner: shot.start });
      play = standAt(play, shot.start);
      show(shot.says, 700);
    } else if ('street' in shot) {
      show(shot.says, 1200, { street: shot.street });
      play = chooseStreet(play, shot.street);
      show(shot.says, 700);
    } else if ('truck' in shot) {
      show(shot.says, 1200, { corner: play.at[shot.truck]! });
      play = turnTo(play, shot.truck);
      show(shot.says, 500);
    } else if ('counts' in shot) {
      play = helpFor(play);
      show(shot.says, 2800);
    } else if (shot.drives) {
      for (const corner of shot.drives) {
        show(shot.says, 750, { corner });
        const street = openStreets(play, play.turn).find((n) => goesTo(play, play.turn, n) === corner)!; // prettier-ignore
        play = paint(play, street).play;
        show(shot.says, 550);
      }
    } else show(shot.says, 2200);
  }
  show('capDone', 3000);
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
const KINDS = Object.keys(FILMS);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-paint-demo',
  imports: [FilmCaption, FilmControls, PaintScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-paint-scene class="in-film" [frame]="frame()" [layout]="layout()" />
        @for (count of counts(); track $index) {
          <span class="count" [style.left.px]="count.x" [style.top.px]="count.y">{{
            count.streets
          }}</span>
        }
        <span class="back" [class.on]="step().finger === 'back'">
          <svg viewBox="0 0 32 32"><path d="M12 7L5 14l7 7M6 14h12a7 7 0 0 1 0 14h-5" /></svg>
        </span>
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
    <p class="sr-only">{{ t('film') }}</p>
  `,
  styleUrl: './paint-demo.css',
})
export class PaintDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly steps = computed(() => demoSteps(this.kind()));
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
  protected readonly frame = computed(() => {
    const { play } = this.step();
    return frameOf(play, {
      number: KINDS.indexOf(this.kind()),
      truck: PLAIN,
      ...(play.solved ? { mood: 'glad' } : {}),
    });
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    paintLayout(STAGE.width, STAGE.height, FILMS[this.kind()].town),
  );
  protected readonly counts = computed(() => {
    const { corners, unit } = this.layout();
    return (this.frame().counts ?? []).map((streets, n) => ({
      streets,
      x: corners[n]!.x,
      y: corners[n]!.y - unit * 0.34,
    }));
  });
  /** Where the finger points, in pixels of the film. */
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const at = this.layout();
    let [x, y] = [STAGE.width - 40, STAGE.height + 30];
    if (finger === 'back') [x, y] = [46, STAGE.height - 48];
    else if (finger && 'corner' in finger) ({ x, y } = at.corners[finger.corner]!);
    else if (finger) ({ x, y } = pointOn(at, FILMS[this.kind()].town.streets[finger.street]!, 0.5));
    return `${x - 15}px ${y}px`;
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
  protected t(key: PaintMessageKey) {
    return paintText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
