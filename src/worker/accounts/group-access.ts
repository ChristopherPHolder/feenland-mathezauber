import type { GrownUp } from './auth';
import { param, type Context } from './context';
import { groupOfUser } from './groups-db';
import { notFound } from './http';

/** The group a route names, if this grown-up runs it; any other group is a 404. */
export async function requireGroup(context: Context, user: GrownUp) {
  const group = await groupOfUser(context.db, param(context, 0), user.id);
  if (!group) throw notFound();
  return group;
}
