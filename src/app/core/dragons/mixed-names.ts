import type { Locale } from '../messages';
import type { DragonElement, DragonMix } from './dragons';

/** How a language puts the names of two dragons together. */
interface NameParts {
  /** What each kind gives to the front of a name, and to its end. */
  readonly kinds: Readonly<Record<DragonElement, readonly [string, string]>>;
  /** With two starlight parents, with only a starlight body, and with only starlight wings. */
  readonly both: string;
  readonly body: string;
  readonly wings: string;
}

const PARTS: Readonly<Record<Locale, NameParts>> = {
  en: {
    kinds: {
      fire: ['Ember', 'ember'],
      water: ['Splash', 'splash'],
      leaf: ['Fern', 'fern'],
      star: ['Twinkle', 'twinkle'],
      cloud: ['Puffy', 'puff'],
      rainbow: ['Prism', 'prism'],
    },
    both: 'Starlight {name}',
    body: 'Moonlight {name}',
    wings: 'Dawnlight {name}',
  },
  de: {
    kinds: {
      fire: ['Funken', 'funki'],
      water: ['Plitsch', 'plitsch'],
      leaf: ['Farn', 'farni'],
      star: ['Glitzer', 'glitzer'],
      cloud: ['Wolken', 'wolki'],
      rainbow: ['Prisma', 'prisma'],
    },
    both: 'Sternen-{name}',
    body: 'Mond-{name}',
    wings: 'Morgen-{name}',
  },
  es: {
    kinds: {
      fire: ['Chispi', 'chispa'],
      water: ['Chapo', 'chapo'],
      leaf: ['Hoji', 'hojita'],
      star: ['Brilli', 'brillo'],
      cloud: ['Nubi', 'nube'],
      rainbow: ['Prismi', 'prisma'],
    },
    both: '{name} Estelar',
    body: '{name} Lunar',
    wings: '{name} del Alba',
  },
  fr: {
    kinds: {
      fire: ['Braisi', 'braise'],
      water: ['Ploufi', 'plouf'],
      leaf: ['Feuilli', 'feuille'],
      star: ['Scinti', 'scintille'],
      cloud: ['Poufi', 'pouf'],
      rainbow: ['Prismi', 'prisme'],
    },
    both: '{name} Étoilé',
    body: '{name} de Lune',
    wings: '{name} de l’Aube',
  },
};

/** A mixed dragon's own name, made of both its parents': Ember and Puff make "Emberpuff". */
export function mixedName(locale: Locale, { body, wings }: DragonMix): string {
  const { kinds, both, body: moon, wings: dawn } = PARTS[locale];
  const name = kinds[body.element][0] + kinds[wings.element][1];
  if (!body.starlight && !wings.starlight) return name;
  const pattern = body.starlight ? (wings.starlight ? both : moon) : dawn;
  return pattern.replace('{name}', name);
}
