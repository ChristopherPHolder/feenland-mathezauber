/**
 * One thing after the other: the cards of a flight, the landing, the way back, the next letter.
 * There is only ever one next thing, and it waits while the help is open.
 */
export class Sequence {
  private timer?: ReturnType<typeof setTimeout>;
  private waiting?: () => void;
  private due = 0;
  private left = 0;
  private held = false;

  /** Does `then` in `ms`, instead of whatever was to come. */
  after(ms: number, then: () => void) {
    clearTimeout(this.timer);
    this.waiting = then;
    this.left = ms;
    if (!this.held) this.arm();
  }

  /** Does what is waiting at once. */
  hurry() {
    const then = this.waiting;
    this.stop();
    then?.();
  }

  hold() {
    if (this.held) return;
    this.held = true;
    if (!this.waiting) return;
    clearTimeout(this.timer);
    this.left = Math.max(0, this.due - Date.now());
  }

  release() {
    if (!this.held) return;
    this.held = false;
    if (this.waiting) this.arm();
  }

  stop() {
    clearTimeout(this.timer);
    this.waiting = undefined;
  }

  private arm() {
    this.due = Date.now() + this.left;
    this.timer = setTimeout(() => {
      const then = this.waiting;
      this.waiting = undefined;
      then?.();
    }, this.left);
  }
}
