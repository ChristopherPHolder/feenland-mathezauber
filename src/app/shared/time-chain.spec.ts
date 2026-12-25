import { describe, expect, it } from 'vite-plus/test';
import { TimeChain } from './time-chain';

describe('TimeChain', () => {
  it('makes the time bonus grow with every answer in time, up to three sparks', () => {
    const chain = new TimeChain();
    const seen = [1, 2, 3, 4, 5].map(() => [chain.prize(15), chain.add(true), chain.lit()]);
    expect(seen).toEqual([
      ['+15', 0, 1],
      ['+20', 5, 2],
      ['+25', 10, 3],
      ['+30', 15, 3],
      ['+30', 15, 3],
    ]);
  });

  it('goes out with an answer after the time, and starts every round dark', () => {
    const chain = new TimeChain();
    chain.add(true);
    chain.add(true);
    expect(chain.add(false)).toBe(0);
    expect(chain.lit()).toBe(0);
    expect(chain.prize(15)).toBe('+15');
    chain.add(true);
    chain.reset();
    expect(chain.lit()).toBe(0);
  });
});
