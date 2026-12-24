import { describe, expect, it } from 'vite-plus/test';
import {
  accountKey,
  BUNDLE_PREFIX,
  bootPlayers,
  freshProfile,
  isPlayerKey,
  isSyncedKey,
  parseRegistry,
  type PlayerRegistry,
  readRegistry,
  REGISTRY_KEY,
  TRIAL,
  TRIAL_MARK,
  writeRegistry,
} from './player-storage';

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();
  failWrites = false;
  get length() {
    return this.items.size;
  }
  clear() {
    this.items.clear();
  }
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
  setItem(key: string, value: string) {
    if (this.failWrites) throw new DOMException('full', 'QuotaExceededError');
    this.items.set(key, value);
  }
  entries() {
    return Object.fromEntries(this.items);
  }
}

const ids = (...list: string[]) => {
  let next = 0;
  return () => list[next++] ?? `id-${next}`;
};

function withPlayers(local: MemoryStorage, registry: Partial<PlayerRegistry>) {
  writeRegistry(local, {
    version: 2,
    active: null,
    players: [],
    trialAvatar: null,
    ...registry,
  });
}

describe('player keys', () => {
  it('moves game saves with the player and leaves device settings alone', () => {
    expect(isPlayerKey('feenland.progress')).toBe(true);
    expect(isPlayerKey('feenland.market-voice.v1')).toBe(true);
    expect(isPlayerKey('feenland.locale')).toBe(false);
    expect(isPlayerKey('feenland.calm-motion')).toBe(false);
    expect(isPlayerKey('feenland.statistics-off')).toBe(false);
    expect(isPlayerKey('feenland.drums-calibration.v1')).toBe(false);
    expect(isPlayerKey('feenland.playtest.audio')).toBe(false);
    expect(isPlayerKey(REGISTRY_KEY)).toBe(false);
    expect(isPlayerKey(BUNDLE_PREFIX + 'abc')).toBe(false);
    expect(isPlayerKey('other-site')).toBe(false);
  });
});

describe('keys that stay on this device', () => {
  it('belong to the player and never sync', () => {
    const days = 'feenland.this-device.calendar-days.v1';
    expect(isPlayerKey(days)).toBe(true);
    expect(isSyncedKey(days)).toBe(false);
    expect(isSyncedKey('feenland.calendar.v1')).toBe(true);
    expect(isSyncedKey('feenland.locale')).toBe(false);
  });
});

