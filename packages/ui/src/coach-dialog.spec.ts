import { describe, expect, it } from 'vite-plus/test';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CoachDialog } from './coach-dialog';
import { RewardBurst } from './reward-burst';

@Component({
  imports: [CoachDialog, RewardBurst],
  template: `<ui-coach-dialog title="How to play" go="Got it!" (done)="closed = closed + 1">
      <p class="film">A film</p>
    </ui-coach-dialog>
    <ui-reward-burst cheer="Fired!" [tags]="['First try']" points="+20" tone="rainbow" />`,
})
class Host {
  closed = 0;
}

describe('coach dialog and reward burst', () => {
  it('shows the projected film and reports done from the button and Escape', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('dialog .film')?.textContent).toBe('A film');
    expect(el.querySelector('h2')?.textContent).toBe('How to play');
    el.querySelector<HTMLButtonElement>('dialog .button')!.click();
    el.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(fixture.componentInstance.closed).toBe(2);
  });

  it('words the burst as given and keeps it from screen readers', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const burst = (fixture.nativeElement as HTMLElement).querySelector('ui-reward-burst')!;
    expect(burst.getAttribute('aria-hidden')).toBe('true');
    expect(burst.getAttribute('data-tone')).toBe('rainbow');
    expect(burst.querySelector('.cheer')?.textContent).toBe('Fired!');
    expect(burst.querySelectorAll('.tag')).toHaveLength(1);
  });
});
