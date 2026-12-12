import type { AvatarSpec } from './avatar-spec';

/**
 * Players on this device (issue #514).
 *
 * Every game keeps its save in device storage under a `feenland.*` key. Those keys always hold
 * the save of the player who is playing now; every other player's saves wait, packed into one
 * bundle per player (`feenland.player.<id>`). Switching player swaps the bundles while the app
 * starts, before any service has read its save, so no game needs to know about players at all.
 *
 * A few keys belong to the device rather than to a player (language, calm motion, the
 * statistics switch, the drum timing calibration, playtest switches) and never move.
 *
 * "Just try it" plays as the `trial` player: its saves live in the same keys while it lasts and
 * are wiped when the child leaves it or closes the tab, so nothing from a trial is ever kept.
 */

export const REGISTRY_KEY = 'feenland.players';
export const BUNDLE_PREFIX = 'feenland.player.';
/**
 * A linked player's token and sync state (core/accounts/account-storage.ts), one device key per
 * player. Device keys never move into a bundle and never sync, so another player never sees it.
 */
export const ACCOUNT_PREFIX = 'feenland.device.account.';
/** The registry version this build writes. Version 1 (no account links) is read and upgraded. */
export const REGISTRY_VERSION = 2;
/** Session storage: marks the tab that is trying the game. A new tab or a restart ends the trial. */
export const TRIAL_MARK = 'feenland.trial';
export const TRIAL = 'trial';

/** Device settings that stay put whoever plays. */
const DEVICE_KEYS = new Set([
  REGISTRY_KEY,
  'feenland.locale',
  'feenland.calm-motion',
  'feenland.statistics-off',
  'feenland.drums-calibration.v1',
]);
const DEVICE_PREFIXES = [BUNDLE_PREFIX, 'feenland.playtest.', 'feenland.device.'];

/** Session keys that survive a player switch: the trial mark and the stale-build guard. */
const KEPT_SESSION_KEYS = new Set([TRIAL_MARK, 'feenland.stale-build-reload']);

export const PLAYER_COLOURS = [
  'red',
  'orange',
  'yellow',
  'green',
  'turquoise',
  'blue',
  'purple',
  'pink',
] as const;
export type PlayerColour = (typeof PLAYER_COLOURS)[number];
export type PlayerGender = 'girl' | 'boy';

/** A player who logged in: the account on the server this device's player belongs to. */
export interface PlayerAccountLink {
  /**
   * The player's id on the server. A linked player keeps it as their id on the device too, so a
   * guest upgraded to an account keeps its background id.
   */
  readonly playerId: string;
  /** `otter-427`; null for a grown-up's own player. */
  readonly username: string | null;
  readonly kind: 'child' | 'adult';
  /** The device key that keeps the player's token: `feenland.device.account.<id>`. */
  readonly tokenKey: string;
}

export function accountKey(id: string): string {
  return ACCOUNT_PREFIX + id;
}

/** Whether any player on this device ever logged in, so the account code is worth loading. */
export function hasAccounts(local: Storage | undefined): boolean {
  try {
    for (let index = 0; index < (local?.length ?? 0); index++) {
      if (local?.key(index)?.startsWith(ACCOUNT_PREFIX)) return true;
    }
  } catch {
    /* No storage: no accounts. */
  }
  return false;
}

export interface PlayerProfile {
  /** The background id, made on this device when the player was created and kept for good. */
  readonly id: string;
  readonly name: string;
  readonly age: number | null;
  readonly gender: PlayerGender | null;
  readonly colour: PlayerColour | null;
  readonly readAloud: boolean;
  readonly avatar: AvatarSpec | null;
  readonly createdAt: number;
  /** False for a player made from saves that predate players: they still pick a name. */
  readonly setUp: boolean;
  /** Set once the player logged in; null for a guest, who only plays on this device. */
  readonly account: PlayerAccountLink | null;
}

/** Who plays now: a player's id, `TRIAL`, or nobody yet (the start screen). */
export type ActivePlayer = string | null;

export interface PlayerRegistry {
  readonly version: typeof REGISTRY_VERSION;
  readonly active: ActivePlayer;
  readonly players: readonly PlayerProfile[];
  /** The creature the trial plays as. */
  readonly trialAvatar: AvatarSpec | null;
  /** A switch the next start carries out, before anything reads a save. */
  readonly pending?: { readonly to: ActivePlayer; readonly discard?: boolean };
}

export const EMPTY_REGISTRY: PlayerRegistry = {
  version: REGISTRY_VERSION,
  active: null,
  players: [],
  trialAvatar: null,
};

export function isPlayerKey(key: string): boolean {
  return (
    key.startsWith('feenland.') &&
    !DEVICE_KEYS.has(key) &&
    !DEVICE_PREFIXES.some((prefix) => key.startsWith(prefix))
  );
}

