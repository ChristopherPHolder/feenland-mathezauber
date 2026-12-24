import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Signal, signal, untracked } from '@angular/core';
import { SceneLoading } from './three/scene-loading';

/**
 * A game's round timer: the candle, the kiln, the lantern's oil. It counts down in real time,
 * holds while the tab is hidden, while a 3D scene is still behind its loader, or while anything else holds it (a help film, a pause menu),
 * and calls `onEnd` once when it runs out. Games choose what running out means.
 */
export interface Countdown {
  /** Seconds the current countdown started from; 0 when there is none. */
  readonly total: Signal<number>;
  /** Whole seconds left, rounded up, for the number beside the timer. */
  readonly secondsLeft: Signal<number>;
  /** Share of the time left, from 1 down to 0; 0 when there is no countdown. */
  readonly share: Signal<number>;
  /** Whether it is counting down right now: not stopped, held, hidden or run out. */
  readonly running: Signal<boolean>;
  /** Starts counting down from `seconds`; 0 clears the timer. Replaces any countdown. */
  start(seconds: number): void;
  /** Stops counting without running out; `total` stays, so the timer still shows. */
  stop(): void;
  /** Stops and removes the timer: `total` returns to 0. */
  clear(): void;
  /** Holds the time left until every `hold` has a matching `release`. */
  hold(reason: string): void;
  release(reason: string): void;
}

/** How often the time left is refreshed. */
const TICK_MS = 250;
/** The hold of a 3D scene that is still loading. */
const SCENE = 'scene-loading';

/** Creates a countdown in an injection context; it stops when the component is destroyed. */
export function countdown(onEnd: () => void): Countdown {
  const document = inject(DOCUMENT);
  const total = signal(0);
  const left = signal(0);
  const running = signal(false);
  const holds = new Set<string>();
  let remaining = 0;
  let due = 0;
  let live = false;
  let tick: ReturnType<typeof setInterval> | undefined;

  const freeze = () => {
    if (tick === undefined) return;
    remaining = Math.max(0, due - Date.now());
    clearInterval(tick);
    tick = undefined;
    running.set(false);
  };
  const count = () => {
    const ms = Math.max(0, due - Date.now());
    left.set(ms);
    if (ms > 0) return;
    live = false;
    clearInterval(tick);
    tick = undefined;
    running.set(false);
    onEnd();
  };
  const arm = () => {
    if (!live || tick !== undefined || holds.size || document.hidden) return;
    due = Date.now() + remaining;
    tick = setInterval(count, TICK_MS);
    running.set(true);
    count();
  };
  const stop = () => {
    freeze();
    live = false;
  };
  const onVisibility = () => (document.hidden ? freeze() : arm());
  document.addEventListener('visibilitychange', onVisibility);
  inject(DestroyRef).onDestroy(() => {
    stop();
    document.removeEventListener('visibilitychange', onVisibility);
  });

  const hold = (reason: string) => {
    holds.add(reason);
    freeze();
  };
  const release = (reason: string) => {
    if (holds.delete(reason)) arm();
  };
  const scenes = inject(SceneLoading);
  effect(() => {
    const loading = scenes.active();
    untracked(() => (loading ? hold(SCENE) : release(SCENE)));
  });

  return {
    total: total.asReadonly(),
    secondsLeft: computed(() => Math.ceil(left() / 1000)),
    share: computed(() => (total() ? Math.min(1, left() / (total() * 1000)) : 0)),
    running: running.asReadonly(),
    start(seconds: number) {
      stop();
      total.set(seconds);
      remaining = seconds * 1000;
      left.set(remaining);
      if (!seconds) return;
      live = true;
      arm();
    },
    stop,
    clear() {
      stop();
      total.set(0);
      left.set(0);
    },
    hold,
    release,
  };
}
