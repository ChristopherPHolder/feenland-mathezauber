import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { heroTable } from '../../core/players/hero-words';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Market } from './market';
import { marketLevels } from './market-levels';
import { MarketRoom } from './market-room';
import { roomTranslations } from './market-room-messages';
import { RoomStore } from './market-room-store';

/** The test player, Mia, did not say girl or boy. */
const en = heroTable(roomTranslations.en, { name: 'Mia', gender: null });
const SCORES = 'feenland.market-scores.v1';
const ROOM = 'feenland.market-room.v1';

function setup(shelf: readonly string[], room?: object, from = 'market-3') {
  localStorage.setItem(SCORES, JSON.stringify({ version: 1, best: {}, shelf }));
  if (room) localStorage.setItem(ROOM, JSON.stringify({ version: 1, ...room }));
  TestBed.configureTestingModule({
    imports: [MarketRoom],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { queryParamMap: of(convertToParamMap({ from })) },
      },
    ],
  });
  const fixture = TestBed.createComponent(MarketRoom);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;
const spot = (fixture: ComponentFixture<unknown>, id: string) =>
  element(fixture).querySelector<HTMLButtonElement>(`[data-spot="${id}"]`)!;
const toy = (fixture: ComponentFixture<unknown>, name: string) =>
  [...element(fixture).querySelectorAll<HTMLButtonElement>('.toy')].find((button) =>
    button.getAttribute('aria-label')!.startsWith(name),
  );
const status = (fixture: ComponentFixture<unknown>) =>
  element(fixture).querySelector('[role="status"]')!.textContent!.trim();
const saved = () => JSON.parse(localStorage.getItem(ROOM) ?? 'null');

function tap(fixture: ComponentFixture<unknown>, button: HTMLElement | undefined) {
  if (!button) throw new Error('no button');
  button.click();
  fixture.detectChanges();
}

function pointer(target: HTMLElement, type: string, x: number, y: number) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
  Object.assign(event, { pointerId: 1, isPrimary: true });
  target.dispatchEvent(event);
}

