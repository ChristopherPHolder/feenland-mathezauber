import { GAMES } from './games';
import { escapeAttribute, escapeHtml, parseGuide } from './markdown';
import {
  GUIDE_IDS,
  GUIDE_LOCALES,
  GUIDE_PAGES,
  type GuideId,
  type GuideLocale,
  type GuidePage,
} from './pages';
import { GUIDE_WORDS } from './words';
import { levelNames, sheetHtml } from './worksheets';

export const ORIGIN = 'https://scoluna.com';

/** The Markdown of a page, or nothing where a language does not have it. */
export type ReadGuide = (locale: GuideLocale, id: GuideId) => string | undefined;

export interface GuideFiles {
  readonly css: string;
  readonly read: ReadGuide;
}

export interface GuideInfo {
  readonly id: GuideId;
  readonly locale: GuideLocale;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** The page's name in lists and links. */
  readonly short: string;
  /** One line for its card. */
  readonly teaser: string;
  readonly updated: string;
}

/**
 * A link into the app: in the page's language, and labelled so the usage statistics can say which
 * guide brought a player (docs/analytics.md). Nothing about the reader goes along.
 */
export function playLink(level: string, locale: GuideLocale, from: GuideId): string {
  const query = new URLSearchParams({
    lang: locale,
    utm_source: 'guide',
    utm_medium: locale,
    utm_campaign: from,
  });
  return `${level}?${query}`;
}

/** Every page of the site there is, with its address and names. */
export function guideInfos(read: ReadGuide): GuideInfo[] {
  return GUIDE_LOCALES.flatMap((locale) =>
    GUIDE_IDS.flatMap((id) => {
      const source = read(locale, id);
      if (source === undefined) return [];
      const { meta } = parseGuide(source, () => '');
      const { slug = '', title, description, short, teaser, updated } = meta;
      if (!title || !description || !short || !teaser || !updated || (id === 'home') !== !slug)
        throw new Error(`${locale}/${id}.md misses a line at its top.`);
      return [
        { id, locale, path: `/${locale}/${slug}`, title, description, short, teaser, updated },
      ];
    }),
  );
}

