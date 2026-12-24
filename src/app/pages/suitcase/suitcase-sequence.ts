import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';

/** One beat of a scripted scene: wait `after` milliseconds, then `run`. */
export interface Beat {
  readonly after: number;
  readonly run: () => void;
}

/**
 * Plays beats one after another: the dragon packs a hat, then a ball, then it sneezes. The list
 * a child has to remember must never play unseen, so the sequence waits while the tab is hidden
 * or anything `hold`s it (the help film), and carries on with the time that was left.
 */
export interface Sequence {
  /** Plays these beats, dropping whatever was still to come. */
  play(beats: readonly Beat[]): void;
  /** Drops everything still to come. */
  stop(): void;
  hold(reason: string): void;
  release(reason: string): void;
}

/** Creates a sequence in an injection context; it stops when the component is destroyed. */
export function sequence(): Sequence {
  const document = inject(DOCUMENT);
  const holds = new Set<string>();
  let queue: Beat[] = [];
  let left = 0;
  let due = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const pause = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    left = Math.max(0, due - Date.now());
  };
  const go = () => {
    if (timer !== undefined || !queue.length || holds.size) return;
    due = Date.now() + left;
    timer = setTimeout(() => {
      timer = undefined;
      const beat = queue.shift();
      left = queue[0]?.after ?? 0;
      // The beat may play a new sequence, which replaces the queue.
      beat?.run();
      go();
    }, left);
  };
  const hold = (reason: string) => {
    holds.add(reason);
    pause();
  };
  const release = (reason: string) => {
    holds.delete(reason);
    go();
  };
  const watch = () => (document.visibilityState === 'hidden' ? hold('hidden') : release('hidden'));

  document.addEventListener('visibilitychange', watch);
  watch();
  const stop = () => {
    pause();
    queue = [];
    left = 0;
  };
  inject(DestroyRef).onDestroy(() => {
    document.removeEventListener('visibilitychange', watch);
    stop();
  });
  return {
    play(beats) {
      stop();
      queue = [...beats];
      left = queue[0]?.after ?? 0;
      go();
    },
    stop,
    hold,
    release,
  };
}
