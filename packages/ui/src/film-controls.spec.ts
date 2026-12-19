import { TestBed } from '@angular/core/testing';
import { FilmControls } from './film-controls';

function render(current: number, playing: boolean) {
  const fixture = TestBed.createComponent(FilmControls);
  fixture.componentRef.setInput('count', 4);
  fixture.componentRef.setInput('current', current);
  fixture.componentRef.setInput('playing', playing);
  fixture.componentRef.setInput('playLabel', 'Play again');
  fixture.componentRef.setInput('pauseLabel', 'Pause');
  fixture.detectChanges();
  return fixture;
}

describe('FilmControls', () => {
  it('lights the step on screen and marks the ones before it done', () => {
    const el = render(2, true).nativeElement as HTMLElement;
    const steps = [...el.querySelectorAll('.steps li')];
    expect(steps.map((step) => step.textContent?.trim())).toEqual(['1', '2', '3', '4']);
    expect(steps.map((step) => step.className)).toEqual(['done', 'on', '', '']);
    expect(el.querySelector('.steps')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('names the button after what it does now and reports a tap', () => {
    const fixture = render(4, false);
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Play again');
    let taps = 0;
    fixture.componentInstance.toggle.subscribe(() => taps++);
    button.click();
    expect(taps).toBe(1);

    fixture.componentRef.setInput('playing', true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-label')).toBe('Pause');
  });
});
