import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type {
  AdminDirectory,
  AdminGroup,
  AdminGrownUp,
  AdminKid,
} from '../../core/accounts/admin-people';
import { mockAccountsFetch, type SentRequest } from '../../core/accounts/testing-fetch';
import { openRoute, settle } from '../../testing/route-harness';
import { peopleRoutes } from './people-route';

type Answers = Parameters<typeof mockAccountsFetch>[0];

const API = '/api/admin/people';
const at = '2026-12-01T09:00:00.000Z';
const owner = { id: 'owner', name: 'Owner', email: 'owner@example.test' };
const admin: Answers = {
  'GET /api/auth/get-session': { body: { session: {}, user: owner } },
  'GET /api/admin/access': { body: { admin: true } },
};
const ottos = { id: 'g1', kind: 'family', name: 'The Ottos' } as const;
const class2b = { id: 'g2', kind: 'classroom', name: 'Class 2b' } as const;
const mia = { id: 'k1', name: 'Mia', username: 'otter-427', createdAt: at, lastPlayedAt: at };

const directory: AdminDirectory = {
  groups: {
    total: 2,
    items: [
      { ...class2b, createdAt: at, grownUps: ['Ben'], kids: 0 },
      { ...ottos, createdAt: at, grownUps: ['Anna', 'Ben'], kids: 1 },
    ],
  },
  grownUps: {
    total: 1,
    items: [{ id: 'u1', name: 'Anna', email: 'anna@example.test', createdAt: at, groups: [ottos] }],
  },
  kids: { total: 1, items: [{ ...mia, groups: [ottos] }] },
  loose: { total: 0, items: [] },
};
const family: AdminGroup = {
  ...ottos,
  createdAt: at,
  grownUps: [
    { id: 'u1', name: 'Anna', email: 'anna@example.test', role: 'owner' },
    { id: 'u2', name: 'Ben', email: 'ben@example.test', role: 'co-owner' },
  ],
  kids: [{ ...mia, onlyHere: true }],
};
const kid: AdminKid = { ...mia, groups: [ottos], rounds: 3, devices: 1 };
const anna: AdminGrownUp = {
  id: 'u1',
  name: 'Anna',
  email: 'anna@example.test',
  createdAt: at,
  admin: false,
  groups: [{ ...ottos, role: 'owner', alone: true }],
};

function setUp(answers: Answers): SentRequest[] {
  const sent = mockAccountsFetch(answers);
  TestBed.configureTestingModule({
    providers: [provideRouter([...peopleRoutes, { path: '**', children: [] }])],
  });
  return sent;
}

async function flush(harness: RouterTestingHarness) {
  for (let round = 0; round < 6; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
  }
  await settle(harness);
}

async function open(url: string) {
  const harness = await openRoute(url);
  await flush(harness);
  return harness;
}

const page = (harness: RouterTestingHarness) => harness.routeNativeElement as HTMLElement;
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const button = (harness: RouterTestingHarness, label: string) =>
  [...page(harness).querySelectorAll('button')].find(
    (b) => (b.getAttribute('aria-label') ?? text(b)) === label,
  );
const changes = (sent: SentRequest[]) =>
  sent.filter((r) => r.method !== 'GET').map((r) => `${r.method} ${r.path}`);
const dialogText = (harness: RouterTestingHarness) => text(page(harness).querySelector('dialog'));

async function press(harness: RouterTestingHarness, label: string) {
  const found = button(harness, label);
  if (!found) throw new Error(`no button "${label}"`);
  found.click();
  await flush(harness);
}

