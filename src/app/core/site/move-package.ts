import {
  accountKey,
  BUNDLE_PREFIX,
  isNewerRegistry,
  isPlayerKey,
  packSaves,
  parseRegistry,
  type PlayerProfile,
  type PlayerRegistry,
  readBundle,
  readRegistry,
  REGISTRY_VERSION,
  storageKeys,
  TRIAL,
  writeRegistry,
} from '../players/player-storage';

/**
 * Moving a device's progress from the old address to scoluna.com (issue #597).
 *
 * Browser storage belongs to one address, so a family's guests, stars and settings stay behind
 * when the app moves. The old address packs everything into a move package and opens
 * scoluna.com/move with it in the link's fragment, which never reaches a server. The new
 * address unpacks it after a grown-up or child says yes. Nothing on the old address is ever
 * deleted, so a move that fails can simply be tried again.
 */
export interface MovePackage {
  readonly v: 1;
  /** Who played last on the old address; null when nobody (or only a trial) was playing. */
  readonly active: string | null;
  readonly players: readonly PlayerProfile[];
  /** Every player's saves, keyed by player id. */
  readonly bundles: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Linked players' login tokens and sync state, keyed by player id. */
  readonly accounts: Readonly<Record<string, string>>;
  /** Device settings that make the new address feel the same: language, calm motion and so on. */
  readonly device: Readonly<Record<string, string>>;
}

/** Device settings that come along, but never overwrite a choice already made on scoluna.com. */
const MOVING_DEVICE_KEYS = [
  'feenland.locale',
  'feenland.calm-motion',
  'feenland.statistics-off',
  'feenland.drums-calibration.v1',
] as const;

/** A move package bigger than this is refused rather than half-written. */
const MAX_PACKAGE_CHARS = 4_000_000;

/** Whether this device has anything worth moving: a player, or saves from before players. */
export function hasProgress(local: Storage | undefined): boolean {
  if (!local) return false;
  try {
    const registry = readRegistry(local);
    if (registry?.players.some((player) => player.id !== TRIAL)) return true;
    return storageKeys(local).some(isPlayerKey);
  } catch {
    return false;
  }
}

/** Everything the old address holds for its players, ready to travel. */
export function packForMove(local: Storage): MovePackage {
  const registry = readRegistry(local);
  const players = (registry?.players ?? []).filter((player) => player.id !== TRIAL);
  const active = registry?.active && registry.active !== TRIAL ? registry.active : null;
  const bundles: Record<string, Record<string, string>> = {};
  const accounts: Record<string, string> = {};
  for (const player of players) {
    bundles[player.id] = player.id === active ? packSaves(local) : readBundle(local, player.id);
    const token = local.getItem(accountKey(player.id));
    if (token !== null) accounts[player.id] = token;
  }
  const device: Record<string, string> = {};
  for (const key of MOVING_DEVICE_KEYS) {
    const value = local.getItem(key);
    if (value !== null) device[key] = value;
  }
  return { v: 1, active, players, bundles, accounts, device };
}

/** The package as link text: gzip and base64url when the browser can compress, JSON otherwise. */
export async function encodeMove(pack: MovePackage): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(pack));
  if (typeof CompressionStream === 'function') {
    const gzipped = await new Response(
      new Response(json).body!.pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer();
    return 'g' + toBase64Url(new Uint8Array(gzipped));
  }
  return 'j' + toBase64Url(json);
}

/** Reads link text back into a package; null for anything damaged, too big or not a package. */
export async function decodeMove(text: string): Promise<MovePackage | null> {
  if (text.length < 2 || text.length > MAX_PACKAGE_CHARS) return null;
  try {
    const bytes = fromBase64Url(text.slice(1));
    let json: string;
    if (text[0] === 'g') {
      const stream = new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip'));
      json = await new Response(stream).text();
    } else if (text[0] === 'j') {
      json = new TextDecoder().decode(bytes);
    } else {
      return null;
    }
    if (json.length > MAX_PACKAGE_CHARS) return null;
    return parsePackage(JSON.parse(json) as unknown);
  } catch {
    return null;
  }
}

export type MoveOutcome =
  | { readonly ok: true; readonly added: readonly PlayerProfile[]; readonly alreadyHere: number }
  | { readonly ok: false };

/**
 * Writes a package into scoluna.com's storage. A device that has never played here takes the
 * old address over whole, including who played last. A device that already has players here
 * keeps them and gains the players it lacks; a player already here (the same id, moved before)
 * is left as it is. When storage refuses a write, everything written is taken back.
 */
export function unpackMove(local: Storage, pack: MovePackage): MoveOutcome {
  if (isNewerRegistry(local)) return { ok: false };
  const current = readRegistry(local);
  const fresh = !current?.players.length && !storageKeys(local).some(isPlayerKey);
  const known = new Set((current?.players ?? []).map((player) => player.id));
  const added = pack.players.filter((player) => !known.has(player.id));
  const written: string[] = [];
  const write = (key: string, value: string) => {
    local.setItem(key, value);
    written.push(key);
  };
  try {
    for (const player of added) {
      write(BUNDLE_PREFIX + player.id, JSON.stringify(pack.bundles[player.id] ?? {}));
      const token = pack.accounts[player.id];
      if (token !== undefined && local.getItem(accountKey(player.id)) === null) {
        write(accountKey(player.id), token);
      }
    }
    for (const [key, value] of Object.entries(pack.device)) {
      if (local.getItem(key) === null) write(key, value);
    }
    const base: PlayerRegistry = current ?? {
      version: REGISTRY_VERSION,
      active: null,
      players: [],
      trialAvatar: null,
    };
    const registry: PlayerRegistry = fresh
      ? {
          ...base,
          active: null,
          players: added,
          ...(pack.active && added.some((player) => player.id === pack.active)
            ? { pending: { to: pack.active } }
            : {}),
        }
      : { ...base, players: [...base.players, ...added] };
    if (!writeRegistry(local, registry)) throw new Error('registry');
  } catch {
    for (const key of written) local.removeItem(key);
    if (current) writeRegistry(local, current);
    return { ok: false };
  }
  return { ok: true, added, alreadyHere: pack.players.length - added.length };
}

function parsePackage(value: unknown): MovePackage | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (raw['v'] !== 1) return null;
  // The registry parser checks every player profile the way a stored registry is checked.
  const registry = parseRegistry({
    version: REGISTRY_VERSION,
    active: null,
    players: raw['players'],
    trialAvatar: null,
  });
  if (!registry) return null;
  const players = registry.players.filter((player) => player.id !== TRIAL);
  const ids = new Set(players.map((player) => player.id));
  const bundles: Record<string, Record<string, string>> = {};
  for (const [id, bundle] of Object.entries(asRecord(raw['bundles']))) {
    if (!ids.has(id)) continue;
    bundles[id] = Object.fromEntries(
      Object.entries(asRecord(bundle)).filter(
        (entry): entry is [string, string] => isPlayerKey(entry[0]) && typeof entry[1] === 'string',
      ),
    );
  }
  const accounts: Record<string, string> = {};
  for (const [id, token] of Object.entries(asRecord(raw['accounts']))) {
    if (ids.has(id) && typeof token === 'string') {
      accounts[id] = token;
    }
  }
  const device: Record<string, string> = {};
  for (const key of MOVING_DEVICE_KEYS) {
    const setting = asRecord(raw['device'])[key];
    if (typeof setting === 'string') device[key] = setting;
  }
  const active = typeof raw['active'] === 'string' && ids.has(raw['active']) ? raw['active'] : null;
  return { v: 1, active, players, bundles, accounts, device };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
