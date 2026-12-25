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
import { type Hue, HUES, inOrder, type Line, type Sock, stateOf } from './wash-lines';
import { washText, type WashMessageKey } from './wash-messages';
import { WashScene } from './wash-scene';
import type { WashStage } from './wash-stages';

/** The films: a row, a set, a row in steps, and a sock that moves to another line. */
export type DemoKind = 'row' | 'set' | 'step' | 'lift';
export function demoOf({ washes }: Pick<WashStage, 'washes'>): DemoKind {
  if (washes.some(({ step }) => step > 1)) return 'step';
  if (washes.some(({ lift }) => lift[1] > 0)) return 'lift';
  return washes[0]!.kinds === 'rows' ? 'row' : 'set';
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
  readonly party?: boolean;
}

const sock = (id: number, hue: Hue, n: number): Sock => ({ id, hue, n });
const STARTS: Readonly<
  Record<Exclude<DemoKind, 'lift'>, { hangs: Line; basket: Line; good: WashMessageKey }>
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
  },
};

function hangingSteps(kind: Exclude<DemoKind, 'lift'>): readonly DemoStep[] {
  const { hangs, basket, good } = STARTS[kind];
  const [first, second, third] = basket;
  const at = (n: number, line: Line = inOrder(basket.slice(0, n))) => ({
    lines: [hangs, line],
    basket: basket.slice(n),
  });
  return [
    { caption: 'capBasket', ms: 1900, ...at(0) },
    ...(kind === 'step' ? [{ caption: 'capStep', ms: 2200, ...at(0) } as const] : []),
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
export const demoSteps = (kind: DemoKind): readonly DemoStep[] =>
  kind === 'lift' ? liftingSteps() : hangingSteps(kind);

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 278 } as const;
/** The lines take the upper part, the basket stands below. */
export const LINES_HIGH = 200;
const BASKET_GAP = 56;
const PATTERN: Readonly<Record<DemoKind, number>> = { row: 1, set: 4, step: 9, lift: 7 };

export function demoFrame(kind: DemoKind, { lines, held, party }: DemoStep): WashFrame {
  const step = kind === 'step' ? 2 : 1;
  return {
    game: 0,
    lines: party ? lines.map(() => []) : lines,
    states: lines.map((line) => (party ? 'empty' : stateOf(line, step))),
    step,
    held: held === undefined ? null : { id: held, at: null },
    came: null,
    over: null,
    lit: [],
    calls: [],
    bumps: 0,
    bump: null,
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
          @for (one of basket(); track one.id) {
            <app-wash-sock
              [hue]="one.hue"
              [number]="one.n"
              [class.held]="one.id === step().held"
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
    return basket.map((one, n) => ({
      ...one,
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
    const waiting = this.basket().find(({ id }) => id === finger.sock);
    if (waiting) return place(waiting.x + 6, LINES_HIGH + 40);
    const line = lines.findIndex((socks) => socks.some(({ id }) => id === finger.sock));
    const n = lines[line]!.findIndex(({ id }) => id === finger.sock);
    const peg = pegAt(this.layout, line, n, lines[line]!.length);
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
