import { afterNextRender, DestroyRef, inject, Signal, signal } from '@angular/core';

/**
 * The player behind a game's demo film: a short, wordless film of shots that shows a child
 * what to tap. Every demo plays the same way: it starts by itself once rendered, steps through
 * its shots, stops on the last one, and the play button pauses, resumes or replays it.
 */
export interface DemoFilm {
  /** The shot on screen, from 0 to the last. */
  readonly step: Signal<number>;
  readonly playing: Signal<boolean>;
  /** Pauses a playing film; otherwise plays on, starting over from the last shot. */
  toggle(): void;
  /** Plays from the current shot, or from the start when the film had ended. */
  play(): void;
  /** Shows `step` and plays on from there. */
  replayFrom(step: number): void;
}

/**
 * Creates a demo film in an injection context. `durations` gives how long each shot stays on
 * screen in milliseconds; its length is the number of shots (the last shot's time is unused,
 * the film rests there). It is read live, so a film can change with the level.
 */
export function demoFilm(
  durations: () => readonly number[],
  { autoplay = true }: { autoplay?: boolean } = {},
): DemoFilm {
  const step = signal(0);
  const playing = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const last = () => Math.max(0, durations().length - 1);
  const advance = () => {
    const current = step();
    if (current >= last()) {
      playing.set(false);
      return;
    }
    timer = setTimeout(() => {
      step.set(current + 1);
      advance();
    }, durations()[current]);
  };
  const play = () => {
    stop();
    if (step() >= last()) step.set(0);
    playing.set(true);
    advance();
  };

  inject(DestroyRef).onDestroy(stop);
  if (autoplay) afterNextRender(play);

  return {
    step: step.asReadonly(),
    playing: playing.asReadonly(),
    play,
    toggle() {
      if (playing()) {
        stop();
        playing.set(false);
      } else play();
    },
    replayFrom(from: number) {
      stop();
      step.set(Math.min(Math.max(0, from), last()));
      playing.set(true);
      advance();
    },
  };
}
