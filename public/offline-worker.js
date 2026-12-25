/**
 * Scoluna without internet (docs/architecture/offline.md, issue #640).
 *
 * The rule: with internet the network always wins, so every launch opens the newest version. The
 * stored copy is used only when the network fails or stays silent.
 *
 * - The page: network first, the stored page when that fails.
 * - `/assets/*`: the stored copy first. These names change with their content, so a stored file is
 *   never out of date. The same goes for the instruments in `/sounds/*`.
 * - Pictures, fonts and models: network first, like the page, because their names stay.
 * - `/api/*` is never touched.
 *
 * `/offline.json` (scripts/offline-manifest.ts) lists the files of the newest build. After each
 * start the app asks for a refresh: the worker brings the new build's version of everything this
 * device has used, and only when all of it is here does the stored page change to the new one.
 * A page is therefore never stored without its files.
 *
 * To switch all of this off for every device, build with `offline({ off: true })`: the list then
 * says `off` and each worker deletes its files and removes itself at the next start.
 */
const PREFIX = 'scoluna-offline-';
const CACHE = `${PREFIX}1`;
const PAGE = '/';
const LIST = '/offline.json';
/** Stored (never fetched) when a grown-up asked to take every game along. */
const TAKE_ALL = '/offline-take-all';
const UNTOUCHED = ['/api/', LIST, '/offline-worker.js', '/ngsw-worker.js', '/guides/'];
/** The guides for parents (docs/guides.md) are no part of the app: its page must not stand in. */
const GUIDE = /^\/(?:de|en|fr|es)(?:\/|$)/;
/** How long the network may stay silent before the stored copy steps in. */
const PATIENCE_MS = 4000;
/** After one silence, the next files wait only this long, for a while. */
const SHORT_PATIENCE_MS = 400;
const SLOW_FOR_MS = 30_000;
const DOWNLOADS = 4;

let slowUntil = 0;
let work = Promise.resolve();

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => event.waitUntil(activate()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (UNTOUCHED.some((path) => url.pathname.startsWith(path)) || request.headers.has('range'))
    return;
  if (request.mode === 'navigate' && GUIDE.test(url.pathname)) event.respondWith(online(event));
  else if (request.mode === 'navigate') event.respondWith(page(event));
  else if (named(url.pathname)) event.respondWith(asset(event, url.pathname));
  else event.respondWith(picture(event, url.pathname));
});

self.addEventListener('message', (event) => {
  const message = event.data ?? {};
  if (message.type === 'refresh') event.waitUntil(queue(() => refresh(message)));
  else if (message.type === 'take-all') event.waitUntil(queue(() => takeAll(message.on === true)));
  else if (message.type === 'state') event.waitUntil(tellState());
});

async function activate() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)),
  );
  // The browser asks for the page while the worker is still waking up.
  await self.registration.navigationPreload?.enable().catch(() => undefined);
  await self.clients.claim();
}

/* ---- Answering requests ---- */

function online(event) {
  return Promise.resolve(event.preloadResponse).then(
    (preloaded) => preloaded ?? fetch(event.request),
  );
}

async function page(event) {
  return firstFromNetwork(online(event), PAGE);
}

async function picture(event, path) {
  const network = fetch(event.request);
  const copy = network.then(async (response) => {
    if (keepable(response)) await put(path, response.clone());
  });
  event.waitUntil(copy.catch(() => undefined));
  return firstFromNetwork(network, path);
}

async function asset(event, path) {
  const stored = await match(path);
  if (stored) return stored;
  const response = await fetch(event.request);
  if (keepable(response)) event.waitUntil(put(path, response.clone()).catch(() => undefined));
  return response;
}

/** A path whose name changes with its content. */
function named(path) {
  return path.startsWith('/assets/') || path.startsWith('/sounds/');
}

/** The network's answer, or the stored copy when it fails, has a server error or stays silent. */
async function firstFromNetwork(network, path) {
  network.catch(() => undefined);
  const stored = await match(path);
  if (!stored) return network;
  const patience = Date.now() < slowUntil ? SHORT_PATIENCE_MS : PATIENCE_MS;
  const response = await Promise.race([network, wait(patience)]).catch(() => undefined);
  if (response && response.status < 500) return response;
  slowUntil = Date.now() + SLOW_FOR_MS;
  return stored;
}

/** A missing file comes back as the app's own page, which must never be stored in its place. */
function keepable(response) {
  return (
    response.status === 200 &&
    response.type !== 'opaque' &&
    !(response.headers.get('content-type') ?? '').includes('text/html')
  );
}

/* ---- Keeping the device up to date ---- */

