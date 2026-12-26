import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { UsageAnalytics } from '../../core/analytics/usage-analytics';
import { SceneCover } from './scene-cover';
import { SceneLoading } from './scene-loading';
import type { Spread } from './spread';
import { supportsWebGL } from './webgl';

export { supportsWebGL };

/** A 3D world a game drives with plain state: it draws, it never decides anything. */
export interface StateWorld<S> {
  setState(state: S): void;
  dispose(): void;
  /** Settles once its first picture is there (`Stage.drawn`). */
  readonly drawn?: Promise<void>;
  /** Goes on past its box by this much on each side; see `Stage.spread`. */
  spread?(around: Spread): void;
}

/** On the page's root while a stage's world lies behind the whole of it. */
const ON_STAGE = 'on-stage';

/** How long a stage's cover waits for its world before the 2D scene steps in. */
const HOLD_MS = 8000;

export type WorldClass<S> = new (canvas: HTMLCanvasElement, host: HTMLElement) => StateWorld<S>;

/**
 * Loads the world's module on demand, e.g. `() => import('./wall-world').then((m) => m.WallWorld)`,
 * so Three.js only downloads for games that show it.
 */
export type WorldLoader<S> = () => Promise<WorldClass<S>>;

/**
 * Hosts a game's Three.js world. The canvas is decorative (`aria-hidden`): the game keeps its
 * real controls and live text in the DOM. Where WebGL is missing or fails (old devices, tests),
 * the projected content shows instead, so a game passes its existing 2D scene as the fallback:
 *
 *     <app-three-stage [world]="loadWorld" [state]="frame()">
 *       <app-wall-scene ... />
 *     </app-three-stage>
 *
 * The host fills whatever box the game gives it; size it from the game's layout.
 *
 * With `behindPage` the world lies behind the whole page: the canvas reaches past the stage's box to
 * the edges of the game's root (the nearest `.game`), while the world goes on framing the
 * box, so buttons laid over the stage keep their place. The root wears the class `on-stage` for
 * as long, which `src/styles.css` styles; without 3D it does not, and the flat scene keeps its box.
 *
 * While the world downloads and is built, a cover with the app's loader lies over the stage, so
 * a child never sees the flat scene for a moment before the 3D one replaces it, nor a frozen
 * page. It fades once the world has drawn. `[hold]` is how long it may take (milliseconds):
 * after that the fallback shows, and the world replaces it whenever it comes. 0 means no cover.
 */