describe('people admin', () => {
  beforeEach(() => {
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });
  afterEach(() => vi.unstubAllGlobals());

  it('asks for nobody’s data until an admin is signed in', async () => {
    const sent = setUp({ 'GET /api/auth/get-session': { body: null } });
    const harness = await open('/admin/people');
    expect(text(page(harness).querySelector('h2'))).toBe('Sign in first');
    expect(sent.some((r) => r.path.startsWith(API))).toBe(false);
  });

  it('shows another account that there is nothing here', async () => {
    const sent = setUp({ ...admin, 'GET /api/admin/access': { body: { admin: false } } });
    const harness = await open('/admin/people/kids/k1');
    expect(text(page(harness).querySelector('h2'))).toBe("This page isn't available");
    expect(sent.some((r) => r.path.startsWith(API))).toBe(false);
  });

  it('lists groups, grown-ups and children, and searches', async () => {
    const none = { total: 0, items: [] };
    const sent = setUp({
      ...admin,
      [`GET ${API}?q=&limit=50`]: { body: directory },
      [`GET ${API}?q=zoe&limit=50`]: {
        body: { groups: none, grownUps: none, kids: none, loose: none },
      },
    });
    const harness = await open('/admin/people');
    const rows = () => [...page(harness).querySelectorAll('.rows li')].map(text);
    expect(rows()).toHaveLength(2);
    expect(rows()[1]).toContain('The Ottos');
    expect(rows()[1]).toContain('Run by Anna and Ben');

    page(harness).querySelector<HTMLInputElement>('input[value="kids"]')!.click();
    await flush(harness);
    expect(rows()[0]).toContain('otter-427');
    expect(page(harness).querySelector('.rows a')?.getAttribute('href')).toBe(
      '/admin/people/kids/k1',
    );

    const box = page(harness).querySelector<HTMLInputElement>('input[type="search"]')!;
    box.value = ' zoe ';
    box.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 300));
    await flush(harness);
    expect(rows()).toEqual(['Nothing found for “zoe”.']);
    expect(sent.at(-1)?.path).toBe(`${API}?q=zoe&limit=50`);
    // The search stays out of the address, and so out of the browser's history.
    expect(TestBed.inject(Router).url).toBe('/admin/people');
  });

  it('takes a child out of a family only after asking, and says so', async () => {
    let out = false;
    const sent = setUp({
      ...admin,
      [`GET ${API}/groups/g1`]: () => ({ body: out ? { ...family, kids: [] } : family }),
      [`DELETE ${API}/groups/g1/kids/k1`]: () => {
        out = true;
        return { status: 204 };
      },
    });
    const harness = await open('/admin/people/groups/g1');
    await press(harness, 'Take out Mia from The Ottos');
    expect(changes(sent)).toEqual([]);
    expect(dialogText(harness)).toContain('is in no other group');

    await press(harness, 'Take out');
    expect(changes(sent)).toEqual([`DELETE ${API}/groups/g1/kids/k1`]);
    const outcome = page(harness).querySelector('.outcome');
    expect(text(outcome)).toBe('Mia is no longer in The Ottos.');
    expect(document.activeElement).toBe(outcome);
    expect(button(harness, 'Take out Mia from The Ottos')).toBeUndefined();
  });

  it('deletes a family only once the box is ticked, naming the children who go too', async () => {
    const sent = setUp({
      ...admin,
      [`GET ${API}?q=&limit=50`]: { body: directory },
      [`GET ${API}/groups/g1`]: { body: family },
      [`DELETE ${API}/groups/g1`]: { status: 204 },
    });
    const harness = await open('/admin/people/groups/g1');
    await press(harness, 'Delete The Ottos');
    expect(dialogText(harness)).toContain('This also deletes Mia');
    await press(harness, 'Delete for good');
    expect(changes(sent)).toEqual([]);

    page(harness).querySelector<HTMLInputElement>('dialog input[type="checkbox"]')!.click();
    await flush(harness);
    await press(harness, 'Delete for good');
    expect(changes(sent)).toEqual([`DELETE ${API}/groups/g1`]);
    expect(TestBed.inject(Router).url).toBe('/admin/people');
    expect(text(page(harness).querySelector('.told'))).toBe('The Ottos was deleted.');
  });

  it('puts a child in another group, never offering one they are in', async () => {
    const sent = setUp({
      ...admin,
      [`GET ${API}/kids/k1`]: { body: kid },
      [`GET ${API}?q=ben&limit=9`]: { body: directory },
      [`PUT ${API}/groups/g2/kids/k1`]: { status: 204 },
    });
    const harness = await open('/admin/people/kids/k1');
    page(harness).querySelector<HTMLInputElement>('#group-search')!.value = 'ben';
    await press(harness, 'Search');
    expect(button(harness, 'Put in The Ottos: Mia')).toBeUndefined();
    await press(harness, 'Put in Class 2b: Mia');
    await press(harness, 'Put in');
    expect(changes(sent)).toEqual([`PUT ${API}/groups/g2/kids/k1`]);
    expect(text(page(harness).querySelector('.outcome'))).toBe('Mia is now in Class 2b.');
  });

  it('keeps the only grown-up in, and reports a change the server refused', async () => {
    setUp({
      ...admin,
      [`GET ${API}/grown-ups/u1`]: { body: anna },
      [`GET ${API}/groups/g1`]: { body: family },
      [`DELETE ${API}/groups/g1/grown-ups/u2`]: { status: 409, body: { error: 'last_grown_up' } },
    });
    const harness = await open('/admin/people/grown-ups/u1');
    expect(button(harness, 'Take out Anna from The Ottos')).toBeUndefined();
    expect(button(harness, "Delete Anna's account")).toBeDefined();

    await harness.navigateByUrl('/admin/people/groups/g1');
    await flush(harness);
    await press(harness, 'Take out Ben from The Ottos');
    await press(harness, 'Take out');
    expect(text(page(harness).querySelector('.outcome.is-failed'))).toContain(
      'They are the only grown-up there.',
    );
  });

  it("offers no way to delete an admin's account", async () => {
    setUp({ ...admin, [`GET ${API}/grown-ups/u1`]: { body: { ...anna, admin: true } } });
    const harness = await open('/admin/people/grown-ups/u1');
    expect(button(harness, "Delete Anna's account")).toBeUndefined();
    expect(text(page(harness))).toContain("This is an admin's account.");
  });
});