const CREATURES = new Set(['fairy', 'unicorn', 'dragon', 'otter']);
const HATS = new Set(['none', 'flower', 'crown', 'wizard', 'bow', 'cap', 'star']);
const HEX = /^#[0-9a-f]{6}$/i;

export function parseAvatar(stored: unknown): AvatarSpec | null {
  if (!stored || typeof stored !== 'object') return null;
  const value = stored as Record<string, unknown>;
  if (
    typeof value['creature'] !== 'string' ||
    !CREATURES.has(value['creature']) ||
    typeof value['body'] !== 'string' ||
    !HEX.test(value['body']) ||
    typeof value['accent'] !== 'string' ||
    !HEX.test(value['accent'])
  ) {
    return null;
  }
  const hat = typeof value['hat'] === 'string' && HATS.has(value['hat']) ? value['hat'] : 'none';
  return {
    creature: value['creature'] as AvatarSpec['creature'],
    body: value['body'],
    accent: value['accent'],
    hat: hat as AvatarSpec['hat'],
  };
}

function parseAccount(stored: unknown, id: string): PlayerAccountLink | null {
  if (!stored || typeof stored !== 'object') return null;
  const value = stored as Record<string, unknown>;
  const username = value['username'];
  if (value['playerId'] !== id || value['tokenKey'] !== accountKey(id)) return null;
  return {
    playerId: id,
    username: typeof username === 'string' && username ? username : null,
    kind: value['kind'] === 'adult' ? 'adult' : 'child',
    tokenKey: accountKey(id),
  };
}

function parseProfile(stored: unknown): PlayerProfile | null {
  if (!stored || typeof stored !== 'object') return null;
  const value = stored as Record<string, unknown>;
  const id = value['id'];
  if (typeof id !== 'string' || !id || id === TRIAL) return null;
  const age = value['age'];
  const gender = value['gender'];
  const colour = value['colour'];
  return {
    id,
    name: typeof value['name'] === 'string' ? value['name'].slice(0, 30) : '',
    age: typeof age === 'number' && Number.isInteger(age) && age >= 3 && age <= 99 ? age : null,
    gender: gender === 'girl' || gender === 'boy' ? gender : null,
    colour: PLAYER_COLOURS.find((name) => name === colour) ?? null,
    readAloud: value['readAloud'] !== false,
    avatar: parseAvatar(value['avatar']),
    createdAt: typeof value['createdAt'] === 'number' ? value['createdAt'] : 0,
    setUp: value['setUp'] !== false,
    account: parseAccount(value['account'], id),
  };
}

function parseActive(value: unknown, players: readonly PlayerProfile[]): ActivePlayer {
  if (value === TRIAL) return TRIAL;
  return typeof value === 'string' && players.some((player) => player.id === value) ? value : null;
}

/**
 * Reads a stored registry. Version 1 (before accounts) reads as version 2 with no player linked;
 * the next write stores it as version 2.
 */
export function parseRegistry(stored: unknown): PlayerRegistry | null {
  if (!stored || typeof stored !== 'object') return null;
  const value = stored as Record<string, unknown>;
  if (value['version'] !== 1 && value['version'] !== REGISTRY_VERSION) return null;
  const seen = new Set<string>();
  const players = (Array.isArray(value['players']) ? value['players'] : [])
    .map(parseProfile)
    .filter((player): player is PlayerProfile => {
      if (!player || seen.has(player.id)) return false;
      seen.add(player.id);
      return true;
    });
  const pending = value['pending'] as Record<string, unknown> | undefined;
  return {
    version: REGISTRY_VERSION,
    active: parseActive(value['active'], players),
    players,
    trialAvatar: parseAvatar(value['trialAvatar']),
    ...(pending && typeof pending === 'object'
      ? {
          pending: {
            to: parseActive(pending['to'], players),
            discard: pending['discard'] === true,
          },
        }
      : {}),
  };
}

