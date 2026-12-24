import { TestBed } from '@angular/core/testing';
import { Loader } from './loader';

describe('Loader', () => {
  it('is a picture with its word, hidden from screen readers', () => {
    const fixture = TestBed.createComponent(Loader);
    const host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('.label')).toBeNull();
    fixture.componentRef.setInput('label', 'Loading…');
    fixture.componentRef.setInput('bare', true);
    fixture.detectChanges();
    expect(host.querySelector('.label')?.textContent).toBe('Loading…');
    expect(host.querySelector('.art')?.classList).toContain('is-gone');
  });
});
