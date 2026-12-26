import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

/**
 * The captions and summaries of the "how to play" films. A caption is six words at most: the film
 * shows the move. Every meadow and every number in them is made up.
 */
const en = {
  demoReplay: 'Play the film again',
  demoPause: 'Pause the film',
  demoNext: 'Show the next picture',
  capEarth: 'Bare earth needs grass.',
  capLay: 'Tap: a tile goes down.',
  capCount: 'How many? Count them.',
  capRow: 'One row: 4 tiles.',
  capRows: 'And 3 rows like it.',
  capSum: '4 and 4 and 4!',
  capRect: '8 tiles, no notches.',
  capFirstRow: 'First one row …',
  capSameRow: '… then the same again.',
  capGate: 'Done? Open the gate!',
  capPond: 'Grass all round the water.',
  capSides: 'Fence where the grass ends.',
  capStands: 'This much stands already.',
  capOpen: 'Which sides are open?',
  capClosed: 'Now it is closed!',
  capWalk: 'Walk once all the way round.',
  capEvery: 'Every side counts once.',
  capLonger: 'The fence is too short.',
  capPick: 'Tap grass: pick it up.',
  capMove: 'And lay it somewhere else.',
  capMore: 'One tile more, please.',
  capNotch: 'Fill the notch …',
  capSame: '… and the fence stays 8!',
  capInside: 'Bigger means: more tiles inside.',
  capLong: 'Long is not always big.',
  capAcross: 'This side is 3 long.',
  capDown: 'And 2 rows deep.',
  capShort: 'Make the fence short.',
  capSnug: 'Snuggled up: a short fence!',
  capWish: 'It wants to run: 5!',
  capBrook: 'The brook is a mirror.',
  capPartner: 'Every tile gets a partner.',
  capWhole: '2 tiles are whole.',
  capPair: 'And two halves make one!',
  capPairs: '2 and 1 and 1: 4!',
  capWall: 'The wall closes this side.',
  capOthers: 'Fence only the other sides.',
  capTwice: 'Twice as long …',
  capDeep: '… and twice as deep!',
  capAll: '12 tiles in all.',
  capFits: '4, 8, 12: 3 rows!',
  capRoom: 'The fence is 10 long.',
  capFill: 'Look, there is still room!',
  capStill: 'More grass, and still 10!',
  summaryMirror:
    'A short film: a brook runs through the middle, with three tiles on one side. A finger lays a partner for each on the other side, just as far from the water.',
  summaryHalves:
    'A short film: a meadow has two whole tiles and four slanted halves. Two halves make one tile each time, so the finger taps 4.',
  summaryWall:
    'A short film: a meadow of 3 by 2 tiles leans on a stone wall. Only the other three sides need a fence, so the finger taps 7.',
  summaryGiant:
    'A short film: a small meadow is 2 tiles long and 1 deep. The finger lays it again, 4 long and 2 deep.',
  summaryHidden:
    'A short film: one row of 4 tiles shows, clouds hide the rest. There are 12 tiles in all, and 4 fits three times, so the finger taps 3.',
  summaryBiggest:
    'A short film: a meadow has 10 pieces of fence. A finger fills its notch with two more tiles, and the fence is still 10 pieces long.',
  summaryCover:
    'A short film: a finger taps four patches of bare earth, and each gets a tile of grass. Then the tiles are counted, and the finger taps 4.',
  summaryRows:
    'A short film: a cloud hides part of a meadow. One row has 4 tiles and there are 3 rows, so a finger taps 12.',
  summaryRect:
    'A short film: the dragon wants a rectangle of 8 tiles. A finger lays a row of 4, then the same row again, and opens the gate.',
  summaryPond:
    'A short film: grass is laid on every side of a pond, 8 tiles in all. Then the dragon moves in and drinks.',
  summarySteps:
    'A short film: a finger puts a piece of fence on every side of two tiles. Then the pieces are counted: 6.',
  summaryMissing:
    'A short film: part of a fence stands round four tiles. Only the open sides are counted: 3 pieces are missing.',
  summaryMeasure:
    'A short film: a walk once round a meadow of 3 by 2 tiles. Every side counts once, so the finger taps 10.',
  summarySameTiles:
    'A short film: four tiles lie in a square with 8 pieces of fence. The dragon wants 10. A finger picks up one tile and lays it where it sticks out.',
  summarySameFence:
    'A short film: three tiles have 8 pieces of fence. A finger lays a fourth tile into the notch, and the fence is still 8 pieces long.',
  summaryCompare:
    'A short film: one meadow is long and thin, the other short and wide. The wide one has more tiles, so the finger taps it.',
  summarySigns:
    'A short film: numbers stand on the sides of a lawn, 3 along and 2 deep. Two rows of 3 are 6, so the finger taps 6.',
  summaryBest:
    'A short film: four tiles lie in a line. Two of them move over, until all four sit in a square: now the fence is short.',
  summaryGrand:
    'A short film: the dragon wants to run, so a finger lays 5 tiles in one line, and one more. Then the gate opens and the dragon races along.',
};
export type PastureDemoKey = keyof typeof en;
type Messages = { readonly [K in PastureDemoKey]: string };

