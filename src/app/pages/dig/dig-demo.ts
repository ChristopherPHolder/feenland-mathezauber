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
import type { DigFrame, Tool } from './dig-frame';
import { adviceFor, dig, type DigPlay, flag, isDone, isRead, startPlay } from './dig-game';
import { digLayout, squareSpot } from './dig-layout';
import type { Clues, Line } from './dig-lines';
import { digText, type DigMessageKey } from './dig-messages';
import { cluesOf, type Glaze, type Picture, toneCluesOf } from './dig-pictures';
import { DigScene } from './dig-scene';
import type { DigFilm, DigTask } from './dig-stages';
import { ToolPicture } from './dig-tools';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: DigMessageKey;
  readonly ms: number;
  readonly play: DigPlay;
  readonly tool: Tool;
  /** The line the film talks about. */
  readonly line?: Line;
  /** Where the stones of the line may lie: only thought, nothing is brushed yet. */
  readonly maybe?: readonly number[];
  /** The finger is on a square, or on a tool. */
  readonly finger?: number | Tool;
}

interface Small {
  /** The rows and the columns without their numbers. */
  readonly rows?: readonly number[];
  readonly columns?: readonly number[];
  readonly found?: readonly number[];
  readonly tones?: boolean;
  /** The rows whose number is a round one. */
  readonly round?: readonly number[];
  readonly mirror?: boolean;
}
const small = (ground: Glaze, drawn: string, more: Small = {}): DigTask => {
  const rows = drawn.split('/');
  const picture: Picture = {
    id: 'boat',
    ground,
    width: rows[0]!.length,
    height: rows.length,
    squares: [...rows.join('')].map((letter) => (letter === '.' ? null : (letter as Glaze))),
  };
  const clues = more.tones ? toneCluesOf(picture) : cluesOf(picture);
  const { round, found = [], mirror } = more;
  const read: Clues = {
    ...clues,
    rows: clues.rows.map((clue, n) =>
      more.rows?.includes(n) ? null : round?.includes(n) ? [clue!.reduce((a, b) => a + b)] : clue,
    ),
    columns: clues.columns.map((clue, n) => (more.columns?.includes(n) ? null : clue)),
    ...(round && {
      round: {
        rows: clues.rows.map((_, n) => round.includes(n)),
        columns: clues.columns.map(() => false),
      },
    }),
    ...(mirror && { mirror }),
  };
  return { picture, clues: read, found };
};
/** The small walls of the films. Each film plays the game itself on one of them. */
const TASKS: Readonly<Record<DigFilm, DigTask>> = {
  one: small('c', '.r./rrr/yyy'),
  sure: small('c', '...yo/yyyy./.ooo.'),
  two: small('v', 'y.y.y/yyyyy/yryry'),
  tones: small('c', 'kyyyy/kyyyy/k....', { tones: true }),
  lost: small('c', '.rr./rrrr/.yy.', { rows: [1] }),
  found: small('c', 'rrr../rrrrr/..rrr', { columns: [0, 1], found: [0] }),
  round: small('v', 'y.y.y/yyyyy/..y..', { round: [0] }),
  mirror: small('c', '.r.r./rrrrr/.rrr.', { columns: [3, 4], mirror: true }),
};

