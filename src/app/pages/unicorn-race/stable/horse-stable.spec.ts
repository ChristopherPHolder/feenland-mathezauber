import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vite-plus/test';
import { LocaleService } from '../../../core/locale';
import { GameMusic } from '../../../shared/game-music';
import { RaceSounds } from '../race-sounds';
import { RaceStore } from '../race-store';
import { UnicornRace } from '../unicorn-race';

describe('the Stable', () => {
  const sounds = { play: vi.fn(), toggle: vi.fn(), unlock: vi.fn(), enabled: true };
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [UnicornRace],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'unicorn-race-1' })) },
        },
      ],
    });
    TestBed.overrideComponent(UnicornRace, {
      set: { providers: [{ provide: RaceSounds, useValue: sounds }, GameMusic] },
    });
  });
  afterEach(() => TestBed.resetTestingModule());

  function setup(locale: 'en' | 'de' = 'en') {
    const fixture = TestBed.createComponent(UnicornRace);
    TestBed.inject(LocaleService).select(locale);
    fixture.detectChanges();
    TestBed.tick();
    const element = fixture.nativeElement as HTMLElement;
    const store = TestBed.inject(RaceStore);
    const find = <T extends HTMLElement>(selector: string) => {
      const found = element.querySelector<T>(selector);
      expect(found, selector).toBeTruthy();
      return found!;
    };
    const tab = (name: string) => {
      const button = [...element.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(
        (candidate) => candidate.textContent?.includes(name),
      );
      expect(button, name).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    const choose = (group: string, index: number) => {
      const radio = element.querySelectorAll<HTMLInputElement>(`input[name="horse-${group}"]`)[
        index
      ];
      radio.click();
      fixture.detectChanges();
    };
    const press = (selector: string) => {
      find<HTMLButtonElement>(selector).click();
      fixture.detectChanges();
    };
    return { fixture, element, store, find, tab, choose, press };
  }

  it('opens by itself on the first visit, with Lumi ready, and only that once', () => {
    const { element, store, find, press } = setup();
    expect(find('app-horse-stable')).toBeTruthy();
    expect(element.querySelector('.intro')).toBeNull();
    expect(document.activeElement?.id).toBe('stable-title');
    expect(find('.tag').textContent).toContain('Lumi');
    expect(find<HTMLInputElement>('#horse-name').placeholder).toBe('Lumi');
    press('.done');
    expect(element.querySelector('app-horse-stable')).toBeNull();
    expect(find('.intro')).toBeTruthy();
    expect(store.save().stableSeen).toBe(true);
    expect(JSON.parse(localStorage.getItem('feenland.unicorn-race.v1')!).stableSeen).toBe(true);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [UnicornRace],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'unicorn-race-1' })) },
        },
      ],
    });
    const again = TestBed.createComponent(UnicornRace);
    again.detectChanges();
    expect((again.nativeElement as HTMLElement).querySelector('.intro')).toBeTruthy();
  });

  it('changes and saves each part the moment it is tapped', () => {
    const { store, tab, choose, find, element } = setup();
    tab('Horn & wings');
    const kinds = [...element.querySelectorAll('.kind-name')].map((name) => name.textContent);
    expect(kinds).toEqual(['Unicorn', 'Pegasus', 'Winged unicorn', 'Pony']);
    choose('kind', 2);
    expect(store.save().horse.kind).toBe('alicorn');
    expect(find('.flat app-racer .wing')).toBeTruthy();
    expect(find('.flat app-racer .horn')).toBeTruthy();
    tab('Coat');
    // Ten coats for everyone and three sparkle specials.
    expect(element.querySelectorAll('input[name="horse-coat"]')).toHaveLength(13);
    expect(find('.swatch:has(:checked)').textContent).toContain('Snow white');
    choose('coat', 9);
    expect(store.save().horse.coat).toBe('midnight');
    expect(find('.swatch:has(:checked)').textContent).toContain('Midnight');
    expect(find<HTMLElement>('.flat app-racer').style.getPropertyValue('--coat')).toBe('#48437a');
    tab('Mane');
    choose('mane', 2);
    expect(store.save().horse.mane).toBe('ocean');
    expect(JSON.parse(localStorage.getItem('feenland.unicorn-race.v1')!).horse).toEqual({
      name: '',
      kind: 'alicorn',
      coat: 'midnight',
      mane: 'ocean',
      marking: 'none',
      horn: 'gold',
      hair: 'flowing',
      eyes: 'dark',
      hooves: 'natural',
      wings: 'soft',
    });
  });

  it('adds markings and a horn colour, and keeps the horn row in place for a pony', () => {
    const { store, tab, choose, find, element } = setup();
    tab('Markings');
    const names = [...element.querySelectorAll('.kind-name')].map((name) => name.textContent);
    expect(names).toEqual(['None', 'Star', 'Blaze', 'Socks', 'Spots', 'Patches']);
    choose('marking', 2);
    expect(store.save().horse.marking).toBe('blaze');
    expect(find('.flat app-racer .blaze')).toBeTruthy();
    choose('marking', 3);
    const flat = find<HTMLElement>('.flat app-racer');
    expect(flat.style.getPropertyValue('--sock-near')).toMatch(/^url\(#racer-sock-\d+-near\)$/);
    expect(flat.querySelector('linearGradient')).toBeTruthy();
    tab('Horn & wings');
    expect(find('.extra-title').textContent).toContain('Horn colour');
    choose('horn', 3);
    expect(store.save().horse.horn).toBe('crystal');
    expect(flat.style.getPropertyValue('--horn')).toBe('#c4f4ff');
    choose('kind', 3);
    expect(find('.extras').classList).toContain('is-hidden');
    expect(element.querySelector<HTMLInputElement>('input[name="horse-horn"]')!.disabled).toBe(
      true,
    );
    // The horn colour is kept for when the horn comes back.
    expect(store.save().horse.horn).toBe('crystal');
  });

  it('gives wings, hooves, hairstyles and eyes their own colours and styles', () => {
    const { store, tab, choose, find, element } = setup();
    tab('Horn & wings');
    // A unicorn has no wings to colour; a winged unicorn colours its horn and wings in one row.
    expect(element.querySelector('input[name="horse-wings"]')).toBeNull();
    choose('kind', 2);
    const titles = [...element.querySelectorAll('.extra-title')].map((title) => title.textContent);
    expect(titles).toEqual(['Horn colour', 'Wing colour']);
    choose('wings', 1);
    expect(store.save().horse.wings).toBe('rainbow');
    const flat = find<HTMLElement>('.flat app-racer');
    expect(flat.style.getPropertyValue('--wing-fill')).toMatch(/^url\(#racer-sock-\d+-wing\)$/);
    expect(flat.querySelectorAll('linearGradient stop')).toHaveLength(6);
    // A pegasus has no horn, so only its wings are coloured.
    choose('kind', 1);
    expect(element.querySelector('input[name="horse-horn"]')).toBeNull();
    expect(element.querySelector('input[name="horse-wings"]:checked')).toBeTruthy();
    tab('Coat');
    choose('hooves', 1);
    expect(store.save().horse.hooves).toBe('gold');
    expect(flat.style.getPropertyValue('--hoof')).toBe('#ffd54a');
    tab('Mane');
    const styles = [...element.querySelectorAll('input[name="horse-hair"]')].map((radio) =>
      radio.closest('label')?.textContent?.trim(),
    );
    expect(styles).toEqual(['Flowing', 'Long', 'Short', 'Braided']);
    choose('hair', 3);
    expect(store.save().horse.hair).toBe('braids');
    expect(flat.classList).toContain('is-braided');
    expect(flat.querySelectorAll('.braid ellipse').length).toBeGreaterThan(5);
    tab('Markings');
    choose('marking', 5);
    expect(store.save().horse.marking).toBe('pinto');
    expect(flat.querySelectorAll('.spots path')).toHaveLength(3);
    choose('eyes', 2);
    expect(store.save().horse.eyes).toBe('green');
    expect(flat.style.getPropertyValue('--eye')).toBe('#29ad6a');
    expect(flat.querySelector('.pupil')).toBeTruthy();
  });

  it('dresses the horse in earned keepsakes and shows how to earn the rest', () => {
    const { store, tab, find, fixture, element } = setup();
    store.recordRace(1, 1, 'gold', 10, 50000);
    store.recordRace(2, 1, 'gold', 10, 50000);
    store.recordRace(3, 1, 'gold', 10, 50000);
    tab('Dress up');
    const dresses = [...element.querySelectorAll('.dress')];
    expect(dresses).toHaveLength(6);
    expect(dresses[0].textContent).toContain('Just Lumi');
    expect(element.querySelectorAll('.dress.locked')).toHaveLength(4);
    expect(find('.dress.locked').textContent).toContain('Cloud wings: finish the Sky Cup');
    expect(find<HTMLInputElement>('.dress.locked input').disabled).toBe(true);
    element.querySelectorAll<HTMLInputElement>('input[name="horse-outfit"]')[1].click();
    fixture.detectChanges();
    expect(store.save().outfit).toBe('wreath');
    expect(find('.flat app-racer .wreath')).toBeTruthy();
  });

  it('tries a sparkle special on, and buys it only with enough sparkles', () => {
    const { store, tab, choose, find, fixture, element, press } = setup();
    tab('Coat');
    const golden = element.querySelectorAll<HTMLInputElement>('input[name="horse-coat"]')[11];
    expect(golden.closest('.swatch')?.textContent).toContain('Gold, 500 sparkles');
    expect(find('.balance').textContent).toContain('0');
    choose('coat', 11);
    // Tried on: the horse shows it, the save does not have it, and Done gives way to the buy bar.
    expect(find<HTMLElement>('.flat app-racer').style.getPropertyValue('--coat')).toBe('#ffd56b');
    expect(store.save().horse.coat).toBe('snow');
    expect(element.querySelector('.done')).toBeNull();
    expect(find('.short').textContent).toContain('500 more ✨ needed');
    expect(find('[role="status"]').textContent).toContain('It costs 500 sparkles, you have 0.');
    press('.no-thanks');
    expect(find<HTMLElement>('.flat app-racer').style.getPropertyValue('--coat')).toBe('#fffdfd');
    expect(find('.swatch:has(:checked)').textContent).toContain('Snow white');
    expect(find('.done')).toBeTruthy();
    // After a few races there are sparkles to spend.
    store.recordRace(1, 1, 'gold', 650, 50000);
    fixture.detectChanges();
    choose('coat', 11);
    press('.buy-button');
    expect(sounds.play).toHaveBeenCalledWith('buy');
    expect(store.save().horse.coat).toBe('golden');
    expect(store.save().owned).toEqual(['coat:golden']);
    expect(store.balance()).toBe(150);
    expect(find('.balance').textContent).toContain('150');
    expect(golden.closest('.swatch')?.querySelector('.price')).toBeNull();
    // Owned now, so wearing it again needs no buying.
    choose('coat', 0);
    choose('coat', 11);
    expect(store.save().horse.coat).toBe('golden');
    expect(element.querySelector('.buy')).toBeNull();
    // Switching tabs puts a try-on back.
    tab('Mane');
    choose('mane', 10);
    expect(find('.short').textContent).toContain('450 more ✨ needed');
    tab('Coat');
    expect(element.querySelector('.buy')).toBeNull();
    expect(store.save().horse.mane).toBe('rainbow');
  });

  it('turns the stand when the horse is dragged', () => {
    const { find, fixture } = setup();
    const preview = find<HTMLElement>('.preview');
    const component = fixture.debugElement.query((node) => node.name === 'app-horse-stable')
      .componentInstance as { world: () => { spin: number } };
    const pointer = (type: string, clientX: number) =>
      preview.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true }), { clientX, pointerId: 1 }),
      );
    pointer('pointerdown', 100);
    pointer('pointermove', 150);
    pointer('pointerup', 150);
    pointer('pointermove', 300);
    expect(component.world().spin).toBeCloseTo(0.6);
    // The same turn without dragging: a tap or a key on the labelled buttons.
    const right = find<HTMLButtonElement>('.turn.is-right');
    expect(right.getAttribute('aria-label')).toBe('Turn right');
    right.click();
    expect(component.world().spin).toBeCloseTo(0.6 + Math.PI / 4);
    find<HTMLButtonElement>('.turn.is-left').click();
    find<HTMLButtonElement>('.turn.is-left').click();
    expect(component.world().spin).toBeCloseTo(0.6 - Math.PI / 4);
  });

  it('names the horse by typing or with one tap on an idea', () => {
    const { store, find, fixture, press, element } = setup();
    const field = find<HTMLInputElement>('#horse-name');
    expect(element.querySelector('label[for="horse-name"]')?.textContent).toContain(
      'What is your horse called?',
    );
    field.value = 'Star ';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    // The space being typed stays in the field; the save keeps the tidy name.
    expect(field.value).toBe('Star ');
    expect(store.save().horse.name).toBe('Star');
    field.value = 'Star Dust';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(find('.tag').textContent).toContain('Star Dust');
    const ideas = () =>
      [...element.querySelectorAll('.idea:not(.more)')].map((idea) => idea.textContent?.trim());
    expect(ideas()).toEqual(['Star', 'Daisy', 'Comet', 'Bella', 'Sunny']);
    press('.idea.more');
    expect(ideas()).toEqual(['Pebbles', 'Twinkle', 'Maple', 'Rosie', 'Blaze']);
    press('.idea:not(.more)');
    expect(store.save().horse.name).toBe('Pebbles');
    expect(field.value).toBe('Pebbles');
    expect(find('.idea[aria-pressed="true"]').textContent).toContain('Pebbles');
    // Clearing the name brings Lumi back.
    field.value = '';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(find('.tag').textContent).toContain('Lumi');
  });

  it('surprises with a new look but keeps the name', () => {
    const { store, press } = setup();
    store.setHorse({ ...store.save().horse, name: 'Pip' });
    const before = store.save().horse;
    press('.surprise');
    const after = store.save().horse;
    expect(after.name).toBe('Pip');
    // Any part may be the new one: with only a few checked, one roll in a hundred looks the same.
    expect(after).not.toEqual(before);
  });

  it('moves between tabs with the arrow keys', () => {
    const { element, fixture, find } = setup();
    const tabs = () => [...element.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(find('[role="tabpanel"]').getAttribute('aria-labelledby')).toBe('stable-tab-name');
    tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(tabs()[5].getAttribute('aria-selected')).toBe('true');
    expect(tabs()[5].tabIndex).toBe(0);
    expect(tabs()[0].tabIndex).toBe(-1);
    expect(document.activeElement).toBe(tabs()[5]);
    expect(find('[role="tabpanel"]').getAttribute('aria-labelledby')).toBe('stable-tab-dress');
    tabs()[5].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    fixture.detectChanges();
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('opens from the horse in the lineup and hands focus back to it on Done', async () => {
    const { store, element, fixture, press, find } = setup('de');
    press('.done');
    store.setHorse({ ...store.save().horse, name: 'Keks' });
    fixture.detectChanges();
    const edit = find<HTMLButtonElement>('.lineup button.is-lumi');
    expect(edit.getAttribute('aria-label')).toBe('Keks ändern');
    edit.click();
    fixture.detectChanges();
    expect(find('app-horse-stable')).toBeTruthy();
    expect(find('.tab[aria-selected="true"]').textContent).toContain('Name');
    expect(find('.done').textContent).toContain('Fertig');
    press('.done');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(document.activeElement).toBe(element.querySelector('.lineup button.is-lumi'));
  });
});
