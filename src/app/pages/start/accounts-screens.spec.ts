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
const dotButtons = (page: HTMLElement) => [
  ...page.querySelectorAll<HTMLButtonElement>('ui-pattern-lock button.dot'),
];
/** Dots tapped one by one, as a keyboard or switch does. */
const tapDots = (page: HTMLElement, ...dots: number[]) => {
  for (const dot of dots) dotButtons(page)[dot]!.click();
};
/** A finger drawing through the dots and lifting. */
const drawDots = (page: HTMLElement, ...dots: number[]) => {
  const pad = page.querySelector<HTMLElement>('ui-pattern-lock .pad')!;
  pad.getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
  const at = (type: string, dot: number) =>
    pad.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        clientX: (dot % 3) * 100 + 50,
        clientY: Math.floor(dot / 3) * 100 + 50,
        pointerId: 3,
        button: 0,
      }),
    );
  at('pointerdown', dots[0]!);
  for (const dot of dots.slice(1)) at('pointermove', dot);
  at('pointerup', dots.at(-1)!);
};
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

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
  it('asks for a username first, then for a pattern on nine dots', async () => {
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
    expect(text(page.querySelector('h1'))).toBe('Draw your pattern');
    expect(page.querySelector('ui-pattern-lock [role=group]')?.getAttribute('aria-label')).toBe(
      'Pattern dots of otter-427',
    );
    expect(dotButtons(page).map((button) => button.getAttribute('aria-label'))).toEqual([
      'Dot 1, top left',
      'Dot 2, top middle',
      'Dot 3, top right',
      'Dot 4, middle left',
      'Dot 5, centre',
      'Dot 6, middle right',
      'Dot 7, bottom left',
      'Dot 8, bottom middle',
      'Dot 9, bottom right',
    ]);
  });

  it('takes dots tapped in order, then logs in with the button and restarts as the child', async () => {
    await configure(
      null,
      (call) =>
        call.path === '/api/players/login'
          ? { status: 200, body: { token: 'tok-1', player: serverPlayer() } }
          : { status: 200, body: { docs: [], rev: 0 } },
      '/start/login?username=otter-427&next=%2Fgames',
    );
    const { fixture, page } = render(KidLogin);
    const logIn = [...page.querySelectorAll<HTMLButtonElement>('.actions button')].find(
      (button) => text(button) === 'Log in',
    )!;
    expect(text(page.querySelector('[role=status]'))).toBe('No dots yet');
    // 0 → 2 runs over 1, which joins the pattern on the way.
    tapDots(page, 0, 2);
    fixture.detectChanges();
    expect(text(page.querySelector('[role=status]'))).toBe('3 dots');
    expect(logIn.disabled).toBe(true);
    tapDots(page, 5);
    fixture.detectChanges();
    expect(text(page.querySelector('[role=status]'))).toBe('4 dots');
    expect(api.calls).toHaveLength(0);
    logIn.click();
    await settle(fixture);
    expect(api.calls[0]?.body).toEqual(
      expect.objectContaining({ username: 'otter-427', pattern: [0, 1, 2, 5] }),
    );
    expect(restarts).toEqual(['/games']);
    expect(readRegistry(localStorage)?.players[0]?.account?.username).toBe('otter-427');
  });

  it('checks a drawn pattern when the finger lifts, and asks for four dots at least', async () => {
    await configure(
      null,
      (call) =>
        call.path === '/api/players/login'
          ? { status: 200, body: { token: 'tok-1', player: serverPlayer() } }
          : { status: 200, body: { docs: [], rev: 0 } },
      '/start/login?username=otter-427',
    );
    const { fixture, page } = render(KidLogin);
    drawDots(page, 0, 4);
    fixture.detectChanges();
    expect(text(page.querySelector('.feedback'))).toBe('Use at least 4 dots.');
    expect(api.calls).toHaveLength(0);
    drawDots(page, 6, 4, 2, 5);
    await settle(fixture);
    expect(api.calls[0]?.body).toEqual(expect.objectContaining({ pattern: [6, 4, 2, 5] }));
    expect(restarts).toEqual(['/']);
  });

  it('shakes and clears the line after a wrong try and rests while locked', async () => {
    await configure(
      null,
      () => ({ status: 401, body: { error: 'wrong_login' } }),
      '/start/login?username=otter-427',
    );
    const { fixture, page } = render(KidLogin);
    drawDots(page, 0, 1, 2, 5);
    await settle(fixture);
    expect(text(page.querySelector('.feedback'))).toBe('Not quite! Try again.');
    expect(page.querySelector('ui-pattern-lock .pad.is-wrong')).toBeTruthy();
    await wait(750);
    fixture.detectChanges();
    expect(page.querySelector('ui-pattern-lock .pad.is-wrong')).toBeNull();
    expect(text(page.querySelector('[role=status]'))).toBe('No dots yet');

    api.reply = () => ({ status: 429, body: { error: 'locked', retryAfter: 600 } });
    drawDots(page, 0, 1, 2, 5);
    await settle(fixture);
    expect(text(page.querySelector('.feedback'))).toBe(
      "Let's take a little break. Try again in 10 minutes.",
    );
    expect(dotButtons(page).every((button) => button.disabled)).toBe(true);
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

  it("shows the class as 'Who's playing?', then the child's pattern", async () => {
    await configure(null);
    writeClassroom(localStorage, { token: 'dev-1', ...roster });
    const { page } = render(Start);
    expect(text(page.querySelector('h1'))).toBe("Who's playing?");
    expect(text(page.querySelector('.class-name'))).toBe('Class 2b');
    const card = page.querySelector<HTMLAnchorElement>('a.player')!;
    expect(card.getAttribute('href')).toBe('/start/login?username=otter-427');
    expect(card.getAttribute('aria-label')).toBe('Mia: draw your pattern');
    expect(page.querySelector('.try')).toBeNull();

    TestBed.resetTestingModule();
    await configure(null, undefined, '/start/login?username=otter-427');
    writeClassroom(localStorage, { token: 'dev-1', ...roster });
    const login = render(KidLogin).page;
    expect(text(login.querySelector('h1'))).toBe('Hi Mia! Draw your pattern');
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
      'My pattern',
    ]);
    const dialog = page.querySelector('dialog')!;
    expect(text(dialog.querySelector('h2'))).toBe('Log out Mia?');
    dialog.querySelector<HTMLButtonElement>('.primary')!.click();
    await settle(fixture);
    expect(api.paths()).toEqual(['POST /api/players/logout']);
    expect(restarts).toEqual(['/start']);
  });

  it('changes the pattern: the one now, a new one, and the new one again', async () => {
    await configure({ active: 'kid-1', players: [kid] }, (call) =>
      call.method === 'PATCH'
        ? { status: 200, body: serverPlayer() }
        : { status: 200, body: { docs: [], rev: 0 } },
    );
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    const { fixture, page } = render(MyPlayer);
    const panel = () => page.querySelector<HTMLElement>('app-change-pattern')!;
    const button = (name: string) =>
      [...panel().querySelectorAll<HTMLButtonElement>('button:not(.dot)')].find(
        (candidate) => text(candidate) === name,
      )!;
    button('Change my pattern').click();
    fixture.detectChanges();
    expect(text(panel().querySelector('.prompt .step'))).toBe('Step 1 of 3');
    expect(text(panel().querySelector('.prompt strong'))).toBe(
      'First draw the pattern you have now',
    );
    expect(document.activeElement).toBe(panel().querySelector('.prompt'));
    tapDots(panel(), 0, 2, 5);
    fixture.detectChanges();
    button('Next').click();
    fixture.detectChanges();
    expect(text(panel().querySelector('.prompt strong'))).toBe('Now draw a new pattern');
    drawDots(panel(), 6, 4, 2, 5);
    fixture.detectChanges();
    expect(text(panel().querySelector('.prompt strong'))).toBe('Draw the new pattern once more');
    drawDots(panel(), 6, 4, 2, 1);
    fixture.detectChanges();
    expect(text(panel().querySelector('.problem'))).toBe(
      'That was not the same. Draw your new pattern again.',
    );
    expect(api.calls).toHaveLength(0);
    drawDots(panel(), 6, 4, 2, 5);
    await settle(fixture);
    expect(api.calls.map((call) => [call.method, call.path, call.token, call.body])).toEqual([
      [
        'PATCH',
        '/api/players/me',
        'tok-1',
        { pattern: { current: [0, 1, 2, 5], next: [6, 4, 2, 5] } },
      ],
    ]);
    expect(text(panel().querySelector('.done'))).toBe(
      'Done! Log in with your new pattern next time.',
    );
  });

  it('starts the change over when the pattern now was not right', async () => {
    await configure({ active: 'kid-1', players: [kid] }, () => ({
      status: 403,
      body: { error: 'wrong_pattern' },
    }));
    writeAccount(localStorage, newAccountRecord('kid-1', 'tok-1'));
    const { fixture, page } = render(MyPlayer);
    const panel = () => page.querySelector<HTMLElement>('app-change-pattern')!;
    panel().querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();
    drawDots(panel(), 0, 1, 2, 5);
    drawDots(panel(), 3, 4, 5, 8);
    drawDots(panel(), 3, 4, 5, 8);
    await settle(fixture);
    expect(text(panel().querySelector('.prompt strong'))).toBe(
      'First draw the pattern you have now',
    );
    expect(text(panel().querySelector('.problem'))).toBe(
      'That is not your pattern now. Try again.',
    );
  });
});

