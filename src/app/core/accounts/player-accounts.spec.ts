import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import {
  accountKey,
  BUNDLE_PREFIX,
  bootPlayers,
  freshProfile,
  type PlayerRegistry,
  readRegistry,
  writeRegistry,
} from '../players/player-storage';
import { PlayLog } from '../play-log';
import { Players, RESTART_APP } from '../players/players';
import {
  bootAccounts,
  newAccountRecord,
  readAccount,
  readClassroom,
  writeAccount,
} from './account-storage';
import { ACCOUNTS_FETCH } from './accounts-client';
import {
  type FakeCall,
  FakeAccountsFetch,
  type FakeReply,
  serverPlayer,
} from './fake-accounts-fetch';
import { PlayHistory } from './play-history';
import { PlayerAccounts } from './player-accounts';
import { SavesSync } from './saves-sync';

let restarts: string[];

const link = (id: string) => ({
  playerId: id,
  username: 'otter-427',
  kind: 'child' as const,
  tokenKey: accountKey(id),
});
const mia = freshProfile('mia', 1, { name: 'Mia' });
const kid = freshProfile('kid-1', 1, { name: 'Mia', account: link('kid-1') });

function setUp(registry: Partial<PlayerRegistry> | null, reply?: (call: FakeCall) => FakeReply) {
  localStorage.clear();
  sessionStorage.clear();
  if (registry)
    writeRegistry(localStorage, {
      version: 2,
      active: null,
      players: [],
      trialAvatar: null,
      ...registry,
    });
  restarts = [];
  const api = new FakeAccountsFetch(reply);
  TestBed.configureTestingModule({
    providers: [
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
      { provide: ACCOUNTS_FETCH, useValue: api.fetch },
    ],
  });
  return {
    api,
    accounts: TestBed.inject(PlayerAccounts),
    sync: TestBed.inject(SavesSync),
    players: TestBed.inject(Players),
  };
}

/** What the next start does: swap saves, then merge the inbox. */
function restart() {
  bootPlayers(localStorage, sessionStorage, () => 'new-id', Date.now());
  bootAccounts(localStorage, Date.now());
}

const loginReply =
  (saves: unknown = { docs: [], rev: 0 }) =>
  (call: FakeCall): FakeReply => {
    if (call.path === '/api/players/login')
      return { status: 200, body: { token: 'tok-1', player: serverPlayer() } };
    if (call.path.startsWith('/api/players/me/saves') && call.method === 'GET')
      return { status: 200, body: saves };
    return { status: 204 };
  };

describe('a child logs in', () => {
  it('becomes a player on this device under their account id, with their saves', async () => {
    const { accounts, api } = setUp(
      { active: 'mia', players: [mia] },
      loginReply({
        docs: [
          {
            key: 'feenland.progress',
            value: '{"stars":9}',
            rev: 4,
            updatedAt: '2026-12-10T10:00:00.000Z',
          },
        ],
        rev: 4,
      }),
    );
    localStorage.setItem('feenland.progress', '{"guest":true}');

    expect(await accounts.logIn('otter-427', [4, 0, 8, 5], '/games')).toEqual({ kind: 'ok' });

    expect(api.calls[0]?.body).toEqual(
      expect.objectContaining({ username: 'otter-427', pattern: [4, 0, 8, 5] }),
    );
    const registry = readRegistry(localStorage);
    expect(registry?.players.map((player) => player.id)).toEqual(['mia', 'kid-1']);
    expect(registry?.players[1]).toEqual(
      expect.objectContaining({ name: 'Mia', colour: 'pink', account: link('kid-1') }),
    );
    expect(registry?.pending?.to).toBe('kid-1');
    expect(restarts).toEqual(['/games']);
    expect(api.paths()).toContain('GET /api/players/me/saves');

    restart();
    expect(localStorage.getItem('feenland.progress')).toBe('{"stars":9}');
    expect(localStorage.getItem(BUNDLE_PREFIX + 'mia')).toContain('guest');
    expect(readAccount(localStorage, 'kid-1')?.rev).toBe(4);
  });

  it("keeps the token out of every player's saves", async () => {
    const { accounts } = setUp(null, loginReply());
    await accounts.logIn('otter-427', [1, 2, 5, 8]);
    restart();
    expect(localStorage.getItem(accountKey('kid-1'))).toContain('tok-1');
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)!;
      if (key !== accountKey('kid-1')) expect(localStorage.getItem(key)).not.toContain('tok-1');
    }
  });

  it('says so gently when the pattern is wrong, locked or the server is away', async () => {
    const { accounts, api } = setUp(null, () => ({
      status: 401,
      body: { error: 'wrong_login' },
    }));
    expect(await accounts.logIn('otter-427', [1, 2, 5, 8])).toEqual({ kind: 'wrong' });
    api.reply = () => ({ status: 429, body: { error: 'locked', retryAfter: 840 } });
    expect(await accounts.logIn('otter-427', [1, 2, 5, 8])).toEqual({
      kind: 'locked',
      seconds: 840,
    });
    api.offline = true;
    expect(await accounts.logIn('otter-427', [1, 2, 5, 8])).toEqual({ kind: 'offline' });
    expect(readRegistry(localStorage)?.players ?? []).toEqual([]);
    expect(restarts).toEqual([]);
  });

  it('logs in again on the same device without a second copy, revoking the old token', async () => {
    const { accounts, api } = setUp({ active: 'kid-1', players: [kid] }, loginReply());
    writeAccount(localStorage, { ...newAccountRecord('kid-1', 'old'), rev: 3 });
    await accounts.logIn('otter-427', [1, 2, 5, 8]);
    expect(readRegistry(localStorage)?.players).toHaveLength(1);
    expect(readAccount(localStorage, 'kid-1')).toEqual(
      expect.objectContaining({ token: 'tok-1', rev: 3 }),
    );
    expect(api.calls.find((call) => call.path === '/api/players/logout')?.token).toBe('old');
    expect(restarts).toEqual(['/']);
  });

  it('upgrades a guest that keeps its id: its saves stay and upload', async () => {
    const guest = freshProfile('kid-1', 1, { name: 'Mia' });
    const { accounts, sync, api } = setUp({ active: 'kid-1', players: [guest] }, (call) =>
      call.method === 'PUT' ? { status: 200, body: { rev: 1, docs: [] } } : loginReply()(call),
    );
    localStorage.setItem('feenland.progress', 'mine');
    await accounts.signIn('tok-1', serverPlayer(), '/');
    expect(restarts).toEqual(['/']);
    restart();
    expect(localStorage.getItem('feenland.progress')).toBe('mine');
    expect(await sync.flush()).toBe('done');
    expect(api.calls.at(-1)?.body).toEqual({ docs: [{ key: 'feenland.progress', value: 'mine' }] });
  });
});

