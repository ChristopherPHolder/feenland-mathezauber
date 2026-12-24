import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite-plus';

/** What the offline worker reads about one file of the build. */
export interface OfflineFile {
  /** The source file of a page, a world or a language: the same in every build. */
  readonly name?: string;
  /** Files it cannot run without. */
  readonly needs: readonly string[];
  /** Files it may load later. */
  readonly opens: readonly string[];
}

/** `/offline.json`: the files of a build, for `public/offline-worker.js`. */
export interface OfflineList {
  readonly entry: string;
  /** Names of the pages every device keeps, opened or not. */
  readonly always: readonly string[];
  readonly files: Readonly<Record<string, OfflineFile>>;
  /** Files of `public/` every device keeps. */
  readonly shell: readonly string[];
  /** Every file of `public/` the app shows, with a hash of its content. */
  readonly public: Readonly<Record<string, string>>;
}

/** The parts of a bundled chunk the list is made of. */
export interface BuiltChunk {
  readonly fileName: string;
  readonly isEntry: boolean;
  readonly isDynamicEntry: boolean;
  readonly facadeModuleId: string | null;
  readonly imports: readonly string[];
  readonly dynamicImports: readonly string[];
  readonly css: readonly string[];
}

/** A child may end up on these without having opened them online first. */
const ALWAYS = [
  'src/app/pages/welcome/welcome.ts',
  'src/app/pages/games/games.ts',
  'src/app/pages/start/start.ts',
];
const SHELL = /^\/(?:fonts|icons)\/|^\/(?:logo\.svg|favicon\.svg|manifest\.webmanifest)$/;
const NOT_SHOWN =
  /^\/(?:_headers|robots\.txt|(?:ngsw|offline)-worker\.js|images\/share\/.*|.*\.json)$/;

export function offlineList(
  chunks: readonly BuiltChunk[],
  publicFiles: ReadonlyMap<string, string>,
  root: string,
): OfflineList {
  const entry = chunks.find((chunk) => chunk.isEntry);
  if (!entry) throw new Error('The build has no entry chunk for offline.json.');
  const url = (file: string) => `/${file}`;
  const files: Record<string, OfflineFile> = {};
  for (const chunk of chunks) {
    const source = chunk.isDynamicEntry ? chunk.facadeModuleId?.split('?')[0] : undefined;
    files[url(chunk.fileName)] = {
      ...(source && { name: relative(root, source).split(sep).join('/') }),
      needs: [...chunk.imports, ...chunk.css].map(url),
      opens: chunk.dynamicImports.map(url),
    };
    for (const css of chunk.css) files[url(css)] = { needs: [], opens: [] };
  }
  const names = new Set(Object.values(files).map(({ name }) => name));
  const lost = ALWAYS.filter((name) => !names.has(name));
  if (lost.length) throw new Error(`offline.json: no file of the build is ${lost.join(', ')}.`);
  const shown = [...publicFiles].filter(([path]) => !NOT_SHOWN.test(path));
  return {
    entry: url(entry.fileName),
    always: ALWAYS,
    files,
    shell: shown.map(([path]) => path).filter((path) => SHELL.test(path)),
    public: Object.fromEntries(shown),
  };
}

/**
 * Writes `/offline.json` next to the build. With `off`, the list only tells every device to
 * delete its stored copy: the switch for when offline play has to go.
 */
export function offline({ off = false } = {}): Plugin {
  let root = '';
  let publicDir = '';
  return {
    name: 'scoluna-offline',
    apply: 'build',
    enforce: 'post',
    applyToEnvironment: (environment) => environment.name === 'client',
    configResolved(config) {
      ({ root, publicDir } = config);
    },
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).flatMap((file) =>
        file.type === 'chunk'
          ? [{ ...pick(file), css: [...(file.viteMetadata?.importedCss ?? [])] }]
          : [],
      );
      this.emitFile({
        type: 'asset',
        fileName: 'offline.json',
        source: JSON.stringify(off ? { off } : offlineList(chunks, hashes(publicDir), root)),
      });
    },
  };
}

function pick(chunk: Omit<BuiltChunk, 'css'>): Omit<BuiltChunk, 'css'> {
  const { fileName, isEntry, isDynamicEntry, facadeModuleId, imports, dynamicImports } = chunk;
  return { fileName, isEntry, isDynamicEntry, facadeModuleId, imports, dynamicImports };
}

function hashes(dir: string): Map<string, string> {
  return new Map(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && !file.name.startsWith('.'))
      .map((file) => {
        const path = join(file.parentPath, file.name);
        const hash = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12);
        return [`/${relative(dir, path).split(sep).join('/')}`, hash];
      }),
  );
}