describe('bootPlayers', () => {
  it('starts a fresh device with nobody playing', () => {
    const local = new MemoryStorage();
    const registry = bootPlayers(local, new MemoryStorage(), ids('a'), 5);
    expect(registry.active).toBeNull();
    expect(registry.players).toEqual([]);
  });

  it('turns saves from before players into a guest who still picks a name', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', '{"mastered":["a"]}');
    local.setItem('feenland.locale', 'de');
    const registry = bootPlayers(local, new MemoryStorage(), ids('old-guest'), 7);
    expect(registry.active).toBe('old-guest');
    expect(registry.players).toEqual([freshProfile('old-guest', 7, { setUp: false })]);
    expect(local.getItem('feenland.progress')).toBe('{"mastered":["a"]}');
    expect(readRegistry(local)?.active).toBe('old-guest');
  });

  it('only migrates once', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', '{}');
    bootPlayers(local, new MemoryStorage(), ids('first'), 1);
    const again = bootPlayers(local, new MemoryStorage(), ids('second'), 2);
    expect(again.players.map((player) => player.id)).toEqual(['first']);
  });

  it('switches players by packing one bundle and unpacking the other', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', 'mia');
    local.setItem('feenland.locale', 'fr');
    local.setItem(BUNDLE_PREFIX + 'leo', JSON.stringify({ 'feenland.progress': 'leo' }));
    withPlayers(local, {
      active: 'mia',
      players: [freshProfile('mia', 1, { name: 'Mia' }), freshProfile('leo', 2, { name: 'Leo' })],
      pending: { to: 'leo' },
    });
    const registry = bootPlayers(local, new MemoryStorage(), ids(), 3);
    expect(registry.active).toBe('leo');
    expect(registry.pending).toBeUndefined();
    expect(local.getItem('feenland.progress')).toBe('leo');
    expect(local.getItem('feenland.locale')).toBe('fr');
    expect(JSON.parse(local.getItem(BUNDLE_PREFIX + 'mia')!)).toEqual({
      'feenland.progress': 'mia',
    });
    expect(local.getItem(BUNDLE_PREFIX + 'leo')).toBeNull();
  });

  it('gives a brand-new player empty saves', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', 'mia');
    withPlayers(local, {
      active: 'mia',
      players: [freshProfile('mia', 1), freshProfile('new', 2)],
      pending: { to: 'new' },
    });
    bootPlayers(local, new MemoryStorage(), ids(), 3);
    expect(local.getItem('feenland.progress')).toBeNull();
  });

  it('keeps nothing from a trial', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    local.setItem('feenland.progress', 'mia');
    withPlayers(local, {
      active: 'mia',
      players: [freshProfile('mia', 1)],
      pending: { to: TRIAL },
    });
    expect(bootPlayers(local, session, ids(), 2).active).toBe(TRIAL);
    expect(session.getItem(TRIAL_MARK)).toBe('1');
    expect(local.getItem('feenland.progress')).toBeNull();

    local.setItem('feenland.progress', 'trial stars');
    withPlayers(local, {
      ...readRegistry(local)!,
      pending: { to: 'mia' },
    });
    const back = bootPlayers(local, session, ids(), 3);
    expect(back.active).toBe('mia');
    expect(local.getItem('feenland.progress')).toBe('mia');
    expect(local.getItem(BUNDLE_PREFIX + TRIAL)).toBeNull();
    expect(session.getItem(TRIAL_MARK)).toBeNull();
  });

  it('ends a trial left open in a closed tab', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', 'trial stars');
    withPlayers(local, { active: TRIAL, players: [] });
    const registry = bootPlayers(local, new MemoryStorage(), ids(), 2);
    expect(registry.active).toBeNull();
    expect(local.getItem('feenland.progress')).toBeNull();
  });

  it('keeps a trial going through a reload in the same tab', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    session.setItem(TRIAL_MARK, '1');
    local.setItem('feenland.progress', 'trial stars');
    withPlayers(local, { active: TRIAL, players: [] });
    expect(bootPlayers(local, session, ids(), 2).active).toBe(TRIAL);
    expect(local.getItem('feenland.progress')).toBe('trial stars');
  });

  it('removes the player who is playing, with all their saves', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', 'mia');
    withPlayers(local, {
      active: 'mia',
      players: [freshProfile('mia', 1), freshProfile('leo', 2)],
      pending: { to: null, discard: true },
    });
    const registry = bootPlayers(local, new MemoryStorage(), ids(), 3);
    expect(registry.active).toBeNull();
    expect(registry.players.map((player) => player.id)).toEqual(['leo']);
    expect(local.getItem('feenland.progress')).toBeNull();
    expect(local.getItem(BUNDLE_PREFIX + 'mia')).toBeNull();
  });

  it('stays with the current player when their bundle does not fit', () => {
    const local = new MemoryStorage();
    local.setItem('feenland.progress', 'mia');
    withPlayers(local, {
      active: 'mia',
      players: [freshProfile('mia', 1), freshProfile('leo', 2)],
      pending: { to: 'leo' },
    });
    local.failWrites = true;
    const registry = bootPlayers(local, new MemoryStorage(), ids(), 3);
    expect(registry.active).toBe('mia');
    expect(local.getItem('feenland.progress')).toBe('mia');
  });

  it('forgets a round receipt from the player who left', () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    session.setItem('feenland.result', '{}');
    session.setItem('feenland.stale-build-reload', 'x');
    withPlayers(local, {
      active: 'mia',
      players: [freshProfile('mia', 1), freshProfile('leo', 2)],
      pending: { to: 'leo' },
    });
    bootPlayers(local, session, ids(), 3);
    expect(session.getItem('feenland.result')).toBeNull();
    expect(session.getItem('feenland.stale-build-reload')).toBe('x');
  });
});

