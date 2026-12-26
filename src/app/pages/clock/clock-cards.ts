import { levelsFrom } from '../../core/level-cards';

/** The levels of the Clock Tower in the catalog. */
export const clockLevels = levelsFrom(
  'clock',
  'clock',
  [
    [
      'clockFull',
      [
        [1, '3:00', 'hour'],
        [2, '3:30', 'half'],
      ],
    ],
    [
      'clockQuarters',
      [
        [3, '3:15 · 3:45', 'quarter'],
        [4, '7:45', 'quarters'],
        [17, '3:00 · 3:30', 'lone'],
      ],
    ],
    [
      'clockMinutes',
      [
        [5, '4:25', 'five'],
        [6, '8:40', 'toDigital'],
        [7, '2:17', 'minute'],
        [18, '4:10 ⇄', 'mirror'],
      ],
    ],
    [
      'clockDay',
      [
        [8, '15:00', 'afternoon'],
        [9, '7:00 · 19:00', 'ampm'],
      ],
    ],
    [
      'clockHowLong',
      [
        [10, '3:30 + 2 h', 'later'],
        [20, '2:55 + 10 min', 'off'],
        [11, '3:40 → 4:15', 'until'],
        [13, '6:15 ← 5:40', 'ago'],
        [19, '4:15 − 40 min', 'before'],
        [15, '90 min = 1 h 30 min', 'lengths'],
        [14, '11:40 → 13:05', 'noon'],
        [16, '9:30 · 15:00 · 19:00', 'day'],
        [12, '⏰', 'master'],
      ],
    ],
  ],
  (skill) => ['telling-time', skill],
);
