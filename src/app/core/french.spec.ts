import { describe, expect, it } from 'vite-plus/test';
import { french } from './french';
import { translations } from './messages/all';

const sources = import.meta.glob('../**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('french', () => {
  it('keeps ! ? ; : and » with the word before them, and « with the word after', () => {
    expect(french('Bravo ! Et toi ? Oui ; non : « hop »')).toBe(
      'Bravo\u00a0! Et toi\u00a0? Oui\u00a0; non\u00a0: «\u00a0hop\u00a0»',
    );
  });

  it('leaves every other space, and « » already set, as they are', () => {
    expect(french('Touche le 3, puis 2 + 4 = 6.')).toBe('Touche le 3, puis 2 + 4 = 6.');
    expect(french(french('Prêt ?'))).toBe('Prêt\u00a0?');
  });

  it('reaches into tables and lists, and leaves the original alone', () => {
    const table = { a: 'Oui !', b: ['Non !', { c: 'Quoi ?' }], n: 3 };
    expect(french(table)).toEqual({
      a: 'Oui\u00a0!',
      b: ['Non\u00a0!', { c: 'Quoi\u00a0?' }],
      n: 3,
    });
    expect(table.a).toBe('Oui !');
  });

  it('covers the shared messages, the level names among them', () => {
    const loose = Object.entries(translations.fr).filter(([, text]) => /« | [!?;:»]/.test(text));
    expect(loose).toEqual([]);
  });

  it('is used wherever a file puts its languages together', () => {
    const forgotten = Object.entries(sources)
      // Its French table is wrapped in its own file.
      .filter(([path]) => !path.endsWith('.spec.ts') && path !== './messages/all.ts')
      .filter(([, source]) => /\bes, fr,? \}/.test(source))
      .map(([path]) => path);
    expect(forgotten).toEqual([]);
  });
});
