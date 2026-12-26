import { describe, expect, it } from 'vite-plus/test';
import { TOTAL_STAGES } from './agent-levels';
import { agentText, agentTranslations } from './agent-messages';

describe('the words of Agent Chameleon', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(agentTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(agentTranslations.en[key as keyof typeof agentTranslations.en]),
        );
      }
  });
  it('gives every level a tip and a prize of its own', () => {
    for (const messages of Object.values(agentTranslations)) {
      const all = messages as Readonly<Record<string, string>>;
      const names = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`prize${n + 1}`]);
      expect(new Set(names).size).toBe(TOTAL_STAGES);
      for (let stage = 1; stage <= TOTAL_STAGES; stage++) expect(all[`tip${stage}`]).toBeTruthy();
    }
  });
  it('puts the letters in their places', () => {
    expect(agentText('en', 'askJumps', { letter: 'C' })).toContain('C');
    expect(agentText('de', 'askPair', { real: 'E', code: 'K' })).toBe(
      'Dreh, bis E bei K steht. Dann lies!',
    );
  });
});
