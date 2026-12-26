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
import { WashSock } from './wash-art';
import type { WashFrame } from './wash-frame';
import { layoutFor, lineAt, pegAt, project, SOCK_HIGH } from './wash-layout';
import { type Hue, HUES, inOrder, type Line, lookAt, type Ropes, type Sock } from './wash-lines';
import { washText, type WashMessageKey } from './wash-messages';
import { WashScene } from './wash-scene';
import type { WashRules, WashStage } from './wash-stages';

/**
 * The films: a row, a set, a row in steps, a sock that moves to another line, and one for each
 * twist: dots, sums, the magic sock, frozen socks, a board on every line, and counted pegs.
 */
export type DemoKind =
  | 'row'
  | 'set'
  | 'step'
  | 'lift'
  | 'dots'
  | 'sums'
  | 'wild'
  | 'ice'
  | 'boards'
  | 'pegs';
export function demoOf({ washes }: Pick<WashStage, 'washes'>): DemoKind {
  const [{ faces, wild, ice, steps, pegs, kinds }] = washes as readonly [WashRules];
  if (faces) return faces;
  if (wild) return 'wild';
  if (ice) return 'ice';
  if (steps) return 'boards';
  if (pegs) return 'pegs';
  if (washes.some(({ step }) => step > 1)) return 'step';
  if (washes.some(({ lift }) => lift[1] > 0)) return 'lift';
  return kinds === 'rows' ? 'row' : 'set';
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: WashMessageKey;
  readonly ms: number;
  readonly lines: readonly Line[];
  readonly basket: readonly Sock[];
  /** The sock in the hand. */
  readonly held?: number;
  /** The finger is on a sock or on a line. */
  readonly finger?: { readonly sock: number } | { readonly line: number };
  /** It cannot be taken: its line shakes. */
  readonly bump?: number;
  readonly party?: boolean;
}

const sock = (id: number, hue: Hue, n: number, more: Partial<Sock> = {}): Sock => ({
  id,
  hue,
  n,
  ...more,
});
/** Films with a story of their own; the others hang three socks one after the other. */
type Told = 'lift' | 'ice' | 'pegs';
const STARTS: Readonly<
  Record<
    Exclude<DemoKind, Told>,
    { hangs: Line; basket: Line; good: WashMessageKey; news?: WashMessageKey }
  >
> = {
  row: {
    hangs: [sock(1, 1, 6), sock(2, 1, 7), sock(3, 1, 8)],
    basket: [sock(4, 0, 3), sock(5, 0, 5), sock(6, 0, 4)],
    good: 'capRow',
  },
  set: {
    hangs: [sock(1, 0, 7), sock(2, 1, 7), sock(3, 2, 7)],
    basket: [sock(4, 1, 4), sock(5, 3, 4), sock(6, 0, 4)],
    good: 'capSet',
  },
  step: {
    hangs: [sock(1, 1, 4), sock(2, 1, 6), sock(3, 1, 8)],
    basket: [sock(4, 0, 10), sock(5, 0, 14), sock(6, 0, 12)],
    good: 'capRow',
    news: 'capStep',
  },
  dots: {
    hangs: [sock(1, 1, 6), sock(2, 1, 7, { face: 'dots' }), sock(3, 1, 8)],
    basket: [sock(4, 0, 3), sock(5, 0, 5, { face: 'dots' }), sock(6, 0, 4, { face: 'dots' })],
    good: 'capDots',
  },
  sums: {
    hangs: [sock(1, 0, 6), sock(2, 1, 6, { face: [5, 1] }), sock(3, 2, 6)],
    basket: [sock(4, 1, 8, { face: [5, 3] }), sock(5, 3, 8), sock(6, 0, 8, { face: [6, 2] })],
    good: 'capSums',
  },
  wild: {
    hangs: [sock(1, 0, 7), sock(2, 1, 7), sock(3, 2, 7)],
    basket: [sock(4, 0, 4), sock(5, 0, 6), sock(6, 0, 0, { wild: true })],
    good: 'capWildRow',
    news: 'capWild',
  },
  boards: {
    hangs: [sock(1, 1, 4), sock(2, 1, 6), sock(3, 1, 8)],
    basket: [sock(4, 0, 10), sock(5, 0, 20), sock(6, 0, 15)],
    good: 'capBoard',
    news: 'capBoards',
  },
};
/** What holds for the two lines of a film. */
export const ropesOf = (kind: DemoKind): Ropes => ({
  step: kind === 'step' ? 2 : 1,
  ...(kind === 'boards' && { steps: [2, 5] }),
  ...(kind === 'pegs' && { pegs: [3, 4] }),
});

