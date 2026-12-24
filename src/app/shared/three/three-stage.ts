import { DOCUMENT } from '@angular/common';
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
  viewChild,
} from '@angular/core';
import { UsageAnalytics } from '../../core/analytics/usage-analytics';
import { SceneCover } from './scene-cover';
import { SceneLoading } from './scene-loading';
import { supportsWebGL } from './webgl';

export { supportsWebGL };

/** A 3D world a game drives with plain state: it draws, it never decides anything. */
export interface StateWorld<S> {
  setState(state: S): void;
  dispose(): void;
}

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
  host: { '[class.is-3d]': 'ready()' },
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
      if (this.ready()) this.instance?.setState(state);
    });
    afterNextRender(() => {
      if (this.covered()) {
        this.uncover = this.loading.begin();
        this.holdTimer = setTimeout(() => this.show(), this.hold());
      }
      void this.mount().finally(() => this.show());
    });
  }

  /** Takes the cover away. */
  private show() {
    clearTimeout(this.holdTimer);
    this.settled.set(true);
    this.shown.set(true);
    this.uncover?.();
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
      // The state effect hands it the first state as soon as `ready` flips.
      this.instance = new World(canvas, this.host);
    } catch {
      this.instance?.dispose();
      this.instance = undefined;
      this.analytics.rendered2d('world-failed');
      return;
    }
    // A lost GL context (memory pressure on a tablet) drops back to the 2D scene until the
    // browser restores it; Three.js then uploads the world again and it comes back.
    canvas.addEventListener('webglcontextlost', () => {
      this.ready.set(false);
      this.analytics.rendered2d('context-lost');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      if (!this.destroyed) this.ready.set(true);
    });
    this.ready.set(true);
    this.settled.set(true);
    // The first picture compiles the shaders; the cover fades only once it is on screen.
    if (this.covered()) await painted(this.document);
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
