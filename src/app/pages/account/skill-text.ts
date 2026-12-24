import { inject } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { skillText, type SkillMessageKey } from '../../core/skills/skill-messages';

/** The skill report's strings in the app's language; call it in a field initializer. */
export function skillTranslator() {
  const locale = inject(LocaleService);
  return (key: SkillMessageKey, values: Record<string, string | number> = {}) =>
    skillText(locale.locale(), key, values);
}
