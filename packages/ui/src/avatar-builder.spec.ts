import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { AvatarSpec } from './avatar';
import { AvatarBuilder, type AvatarBuilderLabels } from './avatar-builder';

const LABELS: AvatarBuilderLabels = {
  preview: 'Your avatar',
  creature: 'Who are you?',
  creatures: { fairy: 'Fairy', unicorn: 'Unicorn', dragon: 'Dragon', otter: 'Otter' },
  body: 'Colour',
  accent: 'Hair, mane and wings',
  hat: 'Hat',
  hats: {
    none: 'No hat',
    flower: 'Flower',
    crown: 'Crown',
    wizard: 'Wizard hat',
    bow: 'Bow',
    cap: 'Cap',
    star: 'Star',
  },
};

@Component({
  imports: [AvatarBuilder],
  template: `<ui-avatar-builder [(spec)]="spec" [colours]="colours" [labels]="labels" />`,
})
class Host {
  readonly spec = signal<AvatarSpec>({
    creature: 'fairy',
    body: '#9ee6c0',
    accent: '#F2C65A',
    hat: 'none',
  });
  readonly colours = [
    { hex: '#9ee6c0', label: 'Mint' },
    { hex: '#f2c65a', label: 'Gold' },
    { hex: '#7c5cd6', label: 'Purple' },
  ];
  readonly labels = LABELS;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const groups = [...el.querySelectorAll('fieldset')];
  const radios = (group: number) => [
    ...groups[group].querySelectorAll<HTMLInputElement>('input[type=radio]'),
  ];
  return { fixture, el, groups, radios };
}

describe('AvatarBuilder', () => {
  it('names its four groups with the given legends and the preview with its label', () => {
    const { el, groups } = setup();
    expect(groups.map((group) => group.querySelector('legend')!.textContent!.trim())).toEqual([
      'Who are you?',
      'Colour',
      'Hair, mane and wings',
      'Hat',
    ]);
    const preview = el.querySelector('.preview ui-avatar')!;
    expect(preview.getAttribute('role')).toBe('img');
    expect(preview.getAttribute('aria-label')).toBe('Your avatar');
  });

  it('offers every creature, colour and hat as native radios, each group its own name', () => {
    const { radios } = setup();
    expect(radios(0).map((radio) => radio.value)).toEqual(['fairy', 'unicorn', 'dragon', 'otter']);
    expect(radios(1).map((radio) => radio.value)).toEqual(['#9ee6c0', '#f2c65a', '#7c5cd6']);
    expect(radios(3)).toHaveLength(7);
    const names = [0, 1, 2, 3].map((group) => new Set(radios(group).map((radio) => radio.name)));
    expect(names.every((name) => name.size === 1)).toBe(true);
    expect(new Set(names.map((name) => [...name][0])).size).toBe(4);
  });

  it('labels each choice with its own words and hides the small previews', () => {
    const { groups } = setup();
    const creatures = [...groups[0].querySelectorAll('label')].map((label) =>
      label.textContent!.trim(),
    );
    expect(creatures).toEqual(['Fairy', 'Unicorn', 'Dragon', 'Otter']);
    expect(groups[1].querySelector('label')!.textContent!.trim()).toBe('Mint');
    expect(groups[3].querySelector('label')!.textContent!.trim()).toBe('No hat');
    for (const avatar of groups[0].querySelectorAll('ui-avatar'))
      expect(avatar.getAttribute('aria-hidden')).toBe('true');
  });

  it('checks the current choices, matching colours whatever their case', () => {
    const { radios } = setup();
    expect(radios(0).find((radio) => radio.checked)!.value).toBe('fairy');
    expect(radios(1).find((radio) => radio.checked)!.value).toBe('#9ee6c0');
    expect(radios(2).find((radio) => radio.checked)!.value).toBe('#f2c65a');
    expect(radios(3).find((radio) => radio.checked)!.value).toBe('none');
  });

  it('updates the spec when a child chooses, and the preview cheers', () => {
    const { fixture, el, radios } = setup();
    const host = fixture.componentInstance;
    const pick = (group: number, value: string) => {
      radios(group)
        .find((radio) => radio.value === value)!
        .click();
      fixture.detectChanges();
    };
    expect(el.querySelector('.preview ui-avatar')!.classList).not.toContain('is-cheer');

    pick(0, 'dragon');
    pick(1, '#7c5cd6');
    pick(2, '#9ee6c0');
    pick(3, 'wizard');
    expect(host.spec()).toEqual({
      creature: 'dragon',
      body: '#7c5cd6',
      accent: '#9ee6c0',
      hat: 'wizard',
    });
    expect(el.querySelector('.preview ui-avatar')!.classList).toContain('is-cheer');
    expect(radios(0).find((radio) => radio.checked)!.value).toBe('dragon');
  });

  it('previews each creature and hat in the current colours', () => {
    const { groups } = setup();
    for (const group of [groups[0], groups[3]])
      for (const avatar of group.querySelectorAll('ui-avatar')) {
        const fills = [...avatar.querySelectorAll('path')].map((path) => path.getAttribute('fill'));
        expect(fills).toContain('#9ee6c0');
      }
  });
});
