import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

export interface DrumCard {
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  /** The worked example on the level card: "7, 17, 27 …". */
  readonly example: string;
}
const CARDS: readonly DrumCard[] = [
  { stage: 1, group: 'drumsBigSteps', example: '0, 10, 20 …' },
  { stage: 2, group: 'drumsBigSteps', example: '0, 5, 10 …' },
  { stage: 3, group: 'drumsBigSteps', example: '0, 2, 4 …' },
  { stage: 4, group: 'drumsOffTens', example: '3, 13, 23 …' },
  { stage: 5, group: 'drumsOffTens', example: '25, 27, 29, 31 …' },
  { stage: 6, group: 'drumsOffTens', example: '3, 8, 13, 18 …' },
  { stage: 7, group: 'drumsBackwards', example: '97, 87, 77 …' },
  { stage: 8, group: 'drumsBackwards', example: '40, 38, 36 …' },
  { stage: 9, group: 'drumsBackwards', example: '52, 51, 50, 49 …' },
  { stage: 10, group: 'drumsTables', example: '0, 3, 6, 9 …' },
  { stage: 11, group: 'drumsTables', example: '0, 4, 8, 12 …' },
  { stage: 12, group: 'drumsMaster', example: '87, 97, 107 …' },
];
export const drumCard = (stage: number): DrumCard => CARDS.find((card) => card.stage === stage)!;

export const drumLevels: readonly Level[] = CARDS.map((stage) => ({
  id: `drums-${stage.stage}`,
  example: stage.example,
  title: `drums${stage.stage}` as MessageKey,
  description: `drums${stage.stage}Help` as MessageKey,
  skills: ['skip-counting', stage.stage >= 7 && stage.stage <= 9 ? 'counting-back' : 'counting-on'],
  format: 'drums',
  group: stage.group,
}));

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
