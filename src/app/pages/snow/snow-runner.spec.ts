import { describe, expect, it } from 'vite-plus/test';
import { DIGS, LOOKS, RUN } from './snow-frame';
import { Runner } from './snow-runner';

describe('the way of a dog', () => {
  const lane = -1.2;
  const start = () => new Runner([-0.1, lane], lane);

  it('runs along the letters first, and then up', () => {
    const dog = start();
    expect(dog.pose(3)).toMatchObject({ act: 'waits', x: -0.1, y: lane });
    dog.go(10, [2.5, 3.5]);
    const seen = Array.from({ length: 40 }, (_, n) => dog.pose(10 + (n / 40) * RUN));
    const turn = seen.findIndex(({ dy }) => dy === 1);
    expect(turn).toBeGreaterThan(5);
    for (const { y, dx } of seen.slice(0, turn)) expect([y, dx]).toEqual([lane, 1]);
    for (const { x, dy } of seen.slice(turn)) expect([x, dy]).toEqual([2.5, 1]);
  });

  it('digs, shows what it thinks of it, and trots home', () => {
    const dog = start();
    dog.go(0, [2.5, 3.5]);
    expect(dog.pose(RUN + 0.1)).toMatchObject({ act: 'digs', x: 2.5, y: 3.5 });
    dog.finds('empty');
    expect(dog.pose(RUN + DIGS + 0.1).act).toBe('sad');
    dog.finds('part');
    expect(dog.pose(RUN + DIGS + 0.1).act).toBe('glad');
    expect(dog.pose(RUN + DIGS + LOOKS + 0.1).act).toBe('runs');
    expect(dog.pose(30)).toMatchObject({ act: 'waits', x: -0.1, y: lane });
  });

  it('is sent on from where it is, without a jump', () => {
    const dog = start();
    dog.go(0, [4.5, 5.5]);
    const now = dog.pose(RUN + 0.2);
    dog.go(RUN + 0.2, [1.5, 1.5]);
    expect(dog.pose(RUN + 0.2)).toMatchObject({ x: now.x, y: now.y });
    expect(dog.pose(RUN * 2 + 0.21)).toMatchObject({ x: 1.5, y: 1.5, act: 'digs' });
  });
});
