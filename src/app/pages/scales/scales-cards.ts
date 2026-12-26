import { levelsFrom } from '../../core/level-cards';

/** The levels of the Scales in the catalog. */
export const scalesLevels = levelsFrom(
  'scales',
  'scales',
  [
    [
      'scalesLight',
      [
        [1, '9 kg > 4 kg'],
        [16, '9 kg > 7 kg > 2 kg'],
        [2, '8 = 5 + 1 + 1 + 1'],
      ],
    ],
    [
      'scalesKilo',
      [
        [3, '7 kg = 5 kg + 2 kg'],
        [4, '0 · 5 · 10 kg'],
      ],
    ],
    [
      'scalesGram',
      [
        [5, '1 kg = 1000 g'],
        [6, '0 · 500 · 1000 g'],
        [17, '¾ kg = 500 g + 250 g'],
      ],
    ],
    [
      'scalesBoth',
      [
        [7, '7 + □ = 4 + 5', 'equality'],
        [8, '□ + □ = 14', 'equality'],
        [18, '3 + 3 = 6', 'equality'],
        [9, '3 × 4 = □ + 2', 'equality'],
      ],
    ],
    [
      'scalesPour',
      [
        [10, '1 l + ½ l'],
        [11, '1 l = 1000 ml'],
        [19, '0 · 500 · 1000 ml'],
      ],
    ],
    [
      'scalesFeast',
      [
        [20, '2 kg + 1 kg = 3 kg', 'equality'],
        [12, 'kg · g · l · ml'],
      ],
    ],
    [
      'scalesDeka',
      [
        [13, '82 dag = 50 + 20 + 10 + 2'],
        [14, '72 dag + □ = 1 kg', 'equality'],
        [15, '□ + □ + □ = 12 dag'],
      ],
    ],
  ],
  (skill) => ['measurement', skill || 'weight'],
);
export const TOTAL_STAGES = scalesLevels.length;
