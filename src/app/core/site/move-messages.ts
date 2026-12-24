import { Locale } from '../messages';
import { french } from '../french';

/** The words of the move from the old address to scoluna.com (issue #597). */
const en = {
  noticeTitle: 'We’ve moved to scoluna.com!',
  noticeDate: 'This address will stop working on {date}. Please update your bookmark.',
  noticeSaves:
    'Your players and stars are saved on this device, at this address. They don’t follow to the new address by themselves, so bring them along first.',
  keep: 'Keep my progress',
  keepAccount: 'Or save it in a grown-up’s account',
  go: 'Go to Scoluna',
  later: 'Remind me later',
  packing: 'Packing your progress…',
  packFailed: 'That didn’t work. Your progress is still safe here. Try again.',
  footerLink: 'We’ve moved to scoluna.com',
  moveTitle: 'Bring your progress to Scoluna',
  moveWho: 'These players are coming from the old address:',
  moveYes: 'Bring them here',
  moveNo: 'Not now',
  moveBusy: 'Moving your progress…',
  moveDone: 'Welcome to scoluna.com! Your progress is here.',
  moveDoneNone: 'These players are already here.',
  moveAlready: '{n} of them were already here and stay as they are.',
  movePlay: 'Start playing',
  moveFailed:
    'Your progress couldn’t move. It is still safe at the old address: open it and tap “Keep my progress” again.',
  moveNothing:
    'There is nothing to bring here. Open the old address and tap “Keep my progress” there.',
  moveSafe: 'Nothing is deleted at the old address.',
};

export type MoveMessageKey = keyof typeof en;

const de: Record<MoveMessageKey, string> = {
  noticeTitle: 'Wir sind umgezogen: scoluna.com!',
  noticeDate: 'Diese Adresse funktioniert ab dem {date} nicht mehr. Bitte ändere dein Lesezeichen.',
  noticeSaves:
    'Deine Spielerinnen, Spieler und Sterne sind auf diesem Gerät unter dieser Adresse gespeichert. Sie ziehen nicht von selbst mit um, nimm sie deshalb zuerst mit.',
  keep: 'Meinen Fortschritt mitnehmen',
  keepAccount: 'Oder im Konto eines Erwachsenen speichern',
  go: 'Zu Scoluna',
  later: 'Später erinnern',
  packing: 'Dein Fortschritt wird eingepackt…',
  packFailed:
    'Das hat nicht geklappt. Dein Fortschritt ist hier weiter sicher. Versuch es noch einmal.',
  footerLink: 'Wir sind umgezogen: scoluna.com',
  moveTitle: 'Bring deinen Fortschritt zu Scoluna',
  moveWho: 'Diese Spielerinnen und Spieler kommen von der alten Adresse:',
  moveYes: 'Hierher mitnehmen',
  moveNo: 'Jetzt nicht',
  moveBusy: 'Dein Fortschritt zieht um…',
  moveDone: 'Willkommen auf scoluna.com! Dein Fortschritt ist da.',
  moveDoneNone: 'Diese Spielerinnen und Spieler sind schon hier.',
  moveAlready: '{n} davon waren schon hier und bleiben, wie sie sind.',
  movePlay: 'Los geht’s',
  moveFailed:
    'Dein Fortschritt konnte nicht umziehen. Er ist unter der alten Adresse weiter sicher: Öffne sie und tippe noch einmal auf „Meinen Fortschritt mitnehmen“.',
  moveNothing:
    'Hier gibt es nichts mitzunehmen. Öffne die alte Adresse und tippe dort auf „Meinen Fortschritt mitnehmen“.',
  moveSafe: 'Unter der alten Adresse wird nichts gelöscht.',
};

const es: Record<MoveMessageKey, string> = {
  noticeTitle: '¡Nos hemos mudado a scoluna.com!',
  noticeDate: 'Esta dirección dejará de funcionar el {date}. Actualiza tu marcador.',
  noticeSaves:
    'Tus jugadores y estrellas están guardados en este dispositivo, en esta dirección. No se mudan solos a la nueva dirección, así que llévalos contigo primero.',
  keep: 'Conservar mi progreso',
  keepAccount: 'O guardarlo en la cuenta de un adulto',
  go: 'Ir a Scoluna',
  later: 'Recordármelo más tarde',
  packing: 'Preparando tu progreso…',
  packFailed: 'No ha funcionado. Tu progreso sigue a salvo aquí. Inténtalo otra vez.',
  footerLink: 'Nos hemos mudado a scoluna.com',
  moveTitle: 'Trae tu progreso a Scoluna',
  moveWho: 'Estos jugadores vienen de la dirección anterior:',
  moveYes: 'Traerlos aquí',
  moveNo: 'Ahora no',
  moveBusy: 'Mudando tu progreso…',
  moveDone: '¡Bienvenido a scoluna.com! Tu progreso ya está aquí.',
  moveDoneNone: 'Estos jugadores ya están aquí.',
  moveAlready: '{n} ya estaban aquí y se quedan como están.',
  movePlay: 'Empezar a jugar',
  moveFailed:
    'Tu progreso no se ha podido mudar. Sigue a salvo en la dirección anterior: ábrela y toca «Conservar mi progreso» otra vez.',
  moveNothing:
    'No hay nada que traer. Abre la dirección anterior y toca «Conservar mi progreso» allí.',
  moveSafe: 'En la dirección anterior no se borra nada.',
};

const fr: Record<MoveMessageKey, string> = {
  noticeTitle: 'Nous avons déménagé sur scoluna.com !',
  noticeDate: 'Cette adresse ne marchera plus à partir du {date}. Mets ton favori à jour.',
  noticeSaves:
    'Tes joueurs et tes étoiles sont enregistrés sur cet appareil, à cette adresse. Ils ne suivent pas tout seuls vers la nouvelle adresse : emporte-les d’abord.',
  keep: 'Garder ma progression',
  keepAccount: 'Ou l’enregistrer dans le compte d’un adulte',
  go: 'Aller sur Scoluna',
  later: 'Me le rappeler plus tard',
  packing: 'Ta progression se prépare…',
  packFailed: 'Ça n’a pas marché. Ta progression est toujours en sécurité ici. Réessaie.',
  footerLink: 'Nous avons déménagé sur scoluna.com',
  moveTitle: 'Apporte ta progression sur Scoluna',
  moveWho: 'Ces joueurs arrivent de l’ancienne adresse :',
  moveYes: 'Les apporter ici',
  moveNo: 'Pas maintenant',
  moveBusy: 'Ta progression déménage…',
  moveDone: 'Bienvenue sur scoluna.com ! Ta progression est là.',
  moveDoneNone: 'Ces joueurs sont déjà là.',
  moveAlready: '{n} d’entre eux étaient déjà là et restent comme ils sont.',
  movePlay: 'Commencer à jouer',
  moveFailed:
    'Ta progression n’a pas pu déménager. Elle est toujours en sécurité à l’ancienne adresse : ouvre-la et touche « Garder ma progression » encore une fois.',
  moveNothing:
    'Il n’y a rien à apporter. Ouvre l’ancienne adresse et touche « Garder ma progression » là-bas.',
  moveSafe: 'Rien n’est effacé à l’ancienne adresse.',
};

const translations: Record<Locale, Record<MoveMessageKey, string>> = { en, de, es, fr: french(fr) };

export function moveText(
  locale: Locale,
  key: MoveMessageKey,
  values: Record<string, string | number> = {},
): string {
  return translations[locale][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
