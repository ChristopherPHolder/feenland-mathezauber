import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { ALWAYS, type BuiltChunk, offlineList } from '../../../../scripts/offline-manifest';

const chunk = (fileName: string, source: string, rest: Partial<BuiltChunk> = {}): BuiltChunk => ({
  fileName,
  isEntry: false,
  sources: source ? [`/app/src/app/pages/${source}`] : [],
  imports: [],
  dynamicImports: [],
  css: [],
  ...rest,
});
const build = [
  chunk('assets/index-1.js', '', { isEntry: true, css: ['assets/i.css'] }),
  ...ALWAYS.map((source, n) => chunk(`assets/page${n}-1.js`, '', { sources: [`/app/${source}`] })),
  chunk('assets/clock-1.js', 'clock/clock.ts?x', {
    imports: ['assets/shared-1.js'],
    dynamicImports: ['assets/tower-1.js'],
  }),
  chunk('assets/tower-1.js', 'clock/tower.ts'),
];
const files = new Map([
  ['/logo.svg', 'a'],
  ['/fonts/scoluna.woff2', 'b'],
  ['/images/dragon.webp', 'c'],
  ['/_headers', 'd'],
  ['/offline-worker.js', 'e'],
  ['/images/share/en.png', 'f'],
]);

describe('The list of files for offline play', () => {
  it('knows each page by its source file and what it needs', () => {
    const list = offlineList(build, files, '/app');
    expect(list.entry).toBe('/assets/index-1.js');
    expect(list.files['/assets/clock-1.js']).toEqual({
      name: 'src/app/pages/clock/clock.ts',
      needs: ['/assets/shared-1.js'],
      opens: ['/assets/tower-1.js'],
    });
    expect(list.files['/assets/i.css']).toEqual({ needs: [], opens: [] });
  });

  it('knows every source in a file the bundler filled with several', () => {
    const texts = chunk('assets/en-1.js', '', {
      sources: ['/app/src/app/core/messages/en.ts', '/app/src/app/core/messages/more.ts'],
    });
    expect(offlineList([...build, texts], files, '/app').files['/assets/en-1.js']).toEqual({
      name: 'src/app/core/messages/en.ts',
      also: ['src/app/core/messages/more.ts'],
      needs: [],
      opens: [],
    });
  });

  it('leaves out what the app never shows, and keeps the logo and the fonts everywhere', () => {
    const list = offlineList(build, files, '/app');
    expect(Object.keys(list.public)).toEqual([
      '/logo.svg',
      '/fonts/scoluna.woff2',
      '/images/dragon.webp',
    ]);
    expect(list.shell).toEqual(['/logo.svg', '/fonts/scoluna.woff2']);
  });

  it('stops the build when a file that is loaded later has no source', () => {
    const lost = build.map((file) =>
      file.fileName === 'assets/tower-1.js' ? { ...file, sources: [] } : file,
    );
    expect(() => offlineList(lost, files, '/app')).toThrow('/assets/tower-1.js');
  });

  it('stops the build when a page every device keeps has moved', () => {
    const last = ALWAYS.at(-1)!;
    const moved = build.filter(({ sources }) => !sources[0]?.endsWith(last));
    expect(() => offlineList(moved, files, '/app')).toThrow(last);
  });

  it('keeps every view of the pages the menu leads to', () => {
    for (const route of [
      'welcome/welcome',
      'games/games',
      'today/today',
      'hatchery/hatchery',
      'sky/sky',
      'treasures/treasures',
      'settings/settings',
      'completion/completion',
    ]) {
      const code = readFileSync(`src/app/pages/${route}-route.ts`, 'utf8');
      const shown = /imports: \[([^\]]*)\]/.exec(code)![1].split(/,\s*/);
      const views = [...code.matchAll(/import \{ (\w+) \} from '\.\/(.+)';/g)].filter(([, name]) =>
        shown.includes(name),
      );
      expect(views.length, route).toBeGreaterThan(0);
      for (const [, , file] of views)
        expect(ALWAYS).toContain(`src/app/pages/${route.split('/')[0]}/${file}.ts`);
    }
  });
});
