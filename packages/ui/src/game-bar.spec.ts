import { TestBed } from '@angular/core/testing';
import { GameBar } from './game-bar';

function render(detail: string, extra = '') {
  const fixture = TestBed.createComponent(GameBar);
  fixture.componentRef.setInput('title', 'Unicorn Rainbow Race');
  fixture.componentRef.setInput('detail', detail);
  fixture.componentRef.setInput('extra', extra);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('GameBar', () => {
  it('puts the extra detail after the detail, in its own span phones can hide', () => {
    const bar = render('Race 2 of 22 · Heat 1', 'Flower meadow');
    expect(bar.querySelector('p')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Race 2 of 22 · Heat 1 · Flower meadow',
    );
    expect(bar.querySelector('.extra')?.textContent).toBe(' · Flower meadow');
  });

  it('shows no separator without extra detail', () => {
    const bar = render('Level 1 of 12');
    expect(bar.querySelector('.extra')).toBeNull();
    expect(bar.querySelector('p')?.textContent?.trim()).toBe('Level 1 of 12');
  });
});
