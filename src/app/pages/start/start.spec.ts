import { FamilyPlayers, type FamilyMember } from '../../core/accounts/family-players';
import { GrownUps } from '../../core/accounts/grown-ups';
import { computed, signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { defaultAvatar } from '../../core/players/player-colours';
import { freshProfile, readRegistry, writeRegistry } from '../../core/players/player-storage';
import { Players, RESTART_APP } from '../../core/players/players';
import { NewPlayer } from './new-player';
import { MyPlayer } from './my-player';
import { Start } from './start';

let restarts: string[];

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute('open');
};

function configure(registry?: Parameters<typeof writeRegistry>[1]) {
  localStorage.clear();
  sessionStorage.clear();
  if (registry) writeRegistry(localStorage, registry);
  restarts = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', children: [] }]),
      { provide: Players, useClass: Players },
      { provide: RESTART_APP, useValue: (url: string) => restarts.push(url) },
    ],
  });
}

function render<T>(component: Type<T>) {
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return { fixture, page: fixture.nativeElement as HTMLElement };
}

const text = (element: Element | null | undefined) => element?.textContent?.trim() ?? '';
const mia = freshProfile('mia', 1, { name: 'Mia', colour: 'blue' });
const leo = freshProfile('leo', 2, { name: 'Leo' });

function fakeFamily(list: FamilyMember[], outcome: 'ok' | 'offline' = 'ok') {
  const members = signal(list);
  const played: { id: string; label: string; next: string }[] = [];
  return {
    played,
    members,
    notHere: computed(() => members()),
    has: (id: string) => members().some((member) => member.id === id),
    refresh: () => Promise.resolve(),
    playAs: (id: string, label: string, next = '/') => {
      played.push({ id, label, next });
      return Promise.resolve(outcome);
    },
  };
}

