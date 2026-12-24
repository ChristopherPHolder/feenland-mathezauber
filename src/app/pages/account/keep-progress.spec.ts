import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { readAccount } from '../../core/accounts/account-storage';
import { ACCOUNTS_FETCH } from '../../core/accounts/accounts-client';
import { FakeAccountsServer } from '../../core/accounts/fake-accounts-server';
import {
  BUNDLE_PREFIX,
  freshProfile,
  type PlayerRegistry,
  readRegistry,
  TRIAL,
  writeRegistry,
} from '../../core/players/player-storage';
import { Players, RESTART_APP } from '../../core/players/players';
import { openRoute } from '../../testing/route-harness';
import { accountRoutes } from './account-routes';

const mia = freshProfile('guest-mia', 1, { name: 'Mia', colour: 'pink' });
const leo = freshProfile('guest-leo', 2, { name: 'Leo' });
const unnamed = freshProfile('guest-old', 3, { setUp: false });
const STARS = '{"bakery-2":3}';

let restarts: string[];

function setUp(registry: Partial<PlayerRegistry>) {
  localStorage.clear();
  sessionStorage.clear();
  writeRegistry(localStorage, {
    version: 2,
    active: null,
    players: [],
    trialAvatar: null,
    ...registry,
  });
  restarts = [];
  const server = new FakeAccountsServer();
  vi.stubGlobal('fetch', server.fetch);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([...accountRoutes, { path: '**', children: [] }]),
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
      { provide: ACCOUNTS_FETCH, useValue: server.fetch },
    ],
  });
  return server;
}

async function flush(harness: RouterTestingHarness) {
  for (let round = 0; round < 8; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
  }
}

const page = (harness: RouterTestingHarness) => harness.routeNativeElement as HTMLElement;
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const checkbox = (harness: RouterTestingHarness, name: string) =>
  [...page(harness).querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].find((box) =>
    text(box.closest('label')).includes(name),
  );
const radio = (harness: RouterTestingHarness, label: string) =>
  [...page(harness).querySelectorAll<HTMLInputElement>('input[type="radio"]')].find((choice) =>
    text(choice.closest('label')).includes(label),
  );

async function submit(harness: RouterTestingHarness) {
  page(harness)
    .querySelector('form')!
    .dispatchEvent(new Event('submit', { cancelable: true }));
  await flush(harness);
}