describe('Keeping a guest’s progress everywhere', () => {
  const guest = freshProfile('guest-1', 1, { name: 'Mia' });

  it('shows the guest a picture of their stars going to every device, and asks a grown-up', async () => {
    await configure({ active: guest.id, players: [guest] });
    const { page } = render(MyPlayer);
    const panel = page.querySelector('.keep')!;
    expect(text(panel.querySelector('h2'))).toBe('Keep my progress everywhere');
    expect(panel.querySelector('.keep-art')?.getAttribute('aria-hidden')).toBe('true');
    expect(panel.querySelector('a')?.getAttribute('href')).toBe('/account/keep?players=guest-1');
  });

  it('asks a guest from older saves to save their name first', async () => {
    const unnamed = freshProfile('old', 1, { setUp: false });
    await configure({ active: unnamed.id, players: [unnamed] });
    const { page } = render(MyPlayer);
    expect(page.querySelector('.keep a')).toBeNull();
    expect(text(page.querySelector('.keep .note'))).toBe('Save your name first.');
  });

  it('leaves it out for a player who has an account', async () => {
    const linked = freshProfile('kid-1', 1, {
      name: 'Mia',
      account: {
        playerId: 'kid-1',
        username: 'otter-427',
        kind: 'child',
        tokenKey: accountKey('kid-1'),
      },
    });
    await configure({ active: linked.id, players: [linked] });
    expect(render(MyPlayer).page.querySelector('.keep')).toBeNull();
  });

  it("hints at it quietly in 'Who's playing?' for the playing guest only", async () => {
    await configure({ active: guest.id, players: [guest] });
    const hint = [...render(Start).page.querySelectorAll('a')].find(
      (link) => text(link) === 'Keep my stars everywhere',
    );
    expect(hint?.getAttribute('href')).toBe('/account/keep?players=guest-1');

    TestBed.resetTestingModule();
    await configure({ active: null, players: [guest] });
    expect(text(render(Start).page)).not.toContain('Keep my stars everywhere');
  });
});

