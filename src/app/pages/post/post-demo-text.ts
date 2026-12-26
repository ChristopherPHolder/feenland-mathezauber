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
  capStops: 'First to house 1, then to house 2.',
  capCompass: 'N is north. Lay the compass cards!',
  capAround: 'No right card? Turn left three times!',
  capRainbow: 'The rainbow is a slide. Look!',
  capPack: 'This wide card does three cards at once.',
  capTimes: 'How many times? Tap the number.',
  capFly: 'Fly! Watch the cards.',
  capHome: 'The letter is there!',
  demoReplay: 'Play the film again',
  demoNext: 'Next picture',
  demoPause: 'Pause the film',
  summary:
    'You lay a way with cards: one field ahead, turn left, turn right. Then you tap Fly, and the dragon flies exactly that way to the house on the letter.',
  summaryStops:
    'Two houses wait for a letter. You lay one way that goes to house 1 first and then to house 2, and the dragon flies it.',
  summaryCompass:
    'The signs around the village show north, east, south and west. Every compass card lets the dragon fly one field that way; it turns by itself.',
  summaryAround:
    'There is no card for turning right. Three turns to the left bring the dragon round to the right as well.',
  summaryRainbow:
    'The dragon flies onto one end of the rainbow, slides to the other end and flies on from there. That saves cards.',
  summaryPack:
    'The wide card is one card and does three things, one after the other. The dragon flies them all.',
  summaryTimes:
    'A loop is laid already, and only the number is missing. You tap how many times the dragon must do it to reach the house.',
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
    capStops: 'Zuerst zu Haus 1, dann zu Haus 2.',
    capCompass: 'N ist Norden. Leg die Kompasskarten!',
    capAround: 'Keine Karte für rechts? Dreh dreimal nach links!',
    capRainbow: 'Der Regenbogen ist eine Rutsche. Schau!',
    capPack: 'Diese breite Karte macht drei Karten auf einmal.',
    capTimes: 'Wie oft? Tippe auf die Zahl.',
    capFly: 'Flieg! Schau auf die Karten.',
    capHome: 'Der Brief ist da!',
    demoReplay: 'Film noch mal abspielen',
    demoNext: 'Nächstes Bild',
    demoPause: 'Film anhalten',
    summary:
      'Du legst einen Weg mit Karten: ein Feld vor, nach links drehen, nach rechts drehen. Dann tippst du auf „Flieg!“, und der Drache fliegt genau diesen Weg zum Haus auf dem Brief.',
    summaryStops:
      'Zwei Häuser warten auf einen Brief. Du legst einen Weg, der zuerst zu Haus 1 und dann zu Haus 2 führt, und der Drache fliegt ihn.',
    summaryCompass:
      'Die Schilder um das Dorf zeigen Norden, Osten, Süden und Westen. Mit jeder Kompasskarte fliegt der Drache ein Feld dorthin; er dreht sich von selbst.',
    summaryAround:
      'Es gibt keine Karte zum Rechtsdrehen. Mit drei Drehungen nach links schaut der Drache auch nach rechts.',
    summaryRainbow:
      'Der Drache fliegt auf ein Ende vom Regenbogen, rutscht zum anderen Ende und fliegt von dort weiter. Das spart Karten.',
    summaryPack:
      'Die breite Karte ist eine Karte und macht drei Sachen, eine nach der anderen. Der Drache fliegt sie alle.',
    summaryTimes:
      'Eine Schleife liegt schon da, nur die Zahl fehlt. Du tippst, wie oft der Drache sie fliegen muss, um zum Haus zu kommen.',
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
    capStops: 'Primero a la casa 1, luego a la 2.',
    capCompass: 'N es el norte. ¡Pon las tarjetas!',
    capAround: '¿No hay derecha? ¡Gira tres veces a la izquierda!',
    capRainbow: 'El arcoíris es un tobogán. ¡Mira!',
    capPack: 'Esta tarjeta ancha hace tres tarjetas a la vez.',
    capTimes: '¿Cuántas veces? Toca el número.',
    capFly: '¡A volar! Mira las tarjetas.',
    capHome: '¡La carta ha llegado!',
    demoReplay: 'Ver otra vez la película',
    demoNext: 'Siguiente imagen',
    demoPause: 'Parar la película',
    summary:
      'Pones un camino con tarjetas: una casilla adelante, girar a la izquierda, girar a la derecha. Luego tocas «¡A volar!» y el dragón vuela justo ese camino hasta la casa de la carta.',
    summaryStops:
      'Dos casas esperan una carta. Pones un camino que va primero a la casa 1 y luego a la casa 2, y el dragón lo vuela.',
    summaryCompass:
      'Los letreros alrededor del pueblo enseñan el norte, el este, el sur y el oeste. Con cada tarjeta el dragón vuela una casilla hacia ese lado; gira solo.',
    summaryAround:
      'No hay tarjeta para girar a la derecha. Con tres giros a la izquierda el dragón también acaba mirando a la derecha.',
    summaryRainbow:
      'El dragón vuela hasta una punta del arcoíris, se desliza hasta la otra y sigue volando desde allí. Así ahorra tarjetas.',
    summaryPack:
      'La tarjeta ancha es una sola tarjeta y hace tres cosas, una tras otra. El dragón las vuela todas.',
    summaryTimes:
      'Ya hay un bucle puesto y solo falta el número. Tocas cuántas veces tiene que hacerlo el dragón para llegar a la casa.',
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
    capStops: 'D’abord la maison 1, puis la maison 2.',
    capCompass: 'N, c’est le nord. Pose les cartes !',
    capAround: 'Pas de droite ? Tourne trois fois à gauche !',
    capRainbow: 'L’arc-en-ciel est un toboggan. Regarde !',
    capPack: 'Cette carte large fait trois cartes d’un coup.',
    capTimes: 'Combien de fois ? Touche le nombre.',
    capFly: 'Vole ! Regarde les cartes.',
    capHome: 'La lettre est arrivée !',
    demoReplay: 'Revoir le film',
    demoNext: 'Image suivante',
    demoPause: 'Arrêter le film',
    summary:
      'Tu poses un chemin avec des cartes : une case en avant, tourner à gauche, tourner à droite. Puis tu touches « Vole ! », et le dragon vole exactement ce chemin jusqu’à la maison de la lettre.',
    summaryStops:
      'Deux maisons attendent une lettre. Tu poses un chemin qui passe d’abord à la maison 1, puis à la maison 2, et le dragon le vole.',
    summaryCompass:
      'Les panneaux autour du village montrent le nord, l’est, le sud et l’ouest. Avec chaque carte, le dragon vole une case de ce côté ; il tourne tout seul.',
    summaryAround:
      'Il n’y a pas de carte pour tourner à droite. Avec trois tours à gauche, le dragon regarde aussi à droite.',
    summaryRainbow:
      'Le dragon vole sur un bout de l’arc-en-ciel, glisse jusqu’à l’autre et continue de là. Cela économise des cartes.',
    summaryPack:
      'La carte large est une seule carte et fait trois choses, l’une après l’autre. Le dragon les vole toutes.',
    summaryTimes:
      'Une boucle est déjà posée, il ne manque que le nombre. Tu touches combien de fois le dragon doit la faire pour arriver à la maison.',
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
