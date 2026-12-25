import { describe, expect, it } from 'vite-plus/test';
import { translations } from '../src/app/core/messages/all';
import { worlds } from '../src/app/game-catalog';
import { GAMES } from './games';
import { GUIDE_LOCALES, GUIDE_PAGES } from './pages';
import { guideFiles } from './plugin';
import { SHEET_KINDS, SHEETS, sheetHtml, solvable, wall } from './worksheets';

const files = guideFiles(process.cwd());
const pages = [...files].flatMap(([path, content]) =>
  path.endsWith('.html') ? [{ path, html: String(content) }] : [],
);
const address = (path: string) => `/${path.replace(/(?:index)?\.html$/, '')}`;
const parsed = pages.map(({ path, html }) => ({
  path: address(path),
  page: new DOMParser().parseFromString(html, 'text/html'),
}));
const levels = new Set(
  worlds.flatMap(({ chapters }) => chapters.flatMap((one) => one.levels.map(({ id }) => id))),
);

describe('the guide pages', () => {
  it('exist in every language, with a home', () => {
    for (const locale of GUIDE_LOCALES)
      expect(parsed.map(({ path }) => path)).toContain(`/${locale}/`);
  });

  it('have a title, a description and one heading that fit a search result', () => {
    const titles = new Set<string>();
    for (const { path, page } of parsed) {
      const description = page.querySelector<HTMLMetaElement>('meta[name=description]')!.content;
      expect(page.title.length, `${path} title: ${page.title}`).toBeLessThanOrEqual(70);
      expect(description.length, `${path}: ${description}`).toBeGreaterThan(90);
      expect(description.length, `${path}: ${description}`).toBeLessThanOrEqual(165);
      expect(page.querySelectorAll('h1'), path).toHaveLength(1);
      expect(titles, path).not.toContain(page.title);
      titles.add(page.title);
    }
  });

  it('name themselves as the address that counts, and each other as translations', () => {
    const known = new Map(parsed.map((one) => [`https://scoluna.com${one.path}`, one.page]));
    const versions = (page: Document) =>
      [...page.querySelectorAll<HTMLLinkElement>('link[hreflang]')].map(
        (link) => `${link.hreflang} ${link.getAttribute('href')}`,
      );
    for (const { path, page } of parsed) {
      const canonical = page.querySelector('link[rel=canonical]')!.getAttribute('href')!;
      expect(canonical).toBe(`https://scoluna.com${path}`);
      expect(versions(page)).toContain(`${page.documentElement.lang} ${canonical}`);
      // A pair of versions only counts when both name each other.
      for (const version of versions(page))
        expect(versions(known.get(version.split(' ')[1])!), path).toEqual(versions(page));
    }
  });

  it('only link to pages and levels that are there', () => {
    const paths = new Set(parsed.map(({ path }) => path));
    for (const { path, page } of parsed)
      for (const link of page.querySelectorAll('a[href]')) {
        const href = link.getAttribute('href')!;
        if (href.startsWith('#') || href.startsWith('https://')) continue;
        const [target, query] = href.split('?');
        if (query) {
          expect(query, path).toContain(`lang=${page.documentElement.lang}&utm_source=guide`);
          const level = /^\/adventure\/(.+)$/.exec(target)?.[1];
          if (level) expect(levels, `${path} links to ${target}`).toContain(level);
          else expect(['/', '/games', '/book', '/today'], path).toContain(target);
        } else if (target !== '/privacy') expect(paths, path).toContain(target);
      }
  });

  it('show pictures that are there, with words for them', () => {
    for (const { path, page } of parsed)
      for (const image of page.querySelectorAll('main img')) {
        expect(files.has(image.getAttribute('src')!.slice(1)), `${path} ${image.outerHTML}`).toBe(
          true,
        );
        expect(image.getAttribute('alt'), path).toBeTruthy();
      }
  });

  it('are all in the sitemap', () => {
    const sitemap = String(files.get('sitemap.xml'));
    for (const { path } of parsed)
      expect(sitemap).toContain(`<loc>https://scoluna.com${path}</loc>`);
  });
});

describe('the list of games', () => {
  it('has every game of the app, by the name the app gives it', () => {
    const chapters = worlds
      .filter(({ id }) => id !== 'school')
      .flatMap((world) => world.chapters.map((one) => one.title));
    expect(GAMES.map(({ message }) => message).sort()).toEqual([...chapters].sort());
    for (const game of GAMES)
      for (const locale of GUIDE_LOCALES)
        expect(game.names[locale]).toBe(
          (translations[locale] as unknown as Record<string, string>)[game.message],
        );
  });

  it('is counted right on every home page', () => {
    for (const locale of GUIDE_LOCALES)
      expect(String(files.get(`${locale}/index.html`))).toContain(`${GAMES.length} `);
    for (const { path, html } of pages) expect(html, path).not.toMatch(/\{\w+\}/);
  });
});

