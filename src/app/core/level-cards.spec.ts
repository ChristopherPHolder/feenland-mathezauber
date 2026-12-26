import { describe, expect, it } from 'vite-plus/test';
import type { MessageKey } from './messages';
import { isLevelOf, levelsFrom, stagesFrom } from './level-cards';

interface Stage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly turns: number;
}

const levels = levelsFrom(
  'bridge',
  'bridge',
  [
    ['bridgeCm', [[1, '0 → 7']]],
    [
      'bridgeUnits',
      [
        [12, '10 + 4', 'body'],
        [2, '1 m'],
      ],
    ],
  ],
  (skill) => ['length', ...(skill ? [skill] : [])],
);

describe('level cards', () => {
  it('make the levels of the catalog in the order they are played', () => {
    expect(levels.map(({ id }) => id)).toEqual(['bridge-1', 'bridge-12', 'bridge-2']);
    expect(levels[1]).toEqual({
      id: 'bridge-12',
      example: '10 + 4',
      title: 'bridge12',
      description: 'bridge12Help',
      skills: ['length', 'body'],
      format: 'bridge',
      group: 'bridgeUnits',
    });
    expect(levels[0].skills).toEqual(['length']);
  });

  it('know which ids are levels', () => {
    expect(isLevelOf(levels, 'bridge-12')).toBe(true);
    for (const id of ['bridge-3', 'bridge-', '', null, 12])
      expect(isLevelOf(levels, id)).toBe(false);
  });

  it('are joined with the rules of the rounds, by number', () => {
    const rules = [
      { stage: 2, turns: 6 },
      { stage: 1, turns: 7 },
      { stage: 12, turns: 8 },
    ];
    expect(stagesFrom<Stage>(levels, rules)).toEqual([
      { stage: 1, group: 'bridgeCm', example: '0 → 7', turns: 7 },
      { stage: 12, group: 'bridgeUnits', example: '10 + 4', turns: 8 },
      { stage: 2, group: 'bridgeUnits', example: '1 m', turns: 6 },
    ]);
  });

  it('miss no rules', () => {
    expect(() => stagesFrom<Stage>(levels, [{ stage: 1, turns: 7 }])).toThrow('bridge-12');
  });
});
