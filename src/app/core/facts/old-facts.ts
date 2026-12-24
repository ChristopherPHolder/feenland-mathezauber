/**
 * The missed facts older saves kept inside two games, as question texts: the castle's six per
 * stage (`{ "practice-30-38": ["7 × 8 = □"] }`) and the bakery's trays (`missed: [{ rows, cols }]`).
 */
export function missedBefore(storage: Pick<Storage, 'getItem'>): readonly string[] {
  const castle = read(storage, 'feenland.castle-tricky.v1');
  const bakery = read(storage, 'feenland.bakery.v1')?.['missed'];
  return [
    ...Object.values(castle ?? {})
      .flat()
      .filter((text): text is string => typeof text === 'string' && text.length < 40),
    ...(Array.isArray(bakery) ? bakery.flatMap(tray) : []),
  ];
}

function tray(fact: unknown): string[] {
  const { rows, cols } = (fact ?? {}) as Record<string, unknown>;
  return isSide(rows) && isSide(cols) ? [`${rows} × ${cols}`] : [];
}

const isSide = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 10;

function read(storage: Pick<Storage, 'getItem'>, key: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? 'null');
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
