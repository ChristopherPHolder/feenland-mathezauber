import { inject } from '@angular/core';
import { french } from '../../core/french';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';

const en = {
  title: 'Practise this week',
  lead: 'Pick up to {n} levels. They turn up in today’s adventure with the note “Picked for you”, at most two a day. After a week they quietly disappear. Nothing is ever overdue, and every game stays open.',
  forWhom: 'For whom?',
  everyone: 'Everyone',
  everyoneHelp: 'What you pick here goes to every kid. What you picked for one kid alone stays.',
  picked: 'Picked: {n} of {total}',
  pickedNone: 'Nothing picked yet.',
  drop: 'Take out {level}',
  full: 'That is a full week. Take one out to pick another.',
  where: 'Pick from',
  book: 'School book: Zahlenreise 2',
  games: 'Games',
  levels: 'Levels',
  save: 'Save',
  saving: 'Saving…',
  saved: 'Saved. The levels wait in the next adventure.',
  whoPlayed: 'Who has played what?',
  whoPlayedHelp: 'Counts from the day you picked a level.',
  played: 'played',
  waiting: 'still waiting',
  nobody: 'Once you pick levels, you see here who has played them.',
  until: 'until {date}',
  noKids: 'Add kids first, then you can pick levels for them.',
};
export type PracticeKey = keyof typeof en;

const TEXT: Record<Locale, Record<PracticeKey, string>> = {
  en,
  de: {
    title: 'Diese Woche üben',
    lead: 'Such bis zu {n} Levels aus. Sie tauchen im Abenteuer des Tages mit dem Hinweis „Für dich ausgesucht“ auf, höchstens zwei am Tag. Nach einer Woche verschwinden sie still. Nichts ist je überfällig, und alle Spiele bleiben offen.',
    forWhom: 'Für wen?',
    everyone: 'Alle',
    everyoneHelp:
      'Was du hier aussuchst, bekommen alle Kinder. Was du für ein Kind allein ausgesucht hast, bleibt.',
    picked: 'Ausgesucht: {n} von {total}',
    pickedNone: 'Noch nichts ausgesucht.',
    drop: '{level} herausnehmen',
    full: 'Die Woche ist voll. Nimm ein Level heraus, um ein anderes auszusuchen.',
    where: 'Aussuchen aus',
    book: 'Schulbuch: Zahlenreise 2',
    games: 'Spiele',
    levels: 'Levels',
    save: 'Speichern',
    saving: 'Wird gespeichert…',
    saved: 'Gespeichert. Die Levels warten im nächsten Abenteuer.',
    whoPlayed: 'Wer hat was gespielt?',
    whoPlayedHelp: 'Zählt ab dem Tag, an dem du das Level ausgesucht hast.',
    played: 'gespielt',
    waiting: 'wartet noch',
    nobody: 'Sobald du Levels aussuchst, siehst du hier, wer sie gespielt hat.',
    until: 'bis {date}',
    noKids: 'Füge zuerst Kinder hinzu, dann kannst du Levels für sie aussuchen.',
  },
  es: {
    title: 'Practicar esta semana',
    lead: 'Elige hasta {n} niveles. Aparecen en la aventura de hoy con la nota «Elegido para ti», como mucho dos al día. Tras una semana desaparecen sin más. Nada queda nunca atrasado y todos los juegos siguen abiertos.',
    forWhom: '¿Para quién?',
    everyone: 'Todos',
    everyoneHelp:
      'Lo que elijas aquí es para todos. Lo que elegiste solo para un niño o una niña se queda.',
    picked: 'Elegidos: {n} de {total}',
    pickedNone: 'Todavía no hay nada elegido.',
    drop: 'Quitar {level}',
    full: 'La semana está completa. Quita un nivel para elegir otro.',
    where: 'Elegir de',
    book: 'Libro de clase: Zahlenreise 2',
    games: 'Juegos',
    levels: 'Niveles',
    save: 'Guardar',
    saving: 'Guardando…',
    saved: 'Guardado. Los niveles esperan en la próxima aventura.',
    whoPlayed: '¿Quién ha jugado a qué?',
    whoPlayedHelp: 'Cuenta desde el día en que elegiste el nivel.',
    played: 'jugado',
    waiting: 'todavía espera',
    nobody: 'Cuando elijas niveles, verás aquí quién los ha jugado.',
    until: 'hasta el {date}',
    noKids: 'Primero añade niños; después puedes elegir niveles para ellos.',
  },
  fr: french({
    title: 'À travailler cette semaine',
    lead: 'Choisis jusqu’à {n} niveaux. Ils apparaissent dans l’aventure du jour avec la mention « Choisi pour toi », deux par jour au plus. Après une semaine, ils disparaissent sans bruit. Rien n’est jamais en retard et tous les jeux restent ouverts.',
    forWhom: 'Pour qui ?',
    everyone: 'Tout le monde',
    everyoneHelp:
      'Ce que tu choisis ici est pour tous les enfants. Ce que tu as choisi pour un seul enfant reste.',
    picked: 'Choisis : {n} sur {total}',
    pickedNone: 'Rien de choisi pour l’instant.',
    drop: 'Retirer {level}',
    full: 'La semaine est complète. Retire un niveau pour en choisir un autre.',
    where: 'Choisir dans',
    book: 'Manuel : Zahlenreise 2',
    games: 'Jeux',
    levels: 'Niveaux',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    saved: 'C’est enregistré. Les niveaux attendent dans la prochaine aventure.',
    whoPlayed: 'Qui a joué à quoi ?',
    whoPlayedHelp: 'Compte à partir du jour où tu as choisi le niveau.',
    played: 'joué',
    waiting: 'attend encore',
    nobody: 'Dès que tu choisis des niveaux, tu vois ici qui y a joué.',
    until: 'jusqu’au {date}',
    noKids: 'Ajoute d’abord des enfants, puis tu pourras leur choisir des niveaux.',
  }),
};

export function practiceTranslator() {
  const locale = inject(LocaleService);
  return (key: PracticeKey, values: Record<string, string | number> = {}) =>
    TEXT[locale.locale()][key].replace(/\{(\w+)\}/g, (match, name: string) =>
      name in values ? String(values[name]) : match,
    );
}
