import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import type { Kid, Player } from '../../core/accounts/accounts-api';
import type { ClassroomDevice } from '../../core/accounts/account-storage';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { mockAccountsFetch, type SentRequest } from '../../core/accounts/testing-fetch';
import { type World, WORLD_CATALOG } from '../../core/catalog';
import { PlayLog } from '../../core/play-log';
import { freshProfile, writeRegistry } from '../../core/players/player-storage';
import { openRoute, navigate } from '../../testing/route-harness';
import { worlds } from '../../game-catalog';
import { accountRoutes } from './account-routes';
import { listProblem, parseNameList } from './add-kids';

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute('open');
};

const anna = { id: 'u1', name: 'Anna', email: 'anna@example.com' };
const session = { 'GET /api/auth/get-session': { body: { session: {}, user: anna } } };

function kid(id: string, name: string, username: string): Kid {
  return {
    id,
    name,
    username,
    age: null,
    gender: null,
    colour: null,
    readAloud: true,
    birthMonth: null,
    classYear: null,
    avatar: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    lastPlayedAt: null,
  };
}

const mia = kid('k1', 'Mia', 'otter-427');
const leo = kid('k2', 'Leo', 'fox-12');
const classroom = {
  id: 'g1',
  kind: 'classroom',
  name: 'Class 2b',
  role: 'owner',
  createdAt: '2026-12-01T09:00:00.000Z',
  kids: [mia, leo],
  owners: [{ name: 'Anna', role: 'owner' }],
  devices: [],
};

const catalog: readonly World[] = [
  {
    id: 'world',
    title: 'games',
    description: 'games',
    emblem: '',
    color: '',
    ground: '',
    chapters: [
      {
        id: 'bakery',
        title: 'games',
        description: 'games',
        emblem: '',
        levels: [{ id: 'bakery-2', title: 'home', description: 'home', skills: [], format: '' }],
      },
    ],
  },
];

type Answers = Parameters<typeof mockAccountsFetch>[0];

/** The player side, as far as the grown-up pages use it: signing a player in here, classroom devices. */
class FakePlayerAccounts {
  readonly signedIn: { token: string; player: Player; next: string }[] = [];
  readonly classroom = signal<ClassroomDevice | null>(null);

  signIn(token: string, player: Player, next = '/') {
    this.signedIn.push({ token, player, next });
    return Promise.resolve();
  }

  pairDevice(token: string) {
    this.classroom.set({ token, group: { id: 'g1', name: 'Class 2b' }, kids: [] });
    return Promise.resolve('ok' as const);
  }

  forgetDevice() {
    this.classroom.set(null);
  }

  readonly forgotten: string[] = [];
  forgetHere(id: string) {
    this.forgotten.push(id);
    return Promise.resolve();
  }
}

function setUp(answers: Answers, levels = catalog): SentRequest[] {
  localStorage.clear();
  const sent = mockAccountsFetch(answers);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([...accountRoutes, { path: '**', children: [] }]),
      { provide: WORLD_CATALOG, useValue: levels },
      { provide: PlayerAccounts, useClass: FakePlayerAccounts },
    ],
  });
  return sent;
}

function playerAccounts() {
  return TestBed.inject(PlayerAccounts) as unknown as FakePlayerAccounts;
}

/** Lets fetches, form submissions and navigations finish, then renders. */
async function flush(harness: RouterTestingHarness) {
  for (let round = 0; round < 6; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
  }
}

const page = (harness: RouterTestingHarness) => harness.routeNativeElement as HTMLElement;
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
/** The pattern lock as a screen reader hears it: the picture's description. */
const patternWords = (element: Element | null | undefined) =>
  element?.querySelector('app-pattern-picture svg[role="img"]')?.getAttribute('aria-label') ?? '';
const calls = (sent: SentRequest[]) => sent.map((request) => `${request.method} ${request.path}`);

function type(element: Element | null, value: string) {
  const input = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  input.value = value;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('change'));
  input.dispatchEvent(new Event('blur'));
}

function button(harness: RouterTestingHarness, label: string) {
  const found = [...page(harness).querySelectorAll<HTMLButtonElement>('button')].find((b) =>
    text(b).includes(label),
  );
  if (!found) throw new Error(`No button "${label}"`);
  return found;
}