export function renderGuide(info: GuideInfo, infos: readonly GuideInfo[], files: GuideFiles) {
  const { id, locale } = info;
  const page: GuidePage = GUIDE_PAGES[id];
  const words = GUIDE_WORDS[locale];
  const here = infos.filter((other) => other.locale === locale);
  const versions = infos.filter((other) => other.id === id);
  const home = here.find((other) => other.id === 'home')!;
  const link = (target: string) => {
    if (target.startsWith('https://')) return escapeAttribute(target);
    const [kind, name] = target.split(':');
    if (kind === 'play') return escapeAttribute(playLink(name, locale, id));
    const other = kind === 'guide' && here.find((one) => one.id === name);
    if (!other) throw new Error(`${locale}/${id}.md links to ${target}, which is not there.`);
    return other.path;
  };
  const { blocks } = parseGuide(files.read(locale, id)!, link);
  const game =
    page.kind === 'topic' ? GAMES.find((one) => one.picture === page.picture) : undefined;
  const gameName = game ? game.names[locale] : 'Scoluna';
  const picture = `/guides/images/${page.picture}-${locale}.jpg`;

  const card = (other: GuideInfo) =>
    `<li><a class="card" href="${other.path}"><strong>${escapeHtml(other.short)}</strong><span>${escapeHtml(other.teaser)}</span></a></li>`;
  const cards = (kind: GuidePage['kind']) =>
    `<ul class="cards">${here
      .filter((other) => other.id !== id && GUIDE_PAGES[other.id].kind === kind)
      .map(card)
      .join('')}</ul>`;
  const slots: Record<string, () => string> = {
    topics: () => cards('topic'),
    articles: () => cards('article'),
    games: () =>
      `<ul class="games">${GAMES.map(
        (one) =>
          `<li><a href="${escapeAttribute(playLink(one.play, locale, id))}">${escapeHtml(one.names[locale])}</a> <span>${escapeHtml(one.skills[locale])}</span></li>`,
      ).join('')}</ul>`,
    sheet: () => worksheet(info, page),
  };
  const body = blocks.map((block) => {
    const slot = /^\{\{(.+)\}\}$/.exec(block)?.[1];
    if (!slot) return block;
    if (!slots[slot]) throw new Error(`${locale}/${id}.md asks for {{${slot}}}.`);
    return slots[slot]();
  });
  // The way into the game stands right after the opening words.
  const opening = blocks.findIndex((block) => block.startsWith('<h2'));
  const play = `<aside class="play"><img src="${picture}" alt="${escapeAttribute(words.pictureAlt(gameName))}" width="1200" height="750" fetchpriority="high" /><div><a class="button" href="${escapeAttribute(playLink(page.play, locale, id))}">${escapeHtml(game ? words.playGame(gameName) : words.play)}</a><p>${escapeHtml(words.free)}</p></div></aside>`;
  if (page.kind !== 'about') body.splice(opening, 0, play);

  const more =
    page.kind === 'home'
      ? ''
      : `<nav class="more" aria-labelledby="more"><h2 id="more">${words.more}</h2>${cards('topic')}${cards('article')}</nav>`;
  const canonical = ORIGIN + info.path;
  const alternates = [
    ...versions.map((one) => [one.locale, one.path]),
    ['x-default', (versions.find((one) => one.locale === 'en') ?? versions[0]).path],
  ];
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type':
          page.kind === 'home' ? 'WebPage' : page.kind === 'topic' ? 'LearningResource' : 'Article',
        '@id': canonical,
        url: canonical,
        name: info.title,
        headline: info.title,
        description: info.description,
        inLanguage: locale,
        image: ORIGIN + picture,
        dateModified: info.updated,
        isAccessibleForFree: true,
        author: { '@type': 'Organization', name: 'Scoluna', url: `${ORIGIN}/` },
        publisher: { '@type': 'Organization', name: 'Scoluna', url: `${ORIGIN}/` },
      },
      ...(id === 'home'
        ? []
        : [
            {
              '@type': 'BreadcrumbList',
              itemListElement: [home, info].map((one, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: one.short,
                item: ORIGIN + one.path,
              })),
            },
          ]),
    ],
  };
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(info.title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="description" content="${escapeAttribute(info.description)}" />
<link rel="canonical" href="${canonical}" />
${alternates.map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${ORIGIN}${path}" />`).join('\n')}
<meta property="og:type" content="${page.kind === 'article' ? 'article' : 'website'}" />
<meta property="og:site_name" content="Scoluna" />
<meta property="og:locale" content="${locale}" />
<meta property="og:title" content="${escapeAttribute(info.title)}" />
<meta property="og:description" content="${escapeAttribute(info.description)}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:image" content="${ORIGIN}${picture}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="750" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#edf7fb" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
<style>${files.css}</style>
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>${
    page.sheet ? '\n<script type="module" src="/guides/worksheets.js"></script>' : ''
  }
</head>
<body>
<a class="skip" href="#content">${words.skip}</a>
<header class="top">
<a class="brand" href="${home.path}"><img src="/logo.svg" width="40" height="40" alt="" />Scoluna</a>
<a class="button small" href="${escapeAttribute(playLink('/', locale, id))}">${words.play}</a>
</header>
<main id="content">
${
  id === 'home'
    ? ''
    : `<nav class="path" aria-label="${words.path}"><a href="${home.path}">${words.guides}</a></nav>\n`
}<article>
${body.join('\n')}
</article>
${more}
</main>
<footer>
<p>${words.footer}</p>
<nav aria-label="${words.languages}"><ul>${versions
    .map(
      (one) =>
        `<li><a href="${one.path}" hreflang="${one.locale}" lang="${one.locale}"${one.locale === locale ? ' aria-current="page"' : ''}>${GUIDE_WORDS[one.locale].name}</a></li>`,
    )
    .join('')}</ul></nav>
<p>${here
    .filter((other) => GUIDE_PAGES[other.id].kind === 'about')
    .map((about) => `<a href="${about.path}">${escapeHtml(about.short)}</a> · `)
    .join(
      '',
    )}<a href="/privacy">${words.privacy}</a> · ${words.updated}: <time datetime="${info.updated}">${new Date(info.updated).toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' })}</time></p>
</footer>
</body>
</html>
`;
}

function worksheet({ id, locale, short }: GuideInfo, page: GuidePage): string {
  const kind = page.sheet;
  if (!kind) throw new Error(`${id} has no worksheet.`);
  const words = GUIDE_WORDS[locale];
  const level = page.sheetLevel ?? 0;
  const names = levelNames(kind, locale);
  // Any fixed number: the page shows the same sheet until somebody asks for new questions.
  const seed = 2026;
  const sheet = (solved: boolean) =>
    `<div data-solved="${solved}">${sheetHtml({ kind, level, seed, locale, solved })}</div>`;
  return `<section class="worksheet" aria-labelledby="sheet-title">
<h2 id="sheet-title">${words.sheet}</h2>
<p class="no-print">${words.sheetHelp}</p>
<form data-kind="${kind}" data-seed="${seed}" class="no-print" autocomplete="off" hidden>
<label>${words.level} <select name="level">${names.map((name, i) => `<option${i === level ? ' selected' : ''}>${escapeHtml(name)}</option>`).join('')}</select></label>
<label class="check"><input type="checkbox" name="answers" /> ${words.withAnswers}</label>
<button type="button" data-new>${words.fresh}</button>
<button type="button" data-print>${words.print}</button>
</form>
<div class="sheet">
<p class="sheet-head"><strong>${escapeHtml(short)}</strong> <span class="sheet-level">${escapeHtml(names[level])}</span></p>
<p class="sheet-name"><span>${words.pupil}:</span> <span>${words.date}:</span></p>
${sheet(false)}
<div class="solutions" hidden><h3>${words.answers}</h3>${sheet(true)}</div>
<p class="sheet-foot">scoluna.com/${locale}</p>
</div>
</section>`;
}

export function sitemap(infos: readonly GuideInfo[]): string {
  const pages = [
    `<url><loc>${ORIGIN}/</loc></url>`,
    ...infos.map(
      ({ path, updated }) => `<url><loc>${ORIGIN}${path}</loc><lastmod>${updated}</lastmod></url>`,
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.join('\n')}
</urlset>
`;
}
