import { TestBed } from '@angular/core/testing';
import { TROLL_DANGER, WallTrollTrack } from './wall-troll-track';

describe('Troll track', () => {
  function setup(progress: number) {
    const fixture = TestBed.createComponent(WallTrollTrack);
    fixture.componentRef.setInput('progress', progress);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host };
  }

  it('walks the troll along the track and stays out of the way of screen readers', () => {
    const { fixture, host } = setup(0.25);
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.style.getPropertyValue('--progress')).toBe('0.25');
    expect(host.classList).not.toContain('is-danger');
    fixture.componentRef.setInput('progress', 1.4);
    fixture.detectChanges();
    expect(host.style.getPropertyValue('--progress')).toBe('1');
  });

  it('turns red near the wall, but not while he sleeps or once the wall is built', () => {
    const { fixture, host } = setup(TROLL_DANGER + 0.05);
    expect(host.classList).toContain('is-danger');
    fixture.componentRef.setInput('asleep', true);
    fixture.detectChanges();
    expect(host.classList).not.toContain('is-danger');
    expect(host.classList).toContain('is-asleep');
    expect(host.querySelector('.zzz')).toBeTruthy();
    fixture.componentRef.setInput('asleep', false);
    fixture.componentRef.setInput('built', true);
    fixture.detectChanges();
    expect(host.classList).not.toContain('is-danger');
  });
});
