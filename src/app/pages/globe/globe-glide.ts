import { smooth } from '../../shared/three/motion';

/** Something that moves for a while, picture by picture. A new move takes over from the old one. */
export class Glide {
  private handle = 0;

  /** Calls `step` with a share from 0 to 1, softly at both ends. */
  start(seconds: number, step: (share: number) => void) {
    this.stop();
    if (seconds <= 0) return step(1);
    const from = performance.now();
    const next = () => {
      const share = Math.min(1, (performance.now() - from) / (seconds * 1000));
      this.handle = share < 1 ? requestAnimationFrame(next) : 0;
      step(smooth(share));
    };
    this.handle = requestAnimationFrame(next);
  }
  /** A push that dies away: `step` gets what is left of it for this picture, in seconds. */
  coast(step: (seconds: number) => void) {
    this.stop();
    let last = performance.now();
    let left = 1;
    const next = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      left *= Math.exp(-4 * dt);
      this.handle = left > 0.02 ? requestAnimationFrame(next) : 0;
      step(dt * left);
    };
    this.handle = requestAnimationFrame(next);
  }
  stop() {
    cancelAnimationFrame(this.handle);
    this.handle = 0;
  }
}