async function submit(harness: RouterTestingHarness, form: HTMLFormElement | null) {
  form!.dispatchEvent(new Event('submit', { cancelable: true }));
  await flush(harness);
}

describe('grown-up pages', () => {
  // The routes load the pages in `@defer`: compiling them on a busy machine can outlast one test.
  beforeAll(() => import('./account-page'), 60_000);

  afterEach(() => vi.unstubAllGlobals());

  it('asks a signed-out grown-up to sign in, then shows the page they wanted', async () => {
    let signedIn = false;
    const sent = setUp({
      'GET /api/auth/get-session': () => ({ body: signedIn ? { user: anna } : null }),
      'POST /api/auth/sign-in/email': () => {
        signedIn = true;
        return { body: { user: anna } };
      },
      'GET /api/groups': { body: { groups: [] } },
      'GET /api/me/player': { status: 404, body: { error: 'not_found' } },
    });
    const harness = await openRoute('/account');
    await flush(harness);
    expect(text(page(harness).querySelector('h1'))).toBe('Sign in for grown-ups');
    expect(text(page(harness).querySelector('.lead'))).toBe('Sign in to continue.');
    const email = page(harness).querySelector('#auth-email');
    expect(email?.getAttribute('autocomplete')).toBe('username');
    expect(page(harness).querySelector('#auth-password')?.getAttribute('autocomplete')).toBe(
      'current-password',
    );
    type(email, 'anna@example.com');
    type(page(harness).querySelector('#auth-password'), 'a long password');
    await submit(harness, page(harness).querySelector('form'));
    expect(calls(sent)).toContain('POST /api/auth/sign-in/email');
    expect(text(page(harness).querySelector('h1'))).toBe('Hello Anna!');
    expect(text(page(harness))).toContain('Nothing here yet');
  });

  it('starts the adult player immediately after ordinary email login on a fresh device', async () => {
    const own = { ...kid('a1', 'Anna', ''), username: null, kind: 'adult', groups: [] };
    const sent = setUp({
      'GET /api/auth/get-session': { body: null },
      'POST /api/auth/sign-in/email': { body: { user: anna } },
      'POST /api/me/player/token': { body: { token: 'tok', player: own } },
    });
    writeRegistry(localStorage, { version: 2, active: null, players: [], trialAvatar: null });
    const harness = await openRoute('/account/sign-in');
    await flush(harness);
    type(page(harness).querySelector('#auth-email'), 'anna@example.com');
    type(page(harness).querySelector('#auth-password'), 'a long password');
    await submit(harness, page(harness).querySelector('form'));
    expect(playerAccounts().signedIn).toEqual([{ token: 'tok', player: own, next: '/' }]);
    expect(calls(sent).filter((call) => call === 'POST /api/me/player/token')).toHaveLength(1);
  });

  it('checks the sign-up form before sending it', async () => {
    const sent = setUp({
      'GET /api/auth/get-session': { body: null },
      'POST /api/auth/sign-up/email': {
        status: 422,
        body: { code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' },
      },
    });
    const harness = await openRoute('/account/sign-up');
    await flush(harness);
    expect(text(page(harness).querySelector('h1'))).toBe('Create a grown-up account');
    expect(page(harness).querySelector('#auth-password')?.getAttribute('autocomplete')).toBe(
      'new-password',
    );
    expect(text(page(harness).querySelector('#auth-password-help'))).toBe('At least 8 characters.');
    type(page(harness).querySelector('#auth-name'), 'Anna');
    type(page(harness).querySelector('#auth-email'), 'anna@example.com');
    type(page(harness).querySelector('#auth-password'), 'short');
    await submit(harness, page(harness).querySelector('form'));
    expect(calls(sent)).not.toContain('POST /api/auth/sign-up/email');
    const password = page(harness).querySelector('#auth-password');
    expect(password?.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(password);
    expect(text(page(harness).querySelector('#auth-password-help'))).toBe(
      'The password needs at least 8 characters.',
    );

    type(password, 'long enough now');
    await submit(harness, page(harness).querySelector('form'));
    expect(calls(sent)).toContain('POST /api/auth/sign-up/email');
    expect(text(page(harness).querySelector('[role="alert"]'))).toContain(
      'There is already an account with this email address.',
    );
  });

  it('gives no password-length hint when signing in', async () => {
    setUp({ 'GET /api/auth/get-session': { body: null } });
    const harness = await openRoute('/account/sign-in');
    await flush(harness);
    expect(page(harness).querySelector('#auth-password-help')).toBeNull();
    expect(page(harness).querySelector('#auth-password')?.hasAttribute('aria-describedby')).toBe(
      false,
    );
  });

  it("lists a grown-up's families and classrooms and plays along on this device", async () => {
    const own = { ...kid('a1', 'Anna', ''), username: null, kind: 'adult', groups: [] };
    const sent = setUp({
      ...session,
      'GET /api/groups': { body: { groups: [classroom] } },
      'GET /api/me/player': { body: own },
      'POST /api/me/player/token': { body: { token: 'tok', player: own } },
    });
    writeRegistry(localStorage, { version: 2, active: null, players: [], trialAvatar: null });
    const harness = await openRoute('/account');
    await flush(harness);
    const card = page(harness).querySelector<HTMLAnchorElement>('.groups a');
    expect(text(card)).toContain('Class 2b');
    expect(text(card)).toContain('2 kids');
    expect(card?.getAttribute('href')).toBe('/account/groups/g1');
    const choose = page(harness).querySelector('.top a');
    expect(text(choose)).toContain('Choose a player');
    expect(choose?.getAttribute('href')).toBe('/start');
    expect(calls(sent)).not.toContain('POST /api/me/player/token');
    button(harness, 'Play along on this device').click();
    await flush(harness);
    expect(playerAccounts().signedIn.map(({ token, next }) => ({ token, next }))).toEqual([
      { token: 'tok', next: '/' },
    ]);
    expect(calls(sent)).toContain('POST /api/me/player/token');
  });

  it("plays as a child of the grown-up's family straight from the account home", async () => {
    const own = { ...kid('a1', 'Anna', ''), username: null, kind: 'adult', groups: [] };
    const family = { ...classroom, id: 'f1', kind: 'family', name: 'The Holders', kids: [mia] };
    const miaPlayer = { ...mia, kind: 'child', groups: [] };
    const sent = setUp({
      ...session,
      'GET /api/groups': { body: { groups: [family, classroom] } },
      'GET /api/me/player': { body: own },
      'POST /api/kids/k1/token': { body: { token: 'mia-tok', player: miaPlayer } },
    });
    writeRegistry(localStorage, { version: 2, active: null, players: [], trialAvatar: null });
    const harness = await openRoute('/account');
    await flush(harness);
    const names = [...page(harness).querySelectorAll('.members .own-name')].map(text);
    // Family children and the grown-up; a classroom's pupils stay off the grown-up's device.
    expect(names).toEqual(['Mia', 'Anna']);
    button(harness, 'Play as Mia').click();
    await flush(harness);
    expect(calls(sent)).toContain('POST /api/kids/k1/token');
    expect(playerAccounts().signedIn).toEqual([{ token: 'mia-tok', player: miaPlayer, next: '/' }]);
  });

  it('still offers playing along when the own-player lookup fails', async () => {
    const own = { ...kid('a1', 'Anna', ''), username: null, kind: 'adult', groups: [] };
    const sent = setUp({
      ...session,
      'GET /api/groups': { body: { groups: [] } },
      'GET /api/me/player': { status: 500, body: { error: 'server_error' } },
      'POST /api/me/player/token': { body: { token: 'tok', player: own } },
    });
    writeRegistry(localStorage, { version: 2, active: null, players: [], trialAvatar: null });
    const harness = await openRoute('/account');
    await flush(harness);
    expect([...page(harness).querySelectorAll('.members .own-name')].map(text)).toEqual(['Anna']);
    button(harness, 'Play along on this device').click();
    await flush(harness);
    expect(calls(sent)).toContain('POST /api/me/player/token');
    expect(playerAccounts().signedIn.map(({ token }) => token)).toEqual(['tok']);
  });

  it('deletes the account only once the grown-up ticked that it cannot be undone', async () => {
    const sent = setUp({
      ...session,
      'GET /api/groups': { body: { groups: [] } },
      'DELETE /api/account': { status: 204 },
    });
    const harness = await openRoute('/account');
    await flush(harness);
    button(harness, 'Delete my account').click();
    await flush(harness);
    const dialog = page(harness).querySelector('dialog');
    expect(dialog?.hasAttribute('open')).toBe(true);
    button(harness, 'Delete for good').click();
    await flush(harness);
    expect(calls(sent)).not.toContain('DELETE /api/account');
    dialog?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
    button(harness, 'Delete for good').click();
    await flush(harness);
    expect(calls(sent)).toContain('DELETE /api/account');
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('does not offer the usage statistics to other grown-ups', async () => {
    const sent = setUp({ ...session, 'GET /api/groups': { body: { groups: [] } } });
    const harness = await openRoute('/account');
    await flush(harness);
    expect(calls(sent)).toContain('GET /api/admin/access');
    expect(page(harness).querySelector('a[href^="/admin"]')).toBeNull();
    expect(text(page(harness))).not.toContain('Open the statistics');
  });

  it('offers an admin the usage statistics and the people admin', async () => {
    setUp({
      ...session,
      'GET /api/groups': { body: { groups: [] } },
      'GET /api/admin/access': { body: { admin: true } },
    });
    const harness = await openRoute('/account');
    await flush(harness);
    const panel = page(harness).querySelector('section[aria-labelledby="admin-title"]');
    expect(text(panel?.querySelector('h2'))).toBe('Admin');
    expect(text(panel)).toContain('Only you, as the super admin, see this');
    expect(text(panel?.querySelector('a[href="/admin/usage"]'))).toBe('Open the statistics');
    expect(text(panel?.querySelector('a[href="/admin/people"]'))).toBe('Manage people');
    // Its own panel, away from the account's delete button.
    expect(panel?.querySelector('.danger-link')).toBeNull();
  });

  it('makes a classroom and adds a pasted class list, then shows their login cards', async () => {
    const added = [
      { ...kid('n1', 'Ana', 'otter-111'), pattern: [4, 0, 8, 5] },
      { ...kid('n2', 'Ben', 'fox-22'), pattern: [1, 2, 5, 8] },
      { ...kid('n3', 'Cleo', 'owl-333'), pattern: [6, 7, 8, 5] },
    ];
    const created = { ...classroom, id: 'g2', name: '2b', kids: [] };
    const sent = setUp({
      ...session,
      'POST /api/groups': { status: 201, body: created },
      'GET /api/groups/g2': () => ({ body: { ...created, kids: sentKids ? added : [] } }),
      'POST /api/groups/g2/kids': () => {
        sentKids = true;
        return { status: 201, body: { kids: added } };
      },
    });
    let sentKids = false;
    // Nobody plays on this device yet, so there are no guests to bring along.
    writeRegistry(localStorage, { version: 2, active: null, players: [], trialAvatar: null });
    const harness = await openRoute('/account/new?kind=classroom');
    await flush(harness);
    const classroomChoice = [
      ...page(harness).querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ].find((radio) => text(radio.parentElement).includes('teacher'));
    expect(classroomChoice?.checked).toBe(true);
    type(page(harness).querySelector('#group-name'), '2b');
    await submit(harness, page(harness).querySelector('form'));
    expect(sent.find((r) => r.path === '/api/groups' && r.method === 'POST')?.body).toEqual({
      kind: 'classroom',
      name: '2b',
    });
    expect(TestBed.inject(Router).url).toBe('/account/groups/g2/add');
    await flush(harness);

    type(page(harness).querySelector('#kid-list'), 'Ana\nBen, Cleo\n\n');
    type(page(harness).querySelector('#list-year'), '2');
    await submit(harness, page(harness).querySelector('form'));
    expect(sent.find((r) => r.path === '/api/groups/g2/kids')?.body).toEqual({
      kids: [
        { name: 'Ana', classYear: 2 },
        { name: 'Ben', classYear: 2 },
        { name: 'Cleo', classYear: 2 },
      ],
    });
    expect(TestBed.inject(Router).url).toBe('/account/groups/g2/cards?new=n1,n2,n3');
    await flush(harness);
    const cards = [...page(harness).querySelectorAll('.card')];
    expect(cards).toHaveLength(3);
    expect(text(cards[0])).toContain('otter-111');
    expect(patternWords(cards[0])).toBe(
      'Pattern: 1 centre, 2 top left, 3 bottom right, 4 middle right',
    );
    expect([...(cards[0]?.querySelectorAll('app-pattern-picture text') ?? [])].map(text)).toEqual([
      '2',
      '1',
      '4',
      '3',
    ]);
    const qr = cards[0]?.querySelector('svg[role="img"]');
    expect(qr?.getAttribute('aria-label')).toBe('QR code to log in as otter-111');
    expect(qr?.querySelector('path')?.getAttribute('d')).toMatch(/^M0 0h7v1h-7z/);
  });

  it('offers a new pattern on a card whose pattern is no longer known', async () => {
    const sent = setUp({
      ...session,
      'GET /api/groups/g1': { body: classroom },
      'POST /api/kids/k2/pattern': { body: { pattern: [2, 1, 0, 3] } },
    });
    const harness = await openRoute('/account/groups/g1/cards');
    await flush(harness);
    expect(page(harness).querySelectorAll('.card')).toHaveLength(2);
    expect(text(page(harness))).toContain('Ask a grown-up for your pattern.');
    button(harness, 'New pattern for Leo').click();
    await flush(harness);
    expect(calls(sent)).toContain('POST /api/kids/k2/pattern');
    expect(patternWords(page(harness).querySelectorAll('.card')[1])).toBe(
      'Pattern: 1 top right, 2 top middle, 3 top left, 4 middle left',
    );
  });

  it('sets this device up for a classroom and invites a co-owner', async () => {
    const sent = setUp({
      ...session,
      'GET /api/groups/g1': { body: classroom },
      'POST /api/groups/g1/device': {
        body: { id: 'd1', deviceToken: 'device-token', group: { id: 'g1', name: 'Class 2b' } },
      },
      'POST /api/groups/g1/invites': {
        body: { code: 'ABCDE12345', expiresAt: '2026-12-19T09:00:00.000Z' },
      },
    });
    const harness = await openRoute('/account/groups/g1');
    await flush(harness);
    expect(text(page(harness).querySelector('h1'))).toBe('Class 2b');
    const links = [...page(harness).querySelectorAll<HTMLAnchorElement>('.kids a')];
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual(['Change Mia', 'Change Leo']);
    type(page(harness).querySelector('#device-label'), 'iPad 3');
    await submit(harness, page(harness).querySelector('.device-form'));
    expect(sent.find((r) => r.path === '/api/groups/g1/device')?.body).toEqual({ label: 'iPad 3' });
    expect(playerAccounts().classroom()?.token).toBe('device-token');
    expect(text(page(harness))).toContain('This device is set up for Class 2b.');
    button(harness, 'Stop using this device for the class').click();
    await flush(harness);
    expect(playerAccounts().classroom()).toBeNull();
    expect(page(harness).querySelector('.device-form')).not.toBeNull();

    button(harness, 'Make an invite code').click();
    await flush(harness);
    expect(text(page(harness).querySelector('.invite'))).toContain('ABCDE12345');
    expect(text(page(harness).querySelector('.invite'))).toContain('/account/invite/ABCDE12345');
  });

  it('detaches a kid without deleting them and forgets them on this device', async () => {
    const sent = setUp({
      ...session,
      'GET /api/groups/g1': { body: classroom },
      'GET /api/kids/k1/tokens': { body: { tokens: [] } },
      'POST /api/kids/k1/detach': { status: 204 },
    });
    const harness = await openRoute('/account/groups/g1/kids/k1');
    await flush(harness);
    const panel = page(harness).querySelector('section[aria-labelledby="detach-title"]');
    expect(text(panel)).toContain('The profile and all progress stay');
    button(harness, 'Detach Mia').click();
    await flush(harness);
    const dialog = [...page(harness).querySelectorAll('dialog')].find((d) =>
      d.hasAttribute('open'),
    );
    expect(text(dialog)).toContain('Nothing is deleted');
    // No tick box: nothing is lost, so one confirmation is enough.
    expect(dialog?.querySelector('input[type="checkbox"]')).toBeNull();
    [...(dialog?.querySelectorAll('button') ?? [])].find((b) => text(b) === 'Detach Mia')?.click();
    await flush(harness);
    expect(calls(sent)).toContain('POST /api/kids/k1/detach');
    expect(calls(sent)).not.toContain('DELETE /api/kids/k1');
    expect(playerAccounts().forgotten).toEqual(['k1']);
    expect(TestBed.inject(Router).url).toBe('/account/groups/g1');
  });

  it("changes a kid's details and makes a new pattern lock", async () => {
    const sent = setUp({
      ...session,
      'GET /api/groups/g1': { body: classroom },
      'GET /api/kids/k1/tokens': {
        body: {
          tokens: [
            {
              id: 't1',
              kind: 'player',
              label: 'iPad 3',
              createdAt: '2026-12-01T09:00:00.000Z',
              lastUsedAt: null,
            },
          ],
        },
      },
      'PATCH /api/kids/k1': (request) => ({
        body: { ...mia, ...(request.body as object) },
      }),
      'POST /api/kids/k1/pattern': { body: { pattern: [6, 7, 8, 5] } },
      'DELETE /api/kids/k1/tokens/t1': { status: 204 },
      'POST /api/kids/k1/pairing': {
        body: { code: '123456', expiresAt: '2026-12-12T10:10:00.000Z' },
      },
      'POST /api/kids/k1/token': { body: { token: 'kid-token', player: mia } },
    });
    const harness = await openRoute('/account/groups/g1/kids/k1');
    await flush(harness);
    expect(text(page(harness).querySelector('h1'))).toBe('Mia');
    expect((page(harness).querySelector('#kid-name') as HTMLInputElement).value).toBe('Mia');
    type(page(harness).querySelector('#kid-name'), 'Mila');
    type(page(harness).querySelector('#kid-age'), '7');
    type(page(harness).querySelector('#kid-gender'), 'girl');
    await submit(harness, page(harness).querySelector('form'));
    expect(sent.find((r) => r.method === 'PATCH')?.body).toEqual({
      name: 'Mila',
      age: 7,
      gender: 'girl',
      classYear: null,
      birthMonth: null,
    });
    expect(text(page(harness).querySelector('h1'))).toBe('Mila');
    expect(text(page(harness))).toContain('Saved.');

    expect(text(page(harness))).toContain('we never show the pattern again');
    button(harness, 'Make a new pattern').click();
    await flush(harness);
    expect(patternWords(page(harness))).toBe(
      'Pattern: 1 bottom left, 2 bottom middle, 3 bottom right, 4 middle right',
    );

    button(harness, 'Make a code').click();
    await flush(harness);
    expect(text(page(harness).querySelector('.code'))).toContain('123456');

    expect(text(page(harness).querySelector('.devices'))).toContain('iPad 3');
    page(harness).querySelector<HTMLButtonElement>('.devices button')!.click();
    await flush(harness);
    expect(calls(sent)).toContain('DELETE /api/kids/k1/tokens/t1');

    button(harness, 'Let Mila play on this device').click();
    await flush(harness);
    expect(sent.find((r) => r.path === '/api/kids/k1/token')?.body).toEqual({
      label: 'This device',
    });
    expect(playerAccounts().signedIn.map(({ token, next }) => ({ token, next }))).toEqual([
      { token: 'kid-token', next: '/' },
    ]);
  });

  it('refuses a username that does not fit the pattern', async () => {
    const sent = setUp({
      ...session,
      'GET /api/groups/g1': { body: classroom },
      'GET /api/kids/k1/tokens': { body: { tokens: [] } },
    });
    const harness = await openRoute('/account/groups/g1/kids/k1');
    await flush(harness);
    type(page(harness).querySelector('#kid-username'), 'Mia!');
    await submit(harness, page(harness).querySelector('form'));
    expect(calls(sent)).not.toContain('PATCH /api/kids/k1');
    expect(text(page(harness).querySelector('[role="alert"]'))).toContain('like otter-427');
  });

  it('shows each kid’s progress in an accessible table', async () => {
    const play = {
      game: 'bakery',
      level: 'bakery-2',
      rounds: 2,
      seconds: 130,
      correct: 18,
      mistakes: 1,
      bestStars: 2,
      lastPlayedAt: '2026-12-10T09:00:00.000Z',
    };
    const overview = (days: number) => ({
      body: {
        from: '2026-12-05T00:00:00.000Z',
        to: '2026-12-12T00:00:00.000Z',
        days,
        kids: [
          {
            id: 'k1',
            name: 'Mia',
            avatar: null,
            seconds: 130,
            rounds: 2,
            stars: 2,
            levels: [play],
          },
          { id: 'k2', name: 'Leo', avatar: null, seconds: 0, rounds: 0, stars: 0, levels: [] },
        ],
      },
    });
    const sent = setUp({
      ...session,
      'GET /api/groups/g1': { body: classroom },
      'GET /api/groups/g1/overview?days=7': overview(7),
      'GET /api/groups/g1/overview?days=30': overview(30),
      'GET /api/groups/g1/overview?days=30&stars=1': overview(30),
    });
    const harness = await openRoute('/account/groups/g1/overview');
    await flush(harness);
    const table = page(harness).querySelector('table');
    expect(text(table?.querySelector('caption'))).toBe('Each kid in the last 7 days');
    expect(
      [...(table?.querySelectorAll('thead th') ?? [])].every(
        (th) => th.getAttribute('scope') === 'col',
      ),
    ).toBe(true);
    const rows = [...(table?.querySelectorAll('tbody tr') ?? [])];
    expect(rows.map((row) => text(row.querySelector('th[scope="row"]')))).toEqual(['Mia', 'Leo']);
    expect(text(rows[0])).toContain('3 min');
    expect(text(rows[1])).toContain('No rounds yet');
    const details = page(harness).querySelector('details.levels');
    expect(text(details?.querySelector('summary'))).toBe('Levels Mia played');
    expect(text(details?.querySelector('tbody th'))).toBe('Games: Home');
    expect(text(details)).toContain('2 of 3 stars');

    const thirty = [...page(harness).querySelectorAll<HTMLInputElement>('.periods input')][1];
    thirty!.click();
    await flush(harness);
    expect(calls(sent)).toContain('GET /api/groups/g1/overview?days=30');
    expect(text(page(harness).querySelector('caption'))).toBe('Each kid in the last 30 days');
  });

  it('says what each kid can do and finds tricky, with a level to practise', async () => {
    const play = (level: string, correct: number, mistakes: number) => ({
      game: 'x',
      level,
      rounds: 2,
      seconds: 130,
      correct,
      mistakes,
      bestStars: 2,
      lastPlayedAt: '2026-12-10T09:00:00.000Z',
    });
    const overview = (kids: readonly object[]) => ({
      body: { from: '2026-12-05T00:00:00.000Z', to: '2026-12-12T00:00:00.000Z', days: 7, kids },
    });
    const base = { avatar: null, seconds: 0, rounds: 0, stars: 0 };
    setUp(
      {
        ...session,
        'GET /api/groups/g1': { body: classroom },
        'GET /api/groups/g1/overview?days=7': overview([
          { ...base, id: 'k1', name: 'Mia', levels: [play('clock-2', 6, 14)] },
          { ...base, id: 'k2', name: 'Leo', levels: [] },
        ]),
        'GET /api/groups/g1/overview?days=30&stars=1': overview([
          {
            ...base,
            id: 'k1',
            name: 'Mia',
            levels: [play('clock-2', 6, 14), play('scales-7', 19, 1)],
            savedStars: { 'clock-2': 1 },
          },
          { ...base, id: 'k2', name: 'Leo', levels: [], savedStars: {} },
        ]),
      },
      worlds,
    );
    const harness = await openRoute('/account/groups/g1/overview');
    await flush(harness);
    const [miaReport, leoReport] = [...page(harness).querySelectorAll('.skill-report')];
    expect(text(miaReport?.querySelector('h3'))).toBe('What Mia can do');
    expect(text(miaReport?.querySelector('.week'))).toBe('This week: 2 rounds · 3 min · 1 skill');
    expect(text(miaReport?.querySelector('.is-can'))).toBe(
      'Can do Weighing and pouring19 of 20 right first time',
    );
    expect(text(miaReport?.querySelector('.is-tricky'))).toContain('Telling the time');
    expect(miaReport?.querySelector('.is-tricky a')?.getAttribute('href')).toBe(
      '/adventure/clock-2',
    );
    expect(text(miaReport?.querySelector('.skill-map summary'))).toBe(
      'Everything at a glance for Mia',
    );
    expect(text(leoReport)).toContain('Not enough played yet');
    expect(leoReport?.querySelector('.group')).toBeNull();
  });

  it('shows a guest’s report from this browser without signing in', async () => {
    const sent = setUp({ 'GET /api/auth/get-session': { body: null } }, worlds);
    const lou = freshProfile('p1', 0, { name: 'Lou' });
    writeRegistry(localStorage, {
      version: 2,
      active: lou.id,
      players: [lou],
      trialAvatar: null,
    });
    const log = TestBed.inject(PlayLog);
    const startedAt = Date.now() - 60_000;
    log.add({ level: 'clock-2', startedAt, seconds: 100, correct: 3, mistakes: 9, stars: 1 });
    log.add({ level: 'scales-7', startedAt, seconds: 50, correct: 4, mistakes: 0, stars: 3 });
    const harness = await openRoute('/account/progress');
    await flush(harness);
    expect(text(page(harness).querySelector('h1'))).toBe('What Lou can do');
    expect(text(page(harness).querySelector('.week'))).toContain('2 rounds · 3 min · 2 skills');
    expect(text(page(harness).querySelector('.is-tricky'))).toContain('3 of 12 right first time');
    const map = page(harness).querySelector('app-skill-map-view');
    expect(text(map)).toContain('Weighing and pouring: Only just started');
    expect(text(map)).toContain('Telling the time: Tricky right now');
    expect(text(map)).toContain('Money: Not tried yet');
    expect(text(map)).toContain('2 of 11 tried');
    expect(map?.querySelectorAll('.next[href^="/adventure/"]')).toHaveLength(6);
    expect(calls(sent).filter((call) => call !== 'GET /api/auth/get-session')).toEqual([]);
  });

  it('has an honest page when nobody plays on this device', async () => {
    setUp({ 'GET /api/auth/get-session': { body: null } });
    writeRegistry(localStorage, { version: 2, active: null, players: [], trialAvatar: null });
    const harness = await openRoute('/account/progress');
    await flush(harness);
    expect(text(page(harness))).toContain('Nobody is playing on this device yet');
    expect(page(harness).querySelector('app-skill-report-view')).toBeNull();
  });

  it('signs out and leaves the grown-up pages', async () => {
    let signedIn = true;
    setUp({
      'GET /api/auth/get-session': () => ({ body: signedIn ? { user: anna } : null }),
      'POST /api/auth/sign-out': () => {
        signedIn = false;
        return { body: { success: true } };
      },
      'GET /api/groups': { body: { groups: [] } },
    });
    const harness = await openRoute('/account');
    await flush(harness);
    button(harness, 'Sign out').click();
    await flush(harness);
    expect(TestBed.inject(Router).url).toBe('/account/sign-in');
    await navigate(harness, '/account/groups/g1');
    await flush(harness);
    expect(text(page(harness).querySelector('h1'))).toBe('Sign in for grown-ups');
  });
});

describe('a pasted class list', () => {
  it('splits on lines and commas and drops blanks', () => {
    expect(parseNameList(' Mia \n\nLeo,  Ana  Lou ;Ben')).toEqual(['Mia', 'Leo', 'Ana Lou', 'Ben']);
  });

  it('allows 1–40 names of up to 30 characters', () => {
    expect(listProblem([])).toEqual({ key: 'listEmpty' });
    expect(listProblem(Array.from({ length: 41 }, (_, n) => `Kid ${n}`))).toEqual({
      key: 'listTooMany',
      count: 41,
    });
    expect(listProblem(['Mia', 'A'.repeat(31)])).toEqual({
      key: 'listTooLong',
      names: 'A'.repeat(31),
    });
    expect(listProblem(['Mia', 'Leo'])).toBeNull();
  });
});
