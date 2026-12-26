import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { AgentScores, parseAgent } from './agent-scores';

describe('what Agent Chameleon keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its gadget', () => {
    const scores = TestBed.inject(AgentScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'agent-3': 140, 'agent-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'agent-1': 5 } }, { version: 1 }])
      expect(parseAgent(junk)).toEqual(empty);
    const best = { 'agent-1': 50, 'agent-99': 5, 'agent-2': -1, 'agent-3': 'x', 'agent-4': 1.5 };
    expect(parseAgent({ version: 1, best })).toEqual({ version: 1, best: { 'agent-1': 50 } });
  });
});
