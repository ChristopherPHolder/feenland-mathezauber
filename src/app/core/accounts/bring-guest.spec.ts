import { startingAvatar } from '@feenland/ui';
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
import { Players, RESTART_APP } from '../players/players';
import { bootAccounts, readAccount, scanChanges, writeClassroom } from './account-storage';
import { ACCOUNTS_FETCH } from './accounts-client';
import { FakeAccountsServer } from './fake-accounts-server';
import { type BringOffer, PlayerAccounts } from './player-accounts';

const avatar = { ...startingAvatar('boy'), hat: 'cap', topColour: '#88ccff' } as const;
const guest = freshProfile('guest-mia', 1, { name: 'Mia', colour: 'blue', avatar });
const brother = freshProfile('guest-leo', 2, { name: 'Leo' });
const STARS = '{"bakery-2":3}';

let restarts: string[];

/** A device with these players, and a server where the child Mia (no saves yet) can log in. */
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
  const kid = server.addKid({ name: 'Mia' });
  TestBed.configureTestingModule({
    providers: [
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
      { provide: ACCOUNTS_FETCH, useValue: server.fetch },
    ],
  });
  const accounts = TestBed.inject(PlayerAccounts);
  return {
    server,
    kid,
    accounts,
    logIn: () => accounts.logIn(kid.username!, kid.pictures, '/games'),
  };
}

function restart() {
  bootPlayers(localStorage, sessionStorage, () => 'new-id', Date.now());
  bootAccounts(localStorage, Date.now());
}

function snapshot(): Record<string, string | null> {
  const all: Record<string, string | null> = {};
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index)!;
    all[key] = localStorage.getItem(key);
  }
  return all;
}

async function offerOf(login: Promise<unknown>): Promise<BringOffer> {
  const outcome = (await login) as { kind: string; offer?: BringOffer };
  if (outcome.kind !== 'bring' || !outcome.offer) throw new Error(`no offer: ${outcome.kind}`);
  return outcome.offer;
}