describe('keeping progress everywhere (grown-up pages)', () => {
  // The routes load the pages in `@defer`: compiling them on a busy machine can outlast one test.
  beforeAll(() => import('./account-page'), 60_000);

  afterEach(() => vi.unstubAllGlobals());

  it('moves the playing guest into the family and shows the login card details', async () => {
    const server = setUp({ active: mia.id, players: [mia] });
    localStorage.setItem('feenland.progress', STARS);
    const harness = await openRoute(`/account/keep?players=${mia.id}`);
    await flush(harness);

    expect(text(page(harness).querySelector('h1'))).toBe('Keep Mia’s progress everywhere');
    expect(checkbox(harness, 'Mia')?.checked).toBe(true);
    // The only family is picked already.
    expect(radio(harness, 'Holder family')?.checked).toBe(true);
    await submit(harness);

    expect(server.kids.get(mia.id)?.name).toBe('Mia');
    expect(server.savesOf(mia.id)).toEqual({ 'feenland.progress': STARS });
    expect(readRegistry(localStorage)?.players[0]?.account?.username).toBe('otter-101');
    expect(readAccount(localStorage, mia.id)?.token).toBeTruthy();
    const title = page(harness).querySelector('h1');
    expect(text(title)).toBe('Done! Their progress is kept everywhere');
    expect(document.activeElement).toBe(title);
    expect(text(page(harness))).toContain('otter-101');
    expect(page(harness).querySelectorAll('app-pattern-picture circle.is-on')).toHaveLength(4);
    const cards = [...page(harness).querySelectorAll<HTMLAnchorElement>('a')].find(
      (link) => text(link) === 'Print login cards',
    );
    expect(cards?.getAttribute('href')).toBe(`/account/groups/g1/cards?new=${mia.id}`);

    [...page(harness).querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => text(button) === 'Back to playing')!
      .click();
    expect(restarts).toEqual(['/']);
  });

  it('makes a new family on the way when the grown-up has none', async () => {
    const server = setUp({ active: mia.id, players: [mia] });
    server.groups.length = 0;
    const harness = await openRoute('/account/keep');
    await flush(harness);
    expect(radio(harness, 'A new family')?.checked).toBe(true);

    await submit(harness);
    const name = page(harness).querySelector<HTMLInputElement>('#keep-group-name')!;
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(name);
    expect(server.calls).not.toContain('POST /api/groups');

    name.value = 'The Holders';
    name.dispatchEvent(new Event('input'));
    await submit(harness);
    expect(server.groups.map((group) => group.name)).toEqual(['The Holders']);
    expect(server.groups[0]?.kidIds).toEqual([mia.id]);
  });

  it('lists only guests: never the trial, and a guest without a name waits', async () => {
    setUp({ active: TRIAL, players: [mia, unnamed], trialAvatar: null });
    const harness = await openRoute('/account/keep');
    await flush(harness);
    const boxes = page(harness).querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(boxes).toHaveLength(2);
    const waiting = [...boxes].find((box) => box.value === unnamed.id)!;
    expect(waiting.disabled).toBe(true);
    expect(text(page(harness).querySelector(`#needs-${unnamed.id}`))).toBe(
      'Play as this player once and give them a name first.',
    );
    expect([...boxes].some((box) => box.value === TRIAL)).toBe(false);
  });

  it('says what went wrong for one guest and tries again without a second kid', async () => {
    const server = setUp({ active: mia.id, players: [mia, leo] });
    localStorage.setItem(BUNDLE_PREFIX + leo.id, JSON.stringify({ 'feenland.progress': STARS }));
    server.dropOnce.add(`POST /api/kids/${leo.id}/token`);
    const harness = await openRoute('/account/keep');
    await flush(harness);
    expect(checkbox(harness, 'Mia')?.checked).toBe(true);
    expect(checkbox(harness, 'Leo')?.checked).toBe(true);
    await submit(harness);

    expect(text(page(harness).querySelector('[role="alert"]'))).toContain(
      'Nothing changed for Leo',
    );
    expect(readRegistry(localStorage)?.players.find((p) => p.id === leo.id)?.account).toBeNull();
    [...page(harness).querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => text(button) === 'Try again')!
      .click();
    await flush(harness);

    expect(server.kids.size).toBe(2);
    expect(server.groups[0]?.kidIds).toEqual([mia.id, leo.id]);
    expect(server.savesOf(leo.id)).toEqual({ 'feenland.progress': STARS });
    expect(page(harness).querySelector('[role="alert"]')).toBeNull();
  });

  it('offers the guests on this device right after a new family is made', async () => {
    setUp({ active: mia.id, players: [mia] });
    const harness = await openRoute('/account/new?kind=family');
    await flush(harness);
    const name = page(harness).querySelector<HTMLInputElement>('#group-name')!;
    name.value = 'Holders';
    name.dispatchEvent(new Event('input'));
    await submit(harness);
    expect(TestBed.inject(Router).url).toBe('/account/keep?group=g2');
    await flush(harness);
    expect(checkbox(harness, 'Mia')?.checked).toBe(true);
    expect(radio(harness, 'Holders')?.checked).toBe(true);
    const byHand = [...page(harness).querySelectorAll<HTMLAnchorElement>('a')].find(
      (link) => text(link) === 'Add other kids instead',
    );
    expect(byHand?.getAttribute('href')).toBe('/account/groups/g2/add');
  });

  it("adds players from this device from a group's page", async () => {
    setUp({ active: mia.id, players: [mia] });
    const harness = await openRoute('/account/groups/g1');
    await flush(harness);
    const link = [...page(harness).querySelectorAll<HTMLAnchorElement>('a')].find(
      (candidate) => text(candidate) === 'Add players from this device',
    );
    expect(link?.getAttribute('href')).toBe('/account/keep?group=g1');
  });
});
