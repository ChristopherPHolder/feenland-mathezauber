import { describe, expect, it } from 'vite-plus/test';
import { heroLineProblems } from '../../core/players/hero-words';
import { marketTranslations } from './market-messages';
import { piggyTranslations } from './market-piggy-messages';
import { roomTranslations } from './market-room-messages';
import { stallTranslations } from './market-stall-messages';
import { voiceTranslations } from './market-voice-messages';

const TABLES = {
  market: marketTranslations,
  piggy: piggyTranslations,
  room: roomTranslations,
  stall: stallTranslations,
  voice: voiceTranslations,
};

describe('The market’s hero lines', () => {
  for (const [name, tables] of Object.entries(TABLES)) {
    for (const [locale, table] of Object.entries(tables)) {
      it(`have a named and a you form in ${name} (${locale})`, () => {
        expect(heroLineProblems(table)).toEqual([]);
      });
    }
  }
});
