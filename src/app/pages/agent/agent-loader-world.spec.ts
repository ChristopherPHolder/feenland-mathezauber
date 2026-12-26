import { describe, expect, it } from 'vite-plus/test';
import { EACH, skinAt, SKINS } from './agent-loader-world';

describe('the loading scene of Agent Chameleon', () => {
  it('stays on a colour for a moment, then goes over to the next one', () => {
    expect(skinAt(0)).toEqual([0, 1, 0]);
    expect(skinAt(EACH * 0.5)[2]).toBe(0);
    expect(skinAt(EACH * 0.9)[2]).toBeGreaterThan(0.5);
    expect(skinAt(EACH * 1.1).slice(0, 2)).toEqual([1, 2]);
  });
  it('starts again after the last colour, without a jump', () => {
    const last = SKINS.length - 1;
    expect(skinAt(EACH * (last + 0.99)).slice(0, 2)).toEqual([last, 0]);
    expect(skinAt(EACH * SKINS.length + 0.001).slice(0, 2)).toEqual([0, 1]);
  });
});
