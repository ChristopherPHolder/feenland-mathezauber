import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vite-plus/test';
import { Offline, OFFLINE_ALLOWED, START_DELAY_MS } from './offline';

function setUp({ onLine = true, hostname = 'scoluna.com', register = true } = {}) {
  const heard: ((event: { data: unknown }) => void)[] = [];
  const listeners = new Map<string, () => void>();
  const worker = { postMessage: vi.fn() };
  const serviceWorker = {
    addEventListener: (_: string, listen: (event: { data: unknown }) => void) =>
      void heard.push(listen),
    register: vi.fn(() => (register ? Promise.resolve() : Promise.reject(new Error('private')))),
    ready: Promise.resolve({ active: worker }),
  };
  const view = {
    navigator: { onLine, serviceWorker, storage: { persist: vi.fn(() => Promise.resolve(true)) } },
    location: { hostname, origin: `https://${hostname}`, assign: vi.fn() },
    performance: {
      getEntriesByType: () => [
        { name: `https://${hostname}/assets/clock-1.js` },
        { name: 'https://elsewhere.example/x.js' },
      ],
    },
    addEventListener: (type: string, listen: () => void) => void listeners.set(type, listen),
    setTimeout: (run: () => void, ms: number) => setTimeout(run, ms),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: OFFLINE_ALLOWED, useValue: true },
      { provide: DOCUMENT, useValue: { defaultView: view, querySelectorAll: () => [] } },
    ],
  });
  const offline = TestBed.inject(Offline);
  return {
    offline,
    view,
    worker,
    serviceWorker,
    fire: (type: string) => listeners.get(type)?.(),
    say: (data: unknown) => heard.forEach((listen) => listen({ data })),
  };
}

describe('Offline', () => {
  afterEach(() => vi.useRealTimers());

  it('brings the games to the device once the first page is done, with what it has loaded', async () => {
    vi.useFakeTimers();
    const { offline, worker, serviceWorker } = setUp();
    offline.start();
    await vi.advanceTimersByTimeAsync(START_DELAY_MS - 1);
    expect(serviceWorker.register).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(serviceWorker.register).toHaveBeenCalledTimes(1);
    expect(worker.postMessage).toHaveBeenCalledWith({
      type: 'refresh',
      files: ['/assets/clock-1.js'],
      saveData: false,
    });
  });

  it('follows the internet coming and going, and catches up when it is back', async () => {
    const { offline, worker, fire } = setUp();
    offline.start();
    fire('offline');
    expect(offline.online()).toBe(false);
    fire('online');
    expect(offline.online()).toBe(true);
    await vi.waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'refresh' })),
    );
  });

  it('packs every game and hears how far it is', async () => {
    const { offline, view, worker, say } = setUp();
    await offline.takeAll(true);
    expect(view.navigator.storage.persist).toHaveBeenCalled();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'take-all', on: true });
    expect(offline.packing()).toBe(true);
    say({ type: 'progress', done: 12, total: 90 });
    expect(offline.progress()).toEqual({ done: 12, total: 90 });
    say({ type: 'state', all: true, ready: true });
    expect(offline.ready()).toBe(true);
    expect(offline.packing()).toBe(false);
    expect(offline.progress()).toBeNull();
  });

  it('stays out of the way where nothing can be stored', async () => {
    const { offline, worker } = setUp({ register: false });
    await offline.takeAll(true);
    await offline.check();
    expect(worker.postMessage).not.toHaveBeenCalled();
  });

  it('stores nothing at an address that is going away', () => {
    expect(setUp({ hostname: 'fun-math.chris-holder.workers.dev' }).offline.supported).toBe(false);
  });

  it('leads from a missing game to the games', () => {
    const { offline, view } = setUp({ onLine: false });
    expect(offline.online()).toBe(false);
    offline.leaveMissing();
    expect(view.location.assign).toHaveBeenCalledWith('/games');
  });
});
