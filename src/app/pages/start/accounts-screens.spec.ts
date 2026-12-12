import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it } from 'vite-plus/test';
import {
  newAccountRecord,
  readClassroom,
  writeAccount,
  writeClassroom,
} from '../../core/accounts/account-storage';
import { ACCOUNTS_FETCH } from '../../core/accounts/accounts-client';
import {
  type FakeCall,
  FakeAccountsFetch,
  type FakeReply,
  serverPlayer,
} from '../../core/accounts/fake-accounts-fetch';
import {
  accountKey,
  freshProfile,
  type PlayerRegistry,
  readRegistry,
  writeRegistry,
} from '../../core/players/player-storage';
import { Players, RESTART_APP } from '../../core/players/players';
import { ClassDevice } from './class-device';
import { KidLogin } from './kid-login';
import { MyPlayer } from './my-player';
import { Start } from './start';

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute('open');
};

let restarts: string[];
let api: FakeAccountsFetch;

async function configure(
  registry: Partial<PlayerRegistry> | null,
  reply: (call: FakeCall) => FakeReply = () => ({ status: 204 }),
  url = '/',
) {
  localStorage.clear();
  sessionStorage.clear();
  if (registry)
    writeRegistry(localStorage, {
      version: 2,
      active: null,
      players: [],
      trialAvatar: null,
      ...registry,
    });
  restarts = [];
  api = new FakeAccountsFetch(reply);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', children: [] }]),
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (next: string) => restarts.push(next) },
      { provide: ACCOUNTS_FETCH, useValue: api.fetch },
    ],
  });
  await TestBed.inject(Router).navigateByUrl(url);
}

function render<T>(component: Type<T>) {
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return { fixture, page: fixture.nativeElement as HTMLElement };
}

/** Lets the fake server answer and the page catch up. */
async function settle(fixture: { detectChanges(): void }) {
  for (let round = 0; round < 5; round++) await new Promise((done) => setTimeout(done));
  fixture.detectChanges();
}

const text = (element: Element | null | undefined) => element?.textContent?.trim() ?? '';
const pictureButtons = (page: HTMLElement) => [
  ...page.querySelectorAll<HTMLButtonElement>('.pad button'),
];
const tap = (page: HTMLElement, ...names: string[]) => {
  for (const name of names)
    pictureButtons(page)
      .find((button) => button.getAttribute('aria-label') === name)!
      .click();
};

describe('Log in on the start screen', () => {
  it('offers a log in beside playing as a guest', async () => {
    await configure(null);
    const { page } = render(Start);
    const login = page.querySelector<HTMLAnchorElement>('a[href="/start/login"]');
    expect(text(login)).toContain('Log in');
  });

  it("adds a log in card to 'Who's playing?'", async () => {
    await configure({ active: 'mia', players: [freshProfile('mia', 1, { name: 'Mia' })] });
    const { page } = render(Start);
    expect(text(page.querySelector('a.player[href="/start/login"]'))).toBe('Log in');
  });
});