function hangingSteps(kind: Exclude<DemoKind, Told>): readonly DemoStep[] {
  const { hangs, basket, good, news } = STARTS[kind];
  const { step } = ropesOf(kind);
  const [first, second, third] = basket;
  const at = (n: number, line: Line = inOrder(basket.slice(0, n), step)) => ({
    lines: [hangs, line],
    basket: basket.slice(n),
  });
  return [
    { caption: 'capBasket', ms: 1900, ...at(0) },
    ...(news ? [{ caption: news, ms: 2200, ...at(0) }] : []),
    { caption: 'capTap', ms: 1300, ...at(0), held: first!.id, finger: { sock: first!.id } },
    { caption: 'capLine', ms: 900, ...at(0), held: first!.id, finger: { line: 1 } },
    { caption: 'capLine', ms: 900, ...at(1), finger: { line: 1 } },
    { caption: 'capTap', ms: 900, ...at(1), held: second!.id, finger: { sock: second!.id } },
    { caption: 'capLine', ms: 900, ...at(2), finger: { line: 1 } },
    { caption: 'capTap', ms: 900, ...at(2), held: third!.id, finger: { sock: third!.id } },
    { caption: good, ms: 2300, ...at(3) },
    { caption: 'capDry', ms: 2400, ...at(3), party: true },
  ];
}
function liftingSteps(): readonly DemoStep[] {
  const fives = HUES.map((hue) => sock(hue + 1, hue, 5));
  const [red, ...rest] = fives;
  const [six, seven] = [sock(5, 0, 6), sock(6, 0, 7)];
  const full = { lines: [fives, [six, seven]], basket: [] };
  return [
    { caption: 'capBasket', ms: 1900, lines: [fives, []], basket: [six, seven] },
    { caption: 'capBasket', ms: 700, lines: [fives, [six]], basket: [seven], finger: { line: 1 } },
    { caption: 'capStuck', ms: 1900, ...full },
    { caption: 'capTake', ms: 1900, ...full, held: red!.id, finger: { sock: red!.id } },
    { caption: 'capTake', ms: 800, ...full, held: red!.id, finger: { line: 1 } },
    { caption: 'capBoth', ms: 2300, lines: [rest, [red!, six, seven]], basket: [] },
    { caption: 'capDry', ms: 2400, lines: [rest, [red!, six, seven]], basket: [], party: true },
  ];
}
/** The frozen five has to stay, but the eight at the other end may go. */
function icySteps(): readonly DemoStep[] {
  const row = [5, 6, 7, 8].map((n) => sock(n, 1, n, n === 5 ? { ice: true } : {}));
  const [five, , , eight] = row;
  const [red, yellow] = [sock(1, 0, 8), sock(2, 2, 8)];
  const full = { lines: [row, [red, yellow]], basket: [] };
  const good = { lines: [row.slice(0, 3), [red, eight!, yellow]], basket: [] };
  return [
    { caption: 'capBasket', ms: 1500, lines: [row, []], basket: [red, yellow] },
    { caption: 'capBasket', ms: 700, lines: [row, [red]], basket: [yellow], finger: { line: 1 } },
    { caption: 'capStuck', ms: 1700, ...full },
    { caption: 'capIce', ms: 2400, ...full, finger: { sock: five!.id }, bump: 0 },
    { caption: 'capThawed', ms: 1500, ...full, held: eight!.id, finger: { sock: eight!.id } },
    { caption: 'capThawed', ms: 800, ...full, held: eight!.id, finger: { line: 1 } },
    { caption: 'capBoth', ms: 2300, ...good },
    { caption: 'capDry', ms: 2400, ...good, party: true },
  ];
}
/** A row of three is right anywhere else, but here a fourth peg waits. */
function pegSteps(): readonly DemoStep[] {
  const sevens = [sock(1, 1, 7), sock(2, 2, 7), sock(3, 3, 7)];
  const [three, four, five, six] = [3, 4, 5, 6].map((n) => sock(n + 10, 0, n)) as [
    Sock,
    Sock,
    Sock,
    Sock,
  ];
  const at = (line: Line, basket: Line) => ({ lines: [sevens, line], basket });
  return [
    { caption: 'capPegs', ms: 2400, ...at([], [three, four, five, six]) },
    {
      caption: 'capTap',
      ms: 1000,
      ...at([], [three, four, five, six]),
      held: three.id,
      finger: { sock: three.id },
    },
    { caption: 'capLine', ms: 800, ...at([three], [four, five, six]), finger: { line: 1 } },
    { caption: 'capLine', ms: 700, ...at([three, four], [five, six]), finger: { line: 1 } },
    { caption: 'capBare', ms: 2200, ...at([three, four, five], [six]) },
    {
      caption: 'capTap',
      ms: 900,
      ...at([three, four, five], [six]),
      held: six.id,
      finger: { sock: six.id },
    },
    { caption: 'capFull', ms: 2300, ...at([three, four, five, six], []) },
    { caption: 'capDry', ms: 2400, ...at([three, four, five, six], []), party: true },
  ];
}
const TOLD: Readonly<Record<Told, () => readonly DemoStep[]>> = {
  lift: liftingSteps,
  ice: icySteps,
  pegs: pegSteps,
};
const isTold = (kind: DemoKind): kind is Told => kind in TOLD;
export const demoSteps = (kind: DemoKind): readonly DemoStep[] =>
  isTold(kind) ? TOLD[kind]() : hangingSteps(kind);

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 278 } as const;
/** The lines take the upper part, the basket stands below. */
export const LINES_HIGH = 200;
const BASKET_GAP = 56;
const PATTERN: Readonly<Record<DemoKind, number>> = {
  row: 1,
  set: 4,
  step: 9,
  lift: 7,
  dots: 15,
  sums: 16,
  wild: 17,
  ice: 18,
  boards: 19,
  pegs: 20,
};