const de: Messages = {
  demoReplay: 'Film noch einmal zeigen',
  demoPause: 'Film anhalten',
  demoNext: 'Nächstes Bild zeigen',
  capEarth: 'Hier fehlt noch Gras.',
  capLay: 'Tippen: Ein Rasenstück liegt.',
  capCount: 'Wie viele sind es? Zähl!',
  capRow: 'Eine Reihe: 4 Stücke.',
  capRows: 'Und 3 solche Reihen.',
  capSum: '4 und 4 und 4!',
  capRect: '8 Stücke, ganz ohne Lücke.',
  capFirstRow: 'Erst eine Reihe …',
  capSameRow: '… dann noch so eine.',
  capGate: 'Fertig? Mach das Tor auf!',
  capPond: 'Gras rund um das Wasser.',
  capSides: 'Zaun, wo das Gras aufhört.',
  capStands: 'So viel steht schon.',
  capOpen: 'Welche Seiten sind noch offen?',
  capClosed: 'Jetzt ist er zu!',
  capWalk: 'Geh einmal außen herum.',
  capEvery: 'Jede Seite zählt einmal.',
  capLonger: 'Der Zaun ist zu kurz.',
  capPick: 'Gras antippen: Es kommt hoch.',
  capMove: 'Und woanders wieder hin.',
  capMore: 'Noch ein Stück, bitte.',
  capNotch: 'Füll die Lücke aus …',
  capSame: '… und der Zaun bleibt 8!',
  capInside: 'Größer heißt: mehr Stücke darin.',
  capLong: 'Lang ist nicht immer groß.',
  capAcross: 'Diese Seite ist 3 lang.',
  capDown: 'Und 2 Reihen tief.',
  capShort: 'Der Zaun soll kurz sein.',
  capSnug: 'Eng gekuschelt: ein kurzer Zaun!',
  capWish: 'Er will rennen: 5!',
  capBrook: 'Der Bach ist ein Spiegel.',
  capPartner: 'Jedes Stück bekommt einen Partner.',
  capWhole: '2 Stücke sind ganz.',
  capPair: 'Und zwei halbe sind eins!',
  capPairs: '2 und 1 und 1: 4!',
  capWall: 'Hier steht schon die Mauer.',
  capOthers: 'Zaun nur an den anderen Seiten.',
  capTwice: 'Doppelt so lang …',
  capDeep: '… und doppelt so tief!',
  capAll: 'Zusammen sind es 12.',
  capFits: '4, 8, 12: 3 Reihen!',
  capRoom: 'Der Zaun ist 10 lang.',
  capFill: 'Schau, da ist noch Platz!',
  capStill: 'Mehr Gras, und immer noch 10!',
  summaryMirror:
    'Ein kurzer Film: In der Mitte fließt ein Bach, auf einer Seite liegen drei Rasenstücke. Ein Finger legt für jedes einen Partner auf die andere Seite, genauso weit weg vom Wasser.',
  summaryHalves:
    'Ein kurzer Film: Eine Weide hat zwei ganze Rasenstücke und vier schräge Hälften. Zwei Hälften sind immer ein Stück, also tippt der Finger auf die 4.',
  summaryWall:
    'Ein kurzer Film: Eine Weide aus 3 mal 2 Stücken liegt an einer Steinmauer. Nur die drei anderen Seiten brauchen Zaun, also tippt der Finger auf die 7.',
  summaryGiant:
    'Ein kurzer Film: Eine kleine Weide ist 2 Stücke lang und 1 tief. Der Finger legt sie noch einmal, 4 lang und 2 tief.',
  summaryHidden:
    'Ein kurzer Film: Man sieht eine Reihe aus 4 Stücken, Wolken verdecken den Rest. Zusammen sind es 12 Stücke, und die 4 passt dreimal hinein, also tippt der Finger auf die 3.',
  summaryBiggest:
    'Ein kurzer Film: Eine Weide hat 10 Zaunstücke. Ein Finger füllt ihre Lücke mit zwei Rasenstücken, und der Zaun ist immer noch 10 Stücke lang.',
  summaryCover:
    'Ein kurzer Film: Ein Finger tippt auf vier Stellen ohne Gras, und auf jede kommt ein Rasenstück. Dann wird gezählt, und der Finger tippt auf die 4.',
  summaryRows:
    'Ein kurzer Film: Eine Wolke verdeckt einen Teil der Weide. Eine Reihe hat 4 Stücke und es sind 3 Reihen, also tippt der Finger auf die 12.',
  summaryRect:
    'Ein kurzer Film: Der Drache möchte ein Rechteck aus 8 Stücken. Ein Finger legt eine Reihe mit 4, dann dieselbe Reihe noch einmal, und macht das Tor auf.',
  summaryPond:
    'Ein kurzer Film: Rund um einen Teich wird Gras gelegt, 8 Stücke. Dann zieht der Drache ein und trinkt.',
  summarySteps:
    'Ein kurzer Film: Ein Finger stellt an jede Seite von zwei Rasenstücken ein Zaunstück. Dann werden die Zaunstücke gezählt: 6.',
  summaryMissing:
    'Ein kurzer Film: Um vier Rasenstücke steht schon ein Teil des Zauns. Gezählt werden nur die offenen Seiten: Es fehlen 3 Stücke.',
  summaryMeasure:
    'Ein kurzer Film: einmal um eine Weide mit 3 mal 2 Stücken herum. Jede Seite zählt einmal, also tippt der Finger auf die 10.',
  summarySameTiles:
    'Ein kurzer Film: Vier Rasenstücke liegen im Quadrat, mit 8 Zaunstücken. Der Drache möchte 10. Ein Finger nimmt ein Stück weg und legt es so hin, dass es heraussteht.',
  summarySameFence:
    'Ein kurzer Film: Drei Rasenstücke haben 8 Zaunstücke. Ein Finger legt ein viertes Stück in die Lücke, und der Zaun ist immer noch 8 Stücke lang.',
  summaryCompare:
    'Ein kurzer Film: Eine Weide ist lang und schmal, die andere kurz und breit. Die breite hat mehr Stücke, also tippt der Finger darauf.',
  summarySigns:
    'Ein kurzer Film: An den Seiten einer Weide stehen Zahlen, 3 lang und 2 tief. Zwei Reihen mit 3 sind 6, also tippt der Finger auf die 6.',
  summaryBest:
    'Ein kurzer Film: Vier Rasenstücke liegen in einer Reihe. Zwei davon rücken herüber, bis alle vier im Quadrat liegen: Jetzt ist der Zaun kurz.',
  summaryGrand:
    'Ein kurzer Film: Der Drache will rennen, also legt ein Finger 5 Stücke in eine Reihe, und noch eines dazu. Dann geht das Tor auf und der Drache saust los.',
};

