import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { TapGuide } from './tap-guide';

describe('the tap guide', () => {
  beforeEach(() => localStorage.clear());

  it('guides the first rounds on a device and then stops', () => {
    const guide = new TapGuide('test.guide', 2);
    expect(guide.learning()).toBe(true);
    guide.add();
    expect(guide.learning()).toBe(true);
    expect(guide.add()).toBe(2);
    expect(guide.learning()).toBe(false);
    expect(new TapGuide('test.guide', 2).learning()).toBe(false);
  });
});
