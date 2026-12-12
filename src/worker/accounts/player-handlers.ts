import {
  clearFailures,
  lockedFor,
  recordFailure,
  revokePlayerToken,
  usePairingCode,
} from './access-db';
import type { Context, SignedInPlayer } from './context';
import { ApiError, isObject, json, noContent, readObject } from './http';
import { hashPictures, verifyPictures, type PictureSequence } from './pictures';
import { issuePlayerToken, playerView } from './players';
import { childByUsername, playerById, setPictureHash, updatePlayer } from './players-db';
import { iso, type PlayerRow } from './rows';
import { addPlayEvents, currentRev, keyCounts, savesSince, writeSaves } from './sync-db';
import { sha256Hex } from './tokens';
import { isUsername } from './usernames';
import {
  CHILD_FIELDS,
  MAX_SAVE_BODY_BYTES,
  MAX_SAVE_KEYS_PER_PLAYER,
  parseKidFields,
  parseLabel,
  parsePictures,
  parsePlayEvents,
  parseSaveDocs,
  parseSince,
} from './validation';

/**
 * Endpoints for a signed-in player (a child, or a grown-up playing along), who presents
 * `Authorization: Bearer <token>`. A token reaches exactly one profile.
 */

/** Fields only a grown-up may change; a child sending one gets a 403 naming it. */
const GROWN_UP_ONLY = ['name', 'username', 'age', 'gender', 'classYear', 'birthMonth'];

function locked(seconds: number): ApiError {
  return new ApiError(429, 'locked', { retryAfter: seconds });
}

/** Checks a picture password against a username's lockout; throws on failure. */
async function checkPictures(
  context: Context,
  player: PlayerRow | null,
  username: string,
  pictures: PictureSequence,
) {
  const key = `user:${username}`;
  const wait = await lockedFor(context.db, key, context.now);
  if (wait > 0) throw locked(wait);
  if (await verifyPictures(pictures, player?.picture_hash ?? null)) {
    await clearFailures(context.db, key);
    return;
  }
  const lock = await recordFailure(context.db, key, context.now);
  if (lock > 0) throw locked(lock);
  throw new ApiError(401, 'wrong_login');
}

/** Pairing codes are tried per network: a client address is kept only as a hash. */
async function codeKey(request: Request) {
  return `code:${await sha256Hex(request.headers.get('CF-Connecting-IP') ?? 'unknown')}`;
}

/** `{ username, pictures }` or `{ code }` → `{ token, player }`. */
export async function login(context: Context) {
  const body = await readObject(context.request);
  const label = parseLabel(body);
  if (body['code'] !== undefined) {
    const code = body['code'];
    const key = await codeKey(context.request);
    const wait = await lockedFor(context.db, key, context.now);
    if (wait > 0) throw locked(wait);
    const playerId =
      typeof code === 'string' && /^\d{6}$/.test(code)
        ? await usePairingCode(context.db, code, context.now)
        : null;
    const player = playerId ? await playerById(context.db, playerId) : null;
    if (!player) {
      const lock = await recordFailure(context.db, key, context.now);
      if (lock > 0) throw locked(lock);
      throw new ApiError(401, 'wrong_code');
    }
    const token = await issuePlayerToken(context.db, player.id, 'device', label, context.now);
    return json({ token, player: await playerView(context.db, player) });
  }
  const username =
    typeof body['username'] === 'string' ? body['username'].trim().toLowerCase() : '';
  if (!isUsername(username)) throw new ApiError(400, 'invalid_username');
  const pictures = parsePictures(body['pictures']);
  const player = await childByUsername(context.db, username);
  await checkPictures(context, player, username, pictures);
  if (!player) throw new ApiError(401, 'wrong_login');
  const token = await issuePlayerToken(context.db, player.id, 'player', label, context.now);
  return json({ token, player: await playerView(context.db, player) });
}

export async function logout(context: Context, { tokenHash }: SignedInPlayer) {
  await revokePlayerToken(context.db, tokenHash, context.now);
  return noContent();
}

export async function me(context: Context, { player }: SignedInPlayer) {
  return json(await playerView(context.db, player));
}

/** A child changes how they look, the read-aloud switch, and their picture password. */
export async function updateMe(context: Context, { player }: SignedInPlayer) {
  const body = await readObject(context.request);
  const forbidden = GROWN_UP_ONLY.find((key) => body[key] !== undefined);
  if (forbidden) throw new ApiError(403, 'grown_up_only', { field: forbidden });
  const fields = parseKidFields(body, CHILD_FIELDS);
  let pictureHash: string | null = null;
  if (body['pictures'] !== undefined) {
    const change = body['pictures'];
    if (!isObject(change)) throw new ApiError(400, 'invalid_pictures');
    if (player.kind !== 'child' || !player.username) {
      throw new ApiError(400, 'no_picture_password');
    }
    const next = parsePictures(change['next']);
    const current = parsePictures(change['current']);
    try {
      await checkPictures(context, player, player.username, current);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'wrong_login') {
        throw new ApiError(403, 'wrong_pictures');
      }
      throw error;
    }
    pictureHash = await hashPictures(next);
  }
  if (Object.keys(fields).length > 0)
    await updatePlayer(context.db, player.id, fields, context.now);
  if (pictureHash) await setPictureHash(context.db, player.id, pictureHash, context.now);
  const updated = await playerById(context.db, player.id);
  if (!updated) throw new ApiError(401, 'invalid_token');
  return json(await playerView(context.db, updated));
}

export async function pullSaves(context: Context, { player }: SignedInPlayer) {
  const since = parseSince(context.url.searchParams.get('since'));
  const [docs, rev] = await Promise.all([
    savesSince(context.db, player.id, since),
    currentRev(context.db, player.id),
  ]);
  return json({
    docs: docs.map((d) => ({
      key: d.key,
      value: d.value,
      rev: d.rev,
      updatedAt: iso(d.updated_at),
    })),
    rev,
  });
}

export async function pushSaves(context: Context, { player }: SignedInPlayer) {
  const docs = parseSaveDocs(await readObject(context.request, MAX_SAVE_BODY_BYTES));
  if (docs.length === 0) return json({ rev: await currentRev(context.db, player.id), docs: [] });
  const { total, added } = await keyCounts(
    context.db,
    player.id,
    docs.map((d) => d.key),
  );
  if (total + added > MAX_SAVE_KEYS_PER_PLAYER) throw new ApiError(413, 'too_many_keys');
  const rev = await writeSaves(context.db, player.id, docs, context.now);
  return json({ rev, docs: docs.map(({ key }) => ({ key, rev })) });
}

export async function pushEvents(context: Context, { player }: SignedInPlayer) {
  const events = parsePlayEvents(await readObject(context.request), context.now);
  await addPlayEvents(context.db, player.id, events, context.now);
  return noContent();
}
