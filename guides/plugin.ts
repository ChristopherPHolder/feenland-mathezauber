import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import type { Plugin } from 'vite-plus';
import { GAMES } from './games';
import { guideInfos, type ReadGuide, renderGuide, sitemap } from './render';

/**
 * The key search engines read to believe that `scripts/index-now.ts` speaks for this site. It is
 * public by design (https://www.indexnow.org).
 */
export const INDEX_NOW_KEY = '5c0f1a7e3b9d4826a1e6f7204d8b93ce';

/** Every file of the guides, by its path in the build (docs/guides.md). */
export function guideFiles(root: string): Map<string, string | Buffer> {
  const guides = join(root, 'guides');
  const text = (...path: string[]) => readFileSync(join(...path), 'utf8');
  const read: ReadGuide = (locale, id) => {
    const file = join(guides, 'content', locale, `${id}.md`);
    // `{count}`: how many games there are, so a new game changes no text.
    return existsSync(file) ? text(file).replaceAll('{count}', String(GAMES.length)) : undefined;
  };
  const css = [text(root, 'packages/ui/styles/tokens.css'), text(guides, 'style.css')]
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '');
  const infos = guideInfos(read);
  const files = new Map<string, string | Buffer>([
    ['sitemap.xml', sitemap(infos)],
    [`${INDEX_NOW_KEY}.txt`, INDEX_NOW_KEY],
    ['guides/worksheets.js', stripTypeScriptTypes(text(guides, 'worksheets.ts'))],
  ]);
  for (const info of infos)
    files.set(
      `${info.path.slice(1)}${info.path.endsWith('/') ? 'index' : ''}.html`,
      renderGuide(info, infos, { css, read }),
    );
  for (const image of readdirSync(join(guides, 'images')))
    files.set(`guides/images/${image}`, readFileSync(join(guides, 'images', image)));
  return files;
}

const TYPES: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8',
  xml: 'application/xml',
  js: 'text/javascript',
  jpg: 'image/jpeg',
  txt: 'text/plain',
};

/**
 * The public pages for parents and teachers (`/de/`, `/en/`, `/fr/`, `/es/`): finished HTML files
 * beside the app, so a search engine reads them without running anything.
 */
export function guides(): Plugin {
  let root = '';
  return {
    name: 'scoluna-guides',
    applyToEnvironment: (environment) => environment.name === 'client',
    configResolved(config) {
      ({ root } = config);
    },
    generateBundle() {
      for (const [fileName, source] of guideFiles(root))
        this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = decodeURIComponent((request.url ?? '/').split(/[?#]/)[0]).slice(1);
        if (!/^(?:(?:de|en|fr|es|guides)\/|sitemap\.xml$)/.test(path)) return next();
        const files = guideFiles(root);
        const name = [path, `${path}.html`, `${path}index.html`].find((one) => files.has(one));
        if (!name) return next();
        response.setHeader('Content-Type', TYPES[name.split('.').at(-1)!]);
        response.end(files.get(name));
      });
    },
  };
}
