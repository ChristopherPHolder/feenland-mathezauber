import { readFileSync } from 'node:fs';
import { vi } from 'vite-plus/test';

/** The real worker file, run against pretend caches, a pretend network and a pretend browser. */
const CODE = readFileSync('public/offline-worker.js', 'utf8');
const ORIGIN = 'https://scoluna.example';
const CACHE = 'scoluna-offline-1';

const PAGES = {
  home: 'src/app/pages/welcome/welcome.ts',
  castle: 'src/app/pages/fairy-defense/castle.ts',
  race: 'src/app/pages/unicorn-race/unicorn-race.ts',
};

const TEXTS = 'src/app/core/messages/en.ts';

/** A small app: a start file, home, two games, the castle's own 3D world and one picture each. */
function build(version: string, picture = 'p1') {
  const at = (name: string) => `/assets/${name}-${version}.js`;
  const list = {
    entry: at('index'),
    always: [PAGES.home],
    files: {
      [at('index')]: {
        needs: ['/assets/style.css'],
        opens: [at('home'), at('castle'), at('race')],
      },
      '/assets/style.css': { needs: [], opens: [] },
      [at('home')]: { name: PAGES.home, needs: [at('index')], opens: [] },
      [at('castle')]: { name: PAGES.castle, needs: [at('index'), at('kit')], opens: [at('world')] },
      [at('world')]: { needs: [], opens: [] },
      [at('kit')]: { needs: [], opens: [] },
      [at('race')]: { name: PAGES.race, needs: [at('index'), at('kit')], opens: [] },
      // One file with two sources: a helper the bundler put together with the English texts.
      [at('en')]: { name: 'src/app/core/helper.ts', also: [TEXTS], needs: [], opens: [] },
    },
    shell: ['/logo.svg'],
    public: { '/logo.svg': 'l1', '/images/castle.webp': picture, '/images/race.webp': 'r1' },
  };
  const files = new Map<string, string>([
    ['/offline.json', JSON.stringify(list)],
    ...Object.keys(list.files).map((path): [string, string] => [path, `code of ${path}`]),
    ...Object.entries(list.public).map(([path, hash]): [string, string] => [path, hash]),
  ]);
  return { files, page: `<script src="${list.entry}"></script>${version}`, at };
}

class FakeCache {
  readonly held = new Map<string, Response>();
  private path(key: string | Request) {
    return new URL(typeof key === 'string' ? key : key.url, ORIGIN).pathname;
  }
  match(key: string | Request) {
    return Promise.resolve(this.held.get(this.path(key))?.clone());
  }
  put(key: string | Request, response: Response) {
    this.held.set(this.path(key), response);
    return Promise.resolve();
  }
  delete(key: string | Request) {
    return Promise.resolve(this.held.delete(this.path(key)));
  }
  keys() {
    return Promise.resolve([...this.held.keys()].map((path) => ({ url: ORIGIN + path })));
  }
}

type Site = Pick<ReturnType<typeof build>, 'files' | 'page'>;

function device(site: Site) {
  const stores = new Map<string, FakeCache>();
  const listeners = new Map<string, (event: object) => void>();
  const told: Record<string, unknown>[] = [];
  const network = { site, down: false, silent: false, status: 200, asked: [] as string[] };
  const caches = {
    open: (name: string) => {
      if (!stores.has(name)) stores.set(name, new FakeCache());
      return Promise.resolve(stores.get(name)!);
    },
    keys: () => Promise.resolve([...stores.keys()]),
    delete: (name: string) => Promise.resolve(stores.delete(name)),
  };
  const fetchFile = (request: string | { url: string }) => {
    const path = new URL(typeof request === 'string' ? request : request.url, ORIGIN).pathname;
    network.asked.push(path);
    if (network.down) return Promise.reject(new TypeError('Failed to fetch'));
    if (network.silent) return new Promise<Response>(() => undefined);
    if (network.status !== 200)
      return Promise.resolve(new Response('', { status: network.status }));
    const body = network.site.files.get(path);
    // Cloudflare answers every unknown path with the app's page.
    return Promise.resolve(
      new Response(body ?? network.site.page, {
        headers: { 'content-type': body === undefined ? 'text/html' : 'text/plain' },
      }),
    );
  };
  const unregister = vi.fn(() => Promise.resolve(true));
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (name: string, listener: (event: object) => void) =>
      listeners.set(name, listener),
    skipWaiting: vi.fn(),
    registration: { unregister, navigationPreload: { enable: () => Promise.resolve() } },
    clients: {
      claim: () => Promise.resolve(),
      matchAll: () =>
        Promise.resolve([{ postMessage: (m: Record<string, unknown>) => told.push(m) }]),
    },
  };
  // eslint-disable-next-line typescript/no-implied-eval
  new Function('self', 'caches', 'fetch', CODE)(self, caches, fetchFile);

  /** Sends an event to the worker and waits for all it does. */
  const send = async (name: string, event: object) => {
    const waits: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    listeners.get(name)!({
      waitUntil: (promise: Promise<unknown>) => waits.push(promise),
      respondWith: (promise: Promise<Response>) => (answer = promise),
      ...event,
    });
    const response = await answer;
    // A silent network never answers; the worker has given its answer by then.
    if (!network.silent) await Promise.all(waits);
    return response;
  };
  return {
    network,
    told,
    unregister,
    stored: () => [...(stores.get(CACHE)?.held.keys() ?? [])].sort(),
    caches,
    stores,
    ask: (path: string, mode = 'cors', method = 'GET') =>
      send('fetch', {
        request: { url: ORIGIN + path, method, mode, headers: new Headers() },
      }),
    message: (data: object) => send('message', { data }),
    activate: () => send('activate', {}),
  };
}

