import { startingAvatar } from '@feenland/ui';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  accountKey,
  BUNDLE_PREFIX,
  bootPlayers,
  freshProfile,
  type PlayerProfile,
  type PlayerRegistry,
  readRegistry,
  TRIAL,
  writeRegistry,
} from '../players/player-storage';
import { Players, RESTART_APP } from '../players/players';
import { bootAccounts, readAccount, scanChanges } from './account-storage';
import { ACCOUNTS_FETCH } from './accounts-client';
import { FakeAccountsServer } from './fake-accounts-server';
import { GuestUpgrade, newKidFrom } from './guest-upgrade';
import { PlayerAccounts } from './player-accounts';

const avatar = { ...startingAvatar('girl', 'rider'), hat: 'crown' } as const;
const mia = freshProfile('guest-mia', 1, {
  name: 'Mia',
  age: 7,
  gender: 'girl',
  colour: 'pink',
  avatar,
});
const leo = freshProfile('guest-leo', 2, { name: 'Leo', age: 3 });
const STARS = '{"bakery-2":3,"castle-1":2}';
const DRAGONS = '{"eggs":[{"kind":"ember","hatched":true}]}';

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
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
      { provide: ACCOUNTS_FETCH, useValue: server.fetch },
    ],
  });
  return {
    server,
    upgrade: TestBed.inject(GuestUpgrade),
    players: TestBed.inject(Players),
    accounts: TestBed.inject(PlayerAccounts),
  };
}

/** What the next start does: swap saves, then merge the inbox. */
function restart() {
  bootPlayers(localStorage, sessionStorage, () => 'new-id', Date.now());
  bootAccounts(localStorage, Date.now());
}

/** Everything in local storage, to prove a failed try changed nothing. */
function snapshot(): Record<string, string | null> {
  const all: Record<string, string | null> = {};
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index)!;
    all[key] = localStorage.getItem(key);
  }
  return all;
}

const player = (id: string): PlayerProfile | undefined =>
  readRegistry(localStorage)?.players.find((candidate) => candidate.id === id);

afterEach(() => vi.unstubAllGlobals());

