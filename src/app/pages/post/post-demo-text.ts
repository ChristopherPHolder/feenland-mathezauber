import { french } from '../../core/french';
import { Locale } from '../../core/messages';

const en = {
  capLetter: 'This letter must go to this house.',
  capField: 'This letter goes to square B4.',
  capTowards: 'The dragon looks at you. Think like the dragon!',
  capShow: 'Tap a card. See where it goes!',
  capLay: 'Lay the way, card by card.',
  capGap: 'Left or right? Put the card in.',
  capWrong: 'Oh! One card is wrong.',
  capSwap: 'Tap that card and swap it.',
  capWhere: 'Fly along in your head. Tap the house.',
  capPlan: 'Tap the same house on the plan.',
  capLoop: 'This card does everything inside it 3 times.',
  capFly: 'Fly! Watch the cards.',
  capHome: 'The letter is there!',
  demoReplay: 'Play the film again',
  demoNext: 'Next picture',
  demoPause: 'Pause the film',
  summary:
    'You lay a way with cards: one field ahead, turn left, turn right. Then you tap Fly, and the dragon flies exactly that way to the house on the letter.',
  summaryMend:
    'The dragon flies a way that is laid already, and one card is wrong. Tap that card and swap it for another one, then tap Fly.',
  summaryWhere:
    'A way is laid already. Fly along in your head and tap the house it leads to. Then the dragon flies it.',
  summaryPlan:
    'The plan shows the village from above. Find the pond and the post office on it, then tap the house you look for.',
};
type Messages = { readonly [K in keyof typeof en]: string };
export type PostDemoKey = keyof typeof en;

export const postDemoTranslations: Readonly<Record<Locale, Messages>> = {
  en,
  de: {
    capLetter: 'Der Brief soll zu diesem Haus.',
    capField: 'Der Brief soll auf das Feld B4.',
    capTowards: 'Der Drache schaut zu dir. Denk wie der Drache!',
    capShow: 'Tippe auf eine Karte. Schau, wohin sie führt!',
    capLay: 'Lege den Weg, Karte für Karte.',
    capGap: 'Links oder rechts? Lege die Karte hinein.',
    capWrong: 'Oh! Eine Karte ist falsch.',
    capSwap: 'Tippe die Karte an und tausche sie.',
    capWhere: 'Flieg in Gedanken mit. Tippe auf das Haus.',
    capPlan: 'Tippe auf dem Plan auf dasselbe Haus.',
    capLoop: 'Diese Karte macht alles darin 3-mal.',
    capFly: 'Flieg! Schau auf die Karten.',
    capHome: 'Der Brief ist da!',
    demoReplay: 'Film noch mal abspielen',
    demoNext: 'Nächstes Bild',
    demoPause: 'Film anhalten',
    summary:
      'Du legst einen Weg mit Karten: ein Feld vor, nach links drehen, nach rechts drehen. Dann tippst du auf „Flieg!“, und der Drache fliegt genau diesen Weg zum Haus auf dem Brief.',
    summaryMend:
      'Der Drache fliegt einen Weg, der schon liegt, und eine Karte ist falsch. Tippe sie an, tausche sie gegen eine andere und tippe auf „Flieg!“.',
    summaryWhere:
      'Ein Weg liegt schon da. Flieg in Gedanken mit und tippe auf das Haus, zu dem er führt. Dann fliegt der Drache.',
    summaryPlan:
      'Der Plan zeigt das Dorf von oben. Such darauf den Teich und die Post und tippe dann auf das gesuchte Haus.',
  },
  es: {
    capLetter: 'Esta carta va a esta casa.',
    capField: 'Esta carta va a la casilla B4.',
    capTowards: 'El dragón te mira. ¡Piensa como el dragón!',
    capShow: 'Toca una tarjeta. ¡Mira adónde lleva!',
    capLay: 'Pon el camino, tarjeta a tarjeta.',
    capGap: '¿Izquierda o derecha? Pon la tarjeta.',
    capWrong: '¡Uy! Una tarjeta está mal.',
    capSwap: 'Toca esa tarjeta y cámbiala.',
    capWhere: 'Vuela con la imaginación. Toca la casa.',
    capPlan: 'Toca la misma casa en el plano.',
    capLoop: 'Esta tarjeta hace 3 veces lo que lleva dentro.',
    capFly: '¡A volar! Mira las tarjetas.',
    capHome: '¡La carta ha llegado!',
    demoReplay: 'Ver otra vez la película',
    demoNext: 'Siguiente imagen',
    demoPause: 'Parar la película',
    summary:
      'Pones un camino con tarjetas: una casilla adelante, girar a la izquierda, girar a la derecha. Luego tocas «¡A volar!» y el dragón vuela justo ese camino hasta la casa de la carta.',
    summaryMend:
      'El dragón vuela un camino que ya está puesto y una tarjeta está mal. Tócala, cámbiala por otra y toca «¡A volar!».',
    summaryWhere:
      'Ya hay un camino puesto. Vuela con la imaginación y toca la casa a la que lleva. Después vuela el dragón.',
    summaryPlan:
      'El plano enseña el pueblo desde arriba. Busca en él el estanque y correos, y toca la casa que buscas.',
  },
  fr: french({
    capLetter: 'Cette lettre va à cette maison.',
    capField: 'Cette lettre va à la case B4.',
    capTowards: 'Le dragon te regarde. Pense comme le dragon !',
    capShow: 'Touche une carte. Regarde où elle mène !',
    capLay: 'Pose le chemin, carte après carte.',
    capGap: 'Gauche ou droite ? Pose la carte.',
    capWrong: 'Oh ! Une carte est fausse.',
    capSwap: 'Touche cette carte et change-la.',
    capWhere: 'Vole dans ta tête. Touche la maison.',
    capPlan: 'Touche la même maison sur le plan.',
    capLoop: 'Cette carte fait 3 fois ce qu’elle contient.',
    capFly: 'Vole ! Regarde les cartes.',
    capHome: 'La lettre est arrivée !',
    demoReplay: 'Revoir le film',
    demoNext: 'Image suivante',
    demoPause: 'Arrêter le film',
    summary:
      'Tu poses un chemin avec des cartes : une case en avant, tourner à gauche, tourner à droite. Puis tu touches « Vole ! », et le dragon vole exactement ce chemin jusqu’à la maison de la lettre.',
    summaryMend:
      'Le dragon vole un chemin déjà posé, et une carte est fausse. Touche-la, change-la contre une autre, puis touche « Vole ! ».',
    summaryWhere:
      'Un chemin est déjà posé. Vole dans ta tête et touche la maison où il mène. Ensuite, le dragon vole.',
    summaryPlan:
      'Le plan montre le village d’en haut. Trouves-y la mare et la poste, puis touche la maison cherchée.',
  }),
};

export const postDemoText = (locale: Locale, key: PostDemoKey): string =>
  postDemoTranslations[locale][key];
