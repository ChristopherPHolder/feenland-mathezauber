import type { Kid, Player } from '../../app/core/accounts/accounts-api';
import { createPlayerToken, type PlayerTokenKind } from './access-db';
import type { D1Database } from './db';
import { ApiError } from './http';
import { hashPictures, randomPictures, type PictureSequence } from './pictures';
import {
  insertChildren,
  playerById,
  playerGroups,
  takenIds,
  takenUsernames,
  type NewChildRow,
} from './players-db';
import { toKid, toPlayer, type PlayerRow } from './rows';
import { newToken, sha256Hex } from './tokens';
import { randomUsername } from './usernames';
import type { NewKid } from './validation';

/** Player operations that span several tables: the views, new children, new tokens. */

export async function playerView(db: D1Database, player: PlayerRow): Promise<Player> {
  return toPlayer(player, player.kind === 'child' ? await playerGroups(db, player.id) : []);
}

/** Hands out a new bearer token for one player; only its hash is kept. */
export async function issuePlayerToken(
  db: D1Database,
  playerId: string,
  kind: PlayerTokenKind,
  label: string,
  now: number,
): Promise<string> {
  const token = newToken();
  await createPlayerToken(db, { hash: await sha256Hex(token), playerId, kind, label }, now);
  return token;
}

/** `count` usernames that are free now, drawn at random. */
async function freeUsernames(db: D1Database, count: number): Promise<string[]> {
  const picked = new Set<string>();
  for (let round = 0; picked.size < count; round++) {
    if (round > 20) throw new Error('no free usernames');
    // Three digits give 27,000 names; after a few crowded rounds, four digits take over.
    const digits = round < 5 ? 3 : 4;
    const candidates = Array.from({ length: (count - picked.size) * 2 }, () =>
      randomUsername(digits),
    ).filter((name) => !picked.has(name));
    const taken = await takenUsernames(db, candidates);
    for (const name of candidates) {
      if (!taken.has(name) && picked.size < count) picked.add(name);
    }
  }
  return [...picked];
}

const isUniqueViolation = (error: unknown) =>
  error instanceof Error && /UNIQUE constraint failed/i.test(error.message);

/**
 * Creates children in a group, each with a fresh username and picture password. A kid may bring
 * its own id: a guest's background id, so its saves stay attached when it gets an account.
 */
export async function createChildren(
  db: D1Database,
  groupId: string,
  kids: readonly NewKid[],
  now: number,
): Promise<(Kid & { pictures: PictureSequence })[]> {
  const taken = await takenIds(
    db,
    kids.flatMap((kid) => (kid.id ? [kid.id] : [])),
  );
  const clash = kids.find((kid) => kid.id && taken.has(kid.id));
  if (clash?.id) throw new ApiError(409, 'id_taken', { id: clash.id });

  const pictures = kids.map(() => randomPictures());
  const hashes = await Promise.all(pictures.map((sequence) => hashPictures(sequence)));
  const ids = kids.map((kid) => kid.id ?? crypto.randomUUID());
  for (let attempt = 0; ; attempt++) {
    const usernames = await freeUsernames(db, kids.length);
    const rows: NewChildRow[] = kids.map((kid, i) => ({
      id: ids[i] ?? crypto.randomUUID(),
      username: usernames[i] ?? '',
      pictureHash: hashes[i] ?? '',
      fields: kid,
    }));
    try {
      await insertChildren(db, groupId, rows, now);
      break;
    } catch (error) {
      // Another request took a username between the check and the insert: draw again. An id
      // that appeared meanwhile is a clash the caller must hear about.
      if (!isUniqueViolation(error) || attempt >= 2) throw error;
      const nowTaken = await takenIds(db, ids);
      const clashId = ids.find((id) => nowTaken.has(id));
      if (clashId) throw new ApiError(409, 'id_taken', { id: clashId });
    }
  }
  const created = await Promise.all(ids.map((id) => playerById(db, id)));
  return created.map((player, i) => {
    if (!player) throw new Error('child missing after insert');
    return { ...toKid(player), pictures: pictures[i] ?? [0, 1, 2] };
  });
}
