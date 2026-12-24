import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { accountKey, freshProfile, readRegistry, writeRegistry } from '../players/player-storage';
import type { SaveDoc } from './accounts-api';
import {
  applyInbox,
  bootAccounts,
  fingerprint,
  GONE,
  newAccountRecord,
  pendingDocs,
  pushed,
  queueEvent,
  readAccount,
  readClassroom,
  scanChanges,
  stashPull,
  withoutEvents,
  writeAccount,
  writeClassroom,
} from './account-storage';

const doc = (key: string, value: string | null, updatedAt: number): SaveDoc => ({
  key,
  value,
  rev: 1,
  updatedAt: new Date(updatedAt).toISOString(),
});

const round = (startedAt: number) => ({
  game: 'bakery',
  level: 'bakery-2',
  startedAt,
  seconds: 60,
  correct: 9,
  mistakes: 1,
  stars: 2,
});

describe('account storage', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the token in the player’s own device key', () => {
    writeAccount(localStorage, newAccountRecord('kid-1', 'secret'));
    expect(localStorage.getItem(accountKey('kid-1'))).toContain('secret');
    expect(readAccount(localStorage, 'kid-1')?.token).toBe('secret');
    expect(readAccount(localStorage, 'kid-2')).toBeNull();
  });

  it('finds changed and removed saves, but never device keys', () => {
    localStorage.setItem('feenland.progress', '{"stars":1}');
    localStorage.setItem('feenland.locale', 'de');
    localStorage.setItem('feenland.player.other', '{}');
    const record = {
      ...newAccountRecord('kid-1', 't'),
      synced: { 'feenland.room': fingerprint('{}') },
    };
    const scanned = scanChanges(localStorage, record, 100);
    expect(Object.keys(scanned.changed).sort()).toEqual(['feenland.progress', 'feenland.room']);
    expect(scanned.changed['feenland.room']).toEqual({ at: 100, print: GONE });
    expect(pendingDocs(localStorage, scanned)).toEqual([
      { key: 'feenland.progress', value: '{"stars":1}' },
      { key: 'feenland.room', value: null },
    ]);
  });

  it('never sends what a player keeps for this device only', () => {
    localStorage.setItem('feenland.this-device.calendar-days.v1', '{}');
    const scanned = scanChanges(localStorage, newAccountRecord('kid-1', 't'), 100);
    expect(scanned.changed).toEqual({});
  });

  it('keeps the time a change was first seen until the save changes again', () => {
    localStorage.setItem('feenland.progress', 'a');
    const first = scanChanges(localStorage, newAccountRecord('kid-1', 't'), 100);
    expect(scanChanges(localStorage, first, 200).changed['feenland.progress']?.at).toBe(100);
    localStorage.setItem('feenland.progress', 'b');
    expect(scanChanges(localStorage, first, 300).changed['feenland.progress']?.at).toBe(300);
  });

  it('forgets a change once pushed, unless it changed again on the way', () => {
    localStorage.setItem('feenland.progress', 'a');
    localStorage.setItem('feenland.room', 'r');
    const record = scanChanges(localStorage, newAccountRecord('kid-1', 't'), 1);
    const after = pushed(record, [
      { key: 'feenland.progress', value: 'a' },
      { key: 'feenland.room', value: 'older' },
    ]);
    expect(Object.keys(after.changed)).toEqual(['feenland.room']);
    expect(after.synced['feenland.progress']).toBe(fingerprint('a'));
  });

  it('gives a fresh player everything the server has', () => {
    const record = stashPull(
      newAccountRecord('kid-1', 't'),
      [doc('feenland.progress', '{"stars":5}', 10), doc('feenland.room', null, 10)],
      7,
    );
    expect(record.rev).toBe(7);
    const merged = applyInbox(localStorage, record, 20);
    expect(localStorage.getItem('feenland.progress')).toBe('{"stars":5}');
    expect(merged.inbox).toEqual([]);
    expect(merged.changed).toEqual({});
    expect(merged.synced['feenland.progress']).toBe(fingerprint('{"stars":5}'));
  });

  it('keeps the newer of an unsent change and the server’s value, per save', () => {
    localStorage.setItem('feenland.progress', 'device');
    localStorage.setItem('feenland.room', 'device');
    let record = scanChanges(localStorage, newAccountRecord('kid-1', 't'), 100);
    record = stashPull(
      record,
      [doc('feenland.progress', 'server', 50), doc('feenland.room', 'server', 150)],
      3,
    );
    record = applyInbox(localStorage, record, 200);
    expect(localStorage.getItem('feenland.progress')).toBe('device');
    expect(localStorage.getItem('feenland.room')).toBe('server');
    expect(Object.keys(record.changed)).toEqual(['feenland.progress']);
  });

  it('never takes a device key or a strange key from the server', () => {
    const record = stashPull(
      newAccountRecord('kid-1', 't'),
      [doc('feenland.locale', 'fr', 1), doc('feenland.device.account.x', 'x', 1)],
      1,
    );
    expect(record.inbox).toEqual([]);
  });

  it('queues a round once and lets go of the sent ones', () => {
    let record = newAccountRecord('kid-1', 't');
    record = queueEvent(record, round(1_800_000_000_000));
    record = queueEvent(record, round(1_800_000_000_000));
    record = queueEvent(record, round(1_800_000_100_000));
    expect(record.events).toHaveLength(2);
    expect(withoutEvents(record, [round(1_800_000_000_000)]).events).toEqual([
      round(1_800_000_100_000),
    ]);
  });

  it('merges the playing player’s inbox as the app starts', () => {
    writeRegistry(localStorage, {
      version: 2,
      active: 'kid-1',
      players: [freshProfile('kid-1', 1, { name: 'Mia' })],
      trialAvatar: null,
    });
    writeAccount(
      localStorage,
      stashPull(newAccountRecord('kid-1', 't'), [doc('feenland.progress', 'x', 1)], 2),
    );
    bootAccounts(localStorage, 5);
    expect(localStorage.getItem('feenland.progress')).toBe('x');
    expect(readAccount(localStorage, 'kid-1')?.inbox).toEqual([]);
    // An older tab dropped the link from the registry: the token's key brings it back.
    expect(readRegistry(localStorage)?.players[0]?.account?.tokenKey).toBe(accountKey('kid-1'));
  });

  it('remembers a classroom device and its last class list', () => {
    expect(readClassroom(localStorage)).toBeNull();
    writeClassroom(localStorage, {
      token: 'device',
      group: { id: 'g', name: '2b' },
      kids: [{ id: 'k', name: 'Mia', username: 'otter-427', avatar: null }],
    });
    expect(readClassroom(localStorage)?.kids[0]?.username).toBe('otter-427');
    writeClassroom(localStorage, null);
    expect(readClassroom(localStorage)).toBeNull();
  });
});
