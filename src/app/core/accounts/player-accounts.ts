import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { defaultAvatar } from '../players/player-colours';
import { accountKey, parseAvatar, PLAYER_COLOURS } from '../players/player-storage';
import { Players } from '../players/players';
import type { AvatarSpec } from '../players/avatar-spec';
import type { PlayerProfile } from '../players/player-storage';
import type { Colour, Player } from './accounts-api';
import {
  type ClassroomDevice,
  newAccountRecord,
  pushed,
  readAccount,
  readClassroom,
  writeAccount,
  writeClassroom,
} from './account-storage';
import { AccountsClient } from './accounts-client';
import { guestSaves, guestsOf, needsName, uploadSaves } from './guest-saves';
import { SavesSync } from './saves-sync';

/** How long a switch waits for the next player's saves before it goes ahead without them. */
export const PULL_WAIT_MS = 5000;

export type LoginOutcome =
  | { readonly kind: 'ok' }
  | { readonly kind: 'wrong' }
  | { readonly kind: 'locked'; readonly seconds: number }
  | { readonly kind: 'offline' }
  | { readonly kind: 'error' }
  /** A first login on a device with guests: may one of them bring their stars along? */
  | { readonly kind: 'bring'; readonly offer: BringOffer };

export type LogoutOutcome = 'ok' | 'offline';

/**
 * A child logged in for the first time on a device with guests, and their account has no saves
 * yet: they may bring one guest's stars along. Nothing has changed on the device so far.
 */
export interface BringOffer {
  readonly token: string;
  readonly player: Player;
  /** The guests who could be this child, with saves to bring. */
  readonly guests: readonly PlayerProfile[];
}

export type BringOutcome = 'ok' | 'offline' | 'gone';

/**
 * Players with an account (issue #514, docs/architecture/players.md): a child logs in with a
 * username and pattern lock, becomes a player on this device under their account's id, and
 * their saves follow them. Also the classroom device mode, where a class's roster replaces the
 * device's own players.
 */
@Service()
export class PlayerAccounts {
  private readonly document = inject(DOCUMENT);
  private readonly players = inject(Players);
  private readonly client = inject(AccountsClient);
  private readonly sync = inject(SavesSync);
  private readonly classroomState = signal<ClassroomDevice | null>(readClassroom(this.local()));

  /** The account of the player who plays now, if they logged in. */
  readonly link = computed(() => this.players.current()?.account ?? null);
  /** Set when this device belongs to a classroom: the picker shows the class. */
  readonly classroom = this.classroomState.asReadonly();

  /** A child's pattern-lock login. On success the app restarts as that child at `next`. */
  async logIn(username: string, pattern: readonly number[], next = '/'): Promise<LoginOutcome> {
    const result = await this.client.login({ username, pattern });
    if (!result.ok) {
      if (result.status === 429) return { kind: 'locked', seconds: result.retryAfter ?? 900 };
      if (result.status === 401 || result.status === 400) return { kind: 'wrong' };
      return { kind: result.status === 0 ? 'offline' : 'error' };
    }
    const { token, player } = result.value;
    const offer = await this.bringOffer(token, player);
    if (offer) return { kind: 'bring', offer };
    await this.signIn(token, player, next);
    return { kind: 'ok' };
  }

  /**
   * Makes a server player a player on this device and plays as them, restarting at `next`.
   * Also for tokens a grown-up hands out (`POST /api/kids/:id/token`, `/api/me/player/token`)
   * and for a guest upgraded under its own id: that guest keeps its saves, which then upload.
   */
  async signIn(token: string, player: Player, next = '/') {
    this.linkHere(token, player);
    await this.switchTo(player.id, next);
  }

  /**
   * Links a server player to this device without playing as them: their token goes into their
   * device key and they join (or, a guest under the same id, stay in) the device's players with
   * their saves. A grown-up keeping guests' progress links each guest this way.
   */
  linkHere(token: string, player: Player) {
    const local = this.local();
    const before = readAccount(local, player.id);
    if (before?.token && before.token !== token) void this.client.logout(before.token);
    writeAccount(local, before ? { ...before, token } : newAccountRecord(player.id, token));
    const colour = PLAYER_COLOURS.find((name) => name === player.colour) ?? null;
    this.players.addLinked(player.id, {
      name: player.name.slice(0, 30),
      age: player.age,
      gender: player.gender,
      colour,
      readAloud: player.readAloud,
      avatar:
        parseAvatar(player.avatar) ??
        this.players.players().find((known) => known.id === player.id)?.avatar ??
        defaultAvatar(colour),
      account: {
        playerId: player.id,
        username: player.username,
        kind: player.kind,
        tokenKey: accountKey(player.id),
      },
    });
  }

  /**
   * The child said yes: the guest's saves go to their account, then the account's player takes
   * the guest's place on the device and the app restarts as them. The guest's look comes along
   * when the account has none yet. Offline, nothing on the device changes (`offline`).
   */
  async bringGuest(offer: BringOffer, guestId: string, next = '/'): Promise<BringOutcome> {
    const guest = this.bringable(offer.player).find((candidate) => candidate.id === guestId);
    const local = this.local();
    if (!guest || !local) return 'gone';
    const playing = this.players.active() === guest.id;
    const upload = await uploadSaves(
      this.client,
      offer.token,
      guestSaves(local, guest.id, playing),
    );
    if (upload.status !== 'done') return upload.status === 'offline' ? 'offline' : 'gone';
    let player = offer.player;
    if (!player.avatar && guest.avatar) {
      const looked = await this.client.updateMe(offer.token, {
        avatar: guest.avatar,
        colour: player.colour ?? guest.colour,
      });
      if (looked.ok) player = looked.value;
    }
    if (!this.players.adoptGuest(guest.id, player.id, {})) return 'gone';
    writeAccount(local, pushed(newAccountRecord(player.id, offer.token), upload.sent));
    await this.signIn(offer.token, player, next);
    return 'ok';
  }