describe('A first login on a device with a guest', () => {
  const guest = freshProfile('guest-1', 1, { name: 'Leo', colour: 'green' });
  const reply = (call: FakeCall): FakeReply => {
    if (call.path === '/api/players/login')
      return { status: 200, body: { token: 'tok-1', player: serverPlayer({ avatar: null }) } };
    if (call.method === 'GET') return { status: 200, body: { docs: [], rev: 0 } };
    if (call.method === 'PUT') return { status: 200, body: { rev: 1, docs: [] } };
    if (call.method === 'PATCH') return { status: 200, body: serverPlayer() };
    return { status: 204 };
  };

  it('asks with pictures whether to bring the guest’s stars, and brings them', async () => {
    await configure(
      { active: guest.id, players: [guest] },
      reply,
      '/start/login?username=otter-427',
    );
    localStorage.setItem('feenland.progress', '{"stars":4}');
    const { fixture, page } = render(KidLogin);
    drawDots(page, 0, 1, 2, 5);
    await settle(fixture);

    const title = page.querySelector('h1');
    expect(text(title)).toBe('Bring your stars?');
    expect(document.activeElement).toBe(title);
    expect([...page.querySelectorAll('figcaption')].map(text)).toEqual([
      'Leo on this device',
      'Mia, logged in',
    ]);
    expect(page.querySelector('.top a, .top button')).toBeNull();
    expect(restarts).toEqual([]);

    [...page.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => text(button) === 'Yes, bring my stars')!
      .click();
    await settle(fixture);
    expect(api.calls.find((call) => call.method === 'PUT')?.body).toEqual({
      docs: [{ key: 'feenland.progress', value: '{"stars":4}' }],
    });
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual(['kid-1']);
    expect(restarts).toEqual(['/']);
  });

  it('keeps both players when the child says no', async () => {
    await configure(
      { active: guest.id, players: [guest] },
      reply,
      '/start/login?username=otter-427',
    );
    localStorage.setItem('feenland.progress', '{"stars":4}');
    const { fixture, page } = render(KidLogin);
    drawDots(page, 0, 1, 2, 5);
    await settle(fixture);
    [...page.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => text(button) === 'No, thanks')!
      .click();
    await settle(fixture);
    expect(api.calls.some((call) => call.method === 'PUT')).toBe(false);
    expect(readRegistry(localStorage)?.players.map((player) => player.id)).toEqual([
      'guest-1',
      'kid-1',
    ]);
    expect(restarts).toEqual(['/']);
  });
});
