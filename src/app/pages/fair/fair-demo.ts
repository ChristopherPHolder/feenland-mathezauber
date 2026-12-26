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
import { FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { ballArt, partArt, wordArt, type Art } from './fair-art';
import { FairArt } from './fair-art-view';
import { fairDemoText, type FairDemoKey } from './fair-demo-text';
import type { FairFrame } from './fair-frame';
import { QUIET, stallView, workFor, type Work } from './fair-frames';
import { FairLabels } from './fair-labels';
import { fieldSpot, placeWheel, project, stallFor } from './fair-layout';
import type { DemoKind } from './fair-stages';
import { fairText } from './fair-messages';
import { bagArt } from './fair-pictures';
import { FairScene } from './fair-scene';
import { FairWish } from './fair-wish';
import { answersOf, partOf, type Draw, type Task } from './fair-tasks';
import { EMPTY_BAG, type Bag, type Kind } from './fair-things';
import { faceSign } from './fair-twists';

/** One picture of a film: what lies on the counter, and where the finger points. */
export interface DemoStep {
  readonly caption: FairDemoKey;
  readonly ms: number;
  readonly work: Work;
  /** Waiting, on a tool (its place in the row), on the big button or on a field of the wheel. */
  readonly finger: 'rest' | 'go' | { readonly tool: number } | { readonly field: number };
}

const bag = (more: Partial<Bag>): Bag => ({ ...EMPTY_BAG, ...more });
const CONES = {
  what: 'cones',
  parts: [
    ['mint', 'choco'],
    ['cherry', 'wafer'],
  ],
  places: 2,
} as const;

/** The film's task. Every bag, wheel and shelf in it is made up and fixed. */
export const DEMO_TASKS: Readonly<Record<DemoKind, Task>> = {
  word: {
    kind: 'word',
    bag: bag({ green: 4, yellow: 1 }),
    wish: { kinds: ['green'], not: false },
    words: ['impossible', 'possible', 'certain'],
  },
  more: { kind: 'more', bag: bag({ red: 2, blue: 4 }), left: 'red', right: 'blue' },
  bags: {
    kind: 'bags',
    bags: [bag({ yellow: 2, green: 1 }), bag({ yellow: 3, green: 6 })],
    want: 'yellow',
  },
  fill: {
    kind: 'fill',
    order: { is: 'more', a: 'yellow', b: 'blue' },
    size: null,
    kinds: ['blue', 'yellow'],
    start: bag({ yellow: 1, blue: 2 }),
  },
  wheel: {
    kind: 'wheel',
    order: { is: 'same', kinds: ['red', 'blue'] },
    start: ['red', 'blue', 'red', 'red', 'blue', 'red'],
    fixed: [false, false, false, false, false, false],
    paints: ['red', 'blue'],
  },
  dice: { kind: 'dice', dice: 2, left: 7, right: 2 },
  ways: {
    kind: 'ways',
    ...CONES,
    given: [
      [0, 0],
      [0, 1],
    ],
    open: false,
  },
  row: {
    kind: 'ways',
    what: 'lanterns',
    parts: [['red', 'blue', 'yellow']],
    places: 3,
    given: [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
    ],
    open: false,
  },
  count: { kind: 'count', ...CONES, options: [2, 3, 4, 6] },
  which: {
    kind: 'which',
    bags: [bag({ red: 2, green: 2 }), bag({ red: 4, blue: 2 })],
    drawn: ['red', 'green'],
  },
  pair: {
    kind: 'pair',
    bag: bag({ red: 1, blue: 3 }),
    pair: ['red', 'red'],
    words: ['impossible', 'possible', 'certain'],
  },
  sure: {
    kind: 'sure',
    bag: bag({ blue: 2, yellow: 2 }),
    want: 'yellow',
    need: 1,
    options: [1, 2, 3, 4],
  },
  twin: {
    kind: 'fill',
    order: { is: 'like', a: 'red', model: bag({ red: 1, blue: 2 }) },
    size: 6,
    kinds: ['red', 'blue'],
    start: bag({ red: 2, blue: 2 }),
  },
  spin: {
    kind: 'spin',
    fields: ['red', 'blue', 'yellow', 'blue', 'yellow', 'blue'],
    widths: [5, 1, 2, 1, 2, 1],
    left: 'red',
    right: 'blue',
  },
  faces: { kind: 'faces', left: { is: 'even' }, right: { is: 'one', n: 6 } },
  ban: { kind: 'ways', ...CONES, given: [[0, 1]], open: false, bans: [[0, 0]] },
  boats: {
    kind: 'ways',
    what: 'boats',
    parts: [['fox', 'bunny', 'bear']],
    places: 2,
    given: [[0, 1]],
    open: false,
  },
};

const SUMMARY: Readonly<Record<DemoKind, FairDemoKey>> = {
  word: 'summaryWord',
  more: 'summaryMore',
  bags: 'summaryBags',
  fill: 'summaryFill',
  wheel: 'summaryWheel',
  dice: 'summaryDice',
  ways: 'summaryWays',
  row: 'summaryRow',
  count: 'summaryCount',
  which: 'summaryWhich',
  pair: 'summaryPair',
  sure: 'summarySure',
  twin: 'summaryTwin',
  spin: 'summarySpin',
  faces: 'summaryFaces',
  ban: 'summaryBan',
  boats: 'summaryBoats',
};

const drawn = (...kinds: Kind[]): readonly Draw[] =>
  kinds.map((kind) => ({ bars: [], kinds: [kind], field: -1, dice: [] }));
/** The draws at the end of a film, each with the bar it lands in. */
const barred = (draws: readonly Draw[], bars: readonly (readonly number[])[]): readonly Draw[] =>
  draws.map((draw, n) => ({ ...draw, bars: bars[n] }));

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const start = workFor(DEMO_TASKS[kind]);
  const step = (
    caption: FairDemoKey,
    ms: number,
    finger: DemoStep['finger'] = 'rest',
    work: Partial<Work> = {},
  ): DemoStep => ({ caption, ms, finger, work: { ...start, ...work } });
  switch (kind) {
    case 'word': {
      // The bars stand in the order of the colours: yellow, then green.
      const draws = barred(drawn('green', 'green', 'yellow', 'green', 'green', 'green'), [
        [1],
        [1],
        [0],
        [1],
        [1],
        [1],
      ]);
      return [
        step('capLook', 2000),
        step('capOther', 2200),
        step('capPossible', 2200, { tool: 1 }),
        step('capDraw', 900, 'rest', { solved: true, draws, shown: 2 }),
        step('capDraw', 900, 'rest', { solved: true, draws, shown: 4 }),
        step('capDraw', 2200, 'rest', { solved: true, draws, shown: 6 }),
      ];
    }
    case 'more': {
      const draws = barred(drawn('blue', 'red', 'blue', 'blue', 'red', 'blue'), [
        [1],
        [0],
        [1],
        [1],
        [0],
        [1],
      ]);
      return [
        step('capLook', 1900),
        step('capCount', 2200),
        step('capMore', 2200, { tool: 2 }),
        step('capDraw', 1000, 'rest', { solved: true, draws, shown: 3 }),
        step('capDraw', 2200, 'rest', { solved: true, draws, shown: 6 }),
      ];
    }
    case 'bags':
      return [
        step('capLook', 1900),
        step('capOthers', 2300),
        step('capMost', 2200, { tool: 0 }),
        step('capDraw', 2400, 'rest', {
          solved: true,
          draws: Array.from({ length: 6 }, (_, n) => ({
            bars: n === 2 ? [1] : n % 2 ? [0] : [0, ...(n ? [] : [1])],
            kinds: ['yellow', 'green'],
            field: -1,
            dice: [],
          })),
          shown: 6,
        }),
      ];
    case 'fill':
      return [
        step('capOrder', 2300),
        step('capPut', 1000, { tool: 1 }, { bag: bag({ yellow: 2, blue: 2 }) }),
        step('capPut', 1300, { tool: 1 }, { bag: bag({ yellow: 3, blue: 2 }) }),
        step('capReady', 2400, 'go', { bag: bag({ yellow: 3, blue: 2 }) }),
      ];
    case 'wheel':
      return [
        step('capFields', 2300),
        step('capPaint', 1300, { field: 3 }),
        step(
          'capPaint',
          1500,
          { field: 3 },
          {
            fields: ['red', 'blue', 'red', 'blue', 'blue', 'red'],
          },
        ),
        step('capReady', 2400, 'go', { fields: ['red', 'blue', 'red', 'blue', 'blue', 'red'] }),
      ];
    case 'dice': {
      const roll = (a: number, b: number, bar: number): Draw => ({
        bars: [bar],
        kinds: [],
        field: -1,
        dice: [a, b],
      });
      return [
        step('capPairs', 2300),
        step('capSix', 2300),
        step('capTwo', 2200, { tool: 0 }),
        step('capSix', 2400, 'rest', {
          solved: true,
          draws: [roll(1, 6, 0), roll(5, 3, 2), roll(2, 5, 0), roll(6, 4, 2), roll(3, 4, 0)],
          shown: 5,
        }),
      ];
    }
    case 'ways':
      return [
        step('capKeep', 1500, { tool: 1 }, { hand: [1, null] }),
        step('capSwap', 1300, { tool: 2 }, { hand: [1, 0] }),
        step('capShelf', 1500, 'go', { hand: [1, 0] }),
        step('capKeep', 1400, 'rest', { hand: [1, 0], found: [[1, 0]] }),
        step('capSwap', 1500, { tool: 3 }, { hand: [1, 1], found: [[1, 0]] }),
        step('capShelf', 2400, 'go', {
          found: [
            [1, 0],
            [1, 1],
          ],
          solved: true,
        }),
      ];
    case 'row':
      return [
        step('capHang', 1300, { tool: 2 }, { hand: [2, null, null] }),
        step('capHang', 1100, { tool: 0 }, { hand: [2, 0, null] }),
        step('capHang', 1300, { tool: 1 }, { hand: [2, 0, 1] }),
        step('capShelf', 1500, 'go', { hand: [2, 0, 1] }),
        step('capRow', 2400, 'rest', { found: [[2, 0, 1]] }),
      ];
    case 'count':
      return [
        step('capOne', 2500),
        step('capAll', 2500),
        step('capProof', 1600, { tool: 2 }),
        step('capProof', 2600, 'rest', { solved: true }),
      ];
    case 'which':
      return [
        step('capCame', 2200),
        step('capWhere', 2400),
        step('capOnly', 2200, { tool: 0 }),
        step('capOnly', 2400, 'rest', { solved: true }),
      ];
    case 'pair': {
      const two = (a: Kind, b: Kind): Draw => ({ bars: [1], kinds: [a, b], field: -1, dice: [] });
      const draws = [two('blue', 'red'), two('blue', 'blue'), two('red', 'blue')];
      return [
        step('capTwice', 2400),
        step('capAlone', 2400),
        step('capNever', 2200, { tool: 0 }),
        step('capNever', 1000, 'rest', { solved: true, draws, shown: 1 }),
        step('capNever', 1000, 'rest', { solved: true, draws, shown: 2 }),
        step('capNever', 2400, 'rest', { solved: true, draws, shown: 3 }),
      ];
    }
    case 'sure': {
      const draws = barred(drawn('blue', 'blue', 'yellow'), [[0], [0], [1]]);
      return [
        step('capOutside', 2000),
        step('capWorst', 2300),
        step('capThen', 2200, { tool: 2 }),
        step('capWorst', 1000, 'rest', { solved: true, draws, shown: 1 }),
        step('capWorst', 1300, 'rest', { solved: true, draws, shown: 2 }),
        step('capThen', 2600, 'rest', { solved: true, draws, shown: 3 }),
      ];
    }
    case 'twin':
      return [
        step('capModel', 2400),
        step('capDouble', 1100, { tool: 1 }, { bag: bag({ red: 2, blue: 3 }) }),
        step('capDouble', 1700, { tool: 1 }, { bag: bag({ red: 2, blue: 4 }) }),
        step('capReady', 2400, 'go', { bag: bag({ red: 2, blue: 4 }) }),
      ];
    case 'spin': {
      const stop = (field: number, kind: Kind, bar: number): Draw => ({
        bars: [bar],
        kinds: [kind],
        field,
        dice: [],
      });
      const draws = [
        stop(0, 'red', 0),
        stop(3, 'blue', 1),
        stop(0, 'red', 0),
        stop(2, 'yellow', 2),
        stop(0, 'red', 0),
      ];
      return [
        step('capMany', 2400),
        step('capRoom', 2400),
        step('capRoom', 2000, { tool: 0 }),
        step('capRoom', 1000, 'rest', { solved: true, draws, shown: 2 }),
        step('capRoom', 2400, 'rest', { solved: true, draws, shown: 5 }),
      ];
    }
    case 'faces': {
      const roll = (value: number, ...bars: number[]): Draw => ({
        bars,
        kinds: [],
        field: -1,
        dice: [value],
      });
      const draws = [roll(2, 0), roll(5, 2), roll(6, 0, 1), roll(1, 2), roll(4, 0)];
      return [
        step('capEven', 2400),
        step('capSingle', 2400),
        step('capThree', 2200, { tool: 0 }),
        step('capThree', 1000, 'rest', { solved: true, draws, shown: 3 }),
        step('capThree', 2400, 'rest', { solved: true, draws, shown: 5 }),
      ];
    }
    case 'ban':
      return [
        step('capBan', 2600),
        step('capBan', 1300, { tool: 2 }, { hand: [1, 0] }),
        step('capShelf', 1600, 'go', { hand: [1, 0] }),
        step('capSwap', 1700, { tool: 3 }, { hand: [1, 1], found: [[1, 0]] }),
        step('capShelf', 2400, 'go', {
          found: [
            [1, 0],
            [1, 1],
          ],
          solved: true,
        }),
      ];
    case 'boats':
      return [
        step('capSeat', 1700, { tool: 2 }, { hand: [2, null] }),
        step('capSeat', 1500, { tool: 0 }, { hand: [2, 0] }),
        step('capShelf', 1700, 'go', { hand: [2, 0] }),
        step('capRound', 2800, 'rest', { found: [[0, 2]] }),
      ];
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 190, tools: 58 } as const;

/** What the stall shows in one picture of the film. */
export function demoFrame(kind: DemoKind, step: DemoStep): FairFrame {
  const last = step.work.solved;
  return {
    ...QUIET,
    ...stallView(DEMO_TASKS[kind], step.work),
    places: 3,
    guests: [{ guest: 'fox', has: last ? 'balloon' : 'question' }],
    lit: ['gate', 'tent', 'ferris', 'candy'],
    mood: last ? 'happy' : 'wait',
  };
}

interface Tool {
  readonly art: Art | null;
  readonly text: string;
}

/**
 * A tiny "how to play" film on the game's own flat stall, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button
 * pauses it or plays it again, and it holds while it is scrolled out of view. Under calm motion
 * it does not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-fair-demo',
  imports: [FairArt, FairLabels, FairScene, FairWish, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-fair-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <app-fair-labels [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        @if (!step().work.solved) {
          <app-fair-wish [task]="task()" [width]="stage.width" [height]="stage.height" />
        }
        <div class="tools">
          @for (tool of tools(); track $index) {
            <span
              class="tool"
              [class.long]="tool.text.length > 3"
              [class.pressed]="pressed($index)"
            >
              @if (tool.art; as art) {
                <app-fair-art [art]="art" />
              } @else {
                {{ tool.text }}
              }
            </span>
          }
          @if (goText(); as go) {
            <span class="go" [class.pressed]="step().finger === 'go'">{{ go }}</span>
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
      <p class="caption" aria-hidden="true">{{ t(step().caption) }}</p>
      <ui-film-controls
        [count]="steps().length - 1"
        [current]="shown()"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './fair-demo.css',
})
export class FairDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly task = computed(() => DEMO_TASKS[this.kind()]);
  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);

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
  protected readonly step = computed(() => this.steps()[this.shown()]);
  protected readonly frame = computed(() => demoFrame(this.kind(), this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  /** The row under the stall: the same pictures as on the game's own buttons. */
  protected readonly tools = computed<readonly Tool[]>(() => {
    const task = this.task();
    const pictures = (...art: Art[]): Tool[] => art.map((item) => ({ art: item, text: '' }));
    switch (task.kind) {
      case 'word':
      case 'pair':
        return pictures(...task.words.map(wordArt));
      case 'more':
      case 'spin':
        return [
          ...pictures(ballArt(task.left)),
          { art: null, text: '=' },
          ...pictures(ballArt(task.right)),
        ];
      case 'bags':
      case 'which':
        return [
          ...pictures(bagArt(task.bags[0], true, 0)),
          { art: null, text: '=' },
          ...pictures(bagArt(task.bags[1], true, 0)),
        ];
      case 'fill':
        return pictures(...task.kinds.map(ballArt));
      case 'dice':
        return [`${task.left}`, '=', `${task.right}`].map((text) => ({ art: null, text }));
      case 'faces':
        return [faceSign(task.left), '=', faceSign(task.right)].map((text) => ({
          art: null,
          text,
        }));
      case 'count':
      case 'sure':
        return answersOf(task).map((answer) => ({ art: null, text: `${answer}` }));
      case 'ways':
        return pictures(
          ...task.parts.flatMap((row, place) =>
            row.map((_, choice) => partArt(partOf(task, place, choice))),
          ),
        );
      case 'wheel':
        return [];
    }
  });
  /** The big button, where the level has one. */
  protected readonly goText = computed(() => {
    const { kind } = this.task();
    if (kind === 'fill' || kind === 'wheel') return fairText(this.i.locale(), 'ready');
    return kind === 'ways' ? fairText(this.i.locale(), 'shelve') : '';
  });

  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const y = STAGE.height + 26;
    if (finger === 'rest') return `362px ${y + 6}px`;
    const count = this.tools().length;
    // The row is centred: tools are 46 wide with gaps of 5, the big button is 132.
    const wide = count * 51 + (this.goText() ? 132 : -5);
    const left = STAGE.width / 2 - wide / 2;
    if (finger === 'go') return `${left + count * 51 + 60}px ${y}px`;
    if ('tool' in finger) return `${left + finger.tool * 51 + 16}px ${y}px`;
    const stall = stallFor(STAGE.width, STAGE.height);
    const wheel = placeWheel(stall);
    const spot = fieldSpot(wheel, finger.field, this.frame().wheel?.fields.length ?? 6);
    const at = project(stall, spot.x, spot.y);
    return `${at.x - 12}px ${at.y}px`;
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

  protected t(key: FairDemoKey) {
    return fairDemoText(this.i.locale(), key);
  }
  protected pressed(index: number) {
    const { finger } = this.step();
    return typeof finger === 'object' && 'tool' in finger && finger.tool === index;
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