describe('a first login on a device with a guest', () => {
  it('offers to bring the guest’s stars, never merging on its own', async () => {
    const { logIn } = setUp({ active: guest.id, players: [guest] });
    localStorage.setItem('feenland.progress', STARS);
    const before = snapshot();

    const offer = await offerOf(logIn());

    expect(offer.guests.map((candidate) => candidate.id)).toEqual([guest.id]);
    expect(snapshot()).toEqual(before);
    expect(restarts).toEqual([]);
  });

  it('brings the stars into the account and the guest becomes the child', async () => {
    const { server, kid, accounts, logIn } = setUp({ active: guest.id, players: [guest] });
    localStorage.setItem('feenland.progress', STARS);
    const offer = await offerOf(logIn());

    expect(await accounts.bringGuest(offer, guest.id, '/games')).toBe('ok');

    expect(server.savesOf(kid.id)).toEqual({ 'feenland.progress': STARS });
    // The account had no look yet: it takes the guest's.
    expect(server.kids.get(kid.id)?.avatar).toEqual(avatar);
    const registry = readRegistry(localStorage)!;
    expect(registry.players.map((player) => player.id)).toEqual([kid.id]);
    expect(registry.active).toBe(kid.id);
    expect(registry.players[0]?.account?.username).toBe(kid.username);
    expect(restarts).toEqual(['/games']);
    restart();
    expect(localStorage.getItem('feenland.progress')).toBe(STARS);
    const record = readAccount(localStorage, kid.id)!;
    expect(Object.keys(scanChanges(localStorage, record, Date.now()).changed)).toEqual([]);
  });

  it('lets the child pick which guest they are, and moves a waiting guest’s bundle', async () => {
    const { server, kid, accounts, logIn } = setUp({
      active: brother.id,
      players: [brother, guest],
    });
    localStorage.setItem('feenland.progress', '{"leo":1}');
    localStorage.setItem(BUNDLE_PREFIX + guest.id, JSON.stringify({ 'feenland.progress': STARS }));
    const offer = await offerOf(logIn());
    expect(offer.guests.map((candidate) => candidate.name)).toEqual(['Leo', 'Mia']);

    expect(await accounts.bringGuest(offer, guest.id)).toBe('ok');

    expect(server.savesOf(kid.id)).toEqual({ 'feenland.progress': STARS });
    expect(localStorage.getItem(BUNDLE_PREFIX + guest.id)).toBeNull();
    restart();
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual([
      brother.id,
      kid.id,
    ]);
    expect(localStorage.getItem('feenland.progress')).toBe(STARS);
    expect(JSON.parse(localStorage.getItem(BUNDLE_PREFIX + brother.id)!)).toEqual({
      'feenland.progress': '{"leo":1}',
    });
  });

  it('keeps both when the child says no', async () => {
    const { server, kid, accounts, logIn } = setUp({ active: guest.id, players: [guest] });
    localStorage.setItem('feenland.progress', STARS);
    const offer = await offerOf(logIn());

    await accounts.signIn(offer.token, offer.player, '/');

    expect(server.savesOf(kid.id)).toEqual({});
    restart();
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual([
      guest.id,
      kid.id,
    ]);
    expect(JSON.parse(localStorage.getItem(BUNDLE_PREFIX + guest.id)!)).toEqual({
      'feenland.progress': STARS,
    });
  });

  it('never overwrites an account that already has progress, and says nothing', async () => {
    const { server, kid, logIn } = setUp({ active: guest.id, players: [guest] });
    server.saves.set(kid.id, new Map([['feenland.progress', '{"school":3}']]));
    localStorage.setItem('feenland.progress', STARS);

    expect(await logIn()).toEqual({ kind: 'ok' });

    expect(server.savesOf(kid.id)).toEqual({ 'feenland.progress': '{"school":3}' });
    restart();
    expect(localStorage.getItem('feenland.progress')).toBe('{"school":3}');
    expect(JSON.parse(localStorage.getItem(BUNDLE_PREFIX + guest.id)!)).toEqual({
      'feenland.progress': STARS,
    });
  });

  it('offers nothing for a guest without saves', async () => {
    const { logIn } = setUp({ active: guest.id, players: [guest] });
    expect(await logIn()).toEqual({ kind: 'ok' });
  });

  it('offers the saves from before players existed, which nobody has named yet', async () => {
    const unnamed = freshProfile('old', 1, { setUp: false });
    const { kid, accounts, logIn } = setUp({ active: unnamed.id, players: [unnamed] });
    localStorage.setItem('feenland.progress', STARS);
    const offer = await offerOf(logIn());
    expect(offer.guests.map((candidate) => candidate.id)).toEqual([unnamed.id]);

    expect(await accounts.bringGuest(offer, unnamed.id)).toBe('ok');
    const player = readRegistry(localStorage)!.players[0]!;
    expect(player).toEqual(expect.objectContaining({ id: kid.id, name: kid.name, setUp: true }));
  });

  it('offers nothing on a classroom device, which children share', async () => {
    const { server, kid } = setUp({ active: guest.id, players: [guest] });
    localStorage.setItem('feenland.progress', STARS);
    writeClassroom(localStorage, { token: 'dev', group: { id: 'g1', name: '2b' }, kids: [] });
    // The classroom is read when the service starts, as after the device was set up.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: Players, useClass: Players },
        { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
        { provide: ACCOUNTS_FETCH, useValue: server.fetch },
      ],
    });
    const accounts = TestBed.inject(PlayerAccounts);
    expect(await accounts.logIn(kid.username!, kid.pictures)).toEqual({ kind: 'ok' });
  });

  it('changes nothing on the device when the connection drops before the stars are sent', async () => {
    const { server, kid, accounts, logIn } = setUp({ active: guest.id, players: [guest] });
    localStorage.setItem('feenland.progress', STARS);
    const offer = await offerOf(logIn());
    const before = snapshot();
    server.dropOnce.add('PUT /api/players/me/saves');

    expect(await accounts.bringGuest(offer, guest.id)).toBe('offline');

    expect(snapshot()).toEqual(before);
    expect(localStorage.getItem(accountKey(kid.id))).toBeNull();
    expect(restarts).toEqual([]);
    // Trying again works.
    expect(await accounts.bringGuest(offer, guest.id)).toBe('ok');
    expect(server.savesOf(kid.id)).toEqual({ 'feenland.progress': STARS });
  });
});
