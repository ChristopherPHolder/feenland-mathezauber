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
import { SnowBiscuit, SnowRadio, SnowSteps, DogFace } from './snow-art';
import { cellOf, columnName, type Grid, nameOf, rowName, type Thing, xOf, yOf } from './snow-field';
import type { SnowFrame } from './snow-frame';
import {
  edgeOf,
  type Help,
  helpFor,
  isDone,
  noseArea,
  partsOf,
  send,
  type SnowPlay,
  startPlay,
  stepsOf,
  type Team,
} from './snow-game';
import { snowLayout, squareSpot } from './snow-layout';
import { snowText, type SnowMessageKey } from './snow-messages';
import { SnowScene } from './snow-scene';
import { NOTHING, type SnowFilm, type SnowKind, type SnowTask } from './snow-stages';

/** A key of the desk. */
interface Key {
  readonly way: 'column' | 'row';
  readonly n: number;
}
/** One picture of a film. */
export interface DemoStep {
  readonly caption: SnowMessageKey;
  readonly ms: number;
  readonly play: SnowPlay;
  readonly picked: SnowFrame['picked'];
  readonly help: Help | null;
  readonly trip: SnowFrame['trip'];
  readonly last: SnowFrame['last'];
  /** The finger is on a square, or on a key. */
  readonly finger?: number | Key;
}

const NOBODY = { column: null, row: null } as const;
const task = (
  kind: SnowKind,
  grid: Grid,
  goal: number | null,
  more: Partial<Omit<SnowTask, 'kind' | 'grid' | 'goal'>> = {},
): SnowTask => ({ ...NOTHING, kind, grid, goal, ...more });
const squares = (columns: number, rows: number, points = false): Grid => ({
  columns,
  rows,
  points,
});
const small = (id: Thing['id'], at: number): readonly Thing[] => [{ id, at, long: 1, up: false }];
const lies = (id: Thing['id'], at: number, long: number, up = false): Thing => ({
  id,
  at,
  long,
  up,
});
const FIELD = squares(5, 4);
const LINES = squares(6, 5, true);
/** With the numbers at the edge: a sledge and a shovel. */
const EDGED = {
  counts: true,
  things: [lies('sledge', cellOf(FIELD, 1, 1), 3), lies('shovel', cellOf(FIELD, 0, 3), 2)],
} as const;
/** The small fields of the films. Each film plays the game itself on one of them. */
const TASKS: Readonly<Record<SnowFilm, SnowTask>> = {
  go: task('go', FIELD, cellOf(FIELD, 1, 2), { things: small('mitten', cellOf(FIELD, 1, 2)) }),
  call: task('call', FIELD, cellOf(FIELD, 3, 1), { things: small('ball', cellOf(FIELD, 3, 1)) }),
  nose: task('nose', FIELD, cellOf(FIELD, 3, 3), {
    things: small('teddy', cellOf(FIELD, 3, 3)),
    biscuits: 4,
  }),
  search: task('search', FIELD, null, {
    things: [lies('sledge', cellOf(FIELD, 1, 1), 3)],
    biscuits: 6,
  }),
  match: task('match', FIELD, null, {
    things: [lies('sledge', cellOf(FIELD, 0, 1), 3), lies('scarf', cellOf(FIELD, 4, 2), 2, true)],
  }),
  points: task('go', LINES, cellOf(LINES, 3, 4), { things: small('bell', cellOf(LINES, 3, 4)) }),
  corner: task('corner', LINES, cellOf(LINES, 4, 1), {
    poles: [cellOf(LINES, 1, 1), cellOf(LINES, 1, 4), cellOf(LINES, 4, 4)],
  }),
  steps: task('steps', FIELD, cellOf(FIELD, 3, 2), {
    from: cellOf(FIELD, 1, 0),
    things: small('bell', cellOf(FIELD, 3, 2)),
  }),
  bark: task('bark', FIELD, cellOf(FIELD, 3, 2), {
    things: small('key', cellOf(FIELD, 3, 2)),
    biscuits: 4,
  }),
  woods: task('search', FIELD, null, {
    things: [lies('sledge', cellOf(FIELD, 1, 2), 3)],
    trees: [
      [1, 3],
      [3, 3],
      [0, 2],
      [4, 2],
      [1, 1],
      [2, 0],
    ].map(([x, y]) => cellOf(FIELD, x!, y!)),
    biscuits: 6,
  }),
  counts: task('search', FIELD, null, { ...EDGED, biscuits: 4 }),
  race: task('match', FIELD, null, EDGED),
  mirror: task('mirror', LINES, cellOf(LINES, 4, 1), {
    axis: { way: 'column', at: 2 },
    poles: [cellOf(LINES, 0, 1), cellOf(LINES, 1, 3), cellOf(LINES, 3, 3)],
  }),
};

