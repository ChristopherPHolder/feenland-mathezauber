import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PAGES = join(process.cwd(), 'src/app/pages');

function sources(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /(?<!\.spec)\.ts$/.test(name) ? [path] : [];
  });
}

const games = readdirSync(PAGES).filter((name) =>
  sources(join(PAGES, name)).some((path) => /\bGameMusic\b|\bGameAudio\b/.test(read(path))),
);

function read(path: string) {
  return readFileSync(path, 'utf8');
}

/** Four games once finished rounds on their own and never reached the play history. */
describe('every game records its rounds through levelCompletion', () => {
  it('finds the games', () => {
    expect(games.length).toBeGreaterThanOrEqual(21);
  });

  it.each(games)('%s', (game) => {
    const text = sources(join(PAGES, game)).map(read).join('\n');
    expect(text).toMatch(/= levelCompletion\(/);
    expect(text).toMatch(/evelCompletion\.(record|recordPlay)\(\)/);
    expect(text).not.toMatch(/inject\(PlayHistory\)/);
  });
});
