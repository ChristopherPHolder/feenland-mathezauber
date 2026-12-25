import { describe, expect, it } from 'vite-plus/test';
import { switchAt, TURN_SECONDS } from './nuts-loader-world';

describe('the loading scene of The Nut Machine', () => {
  it('sends the nuts to the left and to the right in turn', () => {
    for (let n = 0; n < 4; n++) {
      const start = switchAt(n * TURN_SECONDS + 0.01);
      const end = switchAt((n + 1) * TURN_SECONDS - 0.01);
      expect(start.x).toBe(0);
      // It goes where the switch leans, and leaves it tipped for the next one.
      expect(Math.sign(end.x)).toBe(start.way);
      expect(end.way).toBe(-start.way);
      expect(switchAt((n + 1) * TURN_SECONDS + 0.01).way).toBe(end.way);
    }
  });
  it('never jumps', () => {
    for (let t = 0; t < TURN_SECONDS - 0.02; t += 0.02) {
      const [a, b] = [switchAt(t), switchAt(t + 0.02)];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.12);
    }
  });
});
