import { describe, expect, it } from 'vite-plus/test';

/**
 * A translation may only use the slots the other languages use too. A slot nobody fills
 * reaches the child as "{n}": the German Treasure Lock said "Pip ist auf {n} gelandet".
 */
const LANGUAGES = ['en', 'de', 'es', 'fr'] as const;

const MODULES = import.meta.glob<Record<string, unknown>>(
  ['./**/*messages*.ts', './**/*-text.ts', './core/messages/{en,de,es,fr}.ts', '!./**/*.spec.ts'],
  { eager: true },
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * The slots of a text, without the freedoms a language has: `{Good}` is `{good}` at the start
 * of a sentence, `{pa}` is the plural of `{a}` in the Meadow Count, and every text of a hero
 * may say `{name}`.
 */
function slots(text: string): string {
  const names = [...text.matchAll(/\{(\w+)\}/g)]
    .map(([, name = '']) => name.toLowerCase().replace(/^p([abc])$/, '$1'))
    .filter((name) => name !== 'name');
  return [...new Set(names)].sort().join(' ');
}

/** Every text that all languages have, with its slots per language. */
function* texts(path: string, values: readonly unknown[]): Generator<[string, string[]]> {
  if (values.every((value) => typeof value === 'string')) {
    yield [path, values.map(slots)];
    return;
  }
  if (!values.every(isRecord)) return;
  for (const key of Object.keys(values[0] ?? {}))
    yield* texts(
      `${path}.${key}`,
      values.map((value) => value[key]),
    );
}

function translations(): Map<string, readonly unknown[]> {
  const found = new Map<string, readonly unknown[]>();
  const core = LANGUAGES.map((language) => {
    const module = MODULES[`./core/messages/${language}.ts`];
    return module && Object.values(module).find(isRecord);
  });
  found.set('core', core);
  for (const [file, module] of Object.entries(MODULES))
    for (const [name, value] of Object.entries(module))
      if (isRecord(value) && LANGUAGES.every((language) => isRecord(value[language])))
        found.set(
          `${file} ${name}`,
          LANGUAGES.map((language) => value[language]),
        );
  return found;
}

describe('the slots of the texts', () => {
  const all = [...translations()].flatMap(([path, values]) => [...texts(path, values)]);

  it('reads the texts of the app and the games', () => {
    expect(all.length).toBeGreaterThan(4000);
  });

  it('are the same in every language', () => {
    const different = all
      .filter(([, perLanguage]) => new Set(perLanguage).size > 1)
      .map(([path, perLanguage]) => `${path}: ${perLanguage.join(' | ')}`);
    expect(different).toEqual([]);
  });
});
