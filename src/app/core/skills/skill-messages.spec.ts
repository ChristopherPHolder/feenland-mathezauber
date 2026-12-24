import { skillText } from './skill-messages';
import { SKILL_IDS } from './skills';

const LOCALES = ['en', 'de', 'es', 'fr'] as const;

describe('skill report texts', () => {
  it('names every skill differently in every language', () => {
    for (const locale of LOCALES) {
      const names = SKILL_IDS.map((skill) => skillText(locale, `skill_${skill}`));
      expect(names.every(Boolean)).toBe(true);
      expect(new Set(names).size, locale).toBe(SKILL_IDS.length);
    }
  });

  it('keeps its values in every language', () => {
    for (const locale of LOCALES) {
      expect(skillText(locale, 'titleOf', { name: 'Mia' })).toContain('Mia');
      expect(skillText(locale, 'rightOf', { n: 7, total: 12 })).toMatch(/7.*12/);
      expect(skillText(locale, 'practise', { game: 'G', level: 'L' })).toMatch(/G, L$/);
    }
  });
});
