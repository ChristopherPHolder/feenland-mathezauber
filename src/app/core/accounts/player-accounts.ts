import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { defaultAvatar } from '../players/player-colours';
import { accountKey, parseAvatar, PLAYER_COLOURS } from '../players/player-storage';
import { Players } from '../players/players';
import type { AvatarSpec } from '../players/avatar-spec';
import type { Colour, Player } from './accounts-api';
import {
  type ClassroomDevice,
  newAccountRecord,
  readAccount,
  readClassroom,
  writeAccount,
  writeClassroom,
} from './account-storage';
import { AccountsClient } from './accounts-client';
import { SavesSync } from './saves-sync';

/** How long a switch waits for the next player's saves before it goes ahead without them. */
export const PULL_WAIT_MS = 5000;

export type LoginOutcome =
  | { readonly kind: 'ok' }
  | { readonly kind: 'wrong' }
  | { readonly kind: 'locked'; readonly seconds: number }
  | { readonly kind: 'offline' }
  | { readonly kind: 'error' };

export type LogoutOutcome = 'ok' | 'offline';

/**
 * Players with an account (issue #514, docs/architecture/players.md): a child logs in with a
 * username and picture password, becomes a player on this device under their account's id, and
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

  /** A child's picture-password login. On success the app restarts as that child at `next`. */
  async logIn(username: string, pictures: readonly number[], next = '/'): Promise<LoginOutcome> {
    const result = await this.client.login({ username, pictures });
    if (!result.ok) {
      if (result.status === 429) return { kind: 'locked', seconds: result.retryAfter ?? 900 };
      if (result.status === 401 || result.status === 400) return { kind: 'wrong' };
      return { kind: result.status === 0 ? 'offline' : 'error' };
    }
    await this.signIn(result.value.token, result.value.player, next);
    return { kind: 'ok' };
  }

  /**
   * Makes a server player a player on this device and plays as them, restarting at `next`.
   * Also for tokens a grown-up hands out (`POST /api/kids/:id/token`, `/api/me/player/token`)
   * and for a guest upgraded under its own id: that guest keeps its saves, which then upload.
   */
  async signIn(token: string, player: Player, next = '/') {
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
      avatar: parseAvatar(player.avatar) ?? defaultAvatar(colour),
      account: {
        playerId: player.id,
        username: player.username,
        kind: player.kind,
        tokenKey: accountKey(player.id),
      },
    });
    await this.switchTo(player.id, next);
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
