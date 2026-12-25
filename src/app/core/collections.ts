import { InjectionToken } from '@angular/core';

/** What a child has collected in one game, and how much there is. */
export interface GameCollection {
  /** The game's chapter id in the catalog. */
  readonly game: string;
  readonly have: () => number;
  /** All there is to find, or null for a collection without an end, like the garden's jar. */
  readonly total: number | null;
}

/**
 * Every game's collection, for the treasures page. The games own their stores, so the app
 * gathers them (`src/app/game-collections.ts`) and the page asks for them here without importing
 * a game. They download with the page; the function they come as runs in an injection context.
 */
export const GAME_COLLECTIONS = new InjectionToken<() => Promise<() => readonly GameCollection[]>>(
  'Collections of every game',
);

const JARS = [10, 25, 50, 100, 200, 300, 500, 750, 1000];
/** All there is, or, for a collection without an end, the next jar to fill. */
export function goalFor(total: number | null, have: number): number {
  return total ?? JARS.find((jar) => jar > have) ?? (Math.floor(have / 1000) + 1) * 1000;
}