describe('parseRegistry', () => {
  it('reads a first-version avatar as a child, and fills in what a save lacks', () => {
    const registry = parseRegistry({
      version: 2,
      active: 'a',
      players: [
        {
          id: 'a',
          name: 'A',
          avatar: { creature: 'otter', body: '#3E63DD', accent: '#ffc53d', hat: 'cap' },
        },
      ],
      trialAvatar: { v: 2, kind: 'fairy', hair: 'afro' },
    });
    expect(registry?.players[0]?.avatar).toMatchObject({
      v: 2,
      kind: 'rider',
      topColour: '#3e63dd',
      dragonColour: '#3e63dd',
      hat: 'cap',
    });
    expect(registry?.trialAvatar).toMatchObject({ v: 2, kind: 'fairy', hair: 'afro', hat: 'none' });
    expect(registry?.trialAvatar?.skin).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('drops broken players and unknown active ids', () => {
    const registry = parseRegistry({
      version: 1,
      active: 'ghost',
      players: [{ id: 'a', name: 'A'.repeat(50), age: 7, colour: 'teal' }, { name: 'no id' }, 3],
      trialAvatar: { creature: 'griffin', body: '#ffffff', accent: '#000000', hat: 'none' },
    });
    expect(registry?.active).toBeNull();
    expect(registry?.players).toHaveLength(1);
    expect(registry?.players[0]?.name).toHaveLength(30);
    expect(registry?.players[0]?.colour).toBeNull();
    expect(registry?.trialAvatar).toBeNull();
  });
});

describe('registry versions', () => {
  const linked = {
    playerId: 'kid-1',
    username: 'otter-427',
    kind: 'child' as const,
    tokenKey: accountKey('kid-1'),
  };

  it('reads a version 1 registry as version 2 with nobody linked', () => {
    const local = new MemoryStorage();
    local.setItem(
      REGISTRY_KEY,
      JSON.stringify({
        version: 1,
        active: 'mia',
        players: [{ id: 'mia', name: 'Mia', createdAt: 1 }],
        trialAvatar: null,
      }),
    );
    const registry = bootPlayers(local, new MemoryStorage(), ids(), 2);
    expect(registry.version).toBe(2);
    expect(registry.active).toBe('mia');
    expect(registry.players[0]?.account).toBeNull();
    expect(JSON.parse(local.getItem(REGISTRY_KEY) ?? '{}').version).toBe(1);
    writeRegistry(local, registry);
    expect(readRegistry(local)?.version).toBe(2);
  });

  it('keeps an account link and drops one that points at another player', () => {
    const registry = parseRegistry({
      version: 2,
      active: null,
      players: [
        { id: 'kid-1', name: 'Mia', account: linked },
        { id: 'kid-2', name: 'Leo', account: { ...linked, tokenKey: accountKey('kid-1') } },
      ],
      trialAvatar: null,
    });
    expect(registry?.players[0]?.account).toEqual(linked);
    expect(registry?.players[1]?.account).toBeNull();
  });

  it('never overwrites a registry from a later version', () => {
    const local = new MemoryStorage();
    const later = JSON.stringify({ version: 3, active: 'x', players: [] });
    local.setItem(REGISTRY_KEY, later);
    local.setItem('feenland.progress', '{}');
    expect(bootPlayers(local, new MemoryStorage(), ids('new'), 1)).toEqual(
      expect.objectContaining({ active: null, players: [] }),
    );
    expect(local.getItem(REGISTRY_KEY)).toBe(later);
  });

  it("removing the playing player also removes their token, never another player's", () => {
    const local = new MemoryStorage();
    withPlayers(local, {
      active: 'kid-1',
      players: [
        freshProfile('kid-1', 1, { name: 'Mia', account: linked }),
        freshProfile('kid-2', 1, { name: 'Leo' }),
      ],
      pending: { to: null, discard: true },
    });
    local.setItem(accountKey('kid-1'), '{"token":"a"}');
    local.setItem(accountKey('kid-2'), '{"token":"b"}');
    bootPlayers(local, new MemoryStorage(), ids(), 2);
    expect(local.getItem(accountKey('kid-1'))).toBeNull();
    expect(local.getItem(accountKey('kid-2'))).toBe('{"token":"b"}');
  });

  it('never moves a token into a bundle', () => {
    expect(isPlayerKey(accountKey('kid-1'))).toBe(false);
  });
});
