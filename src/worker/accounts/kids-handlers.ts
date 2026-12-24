import { clearFailures, createPairingCode, liveTokensOf, revokeTokenById } from './access-db';
import type { GrownUp } from './auth';
import { param, type Context } from './context';
import { detachKidFromUserGroups, removeKidFromUserGroups } from './groups-db';
import { ApiError, json, noContent, notFound, readObject } from './http';
import { hashPattern, newPattern } from './patterns';
import { issuePlayerToken, playerView } from './players';
import {
  canManageKid,
  playerById,
  setPatternHash,
  takenUsernames,
  updatePlayer,
} from './players-db';
import { iso, isoOrNull, toKid } from './rows';
import { playEventsOf, savesSince } from './sync-db';
import { pairingCode } from './tokens';
import { GROWN_UP_KID_FIELDS, parseKidFields, parseLabel } from './validation';

/**
 * Grown-up endpoints for one child. A grown-up reaches a child only through a group they own or
 * co-own; any other child is a 404, so ids from another family reveal nothing.
 */

const PAIRING_MS = 10 * 60_000;

async function requireKid(context: Context, user: GrownUp) {
  const id = param(context, 0);
  if (!(await canManageKid(context.db, user.id, id))) throw notFound();
  const kid = await playerById(context.db, id);
  if (!kid) throw notFound();
  return kid;
}

export async function updateKid(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  const fields = parseKidFields(await readObject(context.request), GROWN_UP_KID_FIELDS);
  if (fields.username !== undefined && fields.username !== kid.username) {
    if ((await takenUsernames(context.db, [fields.username])).size > 0) {
      throw new ApiError(409, 'username_taken');
    }
  }
  try {
    await updatePlayer(context.db, kid.id, fields, context.now);
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) {
      throw new ApiError(409, 'username_taken');
    }
    throw error;
  }
  const updated = await playerById(context.db, kid.id);
  if (!updated) throw notFound();
  return json(toKid(updated));
}

export async function removeKid(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  await removeKidFromUserGroups(context.db, user.id, kid.id);
  return noContent();
}

/** Lets go of a kid without deleting them: they leave this grown-up's groups only. */
export async function detachKid(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  await detachKidFromUserGroups(context.db, user.id, kid.id);
  return noContent();
}

/** A new random pattern lock; also lifts a lockout, since a grown-up is helping. */
export async function resetPattern(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  const pattern = newPattern();
  await setPatternHash(context.db, kid.id, await hashPattern(pattern), context.now);
  if (kid.username) await clearFailures(context.db, `user:${kid.username}`);
  return json({ pattern });
}

/** Everything stored about a child, in the sync format. */
export async function exportKid(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  const [player, saves, events] = await Promise.all([
    playerView(context.db, kid),
    savesSince(context.db, kid.id, 0),
    playEventsOf(context.db, kid.id),
  ]);
  return json({
    format: 'feenland-player',
    version: 1,
    exportedAt: iso(context.now),
    player,
    saves: saves.map((s) => ({
      key: s.key,
      value: s.value,
      rev: s.rev,
      updatedAt: iso(s.updated_at),
    })),
    events: events.map((e) => ({
      game: e.game,
      level: e.level,
      startedAt: iso(e.started_at),
      seconds: e.seconds,
      correct: e.correct,
      mistakes: e.mistakes,
      stars: e.stars,
    })),
  });
}

/** Signs the child in on the device the grown-up is holding. */
export async function kidToken(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  const label = parseLabel(await readObject(context.request));
  const token = await issuePlayerToken(context.db, kid.id, 'device', label, context.now);
  return json({ token, player: await playerView(context.db, kid) });
}

export async function listKidTokens(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  const tokens = await liveTokensOf(context.db, kid.id);
  return json({
    tokens: tokens.map((t) => ({
      id: t.id,
      kind: t.kind,
      label: t.label,
      createdAt: iso(t.created_at),
      lastUsedAt: isoOrNull(t.last_used_at),
    })),
  });
}

export async function revokeKidToken(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  if (!(await revokeTokenById(context.db, kid.id, param(context, 1), context.now))) {
    throw notFound();
  }
  return noContent();
}

/** A 6-digit code another device can enter once, within 10 minutes, to sign this child in. */
export async function kidPairing(context: Context, user: GrownUp) {
  const kid = await requireKid(context, user);
  const expiresAt = context.now + PAIRING_MS;
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = pairingCode();
    const stored = await createPairingCode(
      context.db,
      { code, playerId: kid.id, userId: user.id, expiresAt },
      context.now,
    );
    if (stored) return json({ code, expiresAt: iso(expiresAt) });
  }
  throw new ApiError(503, 'try_again');
}
