import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { MineFrame, NO_HELP } from './mine-frame';
import { MineScene } from './mine-scene';

const FRAME: MineFrame = {
  order: 1,
  kind: 'add',
  places: 3,
  cart: [15, 2, 1, 0],
  other: [0, 1, 1, 0],
  column: 1,
  digits: false,
  covered: false,
  peek: null,
  shelves: null,
  shelf: null,
  lined: [],
  phase: 'work',
  treasure: 'ring',
  royal: false,
  lode: false,
  oil: 1,
  lantern: 'none',
  help: NO_HELP,
  room: 0,
  taps: 0,
  fuses: 0,
  cracks: 0,
  pours: 1,
  pays: 0,
  sends: 0,
  bumps: 0,
  slips: 0,
  outs: 0,
  lastPlace: 0,
};

describe('the flat mine', () => {
  function scene() {
    const fixture = TestBed.createComponent(MineScene);
    const show = (patch: Partial<MineFrame>) => {
      fixture.componentRef.setInput('frame', { ...FRAME, ...patch });
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector('.moment');
    };
    return show;
  }

  it('plays a fuse with ten gems pulled together', () => {
    const show = scene();
    expect(show({})).toBeNull();
    const moment = show({ fuses: 1, cart: [5, 3, 1, 0] })!;
    expect(moment.classList).not.toContain('is-crack');
    expect(moment.querySelectorAll('circle').length).toBe(10);
    // A tap that changes nothing else keeps it; the next one plays again.
    expect(show({ fuses: 1, cart: [5, 3, 1, 0], taps: 1 })).toBe(moment);
    expect(show({ fuses: 2, cart: [5, 3, 1, 0], lastPlace: 1 })).not.toBe(moment);
  });

  it('plays a crack with the ten pieces of the pile below, and starts each order fresh', () => {
    const show = scene();
    show({ kind: 'sub', other: null });
    const moment = show({ kind: 'sub', other: null, cracks: 1, lastPlace: 1 })!;
    expect(moment.classList).toContain('is-crack');
    const gems = moment.querySelector('circle')!.getAttribute('fill');
    const bars = show({ kind: 'sub', other: null, cracks: 2, lastPlace: 2 })!
      .querySelector('circle')!
      .getAttribute('fill');
    expect(bars).not.toBe(gems);
    expect(show({ kind: 'sub', other: null, cracks: 2, order: 2 })).toBeNull();
  });
});
