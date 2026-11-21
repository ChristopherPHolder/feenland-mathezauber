/**
 * Counts how often a child has finished a round of a game on this device, so the game keeps
 * showing which controls to tap next until the first few are done. Without device storage it
 * counts for this visit only. Each game passes its own storage key.
 */
export class TapGuide {
  private thisVisit = 0;

  constructor(
    private readonly key: string,
    /** Rounds that always show the hop; after that it only comes back when the child waits. */
    readonly guided = 3,
  ) {}

  /** Whether the child is still in the guided first rounds. */
  learning(): boolean {
    return this.count() < this.guided;
  }

  count(): number {
    try {
      return Number(localStorage.getItem(this.key)) || 0;
    } catch {
      return this.thisVisit;
    }
  }

  /** Counts one more finished round and returns the new total. */
  add(): number {
    const count = this.count() + 1;
    try {
      localStorage.setItem(this.key, String(count));
    } catch {
      this.thisVisit = count;
    }
    return count;
  }
}

/** How long a child may wait before the next control hops again. */
export const IDLE_GUIDE = 6000;
