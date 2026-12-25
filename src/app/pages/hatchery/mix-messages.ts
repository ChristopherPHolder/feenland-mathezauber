import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

const en = {
  open: 'Mix a new egg',
  again: 'Mix another egg',
  title: 'Mix two dragons',
  pickBody: 'Who gives the body?',
  pickWings: 'Who gives the wings and tail?',
  picked: 'What will hatch? Lay the egg to find out!',
  body: 'Body',
  wings: 'Wings and tail',
  clear: '{part}: {name}. Tap to choose again.',
  empty: '{part}: not chosen yet',
  known: '{name}, already mixed',
  lay: 'Lay the egg',
  laid: 'A new egg is in the nest!',
  cancel: 'Not now',
  parents: '{body} + {wings}',
  meet: '{name} has {body}’s body and {wings}’s wings and tail.',
  book: 'Mixed dragons',
  count: '{n} of {total} mixed dragons found',
  help: 'Two dragons make a new egg. Swap them round and another dragon hatches!',
  waiting: 'Your mixed egg is in the nest. New level stars keep it warm.',
  all: 'You found every mixed dragon there is!',
} as const;

export type MixMessageKey = keyof typeof en;
type Messages = Record<MixMessageKey, string>;

const de: Messages = {
  open: 'Neues Ei mischen',
  again: 'Noch ein Ei mischen',
  title: 'Zwei Drachen mischen',
  pickBody: 'Von wem kommt der Körper?',
  pickWings: 'Von wem kommen Flügel und Schwanz?',
  picked: 'Was wohl schlüpft? Leg das Ei ins Nest!',
  body: 'Körper',
  wings: 'Flügel und Schwanz',
  clear: '{part}: {name}. Antippen, um neu zu wählen.',
  empty: '{part}: noch nicht gewählt',
  known: '{name}, schon gemischt',
  lay: 'Ei ins Nest legen',
  laid: 'Ein neues Ei liegt im Nest!',
  cancel: 'Jetzt nicht',
  parents: '{body} + {wings}',
  meet: '{name} hat den Körper von {body} und Flügel und Schwanz von {wings}.',
  book: 'Gemischte Drachen',
  count: '{n} von {total} gemischten Drachen gefunden',
  help: 'Zwei Drachen machen ein neues Ei. Andersherum schlüpft ein anderer Drache!',
  waiting: 'Dein gemischtes Ei liegt im Nest. Neue Level-Sterne wärmen es.',
  all: 'Du hast alle gemischten Drachen gefunden!',
};

const es: Messages = {
  open: 'Mezclar un huevo nuevo',
  again: 'Mezclar otro huevo',
  title: 'Mezcla dos dragones',
  pickBody: '¿Quién pone el cuerpo?',
  pickWings: '¿Quién pone las alas y la cola?',
  picked: '¿Qué saldrá? ¡Pon el huevo en el nido!',
  body: 'Cuerpo',
  wings: 'Alas y cola',
  clear: '{part}: {name}. Toca para elegir otra vez.',
  empty: '{part}: sin elegir',
  known: '{name}, ya mezclado',
  lay: 'Poner el huevo',
  laid: '¡Hay un huevo nuevo en el nido!',
  cancel: 'Ahora no',
  parents: '{body} + {wings}',
  meet: '{name} tiene el cuerpo de {body} y las alas y la cola de {wings}.',
  book: 'Dragones mezclados',
  count: '{n} de {total} dragones mezclados encontrados',
  help: 'Dos dragones hacen un huevo nuevo. ¡Al revés sale otro dragón!',
  waiting: 'Tu huevo mezclado está en el nido. Las estrellas de nivel nuevas lo calientan.',
  all: '¡Has encontrado todos los dragones mezclados!',
};

const fr: Messages = {
  open: 'Mélanger un nouvel œuf',
  again: 'Mélanger un autre œuf',
  title: 'Mélange deux dragons',
  pickBody: 'Qui donne le corps ?',
  pickWings: 'Qui donne les ailes et la queue ?',
  picked: 'Qui va éclore ? Pose l’œuf dans le nid !',
  body: 'Corps',
  wings: 'Ailes et queue',
  clear: '{part} : {name}. Touche pour choisir à nouveau.',
  empty: '{part} : pas encore choisi',
  known: '{name}, déjà mélangé',
  lay: 'Poser l’œuf',
  laid: 'Un nouvel œuf est dans le nid !',
  cancel: 'Pas maintenant',
  parents: '{body} + {wings}',
  meet: '{name} a le corps de {body}, et les ailes et la queue de {wings}.',
  book: 'Dragons mélangés',
  count: '{n} dragons mélangés trouvés sur {total}',
  help: 'Deux dragons font un nouvel œuf. Dans l’autre sens, un autre dragon éclot !',
  waiting: 'Ton œuf mélangé est dans le nid. Les nouvelles étoiles de niveau le réchauffent.',
  all: 'Tu as trouvé tous les dragons mélangés !',
};

/** The texts for mixing eggs; only the hatchery page loads them. */
export const mixTranslations: Record<Locale, Messages> = { en, de, es, fr: french(fr) };

export function mixText(
  locale: Locale,
  key: MixMessageKey,
  values: Record<string, string | number> = {},
): string {
  return mixTranslations[locale][key].replace(/\{(\w+)\}/g, (_, name: string) =>
    String(values[name] ?? ''),
  );
}
