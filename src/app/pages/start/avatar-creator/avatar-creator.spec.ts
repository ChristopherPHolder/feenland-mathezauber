import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type AvatarSpec, startingAvatar } from '@feenland/ui';
import { LocaleService } from '../../../core/locale';
import { AvatarCreator } from './avatar-creator';

@Component({
  imports: [AvatarCreator],
  template: `<app-avatar-creator [(spec)]="spec" />`,
})
class Host {
  readonly spec = signal<AvatarSpec>(startingAvatar('girl', 'fairy'));
}

describe('the avatar creator', () => {
  afterEach(() => TestBed.resetTestingModule());

  function setup(locale: 'en' | 'de' = 'en') {
    const fixture = TestBed.createComponent(Host);
    TestBed.inject(LocaleService).select(locale);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const tabs = () => [...element.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const tab = (name: string) => {
      const button = tabs().find((candidate) => candidate.textContent?.includes(name));
      expect(button, name).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    /** Ticks the answer with that name, a picture card's or a swatch's. */
    const choose = (name: string) => {
      const label = [...element.querySelectorAll<HTMLLabelElement>('.panel label')].find(
        (candidate) => candidate.textContent?.trim() === name,
      );
      expect(label, name).toBeTruthy();
      label!.querySelector('input')!.click();
      fixture.detectChanges();
    };
    const legends = () =>
      [...element.querySelectorAll('legend')].map((legend) => legend.textContent?.trim());
    return {
      fixture,
      element,
      tabs,
      tab,
      choose,
      legends,
      spec: () => fixture.componentInstance.spec(),
    };
  }

  it('shows the child on the stand, the tabs and the first questions', () => {
    const { element, tabs, legends } = setup();
    // Without WebGL the stand shows the flat portrait.
    expect(element.querySelector('.stand ui-avatar')).toBeTruthy();
    expect(tabs().map((button) => button.textContent?.trim())).toHaveLength(9);
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(legends()).toEqual(['Fairy or dragon rider?', 'Girl or boy?']);
  });

  it('makes the fairy a dragon rider with the rider’s outfit and a baby dragon tab', () => {
    const { choose, spec, tabs, tab, legends } = setup();
    choose('Dragon rider');
    expect(spec().kind).toBe('rider');
    expect(spec().gear).toBe(true);
    expect(spec().cape).toBe('cape');
    expect(spec().hat).toBe('goggles');
    expect(tabs().at(-1)!.textContent).toContain('Dragon');
    tab('Dragon');
    expect(legends()).toEqual(['Your baby dragon', 'Dragon colour']);
    choose('Water dragon');
    expect(spec().dragon).toBe('water');
  });

  it('changes the face, hair and clothes and ticks what is worn', () => {
    const { choose, spec, tab, element } = setup();
    tab('Face');
    choose('Green');
    expect(spec().eyes).toBe('#3d8c4e');
    choose('Round glasses');
    expect(spec().glasses).toBe('round');
    tab('Hair');
    choose('Afro');
    choose('Blue');
    expect(spec().hair).toBe('afro');
    expect(spec().hairColour).toBe('#4f8cff');
    tab('Top');
    choose('Hoodie');
    expect(spec().top).toBe('hoodie');
    const checked = [...element.querySelectorAll<HTMLInputElement>('.panel input:checked')];
    expect(checked.map((input) => input.closest('label')!.textContent?.trim())).toContain('Hoodie');
  });

  it('makes a girl fairy a boy fairy in leaves, keeping her colours', () => {
    const { choose, spec } = setup();
    const before = spec();
    choose('Boy');
    expect(spec().figure).toBe('boy');
    expect(spec().top).toBe('leaves');
    expect(spec().topColour).toBe(before.topColour);
    expect(spec().skin).toBe(before.skin);
  });

  it('surprises with a new look that keeps fairy or rider', () => {
    const { element, fixture, spec } = setup();
    const before = spec();
    element.querySelector<HTMLButtonElement>('.surprise')!.click();
    fixture.detectChanges();
    expect(spec()).not.toEqual(before);
    expect(spec().kind).toBe(before.kind);
    expect(spec().figure).toBe(before.figure);
  });

  it('moves between tabs with the arrow keys, as tabs do', () => {
    const { tabs, fixture } = setup();
    tabs()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(tabs().at(-1)!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs().at(-1));
  });

  it('speaks German', () => {
    const { legends } = setup('de');
    expect(legends()).toEqual(['Fee oder Drachenreiter?', 'Mädchen oder Junge?']);
  });
});