export function readRegistry(local: Storage | undefined): PlayerRegistry | null {
  try {
    return parseRegistry(JSON.parse(local?.getItem(REGISTRY_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** A registry written by a later build than this one: leave it alone. */
function isNewerRegistry(local: Storage): boolean {
  try {
    const version = (JSON.parse(local.getItem(REGISTRY_KEY) ?? 'null') as { version?: unknown })
      ?.version;
    return typeof version === 'number' && version > REGISTRY_VERSION;
  } catch {
    return false;
  }
}

export function writeRegistry(local: Storage | undefined, registry: PlayerRegistry): boolean {
  try {
    local?.setItem(REGISTRY_KEY, JSON.stringify(registry));
    return true;
  } catch {
    return false;
  }
}

function storageKeys(storage: Storage): string[] {
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key !== null) keys.push(key);
  }
  return keys;
}

/** The saves of whoever plays now, as one bundle. */
export function packSaves(local: Storage): Record<string, string> {
  const bundle: Record<string, string> = {};
  for (const key of storageKeys(local).filter(isPlayerKey)) {
    const value = local.getItem(key);
    if (value !== null) bundle[key] = value;
  }
  return bundle;
}

export function readBundle(local: Storage, id: string): Record<string, string> {
  try {
    const stored = JSON.parse(local.getItem(BUNDLE_PREFIX + id) ?? 'null') as unknown;
    if (!stored || typeof stored !== 'object') return {};
    return Object.fromEntries(
      Object.entries(stored).filter(
        (entry): entry is [string, string] => isPlayerKey(entry[0]) && typeof entry[1] === 'string',
      ),
    );
  } catch {
    return {};
  }
}

/**
 * Runs once as the app starts, before Angular reads any save:
 *
 * - saves from before players existed become a guest player, who is asked for a name;
 * - a trial left behind in a closed tab is wiped;
 * - a switch asked for before the reload is carried out.
 *
 * Never throws: when storage refuses a write, the current player simply stays.
 */
export function bootPlayers(
  local: Storage | undefined,
  session: Storage | undefined,
  makeId: () => string,
  now: number,
): PlayerRegistry {
  if (!local) return EMPTY_REGISTRY;
  // An older tab of the app must never overwrite players a newer one saved.
  if (isNewerRegistry(local)) return EMPTY_REGISTRY;
  let registry = readRegistry(local);
  if (!registry) {
    registry = EMPTY_REGISTRY;
    if (storageKeys(local).some(isPlayerKey)) {
      const id = makeId();
      registry = { ...registry, active: id, players: [freshProfile(id, now, { setUp: false })] };
    }
    writeRegistry(local, registry);
  }
  let trialMarked = false;
  try {
    trialMarked = session?.getItem(TRIAL_MARK) === '1';
  } catch {
    trialMarked = false;
  }
  if (registry.active === TRIAL && !trialMarked && !registry.pending) {
    registry = { ...registry, pending: { to: null } };
  }
  if (!registry.pending) return registry;
  return carryOut(local, session, registry);
}

export function freshProfile(
  id: string,
  now: number,
  details: Partial<Omit<PlayerProfile, 'id' | 'createdAt'>> = {},
): PlayerProfile {
  return {
    id,
    name: '',
    age: null,
    gender: null,
    colour: null,
    readAloud: true,
    avatar: null,
    setUp: true,
    account: null,
    ...details,
    createdAt: now,
  };
}

function carryOut(
  local: Storage,
  session: Storage | undefined,
  registry: PlayerRegistry,
): PlayerRegistry {
  const pending = registry.pending!;
  const { active } = registry;
  const keepCurrent =
    !pending.discard && active !== null && active !== TRIAL && active !== pending.to;
  try {
    if (keepCurrent) local.setItem(BUNDLE_PREFIX + active, JSON.stringify(packSaves(local)));
  } catch {
    // No room for the bundle: stay with the current player rather than lose their saves.
    const unchanged = settle(registry);
    writeRegistry(local, unchanged);
    return unchanged;
  }
  if (active !== pending.to) {
    for (const key of storageKeys(local).filter(isPlayerKey)) local.removeItem(key);
    if (pending.to && pending.to !== TRIAL) {
      for (const [key, value] of Object.entries(readBundle(local, pending.to))) {
        try {
          local.setItem(key, value);
        } catch {
          /* A save that no longer fits starts fresh for this player. */
        }
      }
      local.removeItem(BUNDLE_PREFIX + pending.to);
    }
    clearSession(session);
  }
  if (pending.discard && active && active !== TRIAL) {
    local.removeItem(BUNDLE_PREFIX + active);
    local.removeItem(accountKey(active));
  }
  try {
    if (pending.to === TRIAL) session?.setItem(TRIAL_MARK, '1');
    else session?.removeItem(TRIAL_MARK);
  } catch {
    /* Without session storage the trial simply ends with the next start. */
  }
  const settled = settle(registry);
  const next: PlayerRegistry = {
    ...settled,
    active: pending.to,
    trialAvatar: pending.to === TRIAL ? registry.trialAvatar : null,
    players: pending.discard
      ? registry.players.filter((player) => player.id !== active)
      : registry.players,
  };
  writeRegistry(local, next);
  return next;
}

/** A round's receipt or a book trail belongs to the player who left; the next one starts clean. */
function clearSession(session: Storage | undefined) {
  if (!session) return;
  try {
    for (const key of storageKeys(session)) {
      if (key.startsWith('feenland.') && !KEPT_SESSION_KEYS.has(key)) session.removeItem(key);
    }
  } catch {
    /* Nothing to tidy. */
  }
}

/** The registry without its pending switch. */
function settle(registry: PlayerRegistry): PlayerRegistry {
  const { version, active, players, trialAvatar } = registry;
  return { version, active, players, trialAvatar };
}
