import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  computed,
  effect,
  inject,
  Injector,
  Service,
  signal,
  untracked,
} from '@angular/core';
import { supportsWebGL } from './webgl';

/**
 * Whether a 3D scene on the page is still behind its loading cover. The covers report here, and
 * a game's round timers wait meanwhile (`shared/countdown.ts`): nobody loses time to a loader.
 */
@Service()
export class SceneLoading {
  private readonly scenes = signal(0);
  readonly active = computed(() => this.scenes() > 0);

  /** A scene starts loading. Call the answer once it shows, or is gone; more calls do nothing. */
  begin(): () => void {
    let open = true;
    this.scenes.update((n) => n + 1);
    return () => {
      if (!open) return;
      open = false;
      this.scenes.update((n) => n - 1);
    };
  }
}

/** Runs a start once the scene shows; `cancel` drops one that still waits. */
export interface SceneGate {
  (run: () => void): void;
  cancel(): void;
}

/**
 * For a game that shows something for a moment, or counts time, from the very start of a round:
 * runs that start once the 3D scene is on screen instead of behind its loading cover. Without
 * WebGL there is no scene to wait for, and it runs at once. A new call replaces one that still
 * waits. Call it in an injection context.
 *
 * Whatever stops the round's timers (help, pause, a skip, leaving) also calls `cancel()`, or the
 * round would start behind the dialog. Playing on goes through the gate again, as the scene may
 * still load.
 *
 *     private readonly whenSceneShows = whenSceneShows();
 *     protected play() { ...; this.whenSceneShows(() => this.launch()); }
 *     private stopTimers() { ...; this.whenSceneShows.cancel(); }
 */
export function whenSceneShows(): SceneGate {
  const scenes = inject(SceneLoading);
  const injector = inject(Injector);
  const webgl = supportsWebGL(inject(DOCUMENT));
  let waiting: { destroy(): void } | undefined;
  const cancel = () => {
    waiting?.destroy();
    waiting = undefined;
  };
  const start = (run: () => void) => {
    cancel();
    if (!webgl) return run();
    // The scene mounts with the next render, and only then says that it is loading.
    waiting = afterNextRender(
      () => {
        const watch = effect(
          () => {
            if (scenes.active()) return;
            cancel();
            untracked(run);
          },
          { injector },
        );
        waiting = watch;
      },
      { injector },
    );
  };
  return Object.assign(start, { cancel });
}