const es: Messages = {
  demoReplay: 'Ver la película otra vez',
  demoPause: 'Parar la película',
  demoNext: 'Ver la imagen siguiente',
  capEarth: 'Aquí falta hierba.',
  capLay: 'Toca y pones una loseta.',
  capCount: '¿Cuántas son? ¡Cuéntalas!',
  capRow: 'Una fila: 4 losetas.',
  capRows: 'Y 3 filas iguales.',
  capSum: '¡4 y 4 y 4!',
  capRect: '8 losetas, sin huecos.',
  capFirstRow: 'Primero una fila…',
  capSameRow: '… y luego otra igual.',
  capGate: '¿Listo? ¡Abre la puerta!',
  capPond: 'Hierba alrededor del agua.',
  capSides: 'Valla donde acaba la hierba.',
  capStands: 'Todo esto ya está puesto.',
  capOpen: '¿Qué lados siguen abiertos?',
  capClosed: '¡Ahora está cerrada!',
  capWalk: 'Da una vuelta entera.',
  capEvery: 'Cada lado cuenta una vez.',
  capLonger: 'La valla es demasiado corta.',
  capPick: 'Toca la hierba y la coges.',
  capMove: 'Y ponla en otro sitio.',
  capMore: 'Una loseta más, por favor.',
  capNotch: 'Rellena el hueco…',
  capSame: '… ¡y la valla sigue en 8!',
  capInside: 'Más grande: más losetas dentro.',
  capLong: 'Largo no siempre es grande.',
  capAcross: 'Este lado mide 3.',
  capDown: 'Y tiene 2 filas.',
  capShort: 'Haz una valla corta.',
  capSnug: 'Bien juntas: ¡una valla corta!',
  capWish: 'Quiere correr: ¡5!',
  capBrook: 'El arroyo es un espejo.',
  capPartner: 'Cada loseta tiene su pareja.',
  capWhole: '2 losetas están enteras.',
  capPair: '¡Y dos mitades hacen una!',
  capPairs: '¡2 y 1 y 1: 4!',
  capWall: 'Aquí ya está el muro.',
  capOthers: 'Valla solo en los otros lados.',
  capTwice: 'El doble de largo…',
  capDeep: '… ¡y el doble de fondo!',
  capAll: '12 losetas en total.',
  capFits: '4, 8, 12: ¡3 filas!',
  capRoom: 'La valla mide 10.',
  capFill: '¡Mira, todavía hay sitio!',
  capStill: 'Más hierba, ¡y sigue en 10!',
  summaryMirror:
    'Una película corta: un arroyo corre por el medio y a un lado hay tres losetas. Un dedo pone una pareja para cada una al otro lado, igual de lejos del agua.',
  summaryHalves:
    'Una película corta: un prado tiene dos losetas enteras y cuatro mitades inclinadas. Cada dos mitades hacen una loseta, así que el dedo toca el 4.',
  summaryWall:
    'Una película corta: un prado de 3 por 2 losetas está junto a un muro de piedra. Solo los otros tres lados necesitan valla, así que el dedo toca el 7.',
  summaryGiant:
    'Una película corta: un prado pequeño mide 2 losetas de largo y 1 de fondo. El dedo lo pone otra vez, con 4 de largo y 2 de fondo.',
  summaryHidden:
    'Una película corta: se ve una fila de 4 losetas y las nubes tapan el resto. Hay 12 losetas en total y el 4 cabe tres veces, así que el dedo toca el 3.',
  summaryBiggest:
    'Una película corta: un prado tiene 10 tramos de valla. Un dedo rellena el hueco con dos losetas más, y la valla sigue teniendo 10 tramos.',
  summaryCover:
    'Una película corta: un dedo toca cuatro trozos de tierra y en cada uno aparece una loseta de hierba. Después se cuentan y el dedo toca el 4.',
  summaryRows:
    'Una película corta: una nube tapa parte del prado. Una fila tiene 4 losetas y hay 3 filas, así que el dedo toca el 12.',
  summaryRect:
    'Una película corta: el dragón quiere un rectángulo de 8 losetas. Un dedo pone una fila de 4, luego otra fila igual, y abre la puerta.',
  summaryPond:
    'Una película corta: se pone hierba a todos los lados de un estanque, 8 losetas en total. Después el dragón entra y bebe.',
  summarySteps:
    'Una película corta: un dedo pone un tramo de valla en cada lado de dos losetas. Después se cuentan los tramos: 6.',
  summaryMissing:
    'Una película corta: alrededor de cuatro losetas ya hay parte de la valla. Solo se cuentan los lados abiertos: faltan 3 tramos.',
  summaryMeasure:
    'Una película corta: una vuelta entera a un prado de 3 por 2 losetas. Cada lado cuenta una vez, así que el dedo toca el 10.',
  summarySameTiles:
    'Una película corta: cuatro losetas forman un cuadrado con 8 tramos de valla. El dragón quiere 10. Un dedo coge una loseta y la pone donde sobresale.',
  summarySameFence:
    'Una película corta: tres losetas tienen 8 tramos de valla. Un dedo pone la cuarta en el hueco y la valla sigue midiendo 8 tramos.',
  summaryCompare:
    'Una película corta: un prado es largo y estrecho, el otro corto y ancho. El ancho tiene más losetas, así que el dedo lo toca.',
  summarySigns:
    'Una película corta: hay números en los lados de un prado, 3 de largo y 2 de fondo. Dos filas de 3 son 6, así que el dedo toca el 6.',
  summaryBest:
    'Una película corta: cuatro losetas están en línea. Dos cambian de sitio hasta que las cuatro forman un cuadrado: ahora la valla es corta.',
  summaryGrand:
    'Una película corta: el dragón quiere correr, así que un dedo pone 5 losetas en línea y una más. Entonces se abre la puerta y el dragón sale corriendo.',
};

