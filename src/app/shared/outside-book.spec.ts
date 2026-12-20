import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const pages = resolve(__dirname, '../pages');

function templates(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return templates(path);
    return /\.(html|ts)$/.test(name) && !name.endsWith('.spec.ts') ? [path] : [];
  });
}

describe('OutsideBook', () => {
  it('hides the level row of every game while a book card is played', () => {
    const rows = templates(pages).flatMap((path) =>
      [...readFileSync(path, 'utf8').matchAll(/<ui-level-row\b[^>]*>/g)].map((match) => ({
        path: path.slice(pages.length + 1),
        tag: match[0],
      })),
    );
    expect(rows.length).toBeGreaterThan(15);
    expect(rows.filter((row) => !row.tag.includes('*appOutsideBook'))).toEqual([]);
  });
});
