import { InjectionToken, Signal } from '@angular/core';

/** Best points per level id, as one game's score store keeps them. */
export type LevelBests = Signal<Readonly<Record<string, number>>>;

/**
 * Every game's best points, for the games hub's level cards. The games own their score stores,
 * so the app collects them (`provideLevelBests` in `game-catalog.ts`) and the hub reads them
 * here without importing a game.
 */
export const LEVEL_BESTS = new InjectionToken<readonly LevelBests[]>('Best points per level');

/** The best points recorded for `levelId` in any game, or 0. */
export function bestFor(bests: readonly LevelBests[], levelId: string): number {
  for (const best of bests) {
    const points = best()[levelId];
    if (points !== undefined) return points;
  }
  return 0;
}
