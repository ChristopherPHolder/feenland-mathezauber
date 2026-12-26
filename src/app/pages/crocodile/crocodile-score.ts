import type { Progress } from '../../core/catalog';
import { comparisonStages, ROUND_LENGTH } from './comparison-levels';
import type { CrocodileMessageKey } from './crocodile-messages';
export type SnackKind = 'plain' | 'golden' | 'boss';
export type HatId =
  | 'party'
  | 'crown'
  | 'pirate'
  | 'wizard'
  | 'flower'
  | 'gold'
  | 'top'
  | 'lily'
  | 'explorer'
  | 'bobble'
  | 'sailor'
  | 'viking'
  | 'chef'
  | 'jester'
  | 'cowboy'
  | 'cake'
  | 'unicorn'
  | 'leaf'
  | 'builder'
  | 'detective';
export interface Hat {
  readonly id: HatId;
  readonly stage: number;
  readonly name: CrocodileMessageKey;
}
/**
 * One hat per level; two stars in that level put it in Kiki’s wardrobe for good. Hats belong to
 * level ids (stages), so a saved star keeps its hat; the list runs in the order the levels are
 * played, easiest first.
 */
const hatOfStage: Readonly<Record<number, Omit<Hat, 'stage'>>> = {
  1: { id: 'party', name: 'hatParty' },
  2: { id: 'crown', name: 'hatCrown' },
  3: { id: 'pirate', name: 'hatPirate' },
  4: { id: 'wizard', name: 'hatWizard' },
  5: { id: 'flower', name: 'hatFlower' },
  6: { id: 'gold', name: 'hatGold' },
  7: { id: 'top', name: 'hatTop' },
  8: { id: 'lily', name: 'hatLily' },
  9: { id: 'explorer', name: 'hatExplorer' },
  10: { id: 'bobble', name: 'hatBobble' },
  11: { id: 'sailor', name: 'hatSailor' },
  12: { id: 'viking', name: 'hatViking' },
  13: { id: 'chef', name: 'hatChef' },
  14: { id: 'jester', name: 'hatJester' },
  15: { id: 'cowboy', name: 'hatCowboy' },
  16: { id: 'cake', name: 'hatCake' },
  17: { id: 'unicorn', name: 'hatUnicorn' },
  18: { id: 'leaf', name: 'hatLeaf' },
  19: { id: 'builder', name: 'hatBuilder' },
  20: { id: 'detective', name: 'hatDetective' },
};
export const hats: readonly Hat[] = comparisonStages.flatMap(({ stage }) => {
  const hat = hatOfStage[stage];
  return hat ? [{ ...hat, stage }] : [];
});
export function isHatId(value: unknown): value is HatId {
  return hats.some((hat) => hat.id === value);
}
/**
 * The hat Kiki wears: the one the child picked, while it is still theirs, or else the hat from
 * the hardest level they have won.
 */
export function wornHat(owned: readonly Hat[], picked: HatId | null): HatId | 'none' {
  return owned.find((hat) => hat.id === picked)?.id ?? owned.at(-1)?.id ?? 'none';
}
export const GOLDEN_SNACKS = 2;
const basePoints: Record<SnackKind, number> = { plain: 10, golden: 30, boss: 50 };
/** Three first-try answers in a row double the points, six triple them: a feeding frenzy. */
export function comboFor(streak: number): 1 | 2 | 3 {
  return streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
}
export function snackPoints(kind: SnackKind, streak: number): number {
  return basePoints[kind] * comboFor(streak);
}
/** Which snacks shine gold: never the first one, never the big fish at the end. */
export function goldenSnacks(
  random: () => number = Math.random,
  length = ROUND_LENGTH,
): ReadonlySet<number> {
  const candidates = Array.from({ length: length - 2 }, (_, index) => index + 1);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j]!, candidates[i]!];
  }
  return new Set(candidates.slice(0, GOLDEN_SNACKS));
}
export function snackKind(
  index: number,
  golden: ReadonlySet<number>,
  length = ROUND_LENGTH,
): SnackKind {
  return index === length - 1 ? 'boss' : golden.has(index) ? 'golden' : 'plain';
}
/** The best possible round: every snack first try, so the combo climbs as fast as it can. */
export function perfectScore(golden: ReadonlySet<number>, length = ROUND_LENGTH): number {
  let total = 0;
  for (let index = 0; index < length; index++)
    total += snackPoints(snackKind(index, golden, length), index + 1);
  return total;
}
export function earnedHats(progress: Progress): readonly Hat[] {
  return hats.filter(
    (hat) =>
      comparisonStages.some((stage) => stage.stage === hat.stage) &&
      (progress.stars?.[`crocodile-${hat.stage}`] ?? 0) >= 2,
  );
}
export function parseBestScores(value: unknown): Readonly<Record<string, number>> {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return {};
  const raw = (value as { best?: unknown }).best;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([id, score]) =>
        // Every level id, up to crocodile-20, and every school-book lesson (zr2-31) and practice level (zr2-31-2), with or
        // without the heron race.
        /^(?:crocodile-\d{1,2}|zr2-\d{1,3}(?:-\d{1,2})?)(\/race)?$/.test(id) &&
        typeof score === 'number' &&
        Number.isInteger(score) &&
        score >= 0,
    ),
  ) as Record<string, number>;
}
/** Bonus for feeding Kiki while the heron is still far away: 0 to 20 points in steps of 5. */
export function quickBonus(remaining: number): number {
  return Math.max(0, Math.min(20, Math.round(remaining * 4) * 5));
}
