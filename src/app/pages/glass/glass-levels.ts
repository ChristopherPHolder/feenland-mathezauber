import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

export type GlassTopic = 'mirror' | 'pieces' | 'towers' | 'solids' | 'master';

export interface GlassStage {
  readonly stage: number;
  readonly topic: GlassTopic;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  /** The little picture on the level card. */
  readonly example: string;
  /** Windows, towers or solids in the commission, the showpiece last. */
  readonly length: number;
  /** Stars the commission needs to count as mastered. */
  readonly masteryStars: 2 | 3;
}

// ---- The levels, easiest first ------------------------------------------------------------------
// Ids never change: glass-13, -19 and -20 came later and sit among the older levels, and the solids (14 to 18) come before the
// mixed master level, which stays last. What a level asks is in glass-tasks.ts, which loads with
// the game: this file is part of the start download.

export const glassStages: readonly GlassStage[] = [
  {
    stage: 1,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◧ | ◨',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 2,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '⬒ ⬓',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 3,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◧◨ ?',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 4,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◩ ⟋ ◪',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 19,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◧ ≠ ◨',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 5,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '△ + □',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 6,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '◺ ↻ ◸',
    length: 5,
    masteryStars: 2,
  },
  {
    stage: 7,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '▱ ⇋ ▱',
    length: 5,
    masteryStars: 2,
  },
  {
    stage: 8,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '7 ◺ ▱ □',
    // Two windows and a showpiece: a seven-piece window takes a child about a minute and a half
    // (see glass-balance.spec.ts), so four ran well past four minutes.
    length: 3,
    masteryStars: 2,
  },
  {
    stage: 9,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '3 + 2 + 1 = 6',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 10,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '2 1 / 1 0',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 13,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '▥ ▤ → ⬚',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 11,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '⬚ ⊡ ▥',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 20,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '5 + ? = 8',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 14,
    topic: 'solids',
    group: 'glassSolidTopic',
    example: '□ | ▣',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 15,
    topic: 'solids',
    group: 'glassSolidTopic',
    example: '◇ • ─',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 16,
    topic: 'solids',
    group: 'glassSolidTopic',
    example: '○ ← ?',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 17,
    topic: 'solids',
    group: 'glassSolidTopic',
    example: '─ = 12',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 18,
    topic: 'solids',
    group: 'glassSolidTopic',
    example: '? ▲ ●',
    length: 6,
    masteryStars: 2,
  },
  {
    stage: 12,
    topic: 'master',
    group: 'glassMasterTopic',
    example: '◧ ▱ ⬚',
    length: 7,
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = glassStages.length;

export const glassLevels: readonly Level[] = glassStages.map((stage) => ({
  id: `glass-${stage.stage}`,
  example: stage.example,
  title: `glass${stage.stage}` as MessageKey,
  description: `glass${stage.stage}Help` as MessageKey,
  skills: [stage.topic === 'master' ? 'geometry' : `geometry-${stage.topic}`],
  format: 'glass-workshop',
  group: stage.group,
}));

export function glassStage(id: string | null | undefined): GlassStage | undefined {
  const match = /^glass-(\d{1,2})$/.exec(id ?? '');
  return match ? glassStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function glassPosition(stage: GlassStage): number {
  return glassStages.indexOf(stage) + 1;
}

export function isMastered(stage: GlassStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}

/** Who orders the windows: the customer changes with the level. */
export type Customer = 'frog' | 'queen' | 'dragon' | 'owl';
export const CUSTOMERS: readonly Customer[] = ['frog', 'queen', 'dragon', 'owl'];
export const customerFor = (stage: GlassStage): Customer =>
  CUSTOMERS[(stage.stage - 1) % CUSTOMERS.length];