describe('logging out', () => {
  it('sends what is left, revokes the token and removes the copy on this device', async () => {
    const { accounts, api } = setUp({ active: 'kid-1', players: [kid, mia] }, (call) =>
      call.method === 'PUT' ? { status: 200, body: { rev: 2, docs: [] } } : { status: 204 },
    );
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    localStorage.setItem('feenland.progress', 'won');

    expect(await accounts.logOut()).toBe('ok');
    expect(api.paths()).toEqual(['PUT /api/players/me/saves', 'POST /api/players/logout']);
    expect(api.calls[0]?.body).toEqual({ docs: [{ key: 'feenland.progress', value: 'won' }] });
    expect(restarts).toEqual(['/start']);
    restart();
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual(['mia']);
    expect(localStorage.getItem(accountKey('kid-1'))).toBeNull();
    expect(localStorage.getItem('feenland.progress')).toBeNull();
  });

  it('waits for a connection rather than lose unsent stars', async () => {
    const { accounts, api } = setUp({ active: 'kid-1', players: [kid] });
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    localStorage.setItem('feenland.progress', 'won');
    api.offline = true;
    expect(await accounts.logOut()).toBe('offline');
    expect(restarts).toEqual([]);
    expect(readAccount(localStorage, 'kid-1')?.token).toBe('tok-1');
  });
});

describe('forgetting a detached kid on this device', () => {
  it('signs their token out and removes their copy, keeping the player who plays now', async () => {
    const { accounts, api } = setUp({ active: 'mia', players: [kid, mia] }, () => ({
      status: 204,
    }));
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    await accounts.forgetHere('kid-1');
    expect(api.paths()).toEqual(['POST /api/players/logout']);
    expect(restarts).toEqual([]);
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual(['mia']);
    expect(localStorage.getItem(accountKey('kid-1'))).toBeNull();
  });

  it('still forgets them offline, and leaves players it does not know alone', async () => {
    const { accounts, api } = setUp({ active: null, players: [kid, mia] });
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    api.offline = true;
    await accounts.forgetHere('someone-else');
    expect(api.paths()).toEqual([]);
    await accounts.forgetHere('kid-1');
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual(['mia']);
  });
});

