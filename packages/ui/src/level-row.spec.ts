import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { LevelRow } from './level-row';

@Component({
  imports: [LevelRow],
  template: `<ui-level-row label="All levels">
      @for (n of levels; track n) {
        <a class="ui-level" href="#" [attr.aria-current]="n === current() ? 'page' : null">{{
          n
        }}</a>
      }
    </ui-level-row>
    <ui-level-row label="Choose a level" role="group">
      @for (n of levels; track n) {
        <button type="button" class="ui-level" [attr.aria-pressed]="n === current()">
          {{ n }}
          @if (n === 2) {
            <span class="ui-level-badge">★</span>
          }
        </button>
      }
    </ui-level-row>`,
})
class Host {
  readonly levels = [1, 2, 3, 4];
  readonly current = signal(1);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  const [links, buttons] = [...element.querySelectorAll<HTMLElement>('ui-level-row')];
  return { fixture, element, links, buttons };
}

describe('LevelRow', () => {
  it('is a labelled navigation for links and a labelled group for buttons', () => {
    const { links, buttons } = setup();
    expect(links.getAttribute('role')).toBe('navigation');
    expect(links.getAttribute('aria-label')).toBe('All levels');
    expect(buttons.getAttribute('role')).toBe('group');
    expect(buttons.getAttribute('aria-label')).toBe('Choose a level');
  });

  it('shows the projected levels in order and keeps their state', () => {
    const { fixture, links, buttons } = setup();
    const numbers = [...links.querySelectorAll('.ui-level')].map((level) => level.textContent);
    expect(numbers).toEqual(['1', '2', '3', '4']);
    fixture.componentInstance.current.set(3);
    fixture.detectChanges();
    expect(links.querySelector('[aria-current="page"]')?.textContent).toBe('3');
    expect(buttons.querySelector('[aria-pressed="true"]')?.textContent?.trim()).toBe('3');
  });

  it('keeps a badge inside its level', () => {
    const { buttons } = setup();
    expect(buttons.querySelector('.ui-level-badge')?.closest('.ui-level')?.textContent).toContain(
      '2',
    );
  });
});
