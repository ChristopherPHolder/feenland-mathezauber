/** How long work may hold the page before a tap or a frame gets its turn. */
const STEP_MS = 8;

interface Yielding {
  readonly scheduler?: { yield?(): Promise<void> };
}

/** Lets the page answer taps and draw a frame. */
function breathe(): Promise<void> {
  const { scheduler } = globalThis as Yielding;
  return scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve));
}

/**
 * Runs long work without freezing the page. The work is a generator that says `yield` wherever it
 * may be interrupted; it goes on after a pause whenever a step has taken long enough. Gives up,
 * with `undefined`, as soon as `wanted` says no.
 */
export async function inSteps<T>(
  work: Generator<void, T>,
  wanted: () => boolean = () => true,
  now: () => number = () => performance.now(),
): Promise<T | undefined> {
  let since = now();
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    if (now() - since < STEP_MS) continue;
    await breathe();
    if (!wanted()) {
      work.return(undefined as T);
      return undefined;
    }
    since = now();
  }
}

/** The same work in one go. */
export function atOnce<T>(work: Generator<void, T>): T {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}
