import { computed, inject, Service, signal } from '@angular/core';
import { accountsFetch, AccountsError } from './accounts-http';
import { GrownUpApi } from './grown-up-api';

/** The signed-in grown-up, as Better Auth's session says. */
export interface GrownUp {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

/** `unknown` until the first session check answers. */
export type GrownUpStatus = 'unknown' | 'signed-out' | 'signed-in';

/** Better Auth needs at least this many characters (`MIN_PASSWORD_LENGTH` in the Worker). */
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

const AUTH = '/api/auth';

interface SessionBody {
  readonly user?: { readonly id?: unknown; readonly name?: unknown; readonly email?: unknown };
}

/**
 * The grown-up session (issue #514): a parent or a teacher signed in with email and password
 * through Better Auth at `/api/auth/*`. The session lives in an HTTP-only cookie, so the app only
 * ever knows who is signed in by asking (`ready()` / `refresh()`).
 *
 * Kids are never signed in here; their player tokens belong to the player session.
 */
@Service()
export class GrownUps {
  private readonly api = inject(GrownUpApi);
  private readonly state = signal<{ status: GrownUpStatus; user: GrownUp | null }>({
    status: 'unknown',
    user: null,
  });
  private checking: Promise<GrownUp | null> | null = null;

  readonly status = computed(() => this.state().status);
  readonly user = computed(() => this.state().user);
  readonly signedIn = computed(() => this.status() === 'signed-in');

  /** Who is signed in, asking the server once per app start. */
  ready(): Promise<GrownUp | null> {
    if (this.status() !== 'unknown') return Promise.resolve(this.user());
    return (this.checking ??= this.refresh());
  }

  /** Asks the server again. Offline or with accounts unavailable, nobody is signed in. */
  async refresh(): Promise<GrownUp | null> {
    try {
      const body = await accountsFetch<SessionBody | null>('GET', `${AUTH}/get-session`);
      return this.settle(toGrownUp(body));
    } catch {
      return this.settle(null);
    } finally {
      this.checking = null;
    }
  }

  /** Creates the account and signs in (Better Auth's `autoSignIn`). */
  async signUp(details: { name: string; email: string; password: string }): Promise<GrownUp> {
    const body = await accountsFetch<SessionBody>('POST', `${AUTH}/sign-up/email`, {
      name: details.name.trim(),
      email: details.email.trim(),
      password: details.password,
    });
    return this.signedInAs(body);
  }

  async signIn(details: { email: string; password: string }): Promise<GrownUp> {
    const body = await accountsFetch<SessionBody>('POST', `${AUTH}/sign-in/email`, {
      email: details.email.trim(),
      password: details.password,
    });
    return this.signedInAs(body);
  }

  async signOut(): Promise<void> {
    try {
      await accountsFetch<unknown>('POST', `${AUTH}/sign-out`);
    } finally {
      this.settle(null);
    }
  }

  /** Deletes the account, the grown-up's own player and every group nobody else co-owns. */
  async deleteAccount(): Promise<void> {
    await this.api.deleteAccount();
    this.settle(null);
  }

  private signedInAs(body: SessionBody): GrownUp {
    const user = toGrownUp(body);
    if (!user) throw new AccountsError(500, 'server_error');
    this.settle(user);
    return user;
  }

  private settle(user: GrownUp | null): GrownUp | null {
    this.state.set({ status: user ? 'signed-in' : 'signed-out', user });
    return user;
  }
}

function toGrownUp(body: SessionBody | null): GrownUp | null {
  const user = body?.user;
  if (!user || typeof user.id !== 'string') return null;
  return {
    id: user.id,
    name: typeof user.name === 'string' ? user.name : '',
    email: typeof user.email === 'string' ? user.email : '',
  };
}