describe('saves sync', () => {
  it('pushes the playing player’s changed saves, never device keys, once', async () => {
    const { sync, api } = setUp({ active: 'kid-1', players: [kid] }, () => ({
      status: 200,
      body: { rev: 1, docs: [] },
    }));
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    localStorage.setItem('feenland.progress', 'p');
    localStorage.setItem('feenland.locale', 'de');
    localStorage.setItem('feenland.calm-motion', 'true');

    expect(await sync.flush()).toBe('done');
    expect(api.calls).toHaveLength(1);
    expect(api.calls[0]).toEqual(
      expect.objectContaining({
        method: 'PUT',
        token: 'tok-1',
        body: { docs: [{ key: 'feenland.progress', value: 'p' }] },
      }),
    );
    expect(await sync.flush()).toBe('done');
    expect(api.calls).toHaveLength(1);

    localStorage.removeItem('feenland.progress');
    await sync.flush();
    expect(api.calls[1]?.body).toEqual({ docs: [{ key: 'feenland.progress', value: null }] });
  });

  it('keeps changes through an outage and sends them later', async () => {
    const { sync, api } = setUp({ active: 'kid-1', players: [kid] }, () => ({
      status: 200,
      body: { rev: 1, docs: [] },
    }));
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    localStorage.setItem('feenland.progress', 'p');
    api.offline = true;
    expect(await sync.flush()).toBe('offline');
    api.offline = false;
    expect(await sync.flush()).toBe('done');
    expect(api.calls.at(-1)?.body).toEqual({ docs: [{ key: 'feenland.progress', value: 'p' }] });
  });

  it('drops a token the server refuses, so the child logs in again', async () => {
    const { sync, accounts } = setUp({ active: 'kid-1', players: [kid] }, () => ({
      status: 401,
      body: { error: 'invalid_token' },
    }));
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    localStorage.setItem('feenland.progress', 'p');
    expect(await sync.flush()).toBe('signed-out');
    expect(accounts.needsLogIn('kid-1')).toBe(true);
    expect(readAccount(localStorage, 'kid-1')?.changed['feenland.progress']).toBeDefined();
  });

  it('never syncs a guest', async () => {
    const { sync, api } = setUp({ active: 'mia', players: [mia] });
    localStorage.setItem('feenland.progress', 'p');
    expect(await sync.flush()).toBe('not-linked');
    expect(api.calls).toEqual([]);
  });

  it('pulls a linked player before switching to them', async () => {
    const { accounts, api } = setUp({ active: 'mia', players: [mia, kid] }, loginReply());
    writeAccount(localStorage, { ...newAccountRecord('kid-1', 'tok-1'), rev: 6 });
    await accounts.switchTo('kid-1', '/games');
    expect(api.calls[0]).toEqual(
      expect.objectContaining({ path: '/api/players/me/saves?since=6', token: 'tok-1' }),
    );
    expect(restarts).toEqual(['/games']);
  });
});

describe('play history', () => {
  it('queues a linked player’s finished round and sends it once', async () => {
    const { sync, api } = setUp({ active: 'kid-1', players: [kid] });
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    const history = TestBed.inject(PlayHistory);
    const round = {
      levelId: 'bakery-2',
      stars: 2,
      startedAt: Date.UTC(2026, 11, 7, 9),
      endedAt: Date.UTC(2026, 11, 7, 9, 1),
      correct: 9,
      mistakes: 1,
    };
    history.record(round);
    history.record(round);
    await sync.flush();
    // The device's own log goes along with the other saves, before the round itself.
    expect(api.calls.map((call) => call.path)).toEqual([
      '/api/players/me/saves',
      '/api/players/me/events',
    ]);
    expect(api.calls.slice(1)).toEqual([
      expect.objectContaining({
        path: '/api/players/me/events',
        body: {
          events: [
            {
              game: 'bakery',
              level: 'bakery-2',
              startedAt: round.startedAt,
              seconds: 60,
              correct: 9,
              mistakes: 1,
              stars: 2,
            },
          ],
        },
      }),
    ]);
    expect(readAccount(localStorage, 'kid-1')?.events).toEqual([]);
  });

  it('keeps a guest’s rounds on the device only', async () => {
    const { sync, api } = setUp({ active: 'mia', players: [mia] });
    TestBed.inject(PlayHistory).record({
      levelId: 'bakery-2',
      stars: 1,
      startedAt: 1000,
      endedAt: 61_000,
      correct: 4,
      mistakes: 3,
    });
    expect(TestBed.inject(PlayLog).rounds()).toEqual([
      { level: 'bakery-2', startedAt: 1000, seconds: 60, correct: 4, mistakes: 3, stars: 1 },
    ]);
    expect(localStorage.getItem(accountKey('mia'))).toBeNull();
    await sync.flush();
    expect(api.calls).toEqual([]);
  });
});

describe('classroom device', () => {
  it('takes a device token that reads a roster, and refuses one that does not', async () => {
    const roster = {
      group: { id: 'g-1', name: '2b' },
      kids: [{ id: 'kid-1', name: 'Mia', username: 'otter-427', avatar: null }],
    };
    const { accounts, api } = setUp(null, (call) =>
      call.token === 'good' ? { status: 200, body: roster } : { status: 401 },
    );
    expect(await accounts.pairDevice('bad')).toBe('invalid');
    expect(accounts.classroom()).toBeNull();
    expect(await accounts.pairDevice('good')).toBe('ok');
    expect(api.calls.at(-1)?.path).toBe('/api/devices/roster');
    expect(accounts.classroom()?.kids[0]?.username).toBe('otter-427');
    expect(readClassroom(localStorage)?.token).toBe('good');
    accounts.forgetDevice();
    expect(readClassroom(localStorage)).toBeNull();
  });
});