  /**
   * Whether a child who just logged in may bring a guest's stars along: only the first time on
   * this device, never on a classroom device, only into an account without saves (progress on
   * the server is never overwritten), and only from guests with saves; the saves from before
   * players existed count too, though nobody has named them yet.
   */
  private async bringOffer(token: string, player: Player): Promise<BringOffer | null> {
    if (this.classroom()) return null;
    const guests = this.bringable(player);
    if (!guests.length) return null;
    const saves = await this.client.pullSaves(token, 0);
    if (!saves.ok || saves.value.docs.some((doc) => doc.value !== null)) return null;
    return { token, player, guests };
  }

  private bringable(player: Player): PlayerProfile[] {
    const local = this.local();
    if (!local || player.kind !== 'child') return [];
    if (this.players.players().some((candidate) => candidate.id === player.id)) return [];
    return guestsOf(this.players.players()).filter(
      (guest) =>
        (guest.setUp === false || !needsName(guest)) &&
        guestSaves(local, guest.id, this.players.active() === guest.id).length > 0,
    );
  }

  /**
   * Plays as another player on this device. A linked player's saves are fetched first (for a
   * few seconds at most), and what the player who leaves still has to send goes out.
   */
  async switchTo(id: string | null, next = '/') {
    const target = id ? this.players.players().find((player) => player.id === id) : null;
    await withTimeout(
      Promise.all([
        this.link() && this.players.active() !== id ? this.sync.flush() : null,
        target?.account ? this.sync.pullInto(target.id) : null,
      ]),
      PULL_WAIT_MS,
    );
    this.players.switchTo(id, next);
  }

  /**
   * Logs the playing player out: sends what is left, revokes the token and removes their copy
   * from this device (their saves live on the server; they log in again to get them back).
   * Without a connection nothing happens and it resolves `offline`, so no star is lost.
   */
  async logOut(): Promise<LogoutOutcome> {
    const player = this.players.current();
    if (!player?.account) return 'ok';
    const record = readAccount(this.local(), player.id);
    const sent = await this.sync.flush();
    if (sent === 'offline') return 'offline';
    if (record?.token) await withTimeout(this.client.logout(record.token), PULL_WAIT_MS);
    this.players.remove(player.id);
    return 'ok';
  }

  /**
   * Forgets a player on this device: signs their token out when there is a connection (best
   * effort) and removes their copy here. Their saves stay on the server (issue #610).
   */
  async forgetHere(id: string): Promise<void> {
    if (!this.players.players().some((player) => player.id === id)) return;
    // Playing now: send what is left first, as logging out does, so no star is lost.
    if (this.players.current()?.id === id) await this.sync.flush().catch(() => undefined);
    const token = readAccount(this.local(), id)?.token;
    if (token) await withTimeout(this.client.logout(token), PULL_WAIT_MS).catch(() => undefined);
    this.players.remove(id);
  }

  /**
   * Sends what a child changed about their look to their account, quietly: the device keeps the
   * change either way. A child changes only their own look; a grown-up changes the rest.
   */
  async updateLook(change: { readonly avatar: AvatarSpec | null; readonly colour: Colour | null }) {
    const player = this.players.current();
    const token = player?.account ? readAccount(this.local(), player.id)?.token : null;
    if (token) await this.client.updateMe(token, change);
  }

  /** Whether the server stopped accepting this player's token: they log in again. */
  needsLogIn(id: string): boolean {
    const player = this.players.players().find((candidate) => candidate.id === id);
    return !!player?.account && !readAccount(this.local(), id)?.token;
  }

  /**
   * Makes this device a classroom device with a token from a grown-up's "use this device for the
   * class" (`POST /api/groups/:id/device`). Resolves false when the token does not work.
   */
  async pairDevice(token: string): Promise<'ok' | 'invalid' | 'offline'> {
    const result = await this.client.roster(token);
    if (!result.ok) return result.status === 0 ? 'offline' : 'invalid';
    if (!result.value?.group) return 'invalid';
    this.saveClassroom({ token, ...rosterOf(result.value) });
    return 'ok';
  }

  /** Fetches the class list again; without a connection the last one stays. */
  async refreshRoster(): Promise<void> {
    const device = this.classroomState();
    if (!device) return;
    const result = await this.client.roster(device.token);
    if (!result.ok) {
      if (result.status === 401) this.saveClassroom(null);
      return;
    }
    if (result.value?.group) this.saveClassroom({ token: device.token, ...rosterOf(result.value) });
  }

  forgetDevice() {
    this.saveClassroom(null);
  }

  private saveClassroom(device: ClassroomDevice | null) {
    writeClassroom(this.local(), device);
    this.classroomState.set(device);
  }

  private local(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}

function rosterOf(roster: {
  group: { id: string; name: string };
  kids: readonly { id: string; name: string; username: string; avatar: unknown }[];
}): Omit<ClassroomDevice, 'token'> {
  return {
    group: { id: roster.group.id, name: roster.group.name },
    kids: roster.kids.map((kid) => ({
      id: kid.id,
      name: kid.name,
      username: kid.username,
      avatar: parseAvatar(kid.avatar),
    })),
  };
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T | undefined> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(undefined), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(undefined);
      },
    );
  });
}
