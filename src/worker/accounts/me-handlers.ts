import type { GrownUp } from './auth';
import type { Context } from './context';
import { deleteAccount } from './groups-db';
import { json, noContent, readObject } from './http';
import { issuePlayerToken, playerView } from './players';
import { adultPlayer, createAdultPlayer } from './players-db';
import { parseLabel } from './validation';

/** The grown-up's own player (to play along) and deleting the whole account. */

async function ownPlayer(context: Context, user: GrownUp) {
  return (
    (await adultPlayer(context.db, user.id)) ??
    (await createAdultPlayer(context.db, user.id, user.name, context.now))
  );
}

export async function getOwnPlayer(context: Context, user: GrownUp) {
  return json(await playerView(context.db, await ownPlayer(context, user)));
}

export async function ownPlayerToken(context: Context, user: GrownUp) {
  const label = parseLabel(await readObject(context.request));
  const player = await ownPlayer(context, user);
  const token = await issuePlayerToken(context.db, player.id, 'device', label, context.now);
  return json({ token, player: await playerView(context.db, player) });
}

const SESSION_COOKIES = [
  'better-auth.session_token',
  'better-auth.session_data',
  '__Secure-better-auth.session_token',
  '__Secure-better-auth.session_data',
];

export async function removeAccount(context: Context, user: GrownUp) {
  await deleteAccount(context.db, user.id);
  const response = noContent();
  for (const name of SESSION_COOKIES) {
    const secure = name.startsWith('__Secure-') ? '; Secure' : '';
    response.headers.append(
      'Set-Cookie',
      `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}`,
    );
  }
  return response;
}
