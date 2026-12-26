import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { rowOf } from './weaver-beads';
import { OWN_HOOKS, parseWeaver, WeaverScores } from './weaver-scores';

const KEY = 'feenland.weaver.v1';
const row = rowOf(['berry', 'leaf']);
const design = { beads: ['star', 'drop'] as const, mirror: false, color: 2 };

describe('the festival hall', () => {
  beforeEach(() => localStorage.clear());

  it('hangs the blanket of a finished level and keeps the best score', () => {
    const scores = TestBed.inject(WeaverScores);
    expect(scores.woven()).toBe(0);
    expect(scores.finish('weaver-3', 120, [row])).toEqual({ best: true, first: true });
    expect(scores.finish('weaver-3', 90, [row, row])).toEqual({ best: false, first: false });
    expect(scores.best()['weaver-3']).toBe(120);
    // The newest blanket hangs, whatever it scored.
    expect(scores.blankets()[2]).toEqual({ stage: 3, rows: [row, row] });
    expect(scores.woven()).toBe(1);
    // A level that joined later hangs where it is played, and is kept by its own number.
    scores.finish('weaver-13', 50, [row]);
    expect(scores.blankets()[3]).toEqual({ stage: 13, rows: [row] });
    expect(scores.blankets()).toHaveLength(20);
    const stored = parseWeaver(JSON.parse(localStorage.getItem(KEY)!));
    expect(stored.blankets['weaver-3']).toEqual([row, row]);
  });

  it('hangs own ribbons until the hooks are full, and takes them down', () => {
    const scores = TestBed.inject(WeaverScores);
    for (let n = 0; n < OWN_HOOKS; n++)
      expect(scores.hang({ ...design, beads: ['star'], color: n % 6 })).toBe(true);
    expect(scores.full()).toBe(true);
    expect(scores.hang({ ...design, beads: ['nut'] })).toBe(false);
    scores.takeDown(0);
    expect(scores.own()).toHaveLength(OWN_HOOKS - 1);
    expect(scores.own()[0].color).toBe(1);
  });

  it('drops what it cannot read and keeps the rest', () => {
    const empty = { version: 1, best: {}, blankets: {}, own: [] };
    for (const broken of [null, 7, 'x', [], {}, { version: 2 }])
      expect(parseWeaver(broken)).toEqual(empty);
    expect(
      parseWeaver({
        version: 1,
        best: {
          'weaver-1': 40,
          'weaver-20': 9,
          'weaver-21': 9,
          'weaver-2': 'lots',
          'weaver-4': -3,
        },
        blankets: { 'weaver-1': [row, 'nonsense', 3], 'weaver-2': ['?'], other: [row] },
        own: [design, { beads: [] }, { beads: ['stone'] }, { ...design, color: 99 }],
      }),
    ).toEqual({
      version: 1,
      best: { 'weaver-1': 40, 'weaver-20': 9 },
      blankets: { 'weaver-1': [row] },
      own: [design, { ...design, color: 0 }],
    });
  });
});
