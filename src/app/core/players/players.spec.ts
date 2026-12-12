import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { defaultAvatar } from './player-colours';
import { playerGuard, safeNext } from './player-guard';
import {
  BUNDLE_PREFIX,
  freshProfile,
  readRegistry,
  REGISTRY_KEY,
  TRIAL,
  TRIAL_MARK,
  writeRegistry,
} from './player-storage';
import { Players, RESTART_APP } from './players';

let restarts: string[];

function setUp(registry?: Parameters<typeof writeRegistry>[1]) {
  localStorage.clear();
  sessionStorage.clear();
  if (registry) writeRegistry(localStorage, registry);
  restarts = [];
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
    ],
  });
  return TestBed.inject(Players);
}

const mia = freshProfile('mia', 1, { name: 'Mia' });

describe('Players', () => {
  beforeEach(() => localStorage.clear());

  it('starts the first player straight away, without a restart', () => {
    const players = setUp();
    const player = players.create({ name: 'Mia', colour: 'blue' });
    expect(players.active()).toBe(player.id);
    expect(players.current()?.name).toBe('Mia');
    expect(restarts).toEqual([]);
    expect(readRegistry(localStorage)?.players).toHaveLength(1);
  });

  it('restarts into a second player with a fresh save', () => {
    const players = setUp({ version: 2, active: 'mia', players: [mia], trialAvatar: null });
    const leo = players.create({ name: 'Leo' }, '/games');
    expect(restarts).toEqual(['/games']);
    expect(readRegistry(localStorage)?.pending).toEqual({ to: leo.id, discard: false });
  });

  it('asks for a switch and restarts at the page that was asked for', () => {
    const leo = freshProfile('leo', 2, { name: 'Leo' });
    const players = setUp({ version: 2, active: 'mia', players: [mia, leo], trialAvatar: null });
    players.switchTo('leo', '/hatchery');
    expect(readRegistry(localStorage)?.pending?.to).toBe('leo');
    expect(restarts).toEqual(['/hatchery']);
  });

  it('starts a trial with nothing to pack when nobody was playing', () => {
    const players = setUp();
    players.tryIt(defaultAvatar('red', 'dragon'));
    expect(players.trying()).toBe(true);
    expect(players.avatar()?.creature).toBe('dragon');
    expect(sessionStorage.getItem(TRIAL_MARK)).toBe('1');
    expect(restarts).toEqual([]);
  });

  it('removes a waiting player and their bundle at once', () => {
    const leo = freshProfile('leo', 2, { name: 'Leo' });
    localStorage.setItem(BUNDLE_PREFIX + 'leo', '{}');
    const players = setUp({ version: 2, active: 'mia', players: [mia, leo], trialAvatar: null });
    players.remove('leo');
    expect(players.players().map((player) => player.id)).toEqual(['mia']);
    expect(localStorage.getItem(BUNDLE_PREFIX + 'leo')).toBeNull();
    expect(restarts).toEqual([]);
  });

  it('removes the player who is playing on the next start', () => {
    const players = setUp({ version: 2, active: 'mia', players: [mia], trialAvatar: null });
    players.remove('mia');
    expect(readRegistry(localStorage)?.pending).toEqual({ to: null, discard: true });
    expect(restarts).toEqual(['/start']);
  });
});

describe('playerGuard', () => {
  function guard(url: string) {
    return TestBed.runInInjectionContext(() => playerGuard({} as never, { url } as never)) as
      | boolean
      | UrlTree;
  }
  const path = (result: boolean | UrlTree) =>
    result === true ? true : TestBed.inject(Router).serializeUrl(result as UrlTree);

  it('sends a device where nobody plays to the start screen, then on to the page', () => {
    setUp();
    expect(path(guard('/'))).toBe('/start');
    expect(path(guard('/adventure/crocodile-3'))).toBe('/start?next=%2Fadventure%2Fcrocodile-3');
    expect(guard('/start')).toBe(true);
    expect(guard('/start/new?next=%2Fgames')).toBe(true);
    expect(guard('/privacy')).toBe(true);
    // Parents and teachers reach their pages without a player of their own on the device.
    expect(guard('/account')).toBe(true);
    expect(guard('/account/sign-up')).toBe(true);
    expect(guard('/account/groups/abc/cards?new=1')).toBe(true);
    expect(path(guard('/accounts'))).toBe('/start?next=%2Faccounts');
  });

  it('lets a player and a trial in', () => {
    setUp({ version: 2, active: 'mia', players: [mia], trialAvatar: null });
    expect(guard('/games')).toBe(true);
    setUp({ version: 2, active: TRIAL, players: [], trialAvatar: null });
    expect(guard('/games')).toBe(true);
  });

  it('sends saves from before players existed to the welcome screen, not a name form', () => {
    const old = freshProfile('old', 1, { setUp: false });
    setUp({ version: 2, active: 'old', players: [old], trialAvatar: null });
    expect(path(guard('/games'))).toBe('/start?next=%2Fgames');
  });

  it('only follows next links inside the app', () => {
    expect(safeNext('/games')).toBe('/games');
    expect(safeNext('//evil.example')).toBe('/');
    expect(safeNext('https://evil.example')).toBe('/');
    expect(safeNext(null)).toBe('/');
  });
});

describe('registry key', () => {
  it('is a device key outside every player bundle', () => {
    expect(REGISTRY_KEY).toBe('feenland.players');
  });
});
