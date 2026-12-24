import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { ExpressCluePicture, pictureOf } from './express-clue-picture';
import type { Clue } from './express-clues';
import { ExpressFaceIcon } from './express-face';
import { filmFrame, filmOf } from './express-films';
import type { ExpressFrame } from './express-frame';
import { ExpressLine } from './express-line';
import { ExpressMap } from './express-map';
import { LINE_PIECES } from './express-scores';
import { ANIMALS, LUGGAGE } from './express-things';

function show<T>(type: new () => T, inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(type);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}
const film = filmOf('places');
const first = filmFrame(film, film.shots[0]!);
const last = filmFrame(
  film,
  [...film.shots].reverse().find(({ finger }) => finger?.on === 'go')!,
);
const map = (frame: ExpressFrame) => show(ExpressMap, { frame, width: 800, height: 460 }).root;

describe('the passengers', () => {
  it('differ by shape, not by colour alone', () => {
    const shapes = [...ANIMALS, ...LUGGAGE].map((who) =>
      [...show(ExpressFaceIcon, { who }).root.querySelectorAll('path, circle, ellipse, rect')]
        .map((part) =>
          ['d', 'cx', 'cy', 'r', 'rx', 'x', 'y'].map((name) => part.getAttribute(name)),
        )
        .join(),
    );
    expect(new Set(shapes).size).toBe(ANIMALS.length + LUGGAGE.length);
  });
});

describe('the flat train', () => {
  it('has everybody on the platform first, and in the train at the end', () => {
    expect(first.riders.every(({ car }) => car === null)).toBe(true);
    expect(last.riders.every(({ car }) => car !== null)).toBe(true);
    for (const frame of [first, last]) expect(map(frame).querySelectorAll('.who')).toHaveLength(3);
    // Two different pictures: who sits is drawn in a carriage.
    expect(map(first).innerHTML).not.toBe(map(last).innerHTML);
    expect(map(first).querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws a wagon with four crates for a puzzle square', () => {
    const freight = filmOf('sums');
    const root = map(filmFrame(freight, freight.shots[0]!));
    expect(root.querySelectorAll('.train > rect')).toHaveLength(4);
    expect(root.querySelectorAll('.who')).toHaveLength(0);
  });
});

describe('the little pictures of the clues', () => {
  const draw = (clue: Clue, side = 'left') =>
    show(ExpressCluePicture, { clue, theme: 'train', size: 4, side }).root;

  it('show the engine at the end that is the front', () => {
    const clue: Clue = { kind: 'at', who: 'fox', place: 'first' };
    expect(draw(clue).querySelector('.engine')).not.toBeNull();
    expect(draw(clue, 'right').innerHTML).toContain('scale(-1 1)');
    expect(pictureOf(clue, 'train', 4).cells.findIndex(({ who }) => who === 'fox')).toBe(0);
  });

  it('tell directly behind from somewhere behind by the dots', () => {
    const picture = (close: boolean) =>
      pictureOf({ kind: 'behind', who: 'fox', of: 'owl', close }, 'train', 4);
    expect(picture(true).gaps).toHaveLength(1);
    expect(picture(false).gaps).toHaveLength(2);
    // The one in front is drawn nearer to the engine.
    expect(picture(true).cells.map(({ who }) => who)).toEqual(['owl', 'fox']);
  });

  it('have no engine for "between", which holds both ways round', () => {
    const between = draw({ kind: 'between', who: 'fox', of: 'owl', and: 'pig' });
    expect(between.querySelector('.engine')).toBeNull();
    expect(between.querySelectorAll('.car')).toHaveLength(3);
  });

  it('cross out who is not there', () => {
    const off = draw({ kind: 'at', who: 'fox', place: 'last', not: true });
    expect(off.querySelectorAll('.cross')).toHaveLength(1);
    expect(draw({ kind: 'at', who: 'fox', place: 'last' }).querySelector('.cross')).toBeNull();
  });
});

describe('the railway line', () => {
  it('draws each piece once it is built', () => {
    const pieces = (built: number) =>
      new Set(
        [...show(ExpressLine, { built }).root.querySelectorAll('svg')].map((one) => one.innerHTML),
      ).size;
    expect(pieces(LINE_PIECES)).toBeGreaterThan(1);
    expect(show(ExpressLine, { built: 0 }).root.innerHTML).not.toBe(
      show(ExpressLine, { built: LINE_PIECES }).root.innerHTML,
    );
  });
});
