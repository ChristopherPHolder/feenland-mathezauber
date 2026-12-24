import { describe, expect, it } from 'vite-plus/test';
import { type BuiltChunk, offlineList } from '../../../../scripts/offline-manifest';

const chunk = (fileName: string, source: string, rest: Partial<BuiltChunk> = {}): BuiltChunk => ({
  fileName,
  isEntry: false,
  isDynamicEntry: true,
  facadeModuleId: `/app/src/app/pages/${source}`,
  imports: [],
  dynamicImports: [],
  css: [],
  ...rest,
});
const build = [
  chunk('assets/index-1.js', '', { isEntry: true, isDynamicEntry: false, css: ['assets/i.css'] }),
  chunk('assets/welcome-1.js', 'welcome/welcome.ts'),
  chunk('assets/games-1.js', 'games/games.ts'),
  chunk('assets/start-1.js', 'start/start.ts'),
  chunk('assets/clock-1.js', 'clock/clock.ts?x', {
    imports: ['assets/shared-1.js'],
    dynamicImports: ['assets/tower-1.js'],
  }),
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

  it('leaves out what the app never shows, and keeps the logo and the fonts everywhere', () => {
    const list = offlineList(build, files, '/app');
    expect(Object.keys(list.public)).toEqual([
      '/logo.svg',
      '/fonts/scoluna.woff2',
      '/images/dragon.webp',
    ]);
    expect(list.shell).toEqual(['/logo.svg', '/fonts/scoluna.woff2']);
  });

  it('stops the build when a page every device keeps has moved', () => {
    expect(() => offlineList(build.slice(0, 3), files, '/app')).toThrow('start/start.ts');
  });
});
