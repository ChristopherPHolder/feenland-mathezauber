import { isField, type Land, type Shell, type Spot } from './turtle-land';

// A land as a short line of text, for the album: "4x3:f1....l1" and so on.

const LETTER: Readonly<Record<Land, string>> = {
  meadow: 'm',
  forest: 'f',
  lake: 'l',
  sand: 's',
  mountain: 'h',
};
const LAND_OF = Object.fromEntries(
  Object.entries(LETTER).map(([land, letter]) => [letter, land]),
) as Readonly<Record<string, Land>>;

const MARK = { stone: 'o', rainbow: 'r' } as const;

export const writeLand = ({ cols, rows, spots }: Shell): string =>
  `${cols}x${rows}:${spots
    .map((spot) =>
      isField(spot) ? `${LETTER[spot.land]}${spot.houses}` : spot === null ? '.' : MARK[spot],
    )
    .join('')}`;

export function readLand(text: string | undefined): Shell | null {
  const [, cols, rows, land] = /^(\d)x(\d):(.*)$/.exec(text ?? '') ?? [];
  if (!cols || !rows || !land) return null;
  const spots = (land.match(/[.or]|[a-z]\d/g) ?? []).map((one): Spot => {
    if (one === '.') return null;
    if (one === 'o') return 'stone';
    if (one === 'r') return 'rainbow';
    return { land: LAND_OF[one[0]!] ?? 'meadow', houses: Number(one[1]) };
  });
  return spots.length === Number(cols) * Number(rows)
    ? { cols: Number(cols), rows: Number(rows), spots }
    : null;
}
