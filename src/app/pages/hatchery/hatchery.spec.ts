import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CrocodileGame } from '../crocodile/crocodile-game';
import { evaluate } from '../crocodile/comparison.fixture';
import { dragonById, DRAGONS } from '../../core/dragons/dragons';
import { TREASURES } from '../../core/dragons/treasures';
import { treasureTranslations } from './treasure-messages';
import { EggChip } from '../../shared/egg-chip';
import { BUBBLE_MS } from '../../shared/egg-chip';
import { SPRITES } from '../dragon-duel/duel';
import { DUEL_ORDER, Hatchery } from './hatchery';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { hatcheryTranslations } from '../../core/dragons/hatchery-messages';
import { mixTranslations } from './mix-messages';
import { COACH_KEY } from '../crocodile/coach-memory';

describe('the dragon hatchery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'crocodile-1' })) },
        },
      ],
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('shows the warmth of a cold egg and sends the child to the games to warm it', () => {
    const fixture = TestBed.createComponent(Hatchery);
    TestBed.inject(HatcheryStore).warm(7);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const meter = element.querySelector('[role="progressbar"]')!;
    expect(meter.getAttribute('aria-valuenow')).toBe('7');
    expect(meter.getAttribute('aria-valuemax')).toBe('20');
    expect(element.textContent).toContain('7 of 20 warm');
    expect(element.querySelector('.egg-tap')).toBeNull();
    expect(element.querySelector('a[href="/games"]')).not.toBeNull();
    expect(element.textContent).toContain('0 of 12 dragons found');
  });

  it('cracks a ready egg in three taps, hatches a dragon into the book and starts a new egg', () => {
    const store = TestBed.inject(HatcheryStore);
    store.warm(20);
    const inside = store.egg();
    const fixture = TestBed.createComponent(Hatchery);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Your egg is ready to hatch!');
    for (const hint of ['Tap the egg to crack it', '2 more taps', 'One more tap!']) {
      expect(element.querySelector('.tap-hint')!.textContent).toContain(hint);
      element.querySelector<HTMLButtonElement>('.egg-tap')!.click();
      fixture.detectChanges();
    }
    const name = store.name(inside);
    expect(element.querySelector('.badge')!.textContent).toContain('A new dragon hatched!');
    expect(element.querySelector('h2')!.textContent).toContain(name);
    expect(element.querySelector('[role="status"]')!.textContent).toContain(name);
    expect(store.hatchery().hatched).toEqual([inside.id]);
    expect(store.hatchery().favorite).toBe(inside.id);
    expect(store.hatchery().warmth).toBe(0);
    expect(element.textContent).toContain(`${name} is your favourite`);
    expect(element.textContent).toContain('1 of 12 dragons found');
    const card = element.querySelector<HTMLButtonElement>('button.dragon-card')!;
    expect(card.textContent).toContain(name);
    // Back to the next egg, which now needs a little more warmth.
    [...element.querySelectorAll<HTMLButtonElement>('.panel button')].at(-1)!.click();
    fixture.detectChanges();
    expect(element.textContent).toContain('0 of 30 warm');
    card.click();
    fixture.detectChanges();
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('.panel h2')!.textContent).toContain(name);
  });

  it('lets any found dragon become the favourite', () => {
    localStorage.setItem(
      'feenland.hatchery',
      JSON.stringify({
        version: 1,
        egg: 'puff',
        warmth: 3,
        hatched: ['ember', 'fern'],
        hatches: 2,
        favorite: 'ember',
        answers: 60,
      }),
    );
    const fixture = TestBed.createComponent(Hatchery);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('button.dragon-card').length).toBe(2);
    expect(element.querySelectorAll('.is-mystery').length).toBe(10);
    element.querySelectorAll<HTMLButtonElement>('button.dragon-card')[1].click();
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.panel .secondary')!.click();
    fixture.detectChanges();
    expect(TestBed.inject(HatcheryStore).hatchery().favorite).toBe('fern');
    expect(JSON.parse(localStorage.getItem('feenland.hatchery')!).favorite).toBe('fern');
  });

  it('keeps answers given while the egg waited and starts the next egg with them', () => {
    const store = TestBed.inject(HatcheryStore);
    store.warm(20);
    store.warm(9);
    const fixture = TestBed.createComponent(Hatchery);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.panel')!.textContent).toContain(
      '9 more dragon points are already saved for your next egg!',
    );
    for (let tap = 0; tap < 3; tap++) {
      element.querySelector<HTMLButtonElement>('.egg-tap')!.click();
      fixture.detectChanges();
    }
    [...element.querySelectorAll<HTMLButtonElement>('.panel button')].at(-1)!.click();
    fixture.detectChanges();
    expect(element.textContent).toContain('9 of 30 warm');
    expect(store.hatchery().spare).toBe(0);
  });

  it('lets the child pet a dragon, and takes the favourite to Dragon Duels', () => {
    localStorage.setItem(
      'feenland.hatchery',
      JSON.stringify({ version: 1, egg: 'puff', warmth: 3, hatched: ['ember'], hatches: 1 }),
    );
    const fixture = TestBed.createComponent(Hatchery);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.is-pet')).toBeNull();
    element.querySelector<HTMLButtonElement>('button.dragon-card')!.click();
    fixture.detectChanges();
    const pet = element.querySelector<HTMLButtonElement>('.is-pet')!;
    expect(pet.getAttribute('aria-label')).toBe('Pet Ember');
    expect(pet.textContent).toContain('Tap Ember to pet');
    expect(element.querySelector('.pet-hearts')).toBeNull();
    pet.click();
    fixture.detectChanges();
    const hearts = element.querySelector('.pet-hearts');
    expect(hearts).not.toBeNull();
    expect(pet.textContent).not.toContain('Tap Ember to pet');
    // Every pet sends a fresh burst of hearts, so the animation plays again.
    pet.click();
    fixture.detectChanges();
    expect(element.querySelectorAll('.pet-hearts')).toHaveLength(1);
    expect(element.querySelector('.pet-hearts')).not.toBe(hearts);
    expect(element.querySelector('[role="status"]')!.textContent).toContain('Ember loves that!');
    const duel = element.querySelector<HTMLAnchorElement>('.panel a[href^="/adventure"]')!;
    expect(duel.textContent).toContain('Take Ember to Dragon Duels');
    expect(duel.getAttribute('href')).toBe('/adventure/dragon-duel-1');
    expect(DUEL_ORDER).toEqual(SPRITES.map((sprite) => sprite.stage));
  });

  it('pops a bubble by the egg in a game when it becomes ready', () => {
    const store = TestBed.inject(HatcheryStore);
    store.warm(19);
    const fixture = TestBed.createComponent(EggChip);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.bubble')).toBeNull();
    store.warm();
    fixture.detectChanges();
    expect(element.querySelector('.bubble')!.textContent).toContain('Ready to hatch!');
    vi.advanceTimersByTime(BUBBLE_MS);
    fixture.detectChanges();
    expect(element.querySelector('.bubble')).toBeNull();
    // Answers given while it waits still count: they are saved for the next egg.
    store.warm(3);
    expect(store.hatchery().spare).toBe(3);
  });

  it('keeps the egg at its saved warmth until a level awards stars', () => {
    localStorage.setItem(COACH_KEY, '1');
    const store = TestBed.inject(HatcheryStore);
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    expect(
      element.querySelector('app-egg-chip a[href="/hatchery"]')!.getAttribute('aria-label'),
    ).toBe('Dragon Hatchery. Dragon egg: 0 of 20 warm');
    const [left, right] = [...element.querySelectorAll('.side-text')].map((side) =>
      evaluate({ text: side.textContent!.trim(), value: 0 }),
    );
    const label =
      left > right
        ? 'Greater than. The crocodile eats the left side.'
        : left < right
          ? 'Less than. The crocodile eats the right side.'
          : 'Equal. The crocodile is full.';
    element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
    fixture.detectChanges();
    expect(store.hatchery().warmth).toBe(0);
    expect(
      element.querySelector('app-egg-chip a[href="/hatchery"]')!.getAttribute('aria-label'),
    ).toBe('Dragon Hatchery. Dragon egg: 0 of 20 warm');
    expect(element.querySelector('app-egg-chip')!.classList).not.toContain('is-warming');
  });

  describe('once every dragon has hatched', () => {
    const everyone = DRAGONS.map((dragon) => dragon.id);
    const save = (extra: Record<string, unknown> = {}) =>
      localStorage.setItem(
        'feenland.hatchery',
        JSON.stringify({
          version: 1,
          egg: 'ember',
          warmth: 0,
          hatched: everyone,
          hatches: 12,
          favorite: 'fern',
          answers: 600,
          growth: 0,
          // The chests that came out of the eggs are open already.
          treasures: TREASURES.slice(0, 4).map((treasure) => treasure.id),
          ...extra,
        }),
      );
    const panelButton = (element: HTMLElement, text: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('.panel button')].find((button) =>
        button.textContent!.includes(text),
      )!;
    const tapThrice = (fixture: { detectChanges(): void }, element: HTMLElement) => {
      for (let i = 0; i < 3; i++) {
        element.querySelector<HTMLButtonElement>('.egg-tap')!.click();
        fixture.detectChanges();
      }
    };

    it('evolves the favourite into a new form with right answers and three taps', () => {
      save();
      const store = TestBed.inject(HatcheryStore);
      const fixture = TestBed.createComponent(Hatchery);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      expect(element.querySelector('.intro p')!.textContent).toContain('evolve into new forms');
      expect(element.querySelector('.panel h2')!.textContent).toContain(
        'Fern is getting ready to evolve',
      );
      expect(element.querySelector('.panel .stage-line')!.textContent).toContain('Baby form');
      const meter = element.querySelector('[role="progressbar"]')!;
      expect(meter.getAttribute('aria-valuetext')).toBe('0 of 30 to evolve');
      expect(element.querySelector('.egg-tap:not(.is-pet)')).toBeNull();

      store.warm(30);
      fixture.detectChanges();
      expect(element.querySelector('.panel h2')!.textContent).toContain('Fern is ready to evolve!');
      expect(element.querySelector('.egg-tap')!.getAttribute('aria-label')).toBe(
        'Help Fern evolve. 3 taps to go.',
      );
      expect(element.querySelector('.tap-hint')!.textContent).toContain('Tap Fern!');
      tapThrice(fixture, element);
      expect(element.querySelector('.badge')!.textContent).toContain('Evolved!');
      // A new form has a new name.
      expect(element.querySelector('.panel h2')!.textContent).toContain('Bramble');
      expect(element.querySelector('.panel')!.textContent).toContain('Fern evolved into Bramble!');
      expect(element.querySelector('[role="status"]')!.textContent).toContain(
        'Fern evolved into Bramble!',
      );
      expect(store.hatchery().stages).toEqual({ fern: 1 });
      expect(JSON.parse(localStorage.getItem('feenland.hatchery')!).stages).toEqual({ fern: 1 });

      panelButton(element, 'Back to the nest').click();
      fixture.detectChanges();
      expect(element.querySelector('[role="progressbar"]')!.getAttribute('aria-valuetext')).toBe(
        '0 of 50 to evolve',
      );
      expect(element.querySelector('.panel .stage-line')!.textContent).toContain('Young form');
      const card = element.querySelector('button.dragon-card.is-raising')!;
      expect(card.textContent).toContain('Bramble');
      expect(card.textContent).toContain('Evolving');
    });

    it('lets the child pick which dragon evolves next', () => {
      save();
      const store = TestBed.inject(HatcheryStore);
      const fixture = TestBed.createComponent(Hatchery);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      const puff = [...element.querySelectorAll<HTMLButtonElement>('button.dragon-card')].find(
        (card) => card.textContent!.includes('Puff'),
      )!;
      puff.click();
      fixture.detectChanges();
      panelButton(element, 'Evolve Puff next').click();
      fixture.detectChanges();
      expect(store.hatchery().raising).toBe('puff');
      expect(element.querySelector('.panel')!.textContent).toContain('Puff evolves next');
      expect(element.querySelector('[role="status"]')!.textContent).toBe('Puff evolves next');
    });

    it('says when a dragon reaches its final form and who is next', () => {
      save({ stages: { fern: 1 }, growth: 50 });
      const fixture = TestBed.createComponent(Hatchery);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      tapThrice(fixture, element);
      expect(element.querySelector('.panel')!.textContent).toContain(
        'Bramble evolved into Oakheart! Next up: Ember.',
      );
      expect(TestBed.inject(HatcheryStore).hatchery().raising).toBe('ember');
      expect(element.querySelector('.panel .stage-line')!.textContent).toContain('Final form');
    });

    it('shows the evolving dragon in the game header', () => {
      save({ growth: 5 });
      const fixture = TestBed.createComponent(EggChip);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      expect(element.querySelector('a')!.getAttribute('aria-label')).toBe(
        'Dragon Hatchery. Fern evolves: 5 of 30',
      );
      expect(element.querySelector('ui-dragon-face')).not.toBeNull();
      expect(element.querySelector('app-egg-icon')).toBeNull();
      TestBed.inject(HatcheryStore).warm(25);
      fixture.detectChanges();
      expect(element.querySelector('a')!.getAttribute('aria-label')).toBe(
        'Dragon Hatchery. Fern is ready to evolve! Visit the hatchery.',
      );
      expect(element.querySelector('[aria-live]')!.textContent).toBe('Fern is ready to evolve!');
    });

    it('starts evolving when the last egg hatches', () => {
      save({
        hatched: everyone.filter((id) => id !== 'prism-starlight'),
        hatches: 11,
        egg: 'prism-starlight',
        warmth: 50,
      });
      const fixture = TestBed.createComponent(Hatchery);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      tapThrice(fixture, element);
      expect(element.querySelector('.panel')!.textContent).toContain(
        'All twelve dragons found! Now they can evolve.',
      );
      panelButton(element, 'Help Fern evolve').click();
      fixture.detectChanges();
      expect(element.querySelector('.panel h2')!.textContent).toContain(
        'Fern is getting ready to evolve',
      );
    });

    describe('mixing eggs', () => {
      const setUp = (extra: Record<string, unknown> = {}) => {
        save(extra);
        const fixture = TestBed.createComponent(Hatchery);
        fixture.detectChanges();
        const element = fixture.nativeElement as HTMLElement;
        const press = (target: Element | null | undefined) => {
          (target as HTMLButtonElement).click();
          fixture.detectChanges();
        };
        const pick = (name: string) =>
          element.querySelector<HTMLButtonElement>(`.pick[aria-label="${name}"]`)!;
        const step = () => element.querySelector('.step')!.textContent!.trim();
        return { fixture, element, press, pick, step, store: TestBed.inject(HatcheryStore) };
      };

      it('mixes two dragons into an egg, warms it with new stars and hatches it', () => {
        const { fixture, element, press, pick, step, store } = setUp({ growth: 5 });
        expect(element.textContent).toContain('0 of 120 mixed dragons found');
        press(panelButton(element, 'Mix a new egg'));
        expect(step()).toBe('Who gives the body?');
        expect(panelButton(element, 'Lay the egg')).toBeUndefined();
        press(pick('Ember'));
        expect(step()).toBe('Who gives the wings and tail?');
        // Its own kind makes nothing new.
        expect(pick('Starlight Ember').disabled).toBe(true);
        press(pick('Puff'));
        press(panelButton(element, 'Lay the egg'));
        expect(element.querySelector('.panel')!.textContent).toContain('Ember + Puff');
        expect(element.textContent).toContain('0 of 20 warm');
        expect(element.querySelector('.is-new')).toBeNull();

        store.warm(25);
        fixture.detectChanges();
        expect(element.querySelector('.panel h2')!.textContent).toContain('ready to hatch');
        tapThrice(fixture, element);
        expect(element.querySelector('.panel h2')!.textContent).toBe('Emberpuff');
        expect(element.querySelector('.panel')!.textContent).toContain(
          'Emberpuff has Ember’s body and Puff’s wings and tail.',
        );
        expect(element.querySelector('.panel .stage-line')).toBeNull();
        expect(element.textContent).toContain('1 of 120 mixed dragons found');
        // What the egg did not need helped the dragon evolving.
        expect(store.hatchery().growth).toBe(10);

        press(panelButton(element, 'Mix another egg'));
        press(pick('Ember'));
        expect(pick('Puff, already mixed').disabled).toBe(true);
      });

      it('takes a pick back with a second tap', () => {
        const { element, press, pick, step } = setUp();
        press(element.querySelector('.is-new'));
        press(pick('Ember'));
        press(pick('Fern'));
        expect(step()).toContain('What will hatch?');
        press(pick('Fern'));
        expect(step()).toBe('Who gives the wings and tail?');
        press(element.querySelector('.slot'));
        expect(step()).toBe('Who gives the body?');
        press(panelButton(element, 'Not now'));
        expect(element.querySelector('app-mix-picker')).toBeNull();
      });

      it('lets a dragon evolve while the mixed egg still needs warmth', () => {
        const nest = { id: 'mix:ember+puff', warmth: 3 };
        const { element } = setUp({ growth: 30, nest });
        expect(element.querySelector('.panel h2')!.textContent).toContain(
          'Fern is ready to evolve!',
        );
      });

      it('shows the mixed egg in the game header', () => {
        save({ nest: { id: 'mix:ember+puff', warmth: 3 } });
        const fixture = TestBed.createComponent(EggChip);
        fixture.detectChanges();
        const element = fixture.nativeElement as HTMLElement;
        expect(element.querySelector('a')!.getAttribute('aria-label')).toBe(
          'Dragon Hatchery. Dragon egg: 3 of 20 warm',
        );
        expect(element.querySelector('app-egg-icon')).not.toBeNull();
      });

      it('has the same texts and placeholders in every language', () => {
        const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
        for (const texts of Object.values(mixTranslations))
          for (const [key, text] of Object.entries(mixTranslations.en))
            expect(holes(texts[key as keyof typeof texts]), key).toEqual(holes(text));
      });
    });
  });

  describe('treasures', () => {
    const save = (more: object = {}) =>
      localStorage.setItem(
        'feenland.hatchery',
        JSON.stringify({
          version: 1,
          egg: 'twinkle',
          warmth: 12,
          hatched: ['fern', 'ember', 'puff'],
          hatches: 3,
          favorite: 'fern',
          answers: 102,
          ...more,
        }),
      );
    const open = () => {
      const fixture = TestBed.createComponent(Hatchery);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      const press = (target: Element | null | undefined) => {
        (target as HTMLButtonElement).click();
        fixture.detectChanges();
      };
      return { element, press, store: TestBed.inject(HatcheryStore) };
    };

    it('opens a chest before the egg, and puts the treasure straight on the favourite', () => {
      save();
      const { element, press, store } = open();
      expect(element.querySelector('.panel h2')!.textContent).toContain('A treasure chest!');
      for (let i = 0; i < 3; i++) press(element.querySelector('.egg-tap'));
      expect(store.hatchery().treasures).toHaveLength(1);
      const id = store.hatchery().treasures[0]!;
      const name = treasureTranslations.en[id];
      expect(element.querySelector('.panel h2')!.textContent).toContain(name);
      expect(element.querySelector('[role="status"]')!.textContent).toContain(name);
      press(element.querySelector('.panel .button.primary'));
      expect(store.outfit(dragonById('fern')!)).toEqual({ head: id });
      expect(element.querySelector('.panel h2')!.textContent).toContain('Fern');
      const worn = element.querySelector('app-treasure-shelf button')!;
      expect(worn.getAttribute('aria-pressed')).toBe('true');
      // Home again, the egg has its turn.
      press([...element.querySelectorAll('.panel button')].at(-1));
      expect(element.textContent).toContain('12 of 50 warm');
    });

    it('dresses the dragon in the nest from the shelf, and says what it wears', () => {
      save({ treasures: ['crown', 'scarf'], hatches: 3 });
      const { element, press, store } = open();
      const items = () => [...element.querySelectorAll('app-treasure-shelf button')];
      const status = () => element.querySelector('[role="status"]')!.textContent;
      press(items()[0]);
      // The nest held an egg, so the favourite comes to try it on.
      expect(element.querySelector('.panel h2')!.textContent).toContain('Fern');
      expect(status()).toContain('Fern is wearing: Crown.');
      press(items()[1]);
      expect(store.outfit(dragonById('fern')!)).toEqual({ head: 'crown', neck: 'scarf' });
      press(items()[0]);
      expect(status()).toContain('Taken off: Crown.');
      expect(items().map((item) => item.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
      // Another dragon from the book has its own outfit.
      press(element.querySelectorAll('button.dragon-card')[0]);
      expect(items().map((item) => item.getAttribute('aria-pressed'))).toEqual(['false', 'false']);
    });

    it('shows the next chest filling once every dragon is in its final form', () => {
      const all = DRAGONS.map((dragon) => dragon.id);
      save({
        hatched: all,
        hatches: 12,
        stages: Object.fromEntries(all.map((id) => [id, 2])),
        chests: 1,
        growth: 35,
        treasures: TREASURES.slice(0, 11).map((treasure) => treasure.id),
      });
      const { element } = open();
      const meter = element.querySelector('[role="progressbar"]')!;
      expect(meter.getAttribute('aria-valuetext')).toBe('35 of 80 to the next treasure chest');
      expect(element.querySelector('app-treasure-shelf')!.textContent).toContain(
        '11 of 20 treasures found',
      );
    });

    it('says in a game that a chest is waiting', () => {
      save();
      const fixture = TestBed.createComponent(EggChip);
      fixture.detectChanges();
      const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
      expect(link.getAttribute('aria-label')).toContain('A treasure chest is waiting!');
    });

    it('has the same texts and placeholders in every language', () => {
      const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
      for (const texts of Object.values(treasureTranslations)) {
        expect(Object.keys(texts).sort()).toEqual(Object.keys(treasureTranslations.en).sort());
        for (const [key, text] of Object.entries(texts))
          expect(holes(text), key).toEqual(
            holes(treasureTranslations.en[key as keyof typeof texts]),
          );
      }
    });
  });

  it('has identical hatchery message keys for every language', () => {
    const keys = Object.keys(hatcheryTranslations.en).sort();
    for (const messages of Object.values(hatcheryTranslations))
      expect(Object.keys(messages).sort()).toEqual(keys);
  });
});
