import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { FilmCaption } from './film-caption';

describe('FilmCaption', () => {
  it('holds room for every caption but only has the current one as text', async () => {
    const fixture = TestBed.createComponent(FilmCaption);
    fixture.componentRef.setInput('text', 'Tap it');
    fixture.componentRef.setInput('all', ['Tap it', 'Tap it', 'The heavier side goes down']);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent?.trim()).toBe('Tap it');
    const holding = () =>
      [...element.querySelectorAll('.sizer')].map((sizer) => sizer.getAttribute('data-caption'));
    expect(holding()).toEqual(['The heavier side goes down']);

    fixture.componentRef.setInput('text', 'The heavier side goes down');
    await fixture.whenStable();
    expect(element.textContent?.trim()).toBe('The heavier side goes down');
    expect(holding()).toEqual(['Tap it']);
  });
});