/** One job at a time; a job that fails (no internet, no space) leaves the stored page alone. */
function queue(job) {
  work = work.then(job).catch(() => undefined);
  return work.then(tellState);
}

async function takeAll(on) {
  const cache = await caches.open(CACHE);
  if (on) await cache.put(TAKE_ALL, new Response('yes'));
  else await cache.delete(TAKE_ALL);
  if (on) await refresh({});
  else {
    // The files stay; from the next build on, only the used games are brought along.
    const list = await storedList();
    if (list) await storeList({ ...list, all: false });
  }
}

/**
 * Brings the newest build to the device. `files` are the paths this visit already loaded, from
 * before the worker was there to see them.
 */
async function refresh({ files = [], saveData = false }) {
  const answer = await fetch(LIST, { cache: 'no-cache' });
  if (!keepable(answer)) return;
  const list = await answer.json();
  if (list.off) return remove();

  const all = !!(await match(TAKE_ALL));
  if (saveData && !all) return;
  const newPage = await fetch(PAGE, { cache: 'no-cache' });
  // Between two deploys the page and the list may not belong together: next start, then.
  if (newPage.status !== 200 || !(await newPage.clone().text()).includes(list.entry)) return;

  const old = await storedList();
  const cache = await caches.open(CACHE);
  const here = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
  const seen = new Set([...here, ...files]);

  const wanted = all ? Object.keys(list.files) : filesFor(list, usedNames(seen, list, old));
  const pictures = Object.keys(list.public).filter(
    (path) =>
      (all || list.shell.includes(path) || seen.has(path)) &&
      (!here.has(path) || old?.public[path] !== list.public[path]),
  );
  const missing = wanted.filter((path) => !here.has(path));
  await download(
    [...missing.map((path) => [path, 'default']), ...pictures.map((path) => [path, 'no-cache'])],
    all && !old?.all,
  );

  await cache.put(PAGE, newPage);
  await storeList({ ...list, all });
  // The build before this one stays, for a tab that is still open on it.
  const known = new Set(
    [list, old].flatMap((build) => [
      ...Object.keys(build?.files ?? {}),
      ...Object.keys(build?.public ?? {}),
    ]),
  );
  const stale = [...here].filter((path) => named(path) && !known.has(path));
  await Promise.all(stale.map((path) => cache.delete(path)));
}

/** The names of the pages and languages this device has used, in whichever build it saw them. */
function usedNames(seen, ...lists) {
  const names = new Set();
  for (const list of lists)
    for (const [path, file] of Object.entries(list?.files ?? {}))
      if (seen.has(path)) for (const name of namesOf(file)) names.add(name);
  return names;
}

/** The sources in a file; one file may hold several. */
function namesOf({ name, also = [] }) {
  return name ? [name, ...also] : [];
}

/** The files the app needs to start, plus everything the used pages may load. */
function filesFor(list, names) {
  const found = new Set();
  const add = (path, whole) => {
    const file = list.files[path];
    if (!file || found.has(path)) return;
    found.add(path);
    // The start file leads to every page: follow only what it needs itself.
    const next = whole && path !== list.entry ? [...file.needs, ...file.opens] : file.needs;
    for (const each of next) add(each, whole);
  };
  add(list.entry, false);
  for (const [path, file] of Object.entries(list.files))
    if (namesOf(file).some((name) => names.has(name) || list.always.includes(name))) {
      found.delete(path);
      add(path, true);
    }
  return [...found];
}

async function download(jobs, report) {
  let done = 0;
  const next = jobs[Symbol.iterator]();
  const lane = async () => {
    for (const [path, cache] of next) {
      const response = await fetch(path, { cache });
      if (!keepable(response)) throw new Error(`Not there: ${path}`);
      await put(path, response);
      done++;
      if (report) await tell({ type: 'progress', done, total: jobs.length });
    }
  };
  await Promise.all(Array.from({ length: DOWNLOADS }, lane));
}

async function remove() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith(PREFIX)).map((name) => caches.delete(name)),
  );
  await self.registration.unregister();
}

/* ---- Small helpers ---- */

async function match(path) {
  return (await caches.open(CACHE)).match(path, { ignoreVary: true });
}

async function put(path, response) {
  await (await caches.open(CACHE)).put(path, response);
}

async function storedList() {
  return (await match(LIST))?.json();
}

async function storeList(list) {
  await put(
    LIST,
    new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } }),
  );
}

/** `all`: every game is wanted. `ready`: every game is here. */
async function tellState() {
  const all = !!(await match(TAKE_ALL));
  await tell({ type: 'state', all, ready: all && (await storedList())?.all === true });
}

async function tell(message) {
  for (const client of await self.clients.matchAll({ includeUncontrolled: true }))
    client.postMessage(message);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
