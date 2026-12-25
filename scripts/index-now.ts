/// <reference types="node" />
// Tells Bing and the other search engines of https://www.indexnow.org which guide pages are new
// or changed (docs/guides.md). Google does not take part: it reads the sitemap on its own.
//
//   vpx scripts/index-now.ts                       every page changed on the newest date
//   vpx scripts/index-now.ts --since 2026-12-01    every page changed since then
//
// Run it once after a deploy that added or changed guides, not after every deploy. It sends the
// public addresses of the live sitemap and nothing else.

import { INDEX_NOW_KEY } from '../guides/plugin';

const ORIGIN = 'https://scoluna.com';

const answer = await fetch(`${ORIGIN}/sitemap.xml`);
const xml = await answer.text();
const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map(
  ([, url, updated]) => ({ url, updated }),
);
if (!answer.ok || !pages.length) throw new Error('The live site has no sitemap with guides yet.');
const key = await (await fetch(`${ORIGIN}/${INDEX_NOW_KEY}.txt`)).text();
if (key.trim() !== INDEX_NOW_KEY) throw new Error('The live site does not show the key yet.');

const asked = process.argv.indexOf('--since');
const newest = pages.map(({ updated }) => updated).sort((a, b) => b.localeCompare(a))[0];
const since = asked > 0 ? process.argv[asked + 1] : newest;
const urlList = pages.filter(({ updated }) => updated >= since).map(({ url }) => url);

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(ORIGIN).host, key: INDEX_NOW_KEY, urlList }),
});
console.log(`${urlList.length} pages changed since ${since}: ${response.status}`);
if (!response.ok) throw new Error(await response.text());