const fr: Messages = {
  demoReplay: 'Revoir le film',
  demoPause: 'Arrêter le film',
  demoNext: 'Voir l’image suivante',
  capEarth: 'Ici, il manque de l’herbe.',
  capLay: 'Touche : un carré se pose.',
  capCount: 'Combien ? Compte-les !',
  capRow: 'Une rangée : 4 carrés.',
  capRows: 'Et 3 rangées pareilles.',
  capSum: '4 et 4 et 4 !',
  capRect: '8 carrés, sans trou.',
  capFirstRow: 'D’abord une rangée…',
  capSameRow: '… puis la même encore.',
  capGate: 'Fini ? Ouvre le portail !',
  capPond: 'De l’herbe autour de l’eau.',
  capSides: 'Une barrière où l’herbe s’arrête.',
  capStands: 'Tout ça est déjà posé.',
  capOpen: 'Quels côtés sont ouverts ?',
  capClosed: 'Maintenant, c’est fermé !',
  capWalk: 'Fais un tour complet.',
  capEvery: 'Chaque côté compte une fois.',
  capLonger: 'La barrière est trop courte.',
  capPick: 'Touche l’herbe pour la prendre.',
  capMove: 'Et pose-la ailleurs.',
  capMore: 'Encore un carré, merci.',
  capNotch: 'Remplis le creux…',
  capSame: '… et la barrière reste à 8 !',
  capInside: 'Plus grand : plus de carrés.',
  capLong: 'Long ne veut pas dire grand.',
  capAcross: 'Ce côté mesure 3.',
  capDown: 'Et il y a 2 rangées.',
  capShort: 'Fais une barrière courte.',
  capSnug: 'Bien serrés : barrière courte !',
  capWish: 'Il veut courir : 5 !',
  capBrook: 'Le ruisseau est un miroir.',
  capPartner: 'Chaque carré a son partenaire.',
  capWhole: '2 carrés sont entiers.',
  capPair: 'Et deux moitiés en font un !',
  capPairs: '2 et 1 et 1 : 4 !',
  capWall: 'Ici, il y a le mur.',
  capOthers: 'Une barrière sur les autres côtés.',
  capTwice: 'Deux fois plus long…',
  capDeep: '… et deux fois plus profond !',
  capAll: '12 carrés en tout.',
  capFits: '4, 8, 12 : 3 rangées !',
  capRoom: 'La barrière mesure 10.',
  capFill: 'Regarde, il reste de la place !',
  capStill: 'Plus d’herbe, et toujours 10 !',
  summaryMirror:
    'Un petit film : un ruisseau coule au milieu, avec trois carrés d’un côté. Un doigt pose un partenaire pour chacun de l’autre côté, aussi loin de l’eau.',
  summaryHalves:
    'Un petit film : un enclos a deux carrés entiers et quatre moitiés en biais. Deux moitiés font chaque fois un carré, alors le doigt touche le 4.',
  summaryWall:
    'Un petit film : un enclos de 3 carrés sur 2 est contre un mur de pierre. Seuls les trois autres côtés ont besoin d’une barrière, alors le doigt touche le 7.',
  summaryGiant:
    'Un petit film : un petit enclos fait 2 carrés de long et 1 de profondeur. Le doigt le pose encore, avec 4 de long et 2 de profondeur.',
  summaryHidden:
    'Un petit film : on voit une rangée de 4 carrés, des nuages cachent le reste. Il y a 12 carrés en tout, et 4 tient trois fois dedans, alors le doigt touche le 3.',
  summaryBiggest:
    'Un petit film : un enclos a 10 morceaux de barrière. Un doigt remplit son creux avec deux carrés de plus, et la barrière garde ses 10 morceaux.',
  summaryCover:
    'Un petit film : un doigt touche quatre bouts de terre, et chacun reçoit un carré d’herbe. Puis on compte, et le doigt touche le 4.',
  summaryRows:
    'Un petit film : un nuage cache une partie de l’enclos. Une rangée a 4 carrés et il y a 3 rangées, alors le doigt touche le 12.',
  summaryRect:
    'Un petit film : le dragon veut un rectangle de 8 carrés. Un doigt pose une rangée de 4, puis la même encore, et ouvre le portail.',
  summaryPond:
    'Un petit film : on pose de l’herbe de chaque côté de l’étang, 8 carrés en tout. Puis le dragon s’installe et boit.',
  summarySteps:
    'Un petit film : un doigt pose un morceau de barrière sur chaque côté de deux carrés. Puis on compte les morceaux : 6.',
  summaryMissing:
    'Un petit film : une partie de la barrière est déjà posée autour de quatre carrés. On compte seulement les côtés ouverts : il manque 3 morceaux.',
  summaryMeasure:
    'Un petit film : un tour complet d’un enclos de 3 carrés sur 2. Chaque côté compte une fois, alors le doigt touche le 10.',
  summarySameTiles:
    'Un petit film : quatre carrés d’herbe forment un grand carré avec 8 morceaux de barrière. Le dragon en veut 10. Un doigt prend un carré et le pose là où il dépasse.',
  summarySameFence:
    'Un petit film : trois carrés ont 8 morceaux de barrière. Un doigt pose un quatrième carré dans le creux, et la barrière mesure toujours 8 morceaux.',
  summaryCompare:
    'Un petit film : un enclos est long et étroit, l’autre court et large. Le large a plus de carrés, alors le doigt le touche.',
  summarySigns:
    'Un petit film : des nombres sont posés sur les côtés d’un enclos, 3 de long et 2 de profondeur. Deux rangées de 3 font 6, alors le doigt touche le 6.',
  summaryBest:
    'Un petit film : quatre carrés sont en ligne. Deux changent de place, jusqu’à former un grand carré : maintenant, la barrière est courte.',
  summaryGrand:
    'Un petit film : le dragon veut courir, alors un doigt pose 5 carrés en ligne, et encore un. Puis le portail s’ouvre et le dragon file.',
};

export const pastureDemoTranslations: Readonly<Record<Locale, Messages>> = {
  en,
  de,
  es,
  fr: french(fr),
};
export const pastureDemoText = (locale: Locale, key: PastureDemoKey): string =>
  pastureDemoTranslations[locale][key];
