import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

const BACK = 'counting-back';
/** The level's number in its address, the worked example on its card and its second skill tag. */
type Card = readonly [stage: number, example: string, skill?: string];

/** In the order they are played. A number is never given to another level: scores are kept by it. */
const GROUPS: readonly (readonly [group: MessageKey, cards: readonly Card[]])[] = [
  [
    'drumsBigSteps',
    [
      [1, '0, 10, 20 …'],
      [2, '0, 5, 10 …'],
      [3, '0, 2, 4 …'],
      [13, '30, 40, 30 …'],
      [14, '5, 10, ?, 20'],
    ],
  ],
  [
    'drumsOffTens',
    [
      [4, '3, 13, 23 …'],
      [5, '25, 27, 29, 31 …'],
      [6, '3, 8, 13, 18 …'],
      [16, '4, 14, 15, 25 …'],
    ],
  ],
  [
    'drumsBackwards',
    [
      [7, '97, 87, 77 …', BACK],
      [8, '40, 38, 36 …', BACK],
      [9, '52, 51, 50, 49 …', BACK],
    ],
  ],
  [
    'drumsTables',
    [
      [10, '0, 3, 6, 9 …'],
      [11, '0, 4, 8, 12 …'],
      [17, '0, 9, 18, 27 …'],
    ],
  ],
  [
    'drumsPast',
    [
      [15, '90, 100, 110 …'],
      [18, '0, 100, 200 …'],
    ],
  ],
  [
    'drumsMaster',
    [
      [19, '1, 2, 4, 7 …'],
      [20, '10, 1, 20, 2 …'],
      [12, '87, 97, 107 …'],
    ],
  ],
];

export const DRUM_ORDER: readonly number[] = GROUPS.flatMap(([, cards]) =>
  cards.map(([stage]) => stage),
);

export const drumLevels: readonly Level[] = GROUPS.flatMap(([group, cards]) =>
  cards.map(([stage, example, skill = 'counting-on']) => ({
    id: `drums-${stage}`,
    example,
    title: `drums${stage}` as MessageKey,
    description: `drums${stage}Help` as MessageKey,
    skills: ['skip-counting', skill],
    format: 'drums',
    group,
  })),
);

/** The tempo the intro offers; free play has no beat at all. */
export type DrumTempo = 'free' | 'slow' | 'medium' | 'quick';

export const DRUM_TEMPOS: readonly { readonly id: DrumTempo; readonly bpm: number }[] = [
  { id: 'free', bpm: 0 },
  { id: 'slow', bpm: 75 },
  { id: 'medium', bpm: 95 },
  { id: 'quick', bpm: 120 },
];

export function parseDrumTempo(value: unknown): DrumTempo {
  return DRUM_TEMPOS.some((tempo) => tempo.id === value) ? (value as DrumTempo) : 'free';
}