describe('keeping a guest’s progress everywhere', () => {
  it('makes the playing guest a kid under its own id, links it in place and uploads every save', async () => {
    const { server, upgrade, players } = setUp({ active: mia.id, players: [mia] });
    localStorage.setItem('feenland.progress', STARS);
    localStorage.setItem('feenland.hatchery', DRAGONS);
    localStorage.setItem('feenland.locale', 'de');

    const outcome = await upgrade.upgrade(mia.id, 'g1');

    expect(outcome).toEqual(expect.objectContaining({ kind: 'ok', groupId: 'g1', uploaded: true }));
    // The server has the guest under the same id, with its details and look.
    expect(server.kids.get(mia.id)).toEqual(
      expect.objectContaining({ name: 'Mia', age: 7, gender: 'girl', colour: 'pink', avatar }),
    );
    expect(server.groups[0]?.kidIds).toEqual([mia.id]);
    // Every save went up; the device's own settings did not.
    expect(server.savesOf(mia.id)).toEqual({
      'feenland.progress': STARS,
      'feenland.hatchery': DRAGONS,
    });
    // On the device the same player is now linked, still playing, with nothing left to send.
    expect(player(mia.id)?.account).toEqual(
      expect.objectContaining({ playerId: mia.id, username: 'otter-101', kind: 'child' }),
    );
    expect(players.active()).toBe(mia.id);
    const record = readAccount(localStorage, mia.id)!;
    expect(record.token).toMatch(/^tok-guest-mia/);
    expect(Object.keys(scanChanges(localStorage, record, Date.now()).changed)).toEqual([]);
    expect(localStorage.getItem('feenland.progress')).toBe(STARS);
    expect(restarts).toEqual([]);
  });

  it('logs in on a second, fresh device with the same stars and dragons', async () => {
    const { server, upgrade } = setUp({ active: mia.id, players: [mia] });
    localStorage.setItem('feenland.progress', STARS);
    localStorage.setItem('feenland.hatchery', DRAGONS);
    const outcome = await upgrade.upgrade(mia.id, 'g1');
    if (outcome.kind !== 'ok') throw new Error(outcome.kind);

    // Another device: nothing on it, nobody playing yet.
    TestBed.resetTestingModule();
    localStorage.clear();
    sessionStorage.clear();
    restarts = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: Players, useClass: Players },
        { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
        { provide: ACCOUNTS_FETCH, useValue: server.fetch },
      ],
    });
    const login = await TestBed.inject(PlayerAccounts).logIn(
      outcome.kid.username!,
      outcome.kid.pictures,
    );
    expect(login).toEqual({ kind: 'ok' });
    restart();
    expect(readRegistry(localStorage)?.active).toBe(mia.id);
    expect(localStorage.getItem('feenland.progress')).toBe(STARS);
    expect(localStorage.getItem('feenland.hatchery')).toBe(DRAGONS);
  });

  it('takes a waiting guest’s saves from its bundle and leaves the playing player alone', async () => {
    const { server, upgrade, players } = setUp({ active: mia.id, players: [mia, leo] });
    localStorage.setItem('feenland.progress', STARS);
    localStorage.setItem(
      BUNDLE_PREFIX + leo.id,
      JSON.stringify({ 'feenland.progress': '{"leo":1}' }),
    );

    const outcome = await upgrade.upgrade(leo.id, 'g1');

    expect(outcome.kind).toBe('ok');
    expect(server.savesOf(leo.id)).toEqual({ 'feenland.progress': '{"leo":1}' });
    // Leo's age (3) is one the server does not take: it stays on the device only.
    expect(newKidFrom(leo)).not.toHaveProperty('age');
    expect(players.active()).toBe(mia.id);
    expect(player(mia.id)?.account).toBeNull();
    expect(localStorage.getItem('feenland.progress')).toBe(STARS);
    // When Leo plays next, his saves are there and none of them needs sending again.
    players.switchTo(leo.id);
    restart();
    expect(localStorage.getItem('feenland.progress')).toBe('{"leo":1}');
    const record = readAccount(localStorage, leo.id)!;
    expect(Object.keys(scanChanges(localStorage, record, Date.now()).changed)).toEqual([]);
  });

  it('never offers the trial', async () => {
    const { server, upgrade } = setUp({ active: TRIAL, players: [mia], trialAvatar: avatar });
    expect(upgrade.guests().map((guest) => guest.id)).toEqual([mia.id]);
    expect(await upgrade.upgrade(TRIAL, 'g1')).toEqual({ kind: 'not-guest' });
    expect(server.calls).toEqual([]);
  });

  it('asks a guest from older saves to finish naming first', async () => {
    const unnamed = freshProfile('old-saves', 1, { setUp: false });
    const { server, upgrade } = setUp({ active: unnamed.id, players: [unnamed] });
    localStorage.setItem('feenland.progress', STARS);
    expect(upgrade.ready()).toEqual([]);
    expect(await upgrade.upgrade(unnamed.id, 'g1')).toEqual({ kind: 'needs-name' });
    expect(server.calls).toEqual([]);
  });

  it('leaves the guest untouched when the connection drops midway', async () => {
    const { server, upgrade } = setUp({ active: mia.id, players: [mia] });
    localStorage.setItem('feenland.progress', STARS);
    const before = snapshot();
    server.dropOnce.add(`POST /api/kids/${mia.id}/token`);

    const outcome = await upgrade.upgrade(mia.id, 'g1');

    expect(outcome).toEqual(expect.objectContaining({ kind: 'failed' }));
    expect(snapshot()).toEqual(before);
    expect(localStorage.getItem(accountKey(mia.id))).toBeNull();
    expect(player(mia.id)?.account).toBeNull();
  });

  it('tries again after the server made the kid, without a second kid', async () => {
    const { server, upgrade } = setUp({ active: mia.id, players: [mia] });
    localStorage.setItem('feenland.progress', STARS);
    server.dropOnce.add(`POST /api/kids/${mia.id}/token`);
    expect((await upgrade.upgrade(mia.id, 'g1')).kind).toBe('failed');
    expect(server.kids.has(mia.id)).toBe(true);

    const again = await upgrade.upgrade(mia.id, 'g1');

    expect(again.kind).toBe('ok');
    expect(server.kids.size).toBe(1);
    expect(server.groups[0]?.kidIds).toEqual([mia.id]);
    // The first picture password was never shown, so the second try draws a new one.
    expect(server.calls).toContain(`POST /api/kids/${mia.id}/pictures`);
    if (again.kind === 'ok') expect(again.kid.pictures).toEqual(server.kids.get(mia.id)?.pictures);
    expect(server.savesOf(mia.id)['feenland.progress']).toBe(STARS);
  });

  it('changes nothing when the id belongs to a player this grown-up cannot see', async () => {
    const { server, upgrade } = setUp({ active: mia.id, players: [mia] });
    server.addKid({ id: mia.id, name: 'Someone' });
    server.groups[0]!.kidIds = [];
    const before = snapshot();
    expect(await upgrade.upgrade(mia.id, 'g1')).toEqual({ kind: 'taken' });
    expect(snapshot()).toEqual(before);
  });

  it('links the guest even when the upload stops, and the rest goes with the next sync', async () => {
    const { server, upgrade } = setUp({ active: mia.id, players: [mia] });
    localStorage.setItem('feenland.progress', STARS);
    server.dropOnce.add('PUT /api/players/me/saves');

    const outcome = await upgrade.upgrade(mia.id, 'g1');

    expect(outcome).toEqual(expect.objectContaining({ kind: 'ok', uploaded: false }));
    expect(player(mia.id)?.account?.playerId).toBe(mia.id);
    const record = readAccount(localStorage, mia.id)!;
    expect(Object.keys(scanChanges(localStorage, record, Date.now()).changed)).toEqual([
      'feenland.progress',
    ]);
  });
});
