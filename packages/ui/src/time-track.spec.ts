import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { TimeTrack, type TimeTrackState } from './time-track';

@Component({
  imports: [TimeTrack],
  template: `<ui-time-track
    figure="wave"
    [prize]="prize()"
    [chain]="chain()"
    [share]="share()"
    [state]="state()"
    secondsText="7 s"
    label="The tide"
    offLabel="Turn the tide off"
    (off)="offs = offs + 1"
  />`,
})
class Host {
  readonly share = signal(1);
  readonly state = signal<TimeTrackState>('running');
  readonly prize = signal('+15');
  readonly chain = signal<number | null>(null);
  offs = 0;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const track = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('ui-time-track')!;
  const show = (share: number, state: TimeTrackState = 'running') => {
    fixture.componentInstance.share.set(share);
    fixture.componentInstance.state.set(state);
    fixture.detectChanges();
  };
  return { fixture, track, show };
}

describe('ui-time-track', () => {
  it('carries the figure along as the time goes, and warms up near the end', () => {
    const { track, show } = setup();
    expect(track.style.getPropertyValue('--gone')).toBe('0');
    expect(track.className).toBe('');
    show(0.5);
    expect(track.style.getPropertyValue('--gone')).toBe('0.5');
    expect(track.classList.contains('is-warm')).toBe(true);
    expect(track.classList.contains('is-hot')).toBe(false);
    show(0.2);
    expect(track.classList.contains('is-hot')).toBe(true);
  });

  it('stands at the prize when the time ran out, without any more alarm', () => {
    const { track, show } = setup();
    show(0.4, 'over');
    expect(track.style.getPropertyValue('--gone')).toBe('1');
    expect(track.dataset['state']).toBe('over');
    expect(track.classList.contains('is-hot')).toBe(false);
    expect(track.querySelector('.burst')).not.toBeNull();
  });

  it('lights a spark for every answer in time, and none where the game counts none', () => {
    const { fixture, track } = setup();
    expect(track.querySelector('.chain')).toBeNull();
    fixture.componentInstance.chain.set(2);
    fixture.detectChanges();
    expect(track.querySelectorAll('.chain svg')).toHaveLength(3);
    expect(track.querySelectorAll('.chain .lit')).toHaveLength(2);
    expect(track.dataset['chain']).toBe('2');
  });

  it('lets the prize just won fly up, and shows the bigger one with the next turn', () => {
    const { fixture, track, show } = setup();
    fixture.componentInstance.prize.set('+20');
    fixture.componentInstance.chain.set(1);
    show(0.4, 'won');
    expect(track.querySelector('.prize')!.textContent).toBe('+15');
    show(1);
    expect(track.querySelector('.prize')!.textContent).toBe('+20');
  });

  it('does not bring the prize back for an answer after the time', () => {
    const { track, show } = setup();
    show(0, 'over');
    show(0, 'won');
    expect(track.dataset['state']).toBe('over');
    show(1);
    show(0.5, 'won');
    expect(track.dataset['state']).toBe('won');
  });

  it('keeps the tap on its cross away from the board it lies over', () => {
    const { fixture, track } = setup();
    let taps = 0;
    (fixture.nativeElement as HTMLElement).addEventListener('pointerdown', () => taps++);
    track
      .querySelector('button')!
      .dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
    expect(taps).toBe(0);
  });

  it('says what it is and the seconds left, and can be turned off', () => {
    const { fixture, track } = setup();
    expect(track.querySelector('.sr-only')?.textContent).toBe('The tide');
    expect(track.querySelector('[role=timer]')?.textContent).toContain('7 s');
    const off = track.querySelector('button')!;
    expect(off.getAttribute('aria-label')).toBe('Turn the tide off');
    off.click();
    expect(fixture.componentInstance.offs).toBe(1);
  });
});