const text = async (response: Response | undefined) => response?.text();

describe('Offline worker', () => {
  it('brings the start, home and what this visit loaded, not the other games', async () => {
    const one = build('1');
    const phone = device(one);
    await phone.message({ type: 'refresh', files: [one.at('castle'), '/images/castle.webp'] });
    expect(phone.stored()).toEqual(
      [
        '/',
        '/offline.json',
        '/assets/style.css',
        '/logo.svg',
        '/images/castle.webp',
        ...['index', 'home', 'castle', 'world', 'kit'].map(one.at),
      ].sort(),
    );
  });

  it('opens the stored page and its files without internet, under any address', async () => {
    const one = build('1');
    const phone = device(one);
    await phone.message({ type: 'refresh', files: [one.at('castle')] });
    phone.network.down = true;
    expect(await text(await phone.ask('/adventure/castle-3', 'navigate'))).toBe(one.page);
    expect(await text(await phone.ask(one.at('world')))).toContain('world');
    await expect(phone.ask(one.at('race'))).rejects.toThrow('Failed to fetch');
  });

  it('leaves the guides for parents to the network, and never puts the app in their place', async () => {
    const one = build('1');
    one.files.set('/de/zahlenmauern', 'a guide');
    const phone = device(one);
    await phone.message({ type: 'refresh' });
    const before = phone.stored();
    expect(await text(await phone.ask('/de/zahlenmauern', 'navigate'))).toBe('a guide');
    expect(await phone.ask('/guides/style.css')).toBeUndefined();
    expect(phone.stored()).toEqual(before);
    phone.network.down = true;
    await expect(phone.ask('/de/zahlenmauern', 'navigate')).rejects.toThrow('Failed to fetch');
    expect(await text(await phone.ask('/dragons', 'navigate'))).toBe(one.page);
  });

  it('opens the newest page whenever there is internet', async () => {
    const one = build('1');
    const phone = device(one);
    await phone.message({ type: 'refresh' });
    phone.network.site = build('2');
    expect(await text(await phone.ask('/', 'navigate'))).toBe(phone.network.site.page);
  });

  it('brings the used games again after a deploy and drops builds nobody has open', async () => {
    const [one, two, three] = [build('1'), build('2', 'p2'), build('3', 'p2')];
    const phone = device(one);
    await phone.message({ type: 'refresh', files: [one.at('castle'), '/images/castle.webp'] });
    phone.network.site = two;
    await phone.message({ type: 'refresh' });
    // The build before stays for a tab still open on it; the changed picture is new.
    expect(phone.stored()).toContain(one.at('castle'));
    expect(phone.stored()).toEqual(expect.arrayContaining(['castle', 'world', 'kit'].map(two.at)));
    expect(phone.stored()).not.toContain(two.at('race'));
    phone.network.site = three;
    await phone.message({ type: 'refresh' });
    expect(phone.stored()).toContain(three.at('castle'));
    expect(phone.stored().filter((path) => path.includes('-1.js'))).toEqual([]);
    phone.network.down = true;
    expect(await text(await phone.ask('/', 'navigate'))).toBe(three.page);
    expect(await text(await phone.ask('/images/castle.webp'))).toBe('p2');
  });

  it('keeps the language of this visit, also in the next build and shared with other code', async () => {
    const [one, two] = [build('1'), build('2')];
    const phone = device(one);
    await phone.message({ type: 'refresh', files: [one.at('en')] });
    expect(phone.stored()).toContain(one.at('en'));
    phone.network.site = two;
    await phone.message({ type: 'refresh' });
    expect(phone.stored()).toContain(two.at('en'));
  });

  it('keeps the old page with its files when the new build does not arrive whole', async () => {
    const [one, two] = [build('1'), build('2')];
    const phone = device(one);
    await phone.message({ type: 'refresh', files: [one.at('castle')] });
    two.files.delete(two.at('world'));
    phone.network.site = two;
    await phone.message({ type: 'refresh' });
    phone.network.down = true;
    expect(await text(await phone.ask('/', 'navigate'))).toBe(one.page);
    expect(await text(await phone.ask(one.at('castle')))).toContain('castle-1');
    // A missing file came back as the app's page; that never lands in the store.
    expect(phone.stored()).not.toContain(two.at('world'));
  });

  it('waits for the next start when the page and the list are from different deploys', async () => {
    const [one, two] = [build('1'), build('2')];
    const phone = device(one);
    await phone.message({ type: 'refresh' });
    phone.network.site = { files: two.files, page: one.page };
    await phone.message({ type: 'refresh' });
    expect(phone.stored()).not.toContain(two.at('index'));
  });

  it('never stores the app page in place of a file, and never touches the API', async () => {
    const phone = device(build('1'));
    await phone.ask('/assets/gone.js');
    expect(phone.stored()).toEqual([]);
    expect(await phone.ask('/api/saves')).toBeUndefined();
    expect(await phone.ask('/games', 'navigate', 'POST')).toBeUndefined();
    expect(phone.network.asked).toEqual(['/assets/gone.js']);
  });

  it('steps in when the network stays silent or the server is broken', async () => {
    vi.useFakeTimers();
    try {
      const one = build('1');
      const phone = device(one);
      await phone.message({ type: 'refresh' });
      phone.network.status = 503;
      expect(await text(await phone.ask('/', 'navigate'))).toBe(one.page);
      phone.network.status = 200;
      phone.network.silent = true;
      vi.setSystemTime(Date.now() + 60_000);
      let page: string | undefined;
      void phone.ask('/', 'navigate').then(async (response) => (page = await text(response)));
      await vi.advanceTimersByTimeAsync(3_900);
      expect(page).toBeUndefined();
      await vi.advanceTimersByTimeAsync(200);
      expect(page).toBe(one.page);
      // The next file does not wait that long again.
      let logo: string | undefined;
      void phone.ask('/logo.svg').then(async (response) => (logo = await text(response)));
      await vi.advanceTimersByTimeAsync(500);
      expect(logo).toBe('l1');
    } finally {
      vi.useRealTimers();
    }
  });

  it('takes every game along when asked, says how far it is, and keeps doing so', async () => {
    const [one, two] = [build('1'), build('2')];
    const phone = device(one);
    await phone.message({ type: 'refresh' });
    expect(phone.told.at(-1)).toEqual({ type: 'state', all: false, ready: false });
    await phone.message({ type: 'take-all', on: true });
    expect(phone.stored()).toEqual(expect.arrayContaining([one.at('race'), '/images/race.webp']));
    const steps = phone.told.filter(({ type }) => type === 'progress');
    expect(steps.at(-1)).toEqual({ type: 'progress', done: steps.length, total: steps.length });
    expect(phone.told.at(-1)).toEqual({ type: 'state', all: true, ready: true });
    phone.network.site = two;
    await phone.message({ type: 'refresh', saveData: true });
    expect(phone.stored()).toContain(two.at('race'));
    await phone.message({ type: 'take-all', on: false });
    expect(phone.told.at(-1)).toEqual({ type: 'state', all: false, ready: false });
  });

  it('remembers the wish for every game until there is internet', async () => {
    const one = build('1');
    const phone = device(one);
    phone.network.down = true;
    await phone.message({ type: 'take-all', on: true });
    expect(phone.told.at(-1)).toEqual({ type: 'state', all: true, ready: false });
    phone.network.down = false;
    await phone.message({ type: 'refresh' });
    expect(phone.told.at(-1)).toEqual({ type: 'state', all: true, ready: true });
  });

  it('downloads nothing extra on a device that saves data', async () => {
    const phone = device(build('1'));
    await phone.message({ type: 'refresh', saveData: true });
    expect(phone.stored()).toEqual([]);
  });

  it('deletes everything and removes itself when the server switches it off', async () => {
    const phone = device(build('1'));
    await phone.message({ type: 'refresh' });
    await phone.caches.open('someone-else');
    phone.network.site = { files: new Map([['/offline.json', '{"off":true}']]), page: '' };
    await phone.message({ type: 'refresh' });
    expect(phone.unregister).toHaveBeenCalled();
    expect(phone.stores.get(CACHE)?.held.size ?? 0).toBe(0);
    expect(phone.stores.has('someone-else')).toBe(true);
  });

  it('clears the stores of its own older versions only', async () => {
    const phone = device(build('1'));
    await phone.caches.open('scoluna-offline-0');
    await phone.caches.open('someone-else');
    await phone.activate();
    expect([...phone.stores.keys()]).toEqual(['someone-else']);
  });
});