export function demoSteps(kind: SnowFilm): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startPlay(TASKS[kind]);
  let last: SnowFrame['last'] = null;
  let trips = 0;
  const { grid, goal } = play.task;
  const show = (caption: SnowMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, picked: NOBODY, help: null, trip: null, last, ...more });
  /** Somebody runs there and digs. */
  const run = (
    caption: SnowMessageKey,
    then: SnowMessageKey,
    to: number,
    ms: number,
    more: Partial<DemoStep> = {},
    by: Team = 'me',
  ) => {
    const trip = { id: ++trips, by, to };
    show(caption, 1150, { trip, ...more });
    const next = send(play, to, by);
    play = next.play;
    last = { ...trip, outcome: next.outcome };
    show(then, ms, more);
  };
  /** Two taps on the desk, and off. */
  const call = (caption: SnowMessageKey, then: SnowMessageKey, x: number, y: number, ms = 1500) => {
    const [column, row]: Key[] = [
      { way: 'column', n: x },
      { way: 'row', n: y },
    ];
    show(caption, 600, { finger: column });
    show(caption, 550, { finger: row, picked: { column: x, row: null } });
    run(caption, then, cellOf(grid, x, y), ms, { finger: row });
  };
  switch (kind) {
    case 'go':
    case 'points': {
      const x = xOf(grid, goal!);
      const [ask, along, up] =
        kind === 'go'
          ? (['capRadio', 'capAlong', 'capUp'] as const)
          : (['capPoint', 'capRight', 'capHigh'] as const);
      show(ask, 2000);
      show(along, 900, { finger: cellOf(grid, 0, 0) });
      show(along, 1300, { finger: cellOf(grid, x, 0), help: helpFor(play, false) });
      show(up, 1500, { finger: goal!, help: helpFor(play, true) });
      run(up, 'capThere', goal!, 1900, { finger: goal! });
      break;
    }
    case 'call': {
      const [x, y] = [xOf(grid, goal!), yOf(grid, goal!)];
      show('capFlag', 1900);
      show('capDown', 1300, { help: helpFor(play, false) });
      show('capDown', 900, { help: helpFor(play, false), finger: { way: 'column', n: x } });
      const picked = { column: x, row: null };
      show('capLeft', 1300, { help: helpFor(play, true), picked });
      show('capLeft', 700, { help: helpFor(play, true), picked, finger: { way: 'row', n: y } });
      run('capLeft', 'capThere', goal!, 1900, { finger: { way: 'row', n: y } });
      break;
    }
    case 'nose': {
      show('capTry', 900);
      call('capTry', 'capNose', 2, 1, 1900);
      show('capArea', 1900, { help: { squares: noseArea(play), ...NOBODY } });
      call('capArea', 'capNose', 4, 2, 300);
      steps.pop();
      show('capArea', 1500, { help: { squares: noseArea(play), ...NOBODY } });
      call('capArea', 'capThere', 3, 3, 1900);
      break;
    }
    case 'search':
      show('capTry', 900);
      call('capTry', 'capMiss', 2, 2, 1700);
      call('capMiss', 'capPart', 2, 1, 1700);
      show('capBeside', 1700, { help: helpFor(play, false) });
      call('capBeside', 'capBeside', 3, 1, 700);
      call('capBeside', 'capAll', 1, 1, 1900);
      break;
    case 'match':
      show('capTry', 600);
      call('capTry', 'capFind', 1, 1, 1000);
      call('capFind', 'capFind', 2, 1, 400);
      call('capFind', 'capFox', 3, 1, 1200);
      run('capFox', 'capFox', cellOf(grid, 4, 3), 600, {}, 'fox');
      run('capFox', 'capFox', cellOf(grid, 4, 2), 900, {}, 'fox');
      run('capFox', 'capFox', cellOf(grid, 3, 0), 900, {}, 'fox');
      call('capMore', 'capMore', 0, 1, 1600);
      break;
    case 'steps':
      show('capFrom', 1800);
      show('capStepsRight', 1700, { help: helpFor(play, false) });
      show('capStepsUp', 1700, { help: helpFor(play, true) });
      call('capStepsCall', 'capThere', 3, 2, 1900);
      break;
    case 'bark':
      show('capTry', 900);
      call('capTry', 'capBark', 1, 1, 1900);
      show('capArea', 1900, { help: helpFor(play, false) });
      call('capArea', 'capBarkTwo', 4, 1, 1700);
      show('capArea', 1500, { help: helpFor(play, false) });
      call('capArea', 'capThere', 3, 2, 1900);
      break;
    case 'woods':
      show('capTrees', 2000);
      show('capRoom', 2100, { help: helpFor(play, false) });
      call('capRoom', 'capPart', 2, 2, 1500);
      call('capBeside', 'capBeside', 3, 2, 700);
      call('capBeside', 'capAll', 1, 2, 1900);
      break;
    case 'counts':
      show('capEdge', 2300);
      show('capRow', 1200);
      call('capRow', 'capRow', 2, 1, 300);
      call('capRow', 'capRow', 1, 1, 200);
      call('capRow', 'capRow', 3, 1, 900);
      call('capRowTwo', 'capRowTwo', 0, 3, 200);
      call('capRowTwo', 'capAll', 1, 3, 1500);
      break;
    case 'race':
      show('capBoth', 1800);
      call('capFind', 'capFind', 2, 1, 300);
      call('capFind', 'capFind', 3, 1, 300);
      call('capFind', 'capFox', 3, 3, 800);
      run('capFox', 'capFox', cellOf(grid, 0, 3), 500, {}, 'fox');
      run('capFox', 'capFox', cellOf(grid, 3, 2), 700, {}, 'fox');
      call('capMore', 'capMore', 1, 1, 300);
      call('capMore', 'capMore', 1, 3, 1400);
      break;
    case 'mirror':
      show('capTwin', 2300);
      show('capAway', 1800, { help: helpFor(play, false) });
      show('capSame', 2000, { help: helpFor(play, true) });
      call('capPost', 'capPost', 4, 1, 2200);
      break;
    case 'corner':
      show('capFence', 2000);
      show('capLine', 1300, { help: helpFor(play, false) });
      show('capLine', 1600, { help: helpFor(play, true) });
      call('capPost', 'capPost', 4, 1, 1100);
      show('capClosed', 1500);
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The field takes the upper part, the desk the lower one. */
export const SCENE_HIGH = 336;
const KEY = { wide: 42, gap: 5, start: 16, top: SCENE_HIGH + 14 } as const;
/** Where a key is on the desk: the letters first, and the numbers after a wider gap. */
const keyAt = (grid: Grid, { way, n }: Key): number =>
  KEY.start + (way === 'column' ? n : grid.columns + n + 0.5) * (KEY.wide + KEY.gap);

export function demoFrame({ play, picked, help, trip, last }: DemoStep): SnowFrame {
  const { task: one, holes } = play;
  const { grid, goal, kind, things, poles, trees, axis, from } = one;
  const done = isDone(play);
  const found = goal !== null && done;
  return {
    game: 1,
    grid,
    dog: 'husky',
    fox: kind === 'match',
    holes,
    things: goal === null ? things : [],
    finds: found ? things.map(({ id, at }) => ({ n: at, id })) : [],
    trees,
    edge: edgeOf(play),
    axis,
    flag: from ?? (kind === 'call' && !found ? goal : null),
    poles,
    post: (kind === 'corner' || kind === 'mirror') && found ? goal : null,
    mark: null,
    cursor: null,
    help,
    picked,
    trip,
    last,
    storms: 0,
    near: null,
    mood: done ? 'done' : 'play',
  };
}

const SUMMARY: Readonly<Record<SnowFilm, SnowMessageKey>> = {
  go: 'summaryGo',
  call: 'summaryCall',
  nose: 'summaryNose',
  search: 'summarySearch',
  match: 'summaryMatch',
  points: 'summaryPoints',
  corner: 'summaryCorner',
  steps: 'summarySteps',
  bark: 'summaryBark',
  woods: 'summaryWoods',
  counts: 'summaryCounts',
  race: 'summaryRace',
  mirror: 'summaryMirror',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-snow-demo',
  imports: [DogFace, FilmCaption, FilmControls, SnowBiscuit, SnowRadio, SnowScene, SnowSteps],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-snow-scene
          [frame]="frame()"
          [width]="stage.width"
          [height]="sceneHigh"
          [labels]="true"
        />
        @if (duel()) {
          <div class="chip">
            <app-dog-face dog="husky" /><b class="me">{{ scores().me }}</b>
            <app-dog-face dog="fox" /><b class="fox">{{ scores().fox }}</b>
          </div>
        } @else if (walk().length) {
          <div class="chip"><app-snow-steps [steps]="walk()" /></div>
        } @else if (step().play.biscuits) {
          <div class="chip"><app-snow-biscuit />{{ step().play.biscuits }}</div>
        }
        <div class="desk">
          @if (calls()) {
            @for (one of keys(); track one.key) {
              <span
                class="key"
                [class.on]="one.on"
                [class.up]="one.way === 'row'"
                [style.left.px]="one.x"
                >{{ one.text }}</span
              >
            }
          } @else {
            <div class="radio"><app-snow-radio />{{ goalName() }}</div>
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
  styleUrl: './snow-demo.css',
})
export class SnowDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<SnowFilm>();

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

  private readonly task = computed(() => TASKS[this.kind()]);
  protected readonly duel = computed(() => this.task().kind === 'match');
  protected readonly walk = computed(() => stepsOf(this.task()));
  /** The child calls the square itself. */
  protected readonly calls = computed(() => this.task().kind !== 'go');
  protected readonly goalName = computed(() => {
    const { grid, goal } = this.task();
    return goal === null ? '' : nameOf(grid, goal, this.i.locale());
  });
  protected readonly scores = computed(() => {
    const { play } = this.step();
    return { me: partsOf(play, 'me'), fox: partsOf(play, 'fox') };
  });
  protected readonly keys = computed(() => {
    const { grid } = this.task();
    const { picked, trip } = this.step();
    const on = trip?.by === 'me' ? { column: xOf(grid, trip.to), row: yOf(grid, trip.to) } : picked;
    return (['column', 'row'] as const).flatMap((way) =>
      Array.from({ length: way === 'column' ? grid.columns : grid.rows }, (_, n) => ({
        key: `${way} ${n}`,
        way,
        text: (way === 'column' ? columnName : rowName)(grid, n),
        on: on[way] === n,
        x: keyAt(grid, { way, n }),
      })),
    );
  });
  private readonly layout = computed(() =>
    snowLayout(STAGE.width, SCENE_HIGH, this.task().grid, { edge: this.task().counts }),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const { grid } = this.task();
    const place = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (finger === undefined) return place(STAGE.width - 40, STAGE.height + 30);
    if (typeof finger === 'object') return place(keyAt(grid, finger) + KEY.wide / 2, KEY.top + 30);
    const at = this.layout();
    const { x, y } = squareSpot(at, grid, finger);
    return place(x + at.cell / 2, y + at.high * 0.62);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: SnowFilm | null = null;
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
  protected t(key: SnowMessageKey) {
    return snowText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
