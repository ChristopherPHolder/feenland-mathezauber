import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { answerOf, playOf, PLAYS, type PlayId } from './theatre-plays';
import { createRound, sumOf, theatreStages, type StoryNumbers, type Told } from './theatre-rounds';
import { performanceOf } from './theatre-script';
import { ASKS, STORIES, storyText } from './theatre-stories';

const LOCALES = ['en', 'de', 'es', 'fr'] as const;

/** Numbers that are easy to tell apart in a sentence, for a story of any shape. */
function sample(id: (typeof PLAYS)[number]['id']): Told {
  const play = playOf(id);
  const numbers: StoryNumbers =
    play.shape === 'two'
      ? { a: 12, b: 5, c: 3 }
      : play.shape === 'extra'
        ? { a: 12, b: 5, x: 7 }
        : play.shape === 'groups'
          ? { a: 3, b: 5 }
          : play.shape === 'sharing' || play.shape === 'pack' || play.shape === 'part'
            ? { a: 12, b: 4 }
            : play.shape === 'mix'
              ? { a: 3, b: 5, c: 4 }
              : play.shape === 'times'
                ? { a: 3, b: 4 }
                : play.shape.startsWith('rest')
                  ? { a: 17, b: 5 }
                  : { a: 12, b: 5 };
  return { play: id, numbers, sum: sumOf(id, numbers) };
}
const sorted = (list: readonly number[]) => [...list].sort((x, y) => x - y);
const digits = (text: string) => (text.match(/\d+/g) ?? []).map(Number);

describe.each(LOCALES)('the stories in %s', (locale) => {
  it('tell every play, and nothing else', () => {
    expect(Object.keys(STORIES[locale]).sort()).toEqual(PLAYS.map((play) => play.id).sort());
  });

  it.each(PLAYS.map((play) => play.id))('%s reads like a story', (id) => {
    const told = sample(id);
    const { lines, question, ending } = storyText(locale, told);
    const all = [...lines, question, ending];
    for (const line of all) {
      expect(line, line).not.toMatch(/[{}]|undefined|NaN| {2}/);
      expect(line.trim(), line).toBe(line);
      expect(line, line).toMatch(/^[¿¡]?[\p{Lu}\d]/u);
      // Short enough to read at one go.
      expect(line.split(' ').length, line).toBeLessThanOrEqual(13);
    }
    for (const line of [...lines, ending]) expect(line, line).toMatch(/[.!]$/);
    expect(question, question).toMatch(locale === 'fr' ? /\u00a0\?$/ : /\?$/);
    if (locale === 'es') expect(question).toMatch(/¿/);

    // Every number the child needs is told, the answer is not, and the ending says it.
    const answer = playOf(id).shape;
    const { a, b } = told.numbers;
    const needed = answer === 'gap' ? [a] : (Object.values(told.numbers) as number[]);
    expect(sorted(digits(lines.join(' '))), id).toEqual(sorted(needed));
    // The missing number stands in the story as soon as the child has asked for it.
    if (answer === 'gap') {
      const found = storyText(locale, told, true);
      expect(digits(found.lines.join(' ')), id).toEqual([a, b]);
      expect(found.question).toBe(question);
    }
    expect(digits(question), question).toEqual([]);
    expect(digits(ending), `${answer}: ${ending}`).toContain(answerOf(told));
  });

  it('ask three different questions wherever a question is chosen', () => {
    const { odd, gaps } = ASKS[locale];
    for (const { id, shape } of PLAYS) {
      if (shape === 'both') {
        // The same story word for word, so only the question tells the two apart.
        const twin = playOf(id).twin as PlayId;
        const numbers = { a: 12, b: 5 };
        const [one, other] = [id, twin].map((play) =>
          storyText(locale, { play, numbers, sum: sumOf(play, numbers) }),
        );
        expect(one!.lines, id).toEqual(other!.lines);
        expect(new Set([one!.question, other!.question, odd[twin]]).size).toBe(3);
        expect(odd[twin]).toMatch(/\?$/);
      }
      if (shape === 'gap') {
        const [found, ...asks] = gaps[id as PlayId]!;
        expect(found).toMatch(/\{b\}.*\.$/);
        expect(new Set(asks).size).toBe(3);
        for (const ask of asks) expect(ask, ask).toMatch(/^[¿\p{Lu}][^\d{}]*\?$/u);
      }
    }
  });

  it('have one sentence for each thing the puppets act', () => {
    for (const { id } of PLAYS) {
      const told = sample(id);
      const acted = new Set(
        performanceOf(told)
          .story.map((beat) => beat.line)
          .filter((line) => line !== 'ask'),
      );
      expect(sorted([...acted].map(Number)), id).toEqual(
        storyText(locale, told).lines.map((_, n) => n),
      );
    }
  });

  it('leave no gap in any story a level makes', () => {
    const random = seeded(632);
    for (const stage of theatreStages)
      for (let show = 0; show < 20; show++)
        for (const story of createRound(stage, random))
          for (const told of [story, ...(story.cards ?? [])]) {
            const text = storyText(locale, told);
            expect([...text.lines, text.question, text.ending].join(' ')).not.toMatch(
              /[{}]|undefined|NaN/,
            );
          }
  });
});

describe('the wording across languages', () => {
  it('is written in each language, not copied from English', () => {
    for (const locale of ['de', 'es', 'fr'] as const)
      for (const { id } of PLAYS)
        STORIES[locale][id].forEach((line, n) => {
          expect(line, `${locale} ${id}`).not.toBe(STORIES.en[id][n]);
        });
  });

  it('calls the child nothing but "du" in German and has no signal word that settles the sum', () => {
    const more = PLAYS.filter(({ id }) => / more /.test(STORIES.en[id].slice(0, -1).join(' ')));
    const signs = new Set(more.map(({ id }) => sample(id).sum.ops[0]));
    // "more" stands in plus stories and in minus stories.
    expect(signs.has('+')).toBe(true);
    expect(signs.has('−')).toBe(true);
    const altogether = PLAYS.filter(({ id }) => /altogether|in all/.test(STORIES.en[id].at(-2)!));
    const which = new Set(altogether.map(({ id }) => sample(id).sum.ops[0]));
    expect(which.has('+')).toBe(true);
    expect(which.has('×')).toBe(true);
    for (const { id } of PLAYS) expect(STORIES.de[id].join(' ')).not.toMatch(/\bIhnen\b/);
  });
});
