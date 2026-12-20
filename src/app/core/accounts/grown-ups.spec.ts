import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { AccountsError } from './accounts-http';
import { GrownUpApi } from './grown-up-api';
import { GrownUps } from './grown-ups';
import { mockAccountsFetch } from './testing-fetch';

const anna = { id: 'u1', name: 'Anna', email: 'anna@example.com' };

describe('GrownUps', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => vi.unstubAllGlobals());

  it('asks Better Auth who is signed in, once, with cookies', async () => {
    const sent = mockAccountsFetch({
      'GET /api/auth/get-session': { body: { session: { id: 's' }, user: anna } },
    });
    const grownUps = TestBed.inject(GrownUps);
    expect(grownUps.status()).toBe('unknown');
    await Promise.all([grownUps.ready(), grownUps.ready()]);
    expect(grownUps.user()).toEqual(anna);
    expect(grownUps.signedIn()).toBe(true);
    await grownUps.ready();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.credentials).toBe('same-origin');
  });

  it('is signed out without a session, offline, or with accounts unavailable', async () => {
    mockAccountsFetch({ 'GET /api/auth/get-session': { body: null } });
    const grownUps = TestBed.inject(GrownUps);
    expect(await grownUps.refresh()).toBeNull();
    expect(grownUps.status()).toBe('signed-out');

    mockAccountsFetch({
      'GET /api/auth/get-session': { status: 503, body: { error: 'accounts_unavailable' } },
    });
    expect(await grownUps.refresh()).toBeNull();

    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
    expect(await grownUps.refresh()).toBeNull();
    expect(grownUps.status()).toBe('signed-out');
  });

  it('signs up with a trimmed name and email and is then signed in', async () => {
    const sent = mockAccountsFetch({
      'POST /api/auth/sign-up/email': { body: { token: 't', user: anna } },
    });
    const grownUps = TestBed.inject(GrownUps);
    await grownUps.signUp({ name: ' Anna ', email: ' anna@example.com ', password: 'long enough' });
    expect(sent[0]?.body).toEqual({
      name: 'Anna',
      email: 'anna@example.com',
      password: 'long enough',
    });
    expect(grownUps.user()?.email).toBe('anna@example.com');
  });

  it("passes Better Auth's error code on", async () => {
    mockAccountsFetch({
      'POST /api/auth/sign-in/email': {
        status: 401,
        body: { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' },
      },
    });
    const grownUps = TestBed.inject(GrownUps);
    const failure = await grownUps
      .signIn({ email: 'anna@example.com', password: 'wrong one' })
      .catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(AccountsError);
    expect((failure as AccountsError).code).toBe('INVALID_EMAIL_OR_PASSWORD');
    expect((failure as AccountsError).status).toBe(401);
  });

  it('signs out and deletes the account', async () => {
    const sent = mockAccountsFetch({
      'POST /api/auth/sign-in/email': { body: { user: anna } },
      'POST /api/auth/sign-out': { body: { success: true } },
      'DELETE /api/account': { status: 204 },
    });
    const grownUps = TestBed.inject(GrownUps);
    await grownUps.signIn({ email: anna.email, password: '12345678' });
    await grownUps.signOut();
    expect(grownUps.status()).toBe('signed-out');
    await grownUps.signIn({ email: anna.email, password: '12345678' });
    await grownUps.deleteAccount();
    expect(grownUps.user()).toBeNull();
    expect(sent.map((r) => `${r.method} ${r.path}`)).toContain('DELETE /api/account');
    // Requests that change something always send JSON, as the Worker requires.
    expect(sent.find((r) => r.path === '/api/auth/sign-out')?.body).toEqual({});
  });
});

describe('GrownUpApi', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => vi.unstubAllGlobals());

  it('calls the grown-up routes with encoded ids and JSON bodies', async () => {
    const kid = { id: 'k1', name: 'Mia', username: 'otter-427', pattern: [4, 0, 8, 5] };
    const sent = mockAccountsFetch({
      'GET /api/groups': { body: { groups: [] } },
      'POST /api/groups': { status: 201, body: { id: 'g1', kind: 'classroom', name: '2b' } },
      'POST /api/groups/g1/kids': { status: 201, body: { kids: [kid] } },
      'GET /api/groups/g1/overview?days=30': { body: { days: 30, kids: [] } },
      'POST /api/kids/k1/pattern': { body: { pattern: [1, 2, 5, 8] } },
      'DELETE /api/kids/k1/tokens/t%2F1': { status: 204 },
      'POST /api/invites/AB%20CD': { body: { id: 'g1' } },
    });
    const api = TestBed.inject(GrownUpApi);
    expect(await api.groups()).toEqual([]);
    await api.createGroup('classroom', '2b');
    expect(await api.addKids('g1', [{ name: 'Mia' }])).toEqual([kid]);
    expect((await api.overview('g1', 30)).days).toBe(30);
    expect(await api.resetPattern('k1')).toEqual([1, 2, 5, 8]);
    expect(await api.revokeKidToken('k1', 't/1')).toBeUndefined();
    await api.acceptInvite('AB CD');
    expect(sent.map((r) => r.body)).toEqual([
      undefined,
      { kind: 'classroom', name: '2b' },
      { kids: [{ name: 'Mia' }] },
      undefined,
      {},
      undefined,
      {},
    ]);
  });

  it('turns a missing group into a not_found error', async () => {
    mockAccountsFetch({});
    const failure = await TestBed.inject(GrownUpApi)
      .group('nope')
      .catch((error: unknown) => error);
    expect(failure).toMatchObject({ status: 404, code: 'not_found' });
  });
});
