import { describe, expect, it } from 'vite-plus/test';
import {
  accountKey,
  bootPlayers,
  BUNDLE_PREFIX,
  freshProfile,
  type PlayerRegistry,
  readRegistry,
  REGISTRY_KEY,
  REGISTRY_VERSION,
  TRIAL,
  writeRegistry,
} from '../players/player-storage';
import { decodeMove, encodeMove, hasProgress, packForMove, unpackMove } from './move-package';

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();
  failAfter = Infinity;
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
    if (this.failAfter-- <= 0) throw new DOMException('full', 'QuotaExceededError');
    this.items.set(key, value);
  }
  entries() {
    return Object.fromEntries(this.items);
  }
}

const mia = freshProfile('mia-id', 1, { name: 'Mia' });
const leo = {
  ...freshProfile('leo-id', 2, { name: 'Leo' }),
  account: {
    playerId: 'leo-id',
    username: 'otter-427',
    kind: 'child',
    tokenKey: accountKey('leo-id'),
  },
} as const;

/** The old address: Mia plays now, Leo's saves wait in his bundle and he has a login token. */
function oldAddress() {
  const local = new MemoryStorage();
  const registry: PlayerRegistry = {
    version: REGISTRY_VERSION,
    active: mia.id,
    players: [mia, leo],
    trialAvatar: null,
  };
  writeRegistry(local, registry);
  local.setItem('feenland.progress', '{"stars":7}');
  local.setItem('feenland.castle-campaign.v1', '{"wave":3}');
  local.setItem(BUNDLE_PREFIX + leo.id, JSON.stringify({ 'feenland.progress': '{"stars":2}' }));
  local.setItem(accountKey(leo.id), '{"token":"t"}');
  local.setItem('feenland.locale', 'de');
  local.setItem('feenland.device.move-notice-later', '123');
  return local;
}

describe('the move to scoluna.com', () => {
  it('knows whether a device has progress to move', () => {
    expect(hasProgress(new MemoryStorage())).toBe(false);
    expect(hasProgress(oldAddress())).toBe(true);
    const oldSaves = new MemoryStorage();
    oldSaves.setItem('feenland.progress', '{}');
    expect(hasProgress(oldSaves)).toBe(true);
  });

  it('carries every player, their saves, tokens and the language through a link', async () => {
    const source = oldAddress();
    const before = source.entries();
    const text = await encodeMove(packForMove(source));
    expect(text).toMatch(/^[gj][\w-]+$/);
    // Packing never changes the old address.
    expect(source.entries()).toEqual(before);

    const target = new MemoryStorage();
    const outcome = unpackMove(target, (await decodeMove(text))!);
    expect(outcome).toEqual({ ok: true, added: [mia, leo], alreadyHere: 0 });
    expect(target.getItem('feenland.locale')).toBe('de');
    expect(target.getItem(accountKey(leo.id))).toBe('{"token":"t"}');
    expect(target.getItem('feenland.device.move-notice-later')).toBeNull();

    // The next start on scoluna.com picks Mia up where she left off.
    const registry = bootPlayers(target, undefined, () => 'new', 5);
    expect(registry.active).toBe(mia.id);
    expect(registry.players.map((player) => player.name)).toEqual(['Mia', 'Leo']);
    expect(target.getItem('feenland.progress')).toBe('{"stars":7}');
    expect(target.getItem('feenland.castle-campaign.v1')).toBe('{"wave":3}');
    expect(JSON.parse(target.getItem(BUNDLE_PREFIX + leo.id)!)).toEqual({
      'feenland.progress': '{"stars":2}',
    });
  });

  it('adds only missing players to a device that already plays on scoluna.com', async () => {
    const target = new MemoryStorage();
    const sam = freshProfile('sam-id', 3, { name: 'Sam' });
    writeRegistry(target, {
      version: REGISTRY_VERSION,
      active: sam.id,
      players: [sam, leo],
      trialAvatar: null,
    });
    target.setItem('feenland.progress', '{"stars":1}');
    target.setItem('feenland.locale', 'fr');

    const pack = (await decodeMove(await encodeMove(packForMove(oldAddress()))))!;
    expect(unpackMove(target, pack)).toEqual({ ok: true, added: [mia], alreadyHere: 1 });
    const registry = readRegistry(target)!;
    expect(registry.active).toBe(sam.id);
    expect(registry.pending).toBeUndefined();
    expect(registry.players.map((player) => player.name)).toEqual(['Sam', 'Leo', 'Mia']);
    // Sam's live saves and the language chosen here stay.
    expect(target.getItem('feenland.progress')).toBe('{"stars":1}');
    expect(target.getItem('feenland.locale')).toBe('fr');
    expect(JSON.parse(target.getItem(BUNDLE_PREFIX + mia.id)!)).toEqual({
      'feenland.progress': '{"stars":7}',
      'feenland.castle-campaign.v1': '{"wave":3}',
    });
  });

  it('takes every write back when storage runs out of room', async () => {
    const target = new MemoryStorage();
    target.failAfter = 2;
    const pack = (await decodeMove(await encodeMove(packForMove(oldAddress()))))!;
    expect(unpackMove(target, pack)).toEqual({ ok: false });
    expect(target.length).toBe(0);
  });

  it('leaves a trial behind and refuses damaged or foreign links', async () => {
    const source = new MemoryStorage();
    writeRegistry(source, {
      version: REGISTRY_VERSION,
      active: TRIAL,
      players: [mia],
      trialAvatar: null,
    });
    source.setItem('feenland.progress', '{"trial":true}');
    source.setItem(BUNDLE_PREFIX + mia.id, JSON.stringify({ 'feenland.progress': '{"stars":7}' }));
    const pack = packForMove(source);
    expect(pack.active).toBeNull();
    expect(pack.bundles[mia.id]).toEqual({ 'feenland.progress': '{"stars":7}' });

    expect(await decodeMove('')).toBeNull();
    expect(await decodeMove('gnot-gzip')).toBeNull();
    expect(await decodeMove('j' + btoa('{"v":2}'))).toBeNull();
    const sneaky = btoa(
      JSON.stringify({
        v: 1,
        active: 'x',
        players: [mia],
        bundles: { [mia.id]: { [REGISTRY_KEY]: '{}', 'feenland.progress': '{}' } },
        accounts: { stranger: 'token' },
        device: { 'feenland.players': '{}' },
      }),
    );
    expect(await decodeMove('j' + sneaky)).toEqual({
      v: 1,
      active: null,
      players: [mia],
      bundles: { [mia.id]: { 'feenland.progress': '{}' } },
      accounts: {},
      device: {},
    });
  });
});
