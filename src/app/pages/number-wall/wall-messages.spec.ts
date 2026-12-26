import { WallDemoKind, FILMS, filmCaptions, filmPicture, filmTimes } from './wall-films';
import { wallWords, WallWord } from './wall-messages';

const locales = ['en', 'de', 'es', 'fr'] as const;
const words = Object.keys(wallWords.en) as WallWord[];

describe('The words of the newer walls', () => {
  it('have the same blanks to fill in every language, and proper apostrophes', () => {
    const blanks = (text: string) =>
      [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();
    for (const word of words)
      for (const locale of locales) {
        const text = wallWords[locale][word];
        expect(new Set(blanks(text)), `${locale} ${word}`).toEqual(
          new Set(blanks(wallWords.en[word])),
        );
        expect(text, `${locale} ${word}`).not.toMatch(/'|^\s|\s$/);
      }
  });
});

describe('The films', () => {
  it('end on a finished wall whose bricks follow its rule', () => {
    for (const kind of Object.keys(FILMS) as WallDemoKind[]) {
      const times = filmTimes(kind);
      expect(filmCaptions(kind)).toHaveLength(times.length);
      const picture = filmPicture(kind, times.length - 1);
      const at = (row: number, col: number) =>
        Number(picture.bricks.find((brick) => brick.row === row && brick.col === col)!.text);
      for (const { row, col } of picture.bricks) {
        if (!row) continue;
        const [left, right] = [at(row - 1, col), at(row - 1, col + 1)];
        expect(at(row, col), `${kind} ${row}-${col}`).toBe(
          picture.times ? left * right : left + right,
        );
      }
      if (picture.wish !== undefined) expect(at(picture.rows - 1, 0)).toBe(picture.wish);
    }
  });
});