export function demoSteps(kind: DigFilm): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startPlay(TASKS[kind]);
  let tool: Tool = 'brush';
  const { width } = play.task.picture;
  const show = (caption: DigMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, tool, ...more });
  /** The finger goes along these squares. */
  const brush = (caption: DigMessageKey, squares: readonly number[], line?: Line) => {
    show(caption, 800, { finger: squares[0]!, line });
    for (const n of squares) {
      play = dig(play, n);
      show(caption, 420, { finger: n, line });
    }
  };
  /** What is left, square by square, as the rules allow it. */
  const rest = (caption: DigMessageKey) => {
    show(caption, 700);
    for (let n = 0; n < 20 && !isDone(play); n++) {
      const next = adviceFor(play, true);
      if (next?.kind !== 'square' || next.is !== 'stone') break;
      show(caption, 380, { finger: next.square });
      play = dig(play, next.square);
      show(caption, 260, { finger: next.square });
    }
  };
  const row = (n: number): Line => ({ way: 'row', n });
  const column = (n: number): Line => ({ way: 'column', n });
  const at = (x: number, y: number) => y * width + x;
  switch (kind) {
    case 'one':
      show('capCount', 1900, { line: row(1) });
      brush('capDig', [at(0, 1), at(1, 1), at(2, 1)], row(1));
      show('capDig', 700);
      show('capColumn', 1700, { line: column(1) });
      brush('capColumn', [at(1, 0), at(1, 2)], column(1));
      rest('capRest');
      break;
    case 'sure': {
      const line = row(1);
      const all = [0, 1, 2, 3, 4].map((x) => at(x, 1));
      show('capOneEnd', 1900, { line, maybe: all.slice(0, 4) });
      show('capOtherEnd', 1900, { line, maybe: all.slice(1) });
      show('capBoth', 1500, { line, maybe: all.slice(1, 4) });
      brush('capBoth', all.slice(1, 4), line);
      rest('capRest');
      break;
    }
    case 'two':
      show('capThree', 2300, { line: row(0) });
      brush('capThree', [at(0, 0)], row(0));
      show('capGap', 1100, { finger: 'flag', line: row(0) });
      tool = 'flag';
      show('capGap', 800, { finger: 'flag', line: row(0) });
      show('capGap', 700, { finger: at(1, 0), line: row(0) });
      play = flag(play, at(1, 0));
      show('capGap', 1300, { finger: at(1, 0), line: row(0) });
      show('capRest', 800, { finger: 'brush' });
      tool = 'brush';
      show('capRest', 500, { finger: 'brush' });
      rest('capRest');
      break;
    case 'lost':
      show('capWorn', 2100, { line: row(1) });
      show('capOther', 1500, { line: column(1) });
      brush('capOther', [at(1, 0), at(1, 1), at(1, 2)], column(1));
      brush('capOther', [at(2, 0), at(2, 1), at(2, 2)], column(2));
      rest('capRest');
      break;
    case 'tones':
      show('capTones', 2100, { line: row(0) });
      brush(
        'capTouch',
        [0, 1, 2, 3, 4].map((x) => at(x, 0)),
        row(0),
      );
      show('capTouch', 1100);
      rest('capRest');
      break;
    case 'found':
      show('capFree', 2000, { line: row(0) });
      brush('capBegins', [at(1, 0), at(2, 0)], row(0));
      show('capBegins', 900);
      rest('capRest');
      break;
    case 'round':
      show('capRound', 2100, { line: row(0) });
      show('capAnywhere', 1000, { line: row(0), maybe: [at(0, 0), at(1, 0), at(2, 0)] });
      show('capAnywhere', 1000, { line: row(0), maybe: [at(0, 0), at(3, 0), at(4, 0)] });
      show('capAnywhere', 1000, { line: row(0), maybe: [at(1, 0), at(2, 0), at(4, 0)] });
      show('capOther', 900, { line: column(2) });
      brush('capOther', [at(2, 0), at(2, 1), at(2, 2)], column(2));
      rest('capRest');
      break;
    case 'mirror':
      show('capHalves', 2400);
      brush('capTwin', [at(1, 0), at(1, 1), at(1, 2)], column(1));
      show('capTwin', 900);
      rest('capRest');
      break;
  }
  show('capShines', 2600);
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The wall takes the upper part, the two tools the lower one. */
export const SCENE_HIGH = 330;
const TOOLS: readonly { readonly tool: Tool; readonly x: number }[] = [
  { tool: 'brush', x: 180 },
  { tool: 'flag', x: 290 },
];

export function demoFrame({ play, line }: DemoStep): DigFrame {
  const { clues } = play.task;
  return {
    game: 1,
    task: play.task,
    squares: play.squares,
    read: {
      rows: clues.rows.map((_, n) => isRead(play, { way: 'row', n })),
      columns: clues.columns.map((_, n) => isRead(play, { way: 'column', n })),
    },
    cursor: null,
    line: line ?? null,
    hint: null,
    wrong: null,
    slips: 0,
    slip: null,
    storms: 0,
    near: null,
    mood: isDone(play) ? 'done' : 'dig',
  };
}

const SUMMARY: Readonly<Record<DigFilm, DigMessageKey>> = {
  one: 'summaryOne',
  sure: 'summarySure',
  two: 'summaryTwo',
  tones: 'summaryTones',
  lost: 'summaryLost',
  found: 'summaryFound',
  round: 'summaryRound',
  mirror: 'summaryMirror',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-dig-demo',
  imports: [DigScene, FilmCaption, FilmControls, ToolPicture],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-dig-scene
          [frame]="frame()"
          [width]="stage.width"
          [height]="sceneHigh"
          [numbers]="true"
        />
        @for (one of maybe(); track one.n) {
          <span
            class="maybe"
            [style.left.px]="one.x"
            [style.top.px]="one.y"
            [style.width.px]="one.size"
            [style.height.px]="one.size"
          ></span>
        }
        <div class="desk">
          @for (one of tools; track one.tool) {
            <span class="tool" [class.held]="step().tool === one.tool" [style.left.px]="one.x">
              <app-tool-picture [tool]="one.tool" />
            </span>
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
  styleUrl: './dig-demo.css',
})
export class DigDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DigFilm>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
  protected readonly tools = TOOLS;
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

  private readonly layout = computed(() =>
    digLayout(STAGE.width, SCENE_HIGH, TASKS[this.kind()].clues),
  );
  protected readonly maybe = computed(() => {
    const at = this.layout();
    const { width } = TASKS[this.kind()].picture;
    return (this.step().maybe ?? []).map((n) => ({
      n,
      ...squareSpot(at, width, n),
      size: at.cell,
    }));
  });
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const place = (x: number, y: number) => `${x - 18}px ${y}px`;
    if (finger === undefined) return place(STAGE.width - 40, STAGE.height + 30);
    if (typeof finger === 'string')
      return place(TOOLS.find(({ tool }) => tool === finger)!.x + 45, SCENE_HIGH + 48);
    const at = this.layout();
    const { x, y } = squareSpot(at, TASKS[this.kind()].picture.width, finger);
    return place(x + at.cell / 2, y + at.cell * 0.6);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: DigFilm | null = null;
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
  protected t(key: DigMessageKey) {
    return digText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