describe('The hero’s room', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  it('waits for treats from the market when Mia has bought none', () => {
    const fixture = setup([]);
    expect(element(fixture).textContent).toContain(en.roomEmpty);
    const shop = element(fixture).querySelector('.toy-box a.button')!;
    expect(shop.getAttribute('href')).toBe('/adventure/market-3');
    expect(element(fixture).querySelectorAll('.spot')).toHaveLength(14);
    expect(spot(fixture, 'sill-1').getAttribute('aria-label')).toBe('Window sill, left: free');
  });

  it('leads back to the level the child came from, the newest one too', () => {
    const back = (from: string) => {
      const fixture = setup([], undefined, from);
      const link = element(fixture).querySelector('.toy-box a.button')!.getAttribute('href');
      TestBed.resetTestingModule();
      return link;
    };
    for (const { id } of marketLevels) expect(back(id)).toBe(`/adventure/${id}`);
    expect(back('market-99')).toBe('/adventure/market-1');
    expect(back('potion-2')).toBe('/adventure/market-1');
  });

  it('places a treat with a tap on it and a tap on a spot, and keeps it', () => {
    const fixture = setup(['apple', 'teddy']);
    const apple = toy(fixture, 'Apple')!;
    expect(apple.getAttribute('aria-label')).toBe('Apple, New');
    tap(fixture, apple);
    expect(apple.getAttribute('aria-pressed')).toBe('true');
    expect(status(fixture)).toBe('Apple is in your hand. Choose a spot.');
    expect(element(fixture).querySelector('.stage-box')!.classList).toContain('holding');
    tap(fixture, spot(fixture, 'shelf-2'));
    expect(spot(fixture, 'shelf-2').getAttribute('aria-label')).toBe('Top shelf, middle: Apple');
    expect(status(fixture)).toBe('Apple: Top shelf, middle. Mia loves it!');
    expect(toy(fixture, 'Apple')).toBeUndefined();
    expect(saved().placed).toEqual({ 'shelf-2': 'apple-1' });
    expect(saved().seen).toEqual(['apple-1']);
    // Without WebGL the flat room shows the treat's picture on its spot.
    expect(spot(fixture, 'shelf-2').querySelector('img')).not.toBeNull();
  });

  it('moves a placed treat, swaps two, and puts one back in the toy box', () => {
    const fixture = setup(['apple', 'teddy'], {
      placed: { 'bed-1': 'teddy-1', 'table-1': 'apple-1' },
      seen: ['teddy-1', 'apple-1'],
    });
    expect(element(fixture).textContent).toContain(en.roomAllPlaced);
    tap(fixture, spot(fixture, 'bed-1'));
    expect(spot(fixture, 'bed-1').getAttribute('aria-pressed')).toBe('true');
    expect(element(fixture).textContent).toContain(en.roomHintMove);
    tap(fixture, spot(fixture, 'table-1'));
    expect(status(fixture)).toBe('Teddy and Apple swapped places.');
    expect(saved().placed).toEqual({ 'table-1': 'teddy-1', 'bed-1': 'apple-1' });

    tap(fixture, spot(fixture, 'bed-1'));
    tap(fixture, element(fixture).querySelector<HTMLButtonElement>('.put-back')!);
    expect(status(fixture)).toBe('Apple is back in the toy box.');
    expect(toy(fixture, 'Apple')).toBeDefined();
    expect(saved().placed).toEqual({ 'table-1': 'teddy-1' });
  });

  it('works from the keyboard: picking up goes to a free spot, Escape puts it down', () => {
    const fixture = setup(['cookie'], { counts: { cookie: 2 } });
    const cookie = toy(fixture, 'Cookie')!;
    expect(cookie.getAttribute('aria-label')).toBe('Cookie, 2 of them, New');
    cookie.focus();
    // A keyboard press reaches the button as a click with no pointer detail.
    cookie.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(spot(fixture, 'sill-1'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(status(fixture)).toBe('Cookie stays where it was.');
    expect(cookie.getAttribute('aria-pressed')).toBe('false');
  });

  it('drags a treat from the toy box onto a spot', () => {
    const fixture = setup(['kite']);
    const kite = toy(fixture, 'Kite')!;
    const target = spot(fixture, 'floor-1');
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      pointer(kite, 'pointerdown', 10, 10);
      pointer(kite, 'pointermove', 60, 40);
      fixture.detectChanges();
      expect(element(fixture).querySelector('.ghost')).not.toBeNull();
      expect(target.classList).toContain('is-hover');
      pointer(kite, 'pointerup', 60, 40);
      kite.click();
      fixture.detectChanges();
    } finally {
      document.elementFromPoint = original;
    }
    expect(saved().placed).toEqual({ 'floor-1': 'kite-1' });
    expect(element(fixture).querySelector('.ghost')).toBeNull();
    expect(status(fixture)).toBe('Kite: Rug, left. Mia loves it!');
  });

  it('counts copies from a shopping trip into the toy box', () => {
    setup(['apple']);
    const room = TestBed.inject(RoomStore);
    expect(room.collect(['apple', 'cookie'])).toBe(2);
    expect(saved().counts).toEqual({ apple: 2, cookie: 1 });
  });

  it('opens from the market’s level card', () => {
    TestBed.configureTestingModule({
      imports: [Market],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'market-3' })) },
        },
      ],
    });
    const fixture = TestBed.createComponent(Market);
    fixture.detectChanges();
    const link = element(fixture).querySelector('.things .room-tile')!;
    expect(link.textContent!.trim()).toBe(en.roomOpen);
    expect(link.getAttribute('href')).toBe('/adventure/market-room?from=market-3');
  });

  it('has every message in every language with the same placeholders', () => {
    const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const messages of Object.values(roomTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim()).not.toBe('');
        expect(holes(text)).toEqual(holes(roomTranslations.en[key as keyof typeof en]));
      }
  });
});
