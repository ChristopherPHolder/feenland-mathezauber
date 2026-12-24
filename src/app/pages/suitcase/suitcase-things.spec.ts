import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { Kit, middleOf, thingMesh } from './suitcase-models';
import { thingName, thingPhrase } from './suitcase-names';
import { KINDS, SHEET, SHEET_COLUMNS, SHEET_ROWS, thing, thingPicture } from './suitcase-things';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];

describe('the things for the suitcase', () => {
  it('gives every thing a name of its own in every language', () => {
    for (const locale of LOCALES) {
      const plain = KINDS.map((kind) => thingName(locale, thing(kind)));
      expect(new Set(plain).size, locale).toBe(KINDS.length);
      const all = SHEET.map((one) => thingName(locale, one));
      expect(new Set(all).size, locale).toBe(SHEET.length);
      for (const name of all) expect(name.trim()).toBe(name);
    }
  });

  it('puts the right article in front', () => {
    expect(thingPhrase('en', thing('umbrella'))).toBe('an umbrella');
    expect(thingPhrase('en', thing('umbrella', 'red'))).toBe('a red umbrella');
    expect(thingPhrase('en', thing('sunglasses'))).toBe('sunglasses');
    expect(thingPhrase('de', thing('sunhat'))).toBe('einen Sonnenhut');
    expect(thingPhrase('de', thing('scarf', 'blue'))).toBe('einen blauen Schal');
    expect(thingPhrase('de', thing('book', 'red'))).toBe('ein rotes Buch');
    expect(thingPhrase('de', thing('socks', 'green'))).toBe('grüne Socken');
    expect(thingPhrase('es', thing('scarf', 'red'))).toBe('una bufanda roja');
    expect(thingPhrase('fr', thing('boots', 'blue'))).toBe('des bottes bleues');
  });

  it('finds each picture on its own cell of the sheet', () => {
    const places = SHEET.map((one) => thingPicture(one.id));
    expect(new Set(places).size).toBe(SHEET.length);
    expect(SHEET_COLUMNS * SHEET_ROWS).toBeGreaterThanOrEqual(SHEET.length);
    expect(places[0]).toBe('0% 0%');
  });

  it('models everything to stand on the shelf and fill the same box', () => {
    const kit = new Kit();
    for (const one of SHEET) {
      const mesh = thingMesh(kit, one);
      mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox!;
      expect(min.y, one.id).toBeCloseTo(0, 3);
      expect(Math.max(max.y - min.y, max.x - min.x), one.id).toBeCloseTo(1, 3);
      expect((min.x + max.x) / 2, one.id).toBeCloseTo(0, 3);
      expect(middleOf(mesh), one.id).toBeGreaterThan(0.1);
      const positions = mesh.geometry.getAttribute('position').array;
      expect(Array.from(positions).every(Number.isFinite), one.id).toBe(true);
    }
    kit.dispose();
  });
});
