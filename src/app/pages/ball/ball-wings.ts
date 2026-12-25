/**
 * The butterflies of the ball. Every feature has three values, and three butterflies may dance
 * together when each feature is all the same or all different. For any two there is exactly one
 * third that fits.
 */
export const FEATURES = ['color', 'wings', 'dots', 'hat'] as const;
export type Feature = (typeof FEATURES)[number];
export type Value = 0 | 1 | 2;
/** One value for every feature, in the order of FEATURES. */
export type Wing = readonly [color: Value, wings: Value, dots: Value, hat: Value];
export type Trio = readonly [Wing, Wing, Wing];
export type Match = 'same' | 'different' | 'odd';

export const valueOf = (wing: Wing, feature: Feature): Value => wing[FEATURES.indexOf(feature)]!;
export const keyOf = (wing: Wing): string => wing.join('');
export const alike = (a: Wing, b: Wing): boolean => a.every((value, n) => value === b[n]);

/** What one feature does in a trio. `odd` means two are the same and one is not. */
export function matchOf([a, b, c]: Trio, feature: Feature): Match {
  const values = new Set([a, b, c].map((wing) => valueOf(wing, feature)));
  return values.size === 1 ? 'same' : values.size === 3 ? 'different' : 'odd';
}
export const fits = (trio: Trio): boolean =>
  FEATURES.every((feature) => matchOf(trio, feature) !== 'odd');
/** How many features are all different. The more there are, the harder a trio is to see. */
export const spreadOf = (trio: Trio): number =>
  FEATURES.filter((feature) => matchOf(trio, feature) === 'different').length;

const wingOf = (values: readonly number[]): Wing =>
  FEATURES.map((_, n) => ((((values[n] ?? 0) % 3) + 3) % 3) as Value) as unknown as Wing;
/** The only one that makes a trio of these two. */
export const thirdOf = (a: Wing, b: Wing): Wing => wingOf(a.map((value, n) => -value - b[n]!));

/** Every butterfly there is with the first so many features; the others stay as they are in `base`. */
export function allWings(features: number, base: Wing = [0, 0, 0, 0]): readonly Wing[] {
  return Array.from({ length: 3 ** features }, (_, n) =>
    wingOf(base.map((value, at) => (at < features ? Math.floor(n / 3 ** at) : value))),
  );
}
/**
 * Nine butterflies in which every two have their third. Whichever trio leaves first, the six others
 * still make two trios, so such a garden always empties to the last butterfly.
 */
export const planeOf = (from: Wing, one: readonly number[], two: readonly number[]): Wing[] =>
  [0, 1, 2].flatMap((i) =>
    [0, 1, 2].map((k) => wingOf(from.map((value, n) => value + i * one[n]! + k * two[n]!))),
  );

export type Places = readonly [number, number, number];
/** Every trio in a garden, as places in it. An empty place holds null. */
export function triosIn(field: readonly (Wing | null)[]): readonly Places[] {
  const at = new Map(field.flatMap((wing, n) => (wing ? [[keyOf(wing), n] as const] : [])));
  const found: Places[] = [];
  field.forEach((a, i) => {
    if (!a) return;
    for (let k = i + 1; k < field.length; k++) {
      const b = field[k];
      if (!b) continue;
      const third = at.get(keyOf(thirdOf(a, b)));
      if (third !== undefined && third > k) found.push([i, k, third]);
    }
  });
  return found;
}