@Component({
  selector: 'app-three-stage',
  imports: [SceneCover],
  template: `<canvas #canvas aria-hidden="true"></canvas>
    @if (!ready()) {
      <div class="fallback" [class.is-held]="holding()"><ng-content /></div>
    }
    @if (covered()) {
      <app-scene-cover animate.leave="is-leaving" />
    }`,
  styles: `
    :host {
      position: relative;
      display: block;
      min-height: 0;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      visibility: hidden;
    }
    :host(.is-wide) canvas {
      z-index: -1;
      inset: calc(-1 * var(--spread-top, 0px)) auto auto calc(-1 * var(--spread-left, 0px));
      width: var(--spread-width, 100%);
      height: var(--spread-height, 100%);
    }
    :host(.is-wide) app-scene-cover {
      z-index: -1;
      inset: calc(-1 * var(--spread-top, 0px)) auto auto calc(-1 * var(--spread-left, 0px));
      width: var(--spread-width, 100%);
      height: var(--spread-height, 100%);
      box-sizing: border-box;
      /* The loader itself stays in the middle of the box, clear of the controls. */
      padding: var(--spread-top, 0px) var(--spread-right, 0px) var(--spread-bottom, 0px)
        var(--spread-left, 0px);
      border-radius: 0;
    }
    :host(.is-3d) canvas {
      visibility: visible;
    }
    .fallback {
      height: 100%;
    }
    .fallback.is-held {
      visibility: hidden;
    }
  `,
  host: {
    '[class.is-3d]': 'ready()',
    '[class.is-wide]': 'wide()',
    '[class.is-covered]': 'covered()',
  },
})
export class ThreeStage<S> {
  readonly world = input.required<WorldLoader<S>>();
  readonly state = input.required<S>();
  /** True once the 3D world is drawing; false while loading and wherever it fell back to 2D. */
  readonly ready = signal(false);
  /** How long, in ms, the loading cover may keep the 2D fallback away; 0 shows it at once. */
  readonly hold = input(HOLD_MS);
  /** True while the fallback waits hidden for the world (see `hold`). */
  readonly holding = computed(() => this.hold() > 0 && this.webgl && !this.settled());
  /** True while the loading cover lies over the stage: until the world has drawn, or gave up. */
  readonly covered = computed(() => this.hold() > 0 && this.webgl && !this.shown());
  /** The world lies behind the whole game page, not only in its own box. */
  readonly behindPage = input(false, { transform: booleanAttribute });
  protected readonly wide = computed(
    () => this.behindPage() && this.webgl && (this.ready() || this.holding() || this.covered()),
  );
  /** The world is up, 3D failed, or the hold ran out: from then on `ready` alone decides. */
  private readonly settled = signal(false);
  /** Something is on the stage to look at: the world's first picture, or the fallback. */
  private readonly shown = signal(false);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly analytics = inject(UsageAnalytics);
  private readonly loading = inject(SceneLoading);
  private readonly webgl = supportsWebGL(this.document);
  private instance?: StateWorld<S>;
  /** The state the world has: it gets each one once. */
  private given?: { readonly state: S };
  private around?: Spread;
  private destroyed = false;
  private holdTimer?: ReturnType<typeof setTimeout>;
  /** Tells `SceneLoading` that this stage no longer loads. */
  private uncover?: () => void;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearTimeout(this.holdTimer);
      this.uncover?.();
      this.instance?.dispose();
    });
    effect(() => {
      const state = this.state();
      if (this.ready()) this.give(state);
    });
    effect((cleanup) => {
      if (!this.wide()) return;
      const page = this.host.closest<HTMLElement>('.game');
      if (!page) return;
      page.classList.add(ON_STAGE);
      const observer =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(() => this.measure(page));
      observer?.observe(page);
      observer?.observe(this.host);
      cleanup(() => {
        observer?.disconnect();
        page.classList.remove(ON_STAGE);
      });
    });
    afterNextRender(() => {
      if (this.covered()) {
        this.uncover = this.loading.begin();
        this.holdTimer = setTimeout(() => this.show(), this.hold());
      }
      void this.mount().finally(() => this.show());
    });
  }

  /** How far the page reaches past the stage's box, for the canvas and for the world. */
  private measure(page: HTMLElement) {
    const outer = page.getBoundingClientRect();
    const box = this.host.getBoundingClientRect();
    // Not laid out just now (another phase hides it): keep the last measure.
    if (!box.width || !box.height) return;
    const around = {
      top: Math.max(0, box.top - outer.top),
      right: Math.max(0, outer.right - box.right),
      bottom: Math.max(0, outer.bottom - box.bottom),
      left: Math.max(0, box.left - outer.left),
    };
    // On the page's root, so that what a game lays over its scene can reach as far as the world.
    const { style } = page;
    for (const [side, by] of Object.entries(around))
      style.setProperty(`--spread-${side}`, `${by}px`);
    style.setProperty('--spread-width', `${box.width + around.left + around.right}px`);
    style.setProperty('--spread-height', `${box.height + around.top + around.bottom}px`);
    this.around = around;
    this.instance?.spread?.(around);
  }

  /** Takes the cover away. */
  private show() {
    clearTimeout(this.holdTimer);
    this.settled.set(true);
    this.shown.set(true);
    this.uncover?.();
  }

  private give(state: S) {
    if (!this.instance || (this.given && Object.is(this.given.state, state))) return;
    this.given = { state };
    this.instance.setState(state);
  }

  private async mount() {
    if (!this.webgl) {
      this.analytics.rendered2d('no-webgl');
      return;
    }
    let World: WorldClass<S>;
    try {
      World = await this.world()();
    } catch {
      return;
    }
    // Building a world can block the page for a moment: the cover has to be on screen by then.
    if (this.covered()) await painted(this.document);
    if (this.destroyed) return;
    const canvas = this.canvas().nativeElement;
    try {
      this.instance = new World(canvas, this.host);
      if (this.around) this.instance.spread?.(this.around);
      // A stage measures its box in a microtask. After that it can build its first scene, all
      // of it before the first frame, whose shaders are then compiled in the background.
      await Promise.resolve();
      if (this.destroyed) return;
      this.give(this.state());
    } catch {
      this.instance?.dispose();
      this.instance = undefined;
      this.analytics.rendered2d('world-failed');
      return;
    }
    // A lost GL context (memory pressure on a tablet) drops back to the 2D scene until the
    // browser restores it; Three.js then uploads the world again and it comes back.
    let lost = false;
    canvas.addEventListener('webglcontextlost', () => {
      lost = true;
      this.ready.set(false);
      this.analytics.rendered2d('context-lost');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      lost = false;
      if (!this.destroyed) this.ready.set(true);
    });
    // Until the first picture is there, the cover stays, or the flat scene where there is none.
    await this.instance.drawn;
    if (this.destroyed) return;
    if (!lost) this.ready.set(true);
    this.settled.set(true);
    if (this.covered() && !this.instance.drawn) await painted(this.document);
  }
}

/** Resolves once what changed just now has been painted; at once in a hidden tab. */
export function painted(document: Document): Promise<void> {
  const view = document.defaultView;
  if (!view || document.hidden) return Promise.resolve();
  return new Promise((resolve) =>
    view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())),
  );
}

/**
 * For a game's `loadWorld`, in an injection context: the same loader, which also starts
 * downloading once the page shows, so the world is there when the child presses Start.
 *
 *     protected readonly loadWorld = earlyWorld<WallFrame>(() =>
 *       import('./wall-world').then((m) => m.WallWorld),
 *     );
 */
export function earlyWorld<S>(load: WorldLoader<S>): WorldLoader<S> {
  const document = inject(DOCUMENT);
  afterNextRender(() => preloadWorld(document, load));
  return load;
}

/**
 * Starts downloading a world's code (and Three.js with it) before its stage mounts, e.g. while a
 * game's intro is open, so the 3D scene is ready the moment play begins. Skipped where WebGL is
 * missing and when the device asks to save data; a failure is left for the stage to meet.
 */
export function preloadWorld(document: Document, load: () => Promise<unknown>) {
  const view = document.defaultView;
  if (!view || !supportsWebGL(document)) return;
  const connection = (view.navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  if (connection?.saveData) return;
  load().catch(() => undefined);
}
