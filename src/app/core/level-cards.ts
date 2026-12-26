import type { Level } from './catalog';
import type { MessageKey } from './messages';

/**
 * A game's levels as the catalog knows them, in the order they are played: the topic, then for
 * each level its number, the example on its card and the skill it adds, when it has one of its
 * own. A number is never given to another level: stars are kept by it.
 *
 * The catalog is in the start download, so this is all a game may put there. What makes a round
 * (the stages, the generators) stays in a file that only the game loads.
 */
export type LevelCards = readonly (readonly [
  group: MessageKey,
  cards: readonly (readonly [stage: number, example: string, skill?: string])[],
])[];

/** The catalog's levels from a game's cards. `game` is what its ids and messages start with. */
export function levelsFrom(
  game: string,
  format: string,
  cards: LevelCards,
  skills: (skill: string) => readonly string[],
): readonly Level[] {
  return cards.flatMap(([group, rows]) =>
    rows.map(([stage, example, skill = '']) => ({
      id: `${game}-${stage}`,
      example,
      title: `${game}${stage}` as MessageKey,
      description: `${game}${stage}Help` as MessageKey,
      skills: skills(skill),
      format,
      group,
    })),
  );
}

/** Whether `id` is one of these levels; saves are checked with it. */
export const isLevelOf = (levels: readonly Level[], id: unknown): boolean =>
  levels.some((level) => level.id === id);

interface CardOfStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
}

/** A game's stages: each level of the catalog, in its order, with the rules of its rounds. */
export function stagesFrom<S extends CardOfStage>(
  levels: readonly Level[],
  rules: readonly Omit<S, 'group' | 'example'>[],
): readonly S[] {
  return levels.map(({ id, group, example }) => {
    const found = rules.find((one) => id.endsWith(`-${one.stage}`));
    if (!found) throw new Error(`No rules for ${id}`);
    return { ...found, group, example } as unknown as S;
  });
}
