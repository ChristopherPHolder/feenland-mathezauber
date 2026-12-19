import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { PaceChooser, type PaceOption } from './pace-chooser';

type Pace = 'off' | 'relaxed' | 'normal' | 'fast';

@Component({
  imports: [PaceChooser],
  template: `<ui-pace-chooser
    heading="Do you want an hourglass?"
    [help]="help()"
    [note]="note()"
    [options]="options()"
    [(value)]="pace"
  >
    <ng-template let-option let-index="index" let-selected="selected">
      <svg class="art" [attr.data-index]="index" [attr.data-selected]="selected">
        <title>{{ option.id }}</title>
      </svg>
    </ng-template>
  </ui-pace-chooser>`,
})
class Host {
  readonly pace = signal<Pace>('off');
  readonly help = signal<string | undefined>('No sand, no rush.');
  readonly note = signal<string | undefined>(undefined);
  readonly options = signal<readonly PaceOption<Pace>[]>([
    { id: 'off', title: 'No hourglass', detail: 'All the time you need' },
    { id: 'relaxed', title: 'Relaxed', detail: '30 s' },
    { id: 'normal', title: 'Normal', detail: '20 s', badge: 'Peeks are free' },
    { id: 'fast', title: 'Fast', detail: '12 s' },
  ]);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  const radios = () => [...element.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  return { fixture, element, radios };
}

describe('PaceChooser', () => {
  it('names the group with its heading and describes it with the help line', () => {
    const { element } = setup();
    const group = element.querySelector('fieldset')!;
    expect(group.querySelector('legend')?.textContent?.trim()).toBe('Do you want an hourglass?');
    const help = element.querySelector('.ui-pace-help')!;
    expect(help.textContent).toBe('No sand, no rush.');
    expect(group.getAttribute('aria-describedby')).toBe(help.id);
  });

  it('adds a screen-reader note to the description and drops a missing help line', () => {
    const { fixture, element } = setup();
    fixture.componentInstance.help.set(undefined);
    fixture.componentInstance.note.set('A full hourglass keeps the crystal.');
    fixture.detectChanges();
    const note = element.querySelector('.sr-only')!;
    expect(element.querySelector('.ui-pace-help')).toBeNull();
    expect(element.querySelector('fieldset')!.getAttribute('aria-describedby')).toBe(note.id);
  });

  it('shows one radio card per option with its title, detail, badge and picture', () => {
    const { element, radios } = setup();
    const cards = [...element.querySelectorAll('label.ui-pace-card')];
    expect(cards).toHaveLength(4);
    expect(cards[0].querySelector('.ui-pace-title')?.textContent).toBe('No hourglass');
    expect(cards[1].querySelector('.ui-pace-detail')?.textContent).toBe('30 s');
    expect(cards[2].querySelector('.ui-pace-badge')?.textContent).toBe('Peeks are free');
    expect(cards[3].querySelector('svg.art')?.getAttribute('data-index')).toBe('3');
    expect(cards[3].querySelector('.ui-pace-icon')?.getAttribute('aria-hidden')).toBe('true');
    const names = new Set(radios().map((radio) => radio.name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe('');
  });

  it('checks the chosen card and reports a new choice', () => {
    const { fixture, element, radios } = setup();
    expect(radios().map((radio) => radio.checked)).toEqual([true, false, false, false]);
    expect(element.querySelector('.is-selected .ui-pace-title')?.textContent).toBe('No hourglass');

    radios()[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.pace()).toBe('normal');
    expect(element.querySelector('.is-selected .ui-pace-title')?.textContent).toBe('Normal');
    expect(element.querySelector('.is-selected svg')?.getAttribute('data-selected')).toBe('true');
  });

  it('follows a value the game sets itself', () => {
    const { fixture, radios } = setup();
    fixture.componentInstance.pace.set('fast');
    fixture.detectChanges();
    expect(radios()[3].checked).toBe(true);
  });

  it('gives each chooser its own group name', () => {
    const first = setup().radios()[0].name;
    const second = setup().radios()[0].name;
    expect(first).not.toBe(second);
  });
});