describe('A child logs in', () => {
  it('asks for a username first, then for three pictures from twelve', async () => {
    await configure(null);
    const { fixture, page } = render(KidLogin);
    expect(text(page.querySelector('h1'))).toBe('Who are you?');
    const input = page.querySelector<HTMLInputElement>('#login-username')!;
    expect(input.getAttribute('autocomplete')).toBe('username');
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    expect(text(page.querySelector('#login-problem'))).toBe('Type your username, like otter-427.');

    input.value = ' Otter-427';
    input.dispatchEvent(new Event('input'));
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    expect(text(page.querySelector('h1'))).toBe('Tap your 3 pictures');
    expect(pictureButtons(page).map((button) => button.getAttribute('aria-label'))).toEqual([
      'Sun',
      'Moon',
      'Star',
      'Apple',
      'Fish',
      'Cat',
      'Flower',
      'Tree',
      'Boat',
      'Heart',
      'House',
      'Ball',
    ]);
  });

  it('signs in after the third picture and restarts as the child', async () => {
    await configure(
      null,
      (call) =>
        call.path === '/api/players/login'
          ? { status: 200, body: { token: 'tok-1', player: serverPlayer() } }
          : { status: 200, body: { docs: [], rev: 0 } },
      '/start/login?username=otter-427&next=%2Fgames',
    );
    const { fixture, page } = render(KidLogin);
    tap(page, 'Fish', 'Sun');
    fixture.detectChanges();
    expect(page.querySelectorAll('.slots li.is-filled')).toHaveLength(2);
    expect(text(page.querySelector('[role=status]'))).toBe('2 of 3 pictures');
    tap(page, 'House');
    await settle(fixture);
    expect(api.calls[0]?.body).toEqual(
      expect.objectContaining({ username: 'otter-427', pictures: [4, 0, 10] }),
    );
    expect(restarts).toEqual(['/games']);
    expect(readRegistry(localStorage)?.players[0]?.account?.username).toBe('otter-427');
  });

  it('clears the pictures after a wrong try and rests while locked', async () => {
    await configure(
      null,
      () => ({ status: 401, body: { error: 'wrong_login' } }),
      '/start/login?username=otter-427',
    );
    const { fixture, page } = render(KidLogin);
    tap(page, 'Fish', 'Sun', 'Moon');
    await settle(fixture);
    expect(text(page.querySelector('.below [role=alert]'))).toBe('Not quite! Try again.');
    expect(page.querySelectorAll('.slots li.is-filled')).toHaveLength(0);

    api.reply = () => ({ status: 429, body: { error: 'locked', retryAfter: 600 } });
    tap(page, 'Fish', 'Sun', 'Moon');
    await settle(fixture);
    expect(text(page.querySelector('.below [role=alert]'))).toBe(
      "Let's take a little break. Try again in 10 minutes.",
    );
    expect(pictureButtons(page).every((button) => button.disabled)).toBe(true);
  });
});

describe('A classroom device', () => {
  const roster = {
    group: { id: 'g-1', name: '2b' },
    kids: [{ id: 'kid-1', name: 'Mia', username: 'otter-427', avatar: null }],
  };

  it('takes its token from the link and drops it from the address', async () => {
    await configure(
      null,
      (call) => (call.token === 'dev-1' ? { status: 200, body: roster } : { status: 401 }),
      '/start/device#token=dev-1',
    );
    const { fixture, page } = render(ClassDevice);
    await settle(fixture);
    expect(text(page.querySelector('[role=status]'))).toBe('This device is set up for 2b.');
    expect(readClassroom(localStorage)?.token).toBe('dev-1');
    expect(TestBed.inject(Router).url).toBe('/start/device');
  });

  it("shows the class as 'Who's playing?', then the child's pictures", async () => {
    await configure(null);
    writeClassroom(localStorage, { token: 'dev-1', ...roster });
    const { page } = render(Start);
    expect(text(page.querySelector('h1'))).toBe("Who's playing?");
    expect(text(page.querySelector('.class-name'))).toBe('Class 2b');
    const card = page.querySelector<HTMLAnchorElement>('a.player')!;
    expect(card.getAttribute('href')).toBe('/start/login?username=otter-427');
    expect(card.getAttribute('aria-label')).toBe('Mia: tap your pictures');
    expect(page.querySelector('.try')).toBeNull();

    TestBed.resetTestingModule();
    await configure(null, undefined, '/start/login?username=otter-427');
    writeClassroom(localStorage, { token: 'dev-1', ...roster });
    const login = render(KidLogin).page;
    expect(text(login.querySelector('h1'))).toBe('Hi Mia! Tap your 3 pictures');
  });
});

describe('My player, logged in', () => {
  const kid = freshProfile('kid-1', 1, {
    name: 'Mia',
    account: {
      playerId: 'kid-1',
      username: 'otter-427',
      kind: 'child',
      tokenKey: accountKey('kid-1'),
    },
  });

  it('shows the username and logs out instead of removing', async () => {
    await configure({ active: 'kid-1', players: [kid] });
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    const { fixture, page } = render(MyPlayer);
    expect(text(page.querySelector('.username'))).toBe('Username: otter-427');
    expect([...page.querySelectorAll('.panel h2')].map(text)).toEqual([
      'Make your avatar',
      "What's your favourite colour?",
    ]);
    const dialog = page.querySelector('dialog')!;
    expect(text(dialog.querySelector('h2'))).toBe('Log out Mia?');
    dialog.querySelector<HTMLButtonElement>('.primary')!.click();
    await settle(fixture);
    expect(api.paths()).toEqual(['POST /api/players/logout']);
    expect(restarts).toEqual(['/start']);
  });
});
