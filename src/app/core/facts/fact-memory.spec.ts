import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { drawDue } from './draw-due';
import { FactMemory } from './fact-memory';

const day = (n: number) => new Date(2026, 11, n, 16);

describe('FactMemory', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  it('keeps what one game missed for the next one, and for the next visit', () => {
    TestBed.inject(FactMemory).missed('8 × 7 = □', day(1));
    expect(TestBed.inject(FactMemory).due(day(1))).toEqual(['7×8']);
    TestBed.resetTestingModule();
    expect(TestBed.inject(FactMemory).due(day(1))).toEqual(['7×8']);
  });

  it('hands over a fact that turned gold once', () => {
    const memory = TestBed.inject(FactMemory);
    memory.missed('7 × 8', day(1));
    memory.startRound();
    for (const n of [1, 2, 5]) memory.known('8 × 7', day(n));
    expect(memory.takeGold()).toEqual([]);
    memory.known('? × 7 = 56', day(12));
    memory.known('7 × 8', day(12));
    expect(memory.gold()).toBe(1);
    expect(memory.takeGold()).toEqual(['7×8']);
    expect(memory.takeGold()).toEqual([]);
  });

  it('does not count a fact the round has missed, whichever way round it comes back', () => {
    const memory = TestBed.inject(FactMemory);
    memory.missed('7 × 8', day(1));
    memory.known('8 × 7', day(1));
    expect(memory.due(day(1))).toEqual(['7×8']);
    memory.startRound();
    memory.known('8 × 7', day(1));
    expect(memory.due(day(1))).toEqual([]);
  });

  it('works without a save when the browser blocks storage', () => {
    const storage = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    const memory = TestBed.inject(FactMemory);
    memory.missed('7 × 8', day(1));
    expect(memory.due(day(1))).toEqual(['7×8']);
    storage.mockRestore();
  });

  it('takes over what the castle and the bakery remembered, once', () => {
    localStorage.setItem(
      'feenland.castle-tricky.v1',
      JSON.stringify({ 'practice-30-38': ['8 × 7 = □'], 'practice-30-16': ['47 + □ = 52'] }),
    );
    localStorage.setItem(
      'feenland.bakery.v1',
      JSON.stringify({ version: 1, missed: [{ rows: 6, cols: 7 }, { rows: 99, cols: 1 }, null] }),
    );
    const memory = TestBed.inject(FactMemory);
    expect(memory.due()).toEqual(['7×8', '52−47', '6×7']);
    memory.known('7 × 8');
    TestBed.resetTestingModule();
    expect(TestBed.inject(FactMemory).due()).toEqual(['52−47', '6×7']);
  });

  it('starts empty when old or new saves are broken', () => {
    localStorage.setItem('feenland.castle-tricky.v1', '{oops');
    localStorage.setItem('feenland.bakery.v1', '[1]');
    expect(TestBed.inject(FactMemory).due()).toEqual([]);
  });
});

describe('drawDue', () => {
  it('waits for a wanted fact in whatever form the level writes it, and gives up in the end', () => {
    let n = 0;
    const draw = () => ({ text: ['3 × 4', '7 + □ = 12', '8 × 7'][n++ % 3] });
    expect(drawDue(draw, new Set(['12−7']))?.text).toBe('7 + □ = 12');
    n = 0;
    expect(drawDue(draw, new Set(['9×9']), 30)).toBeUndefined();
    expect(n).toBe(30);
    expect(drawDue(draw, new Set())).toBeUndefined();
  });
});
