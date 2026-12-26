/**
 * What the start download knows about the magic walls: the levels in play order, their topics
 * and the shape of a save. The rules, the generator and the hints are in `number-wall.ts`, which
 * only the game loads.
 */
/** Level numbers are saved with star ratings, so a level keeps its number when the list grows. */
export type WallLevel =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20;
export type WallGroup = 'wallsSmall' | 'wallsThree' | 'wallsPuzzles' | 'wallsFour' | 'wallsTimes';
/** The levels of each topic, easiest first. Levels 1 to 4 are the original four. */
const TOPICS: readonly (readonly [WallGroup, readonly WallLevel[]])[] = [
  ['wallsSmall', [5, 1, 2, 12, 6]],
  ['wallsThree', [7, 3, 4, 13, 14, 8]],
  ['wallsPuzzles', [15, 16]],
  ['wallsFour', [9, 10, 11, 19]],
  ['wallsTimes', [17, 18, 20]],
];
/** Every level in play order, easiest first. */
export const levels: readonly WallLevel[] = TOPICS.flatMap(([, topic]) => topic);
export function groupOf(level: WallLevel): WallGroup {
  return TOPICS.find(([, topic]) => topic.includes(level))![0];
}
/** Where a level sits in the list, from 1. */
export function levelPosition(level: WallLevel): number {
  return levels.indexOf(level) + 1;
}
/** The level after this one in play order, if there is one. */
export function levelAfter(level: WallLevel): WallLevel | undefined {
  return levels[levels.indexOf(level) + 1];
}
export function isWallLevel(value: unknown): value is WallLevel {
  return typeof value === 'number' && levels.includes(value as WallLevel);
}

/** No troll, then a slow, a normal and a fast troll, like the four paces of the other games. */
export type Pace = 'relaxed' | 'slow' | 'steady' | 'quick';
export const paces: readonly Pace[] = ['relaxed', 'slow', 'steady', 'quick'];
export type Rating = 1 | 2 | 3;
