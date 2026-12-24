/**
 * The dragons' treasures: things to wear, found in chests. The first chests come out of the eggs,
 * more come as dragons reach their final form, and after that dragon points fill new ones. Any
 * dragon can wear any treasure found, one on its head and one round its neck, so nothing is ever
 * taken off one dragon to dress another.
 */
export type WearSlot = 'head' | 'neck';

interface TreasureRow {
  /** Stable id: part of the save, never rename. */
  readonly id: string;
  readonly slot: WearSlot;
  /** Stands in for the picture where WebGL is missing. */
  readonly emoji: string;
}

const treasures = [
  { id: 'party', slot: 'head', emoji: '🥳' },
  { id: 'crown', slot: 'head', emoji: '👑' },
  { id: 'flowers', slot: 'head', emoji: '🌸' },
  { id: 'tophat', slot: 'head', emoji: '🎩' },
  { id: 'wizard', slot: 'head', emoji: '🔮' },
  { id: 'bobble', slot: 'head', emoji: '🧶' },
  { id: 'sunhat', slot: 'head', emoji: '👒' },
  { id: 'chef', slot: 'head', emoji: '🍳' },
  { id: 'pirate', slot: 'head', emoji: '🦜' },
  { id: 'stars', slot: 'head', emoji: '💫' },
  { id: 'propeller', slot: 'head', emoji: '🚁' },
  { id: 'scarf', slot: 'neck', emoji: '🧣' },
  { id: 'bowtie', slot: 'neck', emoji: '🎀' },
  { id: 'medal', slot: 'neck', emoji: '🏅' },
  { id: 'bell', slot: 'neck', emoji: '🔔' },
  { id: 'pearls', slot: 'neck', emoji: '📿' },
  { id: 'garland', slot: 'neck', emoji: '🌺' },
  { id: 'cape', slot: 'neck', emoji: '🦸' },
  { id: 'gem', slot: 'neck', emoji: '💎' },
  { id: 'ruff', slot: 'neck', emoji: '🎪' },
] as const satisfies readonly TreasureRow[];

export type TreasureId = (typeof treasures)[number]['id'];
export interface Treasure extends TreasureRow {
  readonly id: TreasureId;
}
export const TREASURES: readonly Treasure[] = treasures;
/** What one dragon wears. */
export type Outfit = Readonly<Partial<Record<WearSlot, TreasureId>>>;

/** Every third dragon found leaves a chest in its egg: four in the whole book. */
export const EGGS_PER_CHEST = 3;
const EGG_CHESTS = 4;
/** Every second dragon in its final form brings one: six for all twelve. */
export const FORMS_PER_CHEST = 2;
const FORM_CHESTS = 6;
/** Once every dragon is in its final form, this many dragon points fill a chest. */
export const CHEST_POINTS = 80;
/** Chests to fill with points, so the last one holds the last treasure. */
export const POINT_CHESTS = TREASURES.length - EGG_CHESTS - FORM_CHESTS;

export function treasureById(id: string | null | undefined) {
  return TREASURES.find((treasure) => treasure.id === id);
}

/** How many chests a save has earned, opened ones included. */
export function chestsEarned(dragons: number, finalForms: number, filled: number): number {
  return (
    Math.min(EGG_CHESTS, Math.floor(dragons / EGGS_PER_CHEST)) +
    Math.min(FORM_CHESTS, Math.floor(finalForms / FORMS_PER_CHEST)) +
    Math.min(POINT_CHESTS, filled)
  );
}

/**
 * What the next chest holds: always something new. The very first is a hat, because it shows best,
 * and until both slots have something the other slot comes next.
 */
export function nextTreasure(
  found: readonly TreasureId[],
  random: () => number,
): Treasure | undefined {
  const missing = TREASURES.filter((treasure) => !found.includes(treasure.id));
  const empty = (['head', 'neck'] as const).find(
    (slot) => !found.some((id) => treasureById(id)?.slot === slot),
  );
  const pool = empty ? missing.filter((treasure) => treasure.slot === empty) : missing;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

/** Puts a treasure on, or takes it off when the dragon already wears it. */
export function dress(outfit: Outfit, id: TreasureId): Outfit {
  const slot = treasureById(id)!.slot;
  const { [slot]: worn, ...rest } = outfit;
  return worn === id ? rest : { ...rest, [slot]: id };
}
