import { describe, expect, it } from 'vite-plus/test';
import { translations } from '../messages/all';
import { heroForm, heroLine, heroLineProblems, heroTable, heroText, NO_HERO } from './hero-words';

const askLeft = heroLine(
  '{name} pays. How much is left in {her|his} purse?',
  'You pay. How much is left in your purse?',
);
const shelf = heroLine('{name}’s shelf', 'Your shelf');

describe('hero lines', () => {
  it('tell a named girl or boy about themselves, picking her or his', () => {
    expect(heroText(askLeft, { name: 'Mia', gender: 'girl' })).toBe(
      'Mia pays. How much is left in her purse?',
    );
    expect(heroText(askLeft, { name: 'Ben', gender: 'boy' })).toBe(
      'Ben pays. How much is left in his purse?',
    );
  });

  it('speak to the child when there is no name, as in a trial', () => {
    expect(heroText(askLeft, NO_HERO)).toBe('You pay. How much is left in your purse?');
    expect(heroText(shelf, NO_HERO)).toBe('Your shelf');
  });

  it('never guess she or he: a player who did not say gets the you form for such lines', () => {
    const sam = { name: 'Sam', gender: null };
    expect(heroForm(askLeft, sam)).toBe('you');
    expect(heroText(askLeft, sam)).toBe('You pay. How much is left in your purse?');
    // A line without a choice still names them.
    expect(heroForm(shelf, sam)).toBe('named');
    expect(heroText(shelf, sam)).toBe('Sam’s shelf');
  });

  it('leave other messages, and their own placeholders, alone', () => {
    expect(heroText('Wish: {name}, {price}', { name: 'Mia', gender: 'girl' })).toBe(
      'Wish: {name}, {price}',
    );
    const table = { a: 'Plain', b: shelf };
    const told = heroTable(table, { name: 'Mia', gender: null });
    expect(told).toEqual({ a: 'Plain', b: 'Mia’s shelf' });
    expect(heroTable({ a: 'Plain' }, NO_HERO)).toEqual({ a: 'Plain' });
  });
});

describe('the app’s hero lines', () => {
  for (const [locale, table] of Object.entries(translations)) {
    it(`have both forms in ${locale}`, () => {
      expect(heroLineProblems(table)).toEqual([]);
    });
  }

  it('catch a you form that still names the hero', () => {
    expect(heroLineProblems({ bad: heroLine('{name} pays {sum}', '{name} pays') })).toEqual([
      'bad: the you form names or picks by gender',
      'bad: the forms fill in different values',
    ]);
  });
});