describe('the worksheets', () => {
  const texts = (html: string) =>
    [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('li')].map((item) => {
      for (const hidden of item.querySelectorAll('.vh, svg')) hidden.remove();
      return item.textContent.replace(/\s+/g, ' ').trim();
    });

  it('draw a full sheet at every level, the same one with and without the answers', () => {
    for (const kind of SHEET_KINDS)
      SHEETS[kind].forEach(({ count }, level) => {
        for (let seed = 1; seed <= 12; seed++) {
          const of = (solved: boolean) =>
            sheetHtml({ kind, level, seed, locale: 'en', solved }).replace(
              /<span class="gap">.*?<\/span>(<\/span>)?/g,
              '_',
            );
          const html = sheetHtml({ kind, level, seed, locale: 'en', solved: false });
          expect(html.match(/<li>/g), `${kind} ${level}`).toHaveLength(count);
          expect(of(true).match(/_/g)?.length).toBe(of(false).match(/_/g)?.length);
          expect(html).not.toMatch(/NaN|undefined/);
        }
      });
  });

  it('have true answers', () => {
    const value = (side: string) =>
      side
        .replaceAll('−', '-')
        .split(/(?=[+-])/)
        .reduce((sum, part) => sum + Number(part.replace(/[+\s]/g, '')), 0);
    for (const kind of ['bonds', 'crossing', 'compare'] as const)
      SHEETS[kind].forEach((_, level) => {
        for (let seed = 1; seed <= 25; seed++)
          for (const line of texts(sheetHtml({ kind, level, seed, locale: 'en', solved: true }))) {
            const sides = line.split(/([=<>])/);
            for (let i = 1; i < sides.length; i += 2) {
              const [a, b] = [value(sides[i - 1]), value(sides[i + 1])];
              expect(sides[i] === '=' ? a === b : sides[i] === '<' ? a < b : a > b, line).toBe(
                true,
              );
              expect(Math.min(a, b), line).toBeGreaterThanOrEqual(0);
            }
          }
      });
    for (let seed = 1; seed <= 25; seed++)
      for (const level of [0, 1, 2, 3]) {
        const lines = (kind: 'tables' | 'remainder' | 'rounding') =>
          SHEETS[kind][level]
            ? texts(sheetHtml({ kind, level, seed, locale: 'en', solved: true }))
            : [];
        for (const line of lines('tables')) {
          const [a, b, c] = line.match(/\d+/g)!.map(Number);
          expect(a * b, line).toBe(c);
        }
        for (const line of lines('remainder')) {
          const [n, by, times, rest] = line.match(/\d+/g)!.map(Number);
          expect(times * by + rest, line).toBe(n);
          expect(rest, line).toBeLessThan(by);
        }
        for (const line of lines('rounding')) {
          const [n, ...pairs] = line.match(/\d+/g)!.map(Number);
          for (let i = 0; i < pairs.length; i += 2) {
            expect(pairs[i + 1] % pairs[i], line).toBe(0);
            expect(Math.abs(pairs[i + 1] - n), line).toBeLessThanOrEqual(pairs[i] / 2);
          }
        }
      }
  });

  it('say in words what each picture shows, in every language', () => {
    const sum = (numbers: readonly number[]) => numbers.reduce((all, n) => all + n, 0);
    for (const locale of GUIDE_LOCALES)
      for (const kind of ['clock', 'dots', 'area'] as const)
        SHEETS[kind].forEach((_, level) => {
          for (let seed = 1; seed <= 8; seed++) {
            const html = sheetHtml({ kind, level, seed, locale, solved: true });
            const sheet = new DOMParser().parseFromString(html, 'text/html');
            for (const item of sheet.querySelectorAll('li')) {
              const label = item.querySelector('svg[role=img]')!.getAttribute('aria-label')!;
              const shown = label.match(/\d+/g)!.map(Number);
              const [first, second] = [...item.querySelectorAll('.gap')].map((one) =>
                Number(one.textContent.replace(/\D/g, '')),
              );
              if (kind !== 'clock') expect(sum(shown), label).toBe(first);
              else {
                // Short hand: one number on the hour, two between hours. Long hand: marks, number.
                const long = shown.slice(second ? 2 : 1);
                const minute = ((long.at(-1)! % 12) * 5 + (long.length > 1 ? long[0] : 0)) % 60;
                expect([shown[0], minute], label).toEqual([first, second]);
              }
            }
          }
        });
  });

  it('have number walls that can be finished one brick at a time', () => {
    expect(wall([3, 5, 4])).toEqual([[3, 5, 4], [8, 9], [17]]);
    expect(solvable([[true, false, true], [false, false], [true]])).toBe(false);
    SHEETS.walls.forEach((_, level) => {
      for (let seed = 1; seed <= 25; seed++) {
        const read = (solved: boolean) =>
          [
            ...new DOMParser()
              .parseFromString(
                sheetHtml({ kind: 'walls', level, seed, locale: 'en', solved }),
                'text/html',
              )
              .querySelectorAll('.wall'),
          ].map((one) =>
            [...one.children]
              .reverse()
              .map((row) => [...row.children].map((brick) => Number(brick.textContent))),
          );
        const open = read(false);
        read(true).forEach((rows, i) => {
          expect(rows).toEqual(wall(rows[0]));
          expect(rows.at(-1)![0]).toBeLessThanOrEqual(level < 2 ? 20 : 100);
          expect(solvable(open[i].map((row) => row.map((n) => !Number.isNaN(n))))).toBe(true);
        });
      }
    });
  });

  it('exist for the pages that show one', () => {
    for (const page of Object.values(GUIDE_PAGES))
      if ('sheetLevel' in page) expect(SHEETS[page.sheet][page.sheetLevel]).toBeDefined();
  });
});
