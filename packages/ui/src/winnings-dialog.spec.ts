import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { WinningsAward, WinningsDialog } from './winnings-dialog';

@Component({
  imports: [WinningsDialog],
  template: `<ui-winnings-dialog
    heading="Well done!"
    subheading="One empty seat"
    [won]="won()"
    starsLabel="2 of 3 stars"
    [awards]="awards"
    goLabel="Continue"
    [stayLabel]="stayLabel()"
    (done)="closed = closed + 1"
    (stay)="stayed = stayed + 1"
  >
    <p uiWinningsGame class="game">The Mountain Gondola</p>
  </ui-winnings-dialog>`,
})
class Host {
  readonly won = signal<number | null>(2);
  readonly awards: WinningsAward[] = [
    { kind: 'completed', label: 'Adventure completed' },
    { kind: 'mastery', label: 'Mastery earned' },
  ];
  readonly stayLabel = signal('');
  closed = 0;
  stayed = 0;
}

describe('WinningsDialog', () => {
  it('shows the stars won and not won, the awards and the game, labelled by its heading', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    const heading = dialog.querySelector('h2')!;
    expect(heading.textContent).toContain('Well done!');
    expect(dialog.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(dialog.querySelector('.game')!.textContent).toContain('The Mountain Gondola');
    expect(dialog.querySelectorAll('.win-star')).toHaveLength(3);
    expect(dialog.querySelectorAll('.win-star.earned')).toHaveLength(2);
    expect(dialog.querySelector('.win-stars')!.getAttribute('aria-label')).toBe('2 of 3 stars');
    const awards = [...dialog.querySelectorAll('.win-awards li')].map((li) => li.className);
    expect(awards).toEqual(['completed', 'mastery']);
  });

  it('leaves the stars out for a level without stars', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.won.set(null);
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    expect(dialog.querySelector('.win-stars')).toBeNull();
    expect(dialog.textContent).toContain('Adventure completed');
  });

  it('offers a second button that stays, which Escape also takes', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.stayLabel.set('Stay here');
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    const [go, stay] = [...dialog.querySelectorAll<HTMLButtonElement>('button')];
    expect(stay!.textContent).toContain('Stay here');
    stay!.click();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(fixture.componentInstance.stayed).toBe(2);
    go!.click();
    expect(fixture.componentInstance.closed).toBe(1);
  });

  it('closes from its button and from Escape', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    dialog.querySelector<HTMLButtonElement>('button')!.click();
    const escape = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.closed).toBe(2);
  });
});
