import {
  isActive,
  ownPicks,
  parsePicksText,
  PICK_MS,
  type PracticePick,
} from '../../app/core/accounts/practice-picks';
import type { GrownUp } from './auth';
import type { Context } from './context';
import { requireGroup } from './group-access';
import { kidsOfGroups } from './groups-db';
import { json, notFound, readObject } from './http';
import { iso } from './rows';
import { levelStats, picksOf, writePicks } from './sync-db';
import { parsePracticeChange } from './validation';

/**
 * "Practise this week" (issue #637): the levels a grown-up picked for the kids of a group, and
 * which of them were played since. A grown-up sees and changes only their own group's picks.
 */

export async function getPractice(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  return json(await practiceOf(context, group.id));
}

/** `{ kids: { <kid id>: [<level id>, …] } }`; a kid who is not named keeps their picks. */
export async function setPractice(context: Context, user: GrownUp) {
  const group = await requireGroup(context, user);
  const change = parsePracticeChange(await readObject(context.request));
  const [kids, saved] = await Promise.all([
    kidsOfGroups(context.db, [group.id]),
    savedPicks(context, group.id),
  ]);
  const members = new Set(kids.map((kid) => kid.id));
  if ([...change.keys()].some((id) => !members.has(id))) throw notFound();
  await writePicks(
    context.db,
    group.id,
    [...change].map(([playerId, levels]) => ({
      playerId,
      picks: ownPicks(saved.get(playerId) ?? [], group.id, levels, context.now),
    })),
    context.now,
  );
  return json(await practiceOf(context, group.id));
}

async function savedPicks(context: Context, groupId: string) {
  const rows = await picksOf(context.db, groupId);
  return new Map(rows.map((row) => [row.player_id, parsePicksText(row.value)]));
}

async function practiceOf(context: Context, groupId: string) {
  const { db, now } = context;
  const [kids, saved, stats] = await Promise.all([
    kidsOfGroups(db, [groupId]),
    savedPicks(context, groupId),
    levelStats(db, groupId, now - PICK_MS, now),
  ]);
  return {
    kids: kids.map(({ id, name }) => {
      const mine = (pick: PracticePick) => pick.by === groupId && isActive(pick, now);
      return {
        id,
        name,
        picks: (saved.get(id) ?? []).filter(mine).map(({ level, at }) => {
          const last = stats.find((stat) => stat.player_id === id && stat.level === level);
          return {
            level,
            until: iso(at + PICK_MS),
            played: !!last && last.last_played_at >= at,
          };
        }),
      };
    }),
  };
}
