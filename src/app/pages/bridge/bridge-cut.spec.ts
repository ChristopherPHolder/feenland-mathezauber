import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { BridgeCut, CUT_THUMB } from './bridge-cut';

@Component({
  imports: [BridgeCut],
  template: `<app-bridge-cut
    [(value)]="value"
    [span]="span()"
    [zero]="zero()"
    [step]="step()"
    [top]="top()"
    [bottom]="bottom()"
    label="Where to cut the log"
    [valueText]="value() + ' cm'"
    [disabled]="disabled()"
    [golden]="golden()"
  />`,
})
class Host {
  readonly value = signal(5);
  readonly span = signal(20);
  readonly zero = signal(24);
  readonly step = signal(17);
  readonly top = signal(176);
  readonly bottom = signal(203);
  readonly disabled = signal(false);
  readonly golden = signal(false);
}

function setup(change: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  change(host);
  fixture.detectChanges();
  const root = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('app-bridge-cut')!;
  const slider = root.querySelector<HTMLInputElement>('input[type="range"]')!;
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    slider.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const px = (selector: string, side: 'left' | 'top' | 'height' | 'width') =>
    parseFloat(root.querySelector<HTMLElement>(selector)!.style[side]);
  return { fixture, host, root, slider, press, px };
}

describe('the cut mark', () => {
  it('is a labelled native slider from 0 to the end of the ruler', () => {
    const { slider } = setup();
    expect(slider.min).toBe('0');
    expect(slider.max).toBe('20');
    expect(slider.step).toBe('1');
    expect(slider.value).toBe('5');
    expect(slider.getAttribute('aria-label')).toBe('Where to cut the log');
    expect(slider.getAttribute('aria-valuetext')).toBe('5 cm');
  });

  it('is half a grab area wider than the ruler on both sides, so its thumb centres on the mark', () => {
    const { px } = setup();
    expect(px('.slider', 'left')).toBe(24 - CUT_THUMB / 2);
    expect(px('.slider', 'width')).toBe(20 * 17 + CUT_THUMB);
    // The thumb's centre at value v is left + thumb / 2 + v * (width - thumb) / span.
    const centre =
      px('.slider', 'left') + CUT_THUMB / 2 + (5 * (px('.slider', 'width') - CUT_THUMB)) / 20;
    expect(centre).toBe(24 + 5 * 17);
    expect(px('.handle', 'left')).toBe(centre);
    expect(px('.line', 'left')).toBe(centre);
  });

  it('gives a thin log a grab area a finger can hit, centred on the log', () => {
    const { px } = setup();
    expect(px('.slider', 'height')).toBeGreaterThanOrEqual(44);
    expect(px('.slider', 'top') + px('.slider', 'height') / 2).toBe((176 + 203) / 2);
    expect(px('.handle', 'width')).toBeGreaterThanOrEqual(44);
  });

  it('runs the cut line from over the log down to the ruler', () => {
    const { px } = setup();
    expect(px('.line', 'top')).toBeLessThan(176);
    expect(px('.line', 'top') + px('.line', 'height')).toBe(203);
  });

  it('follows the slider', () => {
    const { slider, host, fixture, px } = setup();
    slider.value = '12';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.value()).toBe(12);
    expect(px('.handle', 'left')).toBe(24 + 12 * 17);
    expect(slider.getAttribute('aria-valuetext')).toBe('12 cm');
  });

  it('moves a step with the arrows, five with the page keys, and to the ends with Home and End', () => {
    const { press, host } = setup();
    expect(press('ArrowRight').defaultPrevented).toBe(true);
    expect(host.value()).toBe(6);
    press('ArrowUp');
    expect(host.value()).toBe(7);
    press('ArrowLeft');
    press('ArrowDown');
    expect(host.value()).toBe(5);
    press('PageUp');
    expect(host.value()).toBe(10);
    press('PageDown');
    press('PageDown');
    expect(host.value()).toBe(0);
    press('ArrowLeft');
    expect(host.value()).toBe(0);
    press('End');
    expect(host.value()).toBe(20);
    press('ArrowRight');
    expect(host.value()).toBe(20);
    press('Home');
    expect(host.value()).toBe(0);
    expect(press('a').defaultPrevented).toBe(false);
  });

  it('jumps to a touch on the log and follows the finger step by step', () => {
    const { slider, host, fixture } = setup();
    const pointer = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { clientX, bubbles: true });
      Object.defineProperties(event, {
        pointerId: { value: 1 },
        pointerType: { value: 'touch' },
      });
      slider.dispatchEvent(event);
      fixture.detectChanges();
    };
    // jsdom lays nothing out: the slider's box starts at x = 0, its first mark half a thumb in.
    pointer('pointerdown', CUT_THUMB / 2 + 9 * 17 + 3);
    expect(host.value()).toBe(9);
    expect(slider.value).toBe('9');
    pointer('pointermove', CUT_THUMB / 2 + 13 * 17 - 6);
    expect(host.value()).toBe(13);
    pointer('pointermove', 10_000);
    expect(host.value()).toBe(20);
    pointer('pointerup', 0);
    pointer('pointermove', CUT_THUMB / 2 + 2 * 17);
    expect(host.value()).toBe(20);
  });

  it('locks when disabled', () => {
    const { slider, press, host, root } = setup((h) => h.disabled.set(true));
    expect(slider.disabled).toBe(true);
    expect(root.classList.contains('is-disabled')).toBe(true);
    press('ArrowRight');
    expect(host.value()).toBe(5);
  });

  it('wears a gold ring while the teeth are golden', () => {
    const { root } = setup((h) => h.golden.set(true));
    expect(root.classList.contains('is-golden')).toBe(true);
  });
});
