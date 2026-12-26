import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, Loader } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { StateWorld, supportsWebGL, WorldLoader } from '../three/three-stage';
import { routeTones } from './route-tones';

/** Long enough after insertion that assistive tech treats the text as a change to announce. */
export const ANNOUNCE_DELAY = 100;
/** A 3D scene is built only from here on: a game that arrives sooner would hide it at once. */
export const SCENE_AFTER = 600;
/** A scene that took longer than this to download comes with the game itself: keep the star. */
export const SCENE_BEFORE = 900;
/** From here on the child is told that it takes long, and gets a way out. */
export const SLOW_AFTER = 8000;

/**
 * What a child sees while a page or game downloads: the app's loader in the game's colours
 * (`tone`). It is plain CSS, so it paints on the first frame with nothing else to fetch, and it
 * holds still under calm motion or reduced motion.
 *
 * A game can pass a small Three.js `scene` too. Where WebGL 2 works, the scene loads beside the
 * game, fades in over the CSS star and gets one `setState(null)`; anywhere it fails the CSS star
 * simply stays. Building a scene holds the page up for a moment, so it only happens when there
 * is a wait to fill (`SCENE_AFTER`, `SCENE_BEFORE`).
 *
 * A game hides the app's menu, so a load that takes very long offers to try again or to go to
 * the other games.
 *
 * The pill is for the eyes. Screen readers get a status message that is filled a moment after
 * the loader appears: a live region that already holds its text when inserted is often not
 * read out, and one that changes once is read out exactly once.
 */
@Component({
  selector: 'app-route-loader',
  imports: [Icon, Loader, RouterLink],
  template: `@if (scene()) {
      <canvas #canvas aria-hidden="true"></canvas>
    }
    <ui-loader [label]="i.t('loading')" [bare]="live()" />
    <p class="status" role="status">{{ status() }}</p>
    @if (slow()) {
      <div class="slow">
        <p aria-hidden="true">{{ i.t('loadingSlow') }}</p>
        <button type="button" class="button primary" (click)="again()">
          {{ i.t('loadAgain') }}
        </button>
        <a class="button secondary" routerLink="/games"
          ><ui-icon kind="grid" />{{ i.t('allGames') }}</a
        >
      </div>
    }`,
  styles: [
    routeTones,
    `
      :host {
        position: relative;
        display: grid;
        place-content: center;
        justify-items: center;
        padding: 24px;
        overflow: hidden;
      }
      canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        opacity: 0;
        transition: opacity 600ms ease;
      }
      :host(.is-3d) canvas {
        opacity: 1;
      }
      ui-loader {
        position: relative;
      }
      /* Laid under the loader without moving it. */
      .slow {
        position: absolute;
        inset: calc(50% + 130px) 0 auto;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 12px;
        padding: 0 24px;
        animation: slow-in 300ms ease-out both;
      }
      .slow p {
        /* On its own line, on the pill's colour: the ground under it is a gradient. */
        margin: 0 calc((100% - 34ch) / 2);
        padding: 6px 16px;
        border-radius: 999px;
        background: var(--loader-pill);
        font-size: 18px;
        line-height: 1.4;
        text-align: center;
      }
      @media (max-height: 560px) {
        :host {
          --loader-size: 72px;
        }
        .slow {
          inset-block-start: calc(50% + 78px);
        }
      }
      @keyframes slow-in {
        from {
          opacity: 0;
        }
      }
      .status {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ],
  host: { class: 'is-route-tone', '[attr.data-tone]': 'tone()', '[class.is-3d]': 'live()' },
})
export class RouteLoader {
  /** Loads the game's small Three.js loading scene; without it the CSS star is all there is. */
  readonly scene = input<WorldLoader<null> | undefined>();
  /** The game's colours: castle, pond, race, lock, wall, hatchery, or default for pages. */
  readonly tone = input<string>('default');
  /** True once the 3D scene draws; false while it loads and wherever it fell back. */
  protected readonly live = signal(false);
  protected readonly i = inject(LocaleService);
  private readonly announced = signal(false);
  protected readonly slow = signal(false);
  protected readonly status = computed(() =>
    this.slow() ? this.i.t('loadingSlow') : this.announced() ? this.i.t('loading') : '',
  );
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private world?: StateWorld<null>;
  private destroyed = false;
  private wait?: ReturnType<typeof setTimeout>;

  constructor() {
    let announce: ReturnType<typeof setTimeout> | undefined;
    let slow: ReturnType<typeof setTimeout> | undefined;
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearTimeout(announce);
      clearTimeout(slow);
      clearTimeout(this.wait);
      this.world?.dispose();
      this.world = undefined;
    });
    afterNextRender(() => {
      announce = setTimeout(() => this.announced.set(true), ANNOUNCE_DELAY);
      slow = setTimeout(() => this.slow.set(true), SLOW_AFTER);
      void this.mount();
    });
  }

  /** Loads the page afresh, which also picks up a newer build. */
  protected again() {
    this.document.defaultView?.location.reload();
  }

  private async mount() {
    const load = this.scene();
    if (!load || !supportsWebGL(this.document)) return;
    const since = Date.now();
    const due = new Promise<void>((resolve) => (this.wait = setTimeout(resolve, SCENE_AFTER)));
    let World;
    try {
      World = await load();
    } catch {
      return;
    }
    if (Date.now() - since > SCENE_BEFORE) return;
    await due;
    const canvas = this.canvas()?.nativeElement;
    if (this.destroyed || !canvas) return;
    try {
      this.world = new World(canvas, this.host);
      this.world.setState(null);
    } catch {
      this.world?.dispose();
      this.world = undefined;
      return;
    }
    let lost = false;
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        lost = true;
        this.live.set(false);
      },
      { once: true },
    );
    // Its shaders compile in the background: the star stays until there is a picture.
    await this.world.drawn;
    if (!this.destroyed && !lost) this.live.set(true);
  }
}