export function demoFrame(kind: DemoKind, { lines, held, party, bump }: DemoStep): WashFrame {
  const ropes = ropesOf(kind);
  return {
    ...ropes,
    game: 0,
    lines: party ? lines.map(() => []) : lines,
    states: party ? lines.map(() => 'empty') : lookAt(lines, ropes),
    held: held === undefined ? null : { id: held, at: null },
    came: null,
    over: null,
    lit: [],
    calls: [],
    bumps: 0,
    bump: bump ?? null,
    cloud: null,
    wet: false,
    pattern: PATTERN[kind],
    mood: party ? 'party' : 'play',
  };
}

const SUMMARY: Readonly<Record<DemoKind, WashMessageKey>> = {
  row: 'summaryRow',
  set: 'summarySet',
  step: 'summaryStep',
  lift: 'summaryLift',
  dots: 'summaryDots',
  sums: 'summarySums',
  wild: 'summaryWild',
  ice: 'summaryIce',
  boards: 'summaryBoards',
  pegs: 'summaryPegs',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-wash-demo',
  imports: [FilmCaption, FilmControls, WashScene, WashSock],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-wash-scene [frame]="frame()" [width]="stage.width" [height]="linesHigh" />
        <div class="basket">
          @for (one of basket(); track one.sock.id) {
            <app-wash-sock
              [sock]="one.sock"
              [class.held]="one.sock.id === step().held"
              [style.left.px]="one.x"
            />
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
  styleUrl: './wash-demo.css',
})
export class WashDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly linesHigh = LINES_HIGH;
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
  protected readonly frame = computed(() => demoFrame(this.kind(), this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly basket = computed(() => {
    const { basket } = this.step();
    return basket.map((sock, n) => ({
      sock,
      x: STAGE.width / 2 + (n - (basket.length - 1) / 2) * BASKET_GAP,
    }));
  });
  protected readonly finger = computed(() => {
    const { finger, lines } = this.step();
    const place = (x: number, y: number) => `${x - 8}px ${y}px`;
    if (!finger) return place(372, STAGE.height + 30);
    if ('line' in finger) {
      const { left, right, y } = lineAt(this.layout, finger.line);
      const at = project(this.layout, (left + right) / 2 + 1.9, y - 0.35);
      return place(at.x, at.y);
    }
    const waiting = this.basket().find(({ sock }) => sock.id === finger.sock);
    if (waiting) return place(waiting.x + 6, LINES_HIGH + 40);
    const line = lines.findIndex((socks) => socks.some(({ id }) => id === finger.sock));
    const n = lines[line]!.findIndex(({ id }) => id === finger.sock);
    const room = ropesOf(this.kind()).pegs?.[line] ?? lines[line]!.length;
    const peg = pegAt(this.layout, line, n, room);
    const at = project(this.layout, peg.x + 0.1, peg.y - SOCK_HIGH * 0.6);
    return place(at.x, at.y);
  });
  private readonly layout = layoutFor(STAGE.width, LINES_HIGH, 2);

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

  protected t(key: WashMessageKey) {
    return washText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
