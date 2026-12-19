import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { CollectionRow } from './collection-row';

@Component({
  imports: [CollectionRow],
  template: `<ui-collection-row
      class="village"
      heading="Your summit village"
      [count]="count()"
      [note]="note()"
    >
      <ol class="houses">
        <li class="built">1</li>
        <li>2</li>
      </ol>
      <p class="best">Best: 40</p>
    </ui-collection-row>
    <ui-collection-row heading="Your night sky"><ul></ul></ui-collection-row>`,
})
class Host {
  readonly count = signal<string | undefined>('1 of 2 houses');
  readonly note = signal<string | undefined>(undefined);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, row: element.querySelector<HTMLElement>('.village')! };
}

describe('CollectionRow', () => {
  it('labels its section with the heading and shows the count beside it', () => {
    const { row } = setup();
    const section = row.querySelector('section')!;
    const heading = row.querySelector('h3')!;
    expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(row.querySelector('.ui-collection-title')?.textContent).toBe('Your summit village');
    expect(row.querySelector('.ui-collection-count')?.textContent).toBe('1 of 2 houses');
  });

  it('gives every row its own heading id', () => {
    const { element } = setup();
    const ids = [...element.querySelectorAll('h3')].map((heading) => heading.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('projects the slots and lines of the game', () => {
    const { row } = setup();
    expect(row.querySelectorAll('.ui-collection-slots .houses li')).toHaveLength(2);
    expect(row.querySelector('.ui-collection-slots .best')?.textContent).toBe('Best: 40');
  });

  it('shows the count and note only when given', () => {
    const { fixture, row } = setup();
    expect(row.querySelector('.ui-collection-note')).toBeNull();
    fixture.componentInstance.count.set(undefined);
    fixture.componentInstance.note.set('One more level until the next house.');
    fixture.detectChanges();
    expect(row.querySelector('.ui-collection-count')).toBeNull();
    expect(row.querySelector('.ui-collection-note')?.textContent).toBe(
      'One more level until the next house.',
    );
  });
});
