import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { XrayScores, parseXray } from './xray-scores';

describe('what The X-ray Clinic keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its photo', () => {
    const scores = TestBed.inject(XrayScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('xray-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('xray-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('xray-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('xray-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'xray-3': 140, 'xray-1': 0 });
    expect(scores.found()).toEqual(['xray-1', 'xray-3']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'xray-1': 5 } }, { version: 1 }])
      expect(parseXray(junk)).toEqual(empty);
    const best = {
      'xray-1': 50,
      'xray-99': 5,
      'xray-2': -1,
      'xray-3': 'x',
      'xray-4': 1.5,
    };
    expect(parseXray({ version: 1, best })).toEqual({ version: 1, best: { 'xray-1': 50 } });
  });
});
