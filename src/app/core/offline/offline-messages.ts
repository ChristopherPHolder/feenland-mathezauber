import { Locale } from '../messages';
import { french } from '../french';

/** The words of playing without internet (issue #640). */
const en = {
  offlineNow: 'No internet right now. You can play on, and your stars are kept.',
  missingTitle: 'This one isn’t here yet',
  missingText: 'Open it once with internet. After that it works without, too.',
  missingGo: 'Choose another game',
  title: 'Without internet',
  help: 'Games you have opened before also work without internet. For a long journey, take them all along (about 7 MB).',
  takeAll: 'Take all games along',
  packing: 'Packing: {done} of {total}',
  packingSoon: 'Packing…',
  ready: 'Ready for the journey! Every game works without internet.',
  waiting: 'Not everything is packed yet. The rest comes when Scoluna is open with internet.',
};

export type OfflineMessageKey = keyof typeof en;

const de: Record<OfflineMessageKey, string> = {
  offlineNow: 'Gerade kein Internet. Du kannst weiterspielen, deine Sterne bleiben erhalten.',
  missingTitle: 'Das ist noch nicht hier',
  missingText: 'Öffne es einmal mit Internet. Danach klappt es auch ohne.',
  missingGo: 'Anderes Spiel aussuchen',
  title: 'Ohne Internet',
  help: 'Spiele, die du schon einmal geöffnet hast, gehen auch ohne Internet. Für eine lange Reise nimm alle mit (etwa 7 MB).',
  takeAll: 'Alle Spiele mitnehmen',
  packing: 'Wird eingepackt: {done} von {total}',
  packingSoon: 'Wird eingepackt…',
  ready: 'Bereit für die Reise! Alle Spiele gehen ohne Internet.',
  waiting:
    'Es ist noch nicht alles eingepackt. Der Rest kommt, wenn Scoluna mit Internet offen ist.',
};

const es: Record<OfflineMessageKey, string> = {
  offlineNow: 'Ahora no hay internet. Puedes seguir jugando y tus estrellas se guardan.',
  missingTitle: 'Esto todavía no está aquí',
  missingText: 'Ábrelo una vez con internet. Después también funciona sin él.',
  missingGo: 'Elegir otro juego',
  title: 'Sin internet',
  help: 'Los juegos que ya has abierto también funcionan sin internet. Para un viaje largo, llévatelos todos (unos 7 MB).',
  takeAll: 'Llevar todos los juegos',
  packing: 'Preparando: {done} de {total}',
  packingSoon: 'Preparando…',
  ready: '¡Todo listo para el viaje! Todos los juegos funcionan sin internet.',
  waiting: 'Aún falta algo. El resto llega cuando Scoluna esté abierta con internet.',
};

const fr: Record<OfflineMessageKey, string> = {
  offlineNow: 'Pas d’internet en ce moment. Tu peux continuer à jouer, tes étoiles sont gardées.',
  missingTitle: 'Ce jeu n’est pas encore là',
  missingText: 'Ouvre-le une fois avec internet. Ensuite, il marche aussi sans.',
  missingGo: 'Choisir un autre jeu',
  title: 'Sans internet',
  help: 'Les jeux que tu as déjà ouverts marchent aussi sans internet. Pour un long voyage, emporte-les tous (environ 7 Mo).',
  takeAll: 'Emporter tous les jeux',
  packing: 'Préparation : {done} sur {total}',
  packingSoon: 'Préparation…',
  ready: 'Prêt pour le voyage ! Tous les jeux marchent sans internet.',
  waiting: 'Il manque encore des jeux. Le reste arrive quand Scoluna est ouvert avec internet.',
};

const translations: Record<Locale, Record<OfflineMessageKey, string>> = {
  en,
  de,
  es,
  fr: french(fr),
};

export function offlineText(
  locale: Locale,
  key: OfflineMessageKey,
  values: Record<string, string | number> = {},
): string {
  return translations[locale][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