describe('Start screen', () => {
  it('lets a signed-in adult return to their account before choosing a player', () => {
    configure();
    TestBed.overrideProvider(GrownUps, {
      useValue: { ready: async () => null, signedIn: () => true, user: () => null },
    });
    const { page } = render(Start);
    expect(text(page.querySelector('a[href="/account"]'))).toContain('My account');
    expect(page.querySelector('a[href="/account/sign-up"]')).toBeNull();
  });

  it("offers the signed-in grown-up's family, also children who never played here", async () => {
    configure({ version: 2, active: null, players: [], trialAvatar: null });
    const family = fakeFamily([
      { id: 'luisa', name: 'Luisa', kind: 'child', avatar: defaultAvatar('pink') },
      { id: 'dad', name: 'Chris', kind: 'adult', avatar: defaultAvatar(null) },
    ]);
    TestBed.overrideProvider(FamilyPlayers, { useValue: family });
    const { fixture, page } = render(Start);
    // No players on this device yet, but the family is there: no welcome screen.
    expect(text(page.querySelector('h1'))).toBe("Who's playing?");
    const luisa = page.querySelector<HTMLButtonElement>('[aria-label*="Play as Luisa"]');
    expect(luisa?.getAttribute('aria-label')).toBe('Luisa In your family. Play as Luisa');
    expect(text(luisa)).toContain('In your family');
    luisa!.click();
    await fixture.whenStable();
    expect(family.played).toEqual([{ id: 'luisa', label: 'This device', next: '/' }]);
  });

  it('says so when a family child cannot be signed in here', async () => {
    configure({ version: 2, active: null, players: [], trialAvatar: null });
    const family = fakeFamily(
      [{ id: 'luisa', name: 'Luisa', kind: 'child', avatar: defaultAvatar('pink') }],
      'offline',
    );
    TestBed.overrideProvider(FamilyPlayers, { useValue: family });
    const { fixture, page } = render(Start);
    page.querySelector<HTMLButtonElement>('[aria-label*="Play as Luisa"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(text(page.querySelector('[role="alert"]'))).toContain('No connection');
  });

  it('welcomes a new device with three ways in and a small just-try choice', () => {
    configure();
    const { page } = render(Start);
    expect(text(page.querySelector('h1'))).toBe('Welcome to Scoluna!');
    const ways = [...page.querySelectorAll<HTMLAnchorElement>('a.way')];
    expect(ways.map((way) => text(way.querySelector('strong')))).toEqual([
      'Log in',
      'Create an account',
      'Play as a guest',
    ]);
    expect(ways.map((way) => way.getAttribute('href'))).toEqual([
      '/start/login',
      '/account/sign-up',
      '/start/new',
    ]);
    expect(text(page.querySelector('.try'))).toContain('Just try it');
    expect(page.querySelector('.players')).toBeNull();
  });

  it('keeps saves from before behind the guest choice instead of asking for a name', () => {
    configure({
      version: 2,
      active: 'old',
      players: [freshProfile('old', 1, { setUp: false })],
      trialAvatar: null,
    });
    const { page } = render(Start);
    expect(text(page.querySelector('h1'))).toBe('Welcome to Scoluna!');
    expect(text(page.querySelector('.kept'))).toContain('stars from before');
    const guest = [...page.querySelectorAll<HTMLAnchorElement>('a.way')].at(-1)!;
    expect(text(guest.querySelector('strong'))).toBe('Keep playing as a guest');
    expect(guest.getAttribute('href')).toBe('/start/new?setup=1');
  });

  it("asks who's playing once players exist", () => {
    configure({ version: 2, active: 'mia', players: [mia, leo], trialAvatar: null });
    const { page } = render(Start);
    expect(text(page.querySelector('h1'))).toBe("Who's playing?");
    const cards = [...page.querySelectorAll<HTMLButtonElement>('button.player')];
    // The current card's name holds its visible "Playing now" too (WCAG 2.5.3).
    expect(cards.map((card) => card.getAttribute('aria-label'))).toEqual([
      'Mia Playing now. Play as Mia',
      'Play as Leo',
    ]);
    // The label holds the card's visible words in one piece.
    expect(cards[0]?.getAttribute('aria-label')).toContain(text(cards[0]).replace(/\s+/g, ' '));
    expect(cards[0]?.classList.contains('is-current')).toBe(true);
    cards[1]!.click();
    expect(readRegistry(localStorage)?.pending?.to).toBe('leo');
    expect(restarts).toEqual(['/']);
  });

  it('just trying keeps nothing and plays as the kind picked', async () => {
    configure();
    const { fixture, page } = render(Start);
    const router = TestBed.inject(Router);
    page.querySelector<HTMLButtonElement>('.try')!.click();
    const rider = [...page.querySelectorAll<HTMLButtonElement>('.creature')].find((button) =>
      text(button).includes('Try as the Dragon rider'),
    );
    expect(text(page.querySelector('#trial-text'))).toContain('Nothing is kept');
    rider!.click();
    await fixture.whenStable();
    expect(TestBed.inject(Players).trying()).toBe(true);
    expect(TestBed.inject(Players).avatar()?.kind).toBe('rider');
    expect(router.url).toBe('/');
  });
});

describe('Making a player', () => {
  beforeEach(() => configure());

  function next(page: HTMLElement) {
    page.querySelector<HTMLButtonElement>('.actions .primary')!.click();
  }

  it('needs a name, then walks through the questions and starts the game', async () => {
    const { fixture, page } = render(NewPlayer);
    next(page);
    fixture.detectChanges();
    expect(text(page.querySelector('.help'))).toBe('Type a name first.');

    const name = page.querySelector<HTMLInputElement>('input[type=text]')!;
    name.value = '  Ida ';
    name.dispatchEvent(new Event('input'));
    next(page);
    fixture.detectChanges();
    expect(text(page.querySelector('h1'))).toBe('How old are you?');

    page.querySelectorAll<HTMLInputElement>('input[type=radio]')[3]!.click(); // 7
    next(page);
    fixture.detectChanges();
    expect(text(page.querySelector('h1'))).toBe('Are you a girl or a boy?');
    page.querySelector<HTMLButtonElement>('.actions .secondary')!.click(); // skip
    fixture.detectChanges();
    expect(text(page.querySelector('h1'))).toBe("What's your favourite colour?");
    page.querySelectorAll<HTMLInputElement>('input[type=radio]')[5]!.click(); // blue
    next(page);
    fixture.detectChanges();
    expect(text(page.querySelector('h1'))).toBe('Make your avatar');
    expect(text(page.querySelector('.actions .primary'))).toBe("Let's play!");
    next(page);
    await fixture.whenStable();

    const player = TestBed.inject(Players).current()!;
    expect(player).toMatchObject({
      name: 'Ida',
      age: 7,
      gender: null,
      colour: 'blue',
      setUp: true,
    });
    expect(player.avatar?.topColour).toBe('#3e63dd');
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('names the saves from before and plays on with them', async () => {
    configure({
      version: 2,
      active: null,
      players: [freshProfile('old', 1, { setUp: false })],
      trialAvatar: null,
    });
    await TestBed.inject(Router).navigateByUrl('/start/new?setup=1');
    const { fixture, page } = render(NewPlayer);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(text(page.querySelector('.kept'))).toContain('We kept all your stars');
    expect(page.querySelector('.top a.ui-pill')?.getAttribute('href')).toBe('/start');
    const name = page.querySelector<HTMLInputElement>('input[type=text]')!;
    name.value = 'Ida';
    name.dispatchEvent(new Event('input'));
    for (let step = 0; step < 5; step++) {
      next(page);
      fixture.detectChanges();
    }
    const players = TestBed.inject(Players);
    expect(players.players()).toEqual([
      expect.objectContaining({ id: 'old', name: 'Ida', setUp: true }),
    ]);
    expect(readRegistry(localStorage)?.pending?.to).toBe('old');
    expect(restarts).toEqual(['/']);
  });
});

describe('My player', () => {
  it('saves changes and asks before removing a player', () => {
    configure({ version: 2, active: 'mia', players: [mia], trialAvatar: null });
    const { fixture, page } = render(MyPlayer);
    const name = page.querySelector<HTMLInputElement>('input[type=text]')!;
    expect(name.value).toBe('Mia');
    const report = page.querySelector('a[href="/account/progress"]');
    expect(text(report)).toContain('For grown-ups: what Mia can do');
    name.value = 'Mila';
    name.dispatchEvent(new Event('input'));
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    expect(TestBed.inject(Players).current()?.name).toBe('Mila');
    expect(text(page.querySelector('[role=status]'))).toBe('Saved');

    const dialog = page.querySelector('dialog')!;
    expect(text(dialog.querySelector('h2'))).toBe('Remove Mila?');
    dialog.querySelector<HTMLButtonElement>('.primary')!.click();
    expect(restarts).toEqual(['/start']);
  });
});
