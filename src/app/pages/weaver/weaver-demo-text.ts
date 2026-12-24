import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

/**
 * The captions and summaries of the "how to weave" films. A caption is five words at most: the
 * film shows the move, the words only name the rule. Every pattern in them is made up.
 */
const en = {
  demoReplay: 'Play the film again',
  demoPause: 'Pause the film',
  demoNext: 'Show the next picture',
  demoStamp: 'Stamp!',
  demoWeave: 'Weave!',
  capSay: 'Ball, triangle, ball, triangle…',
  capNext: 'What comes next?',
  capGoOn: 'And then?',
  capWoven: 'A new row!',
  capTrips: 'Where does it trip?',
  capTapWrong: 'Tap the wrong bead.',
  capRight: 'Thread the right one.',
  capRound: 'Which beads come round again?',
  capFrame: 'Frame that piece.',
  capStamp: 'Stamp the whole ribbon!',
  capMirror: 'The mirror turns beads round.',
  capBeside: 'Start beside the mirror.',
  capOut: 'Then further and further out.',
  capMore: 'How many more each time?',
  capTwo: 'Always 2 more.',
  capBuild: 'Build the next step.',
  capJump: 'Look at the jump.',
  capThree: 'Always 3 more.',
  capDouble: 'Always twice as many.',
  capNumber: 'Tap the next number.',
  capFar: 'Place 10 is far away.',
  capPieces: 'Count on: 2, 4, 6…',
  capThere: '10 ends a piece.',
  capProof: 'See? It fits.',
  summaryNext:
    'A short film: a ribbon shows a red ball and a turquoise triangle, taking turns. A finger taps the bead that comes next, it flies onto its peg, then the one after it. The finished ribbon becomes a row of the blanket.',
  summaryMend:
    'A short film: a ribbon of leaves and stars takes turns, but one bead is a leaf where a star belongs. A finger taps it and it drops off. The finger taps the star in the basket and the ribbon is right again.',
  summaryPiece:
    'A short film: heart, heart, drop comes again and again. A golden frame grows until it holds heart, heart, drop. A finger taps Stamp, and the piece is stamped along the whole ribbon.',
  summaryMirror:
    'A short film: three beads lie left of a mirror. The bead beside the mirror is threaded first on the other side, then the others, further and further out, until both sides face each other.',
  summaryBuild:
    'A short film: a staircase of 1, 3 and 5 tiles. The two tiles that each step gets on top light up. A finger adds two tiles to the next step and taps Weave: it has 7.',
  summaryRule:
    'A short film: a ribbon of numbers shows 2, 5, 8 and 11. Each number is 3 more than the one before. A finger taps 14 and then 17.',
  summaryDouble:
    'A short film: a ribbon of numbers shows 2, 4 and 8. Each number is twice the one before, so the jump grows every time. A finger taps 16 and then 32.',
  summaryPlace:
    'A short film: leaf and star take turns, and the ribbon rolls up after place 5. The question is place 10. Counted on in pieces of two, 10 ends a piece, so it is a star. A finger taps the star, the ribbon unrolls, and it fits.',
};

export type WeaverDemoKey = keyof typeof en;
type Text = Record<WeaverDemoKey, string>;

const de: Text = {
  demoReplay: 'Film noch einmal ansehen',
  demoPause: 'Film anhalten',
  demoNext: 'Nächstes Bild zeigen',
  demoStamp: 'Stempeln!',
  demoWeave: 'Weben!',
  capSay: 'Kugel, Dreieck, Kugel, Dreieck …',
  capNext: 'Was kommt danach?',
  capGoOn: 'Und dann?',
  capWoven: 'Eine neue Reihe!',
  capTrips: 'Wo stolpert das Muster?',
  capTapWrong: 'Tippe die falsche Perle an.',
  capRight: 'Fädle die richtige auf.',
  capRound: 'Welche Perlen kommen immer wieder?',
  capFrame: 'Rahme dieses Stück ein.',
  capStamp: 'Stemple das ganze Band!',
  capMirror: 'Der Spiegel dreht alles um.',
  capBeside: 'Beginne neben dem Spiegel.',
  capOut: 'Dann immer weiter nach außen.',
  capMore: 'Wie viele kommen immer dazu?',
  capTwo: 'Immer 2 mehr.',
  capBuild: 'Baue die nächste Stufe.',
  capJump: 'Schau auf den Sprung.',
  capThree: 'Immer 3 mehr.',
  capDouble: 'Immer das Doppelte.',
  capNumber: 'Tippe die nächste Zahl an.',
  capFar: 'Platz 10 ist weit weg.',
  capPieces: 'Zähl weiter: 2, 4, 6 …',
  capThere: 'Bei 10 endet ein Stück.',
  capProof: 'Siehst du? Es passt.',
  summaryNext:
    'Ein kurzer Film: Auf einem Band wechseln sich eine rote Kugel und ein türkises Dreieck ab. Ein Finger tippt die Perle an, die danach kommt, sie fliegt an ihren Platz, dann die nächste. Das fertige Band wird eine Reihe der Decke.',
  summaryMend:
    'Ein kurzer Film: Blätter und Sterne wechseln sich ab, aber an einer Stelle sitzt ein Blatt, wo ein Stern hingehört. Ein Finger tippt es an und es fällt ab. Dann tippt er im Korb den Stern an, und das Band stimmt wieder.',
  summaryPiece:
    'Ein kurzer Film: Herz, Herz, Tropfen kommt immer wieder. Ein goldener Rahmen wächst, bis er Herz, Herz, Tropfen umfasst. Ein Finger tippt auf Stempeln, und das Stück wird über das ganze Band gestempelt.',
  summaryMirror:
    'Ein kurzer Film: Links von einem Spiegel liegen drei Perlen. Auf der anderen Seite kommt zuerst die Perle neben dem Spiegel, dann die anderen, immer weiter nach außen, bis sich beide Seiten gegenüberstehen.',
  summaryBuild:
    'Ein kurzer Film: Eine Treppe aus 1, 3 und 5 Plättchen. Die zwei Plättchen, die jede Stufe dazubekommt, leuchten auf. Ein Finger legt auf die nächste Stufe zwei Plättchen dazu und tippt auf Weben: Sie hat 7.',
  summaryRule:
    'Ein kurzer Film: Auf einem Zahlenband stehen 2, 5, 8 und 11. Jede Zahl ist um 3 größer als die davor. Ein Finger tippt 14 an und dann 17.',
  summaryDouble:
    'Ein kurzer Film: Auf einem Zahlenband stehen 2, 4 und 8. Jede Zahl ist das Doppelte von der davor, der Sprung wird also immer größer. Ein Finger tippt 16 an und dann 32.',
  summaryPlace:
    'Ein kurzer Film: Blatt und Stern wechseln sich ab, und nach Platz 5 ist das Band aufgerollt. Gefragt ist Platz 10. In Zweierstücken weitergezählt endet bei 10 ein Stück, also liegt dort ein Stern. Ein Finger tippt den Stern an, das Band rollt sich auf und es passt.',
};

const es: Text = {
  demoReplay: 'Ver la película otra vez',
  demoPause: 'Parar la película',
  demoNext: 'Mostrar la siguiente imagen',
  demoStamp: '¡Estampa!',
  demoWeave: '¡Teje!',
  capSay: 'Bola, triángulo, bola, triángulo…',
  capNext: '¿Qué viene después?',
  capGoOn: '¿Y luego?',
  capWoven: '¡Una fila nueva!',
  capTrips: '¿Dónde tropieza?',
  capTapWrong: 'Toca la cuenta equivocada.',
  capRight: 'Enhebra la correcta.',
  capRound: '¿Qué cuentas vuelven siempre?',
  capFrame: 'Enmarca ese trozo.',
  capStamp: '¡Estampa toda la cinta!',
  capMirror: 'El espejo da la vuelta.',
  capBeside: 'Empieza junto al espejo.',
  capOut: 'Luego, cada vez más lejos.',
  capMore: '¿Cuántas más cada vez?',
  capTwo: 'Siempre 2 más.',
  capBuild: 'Construye el siguiente escalón.',
  capJump: 'Mira el salto.',
  capThree: 'Siempre 3 más.',
  capDouble: 'Siempre el doble.',
  capNumber: 'Toca el número siguiente.',
  capFar: 'El lugar 10 está lejos.',
  capPieces: 'Sigue contando: 2, 4, 6…',
  capThere: 'En 10 acaba un trozo.',
  capProof: '¿Ves? Encaja.',
  summaryNext:
    'Una película corta: en una cinta se turnan una bola roja y un triángulo turquesa. Un dedo toca la cuenta que viene después, vuela a su sitio, y luego la siguiente. La cinta terminada se convierte en una fila de la manta.',
  summaryMend:
    'Una película corta: hojas y estrellas se turnan, pero hay una hoja donde va una estrella. Un dedo la toca y se cae. Después toca la estrella de la cesta y la cinta vuelve a estar bien.',
  summaryPiece:
    'Una película corta: corazón, corazón, gota vuelve una y otra vez. Un marco dorado crece hasta abarcar corazón, corazón, gota. Un dedo toca Estampa y el trozo se estampa por toda la cinta.',
  summaryMirror:
    'Una película corta: hay tres cuentas a la izquierda de un espejo. Al otro lado se enhebra primero la que está junto al espejo y luego las demás, cada vez más lejos, hasta que los dos lados se miran.',
  summaryBuild:
    'Una película corta: una escalera de 1, 3 y 5 fichas. Se iluminan las dos fichas que gana cada escalón. Un dedo añade dos fichas al escalón siguiente y toca Teje: tiene 7.',
  summaryRule:
    'Una película corta: en una cinta de números están 2, 5, 8 y 11. Cada número es 3 más que el anterior. Un dedo toca 14 y después 17.',
  summaryDouble:
    'Una película corta: en una cinta de números están 2, 4 y 8. Cada número es el doble del anterior, así que el salto crece cada vez. Un dedo toca 16 y después 32.',
  summaryPlace:
    'Una película corta: hoja y estrella se turnan y la cinta está enrollada después del lugar 5. Se pregunta por el lugar 10. Contando en trozos de dos, en 10 acaba un trozo, así que es una estrella. Un dedo toca la estrella, la cinta se desenrolla y encaja.',
};

const fr: Text = {
  demoReplay: 'Revoir le film',
  demoPause: 'Arrêter le film',
  demoNext: 'Montrer l’image suivante',
  demoStamp: 'Tamponne !',
  demoWeave: 'Tisse !',
  capSay: 'Boule, triangle, boule, triangle…',
  capNext: 'Que vient ensuite ?',
  capGoOn: 'Et après ?',
  capWoven: 'Une nouvelle rangée !',
  capTrips: 'Où ça trébuche ?',
  capTapWrong: 'Touche la mauvaise perle.',
  capRight: 'Enfile la bonne.',
  capRound: 'Quelles perles reviennent toujours ?',
  capFrame: 'Encadre ce morceau.',
  capStamp: 'Tamponne tout le ruban !',
  capMirror: 'Le miroir retourne les perles.',
  capBeside: 'Commence près du miroir.',
  capOut: 'Puis toujours plus loin.',
  capMore: 'Combien de plus chaque fois ?',
  capTwo: 'Toujours 2 de plus.',
  capBuild: 'Construis la marche suivante.',
  capJump: 'Regarde le saut.',
  capThree: 'Toujours 3 de plus.',
  capDouble: 'Toujours le double.',
  capNumber: 'Touche le nombre suivant.',
  capFar: 'La place 10 est loin.',
  capPieces: 'Continue : 2, 4, 6…',
  capThere: '10 finit un morceau.',
  capProof: 'Tu vois ? Ça va.',
  summaryNext:
    'Un petit film : sur un ruban, une boule rouge et un triangle turquoise alternent. Un doigt touche la perle qui vient ensuite, elle vole à sa place, puis la suivante. Le ruban fini devient une rangée de la couverture.',
  summaryMend:
    'Un petit film : feuilles et étoiles alternent, mais il y a une feuille là où va une étoile. Un doigt la touche et elle tombe. Puis il touche l’étoile dans le panier et le ruban est de nouveau juste.',
  summaryPiece:
    'Un petit film : cœur, cœur, goutte revient sans cesse. Un cadre doré grandit jusqu’à entourer cœur, cœur, goutte. Un doigt touche Tamponne et le morceau est tamponné sur tout le ruban.',
  summaryMirror:
    'Un petit film : trois perles sont à gauche d’un miroir. De l’autre côté, on enfile d’abord la perle près du miroir, puis les autres, de plus en plus loin, jusqu’à ce que les deux côtés se fassent face.',
  summaryBuild:
    'Un petit film : un escalier de 1, 3 et 5 carreaux. Les deux carreaux que gagne chaque marche s’allument. Un doigt ajoute deux carreaux à la marche suivante et touche Tisse : elle en a 7.',
  summaryRule:
    'Un petit film : un ruban de nombres montre 2, 5, 8 et 11. Chaque nombre vaut 3 de plus que le précédent. Un doigt touche 14, puis 17.',
  summaryDouble:
    'Un petit film : un ruban de nombres montre 2, 4 et 8. Chaque nombre est le double du précédent, alors le saut grandit à chaque fois. Un doigt touche 16, puis 32.',
  summaryPlace:
    'Un petit film : feuille et étoile alternent et le ruban est enroulé après la place 5. On cherche la place 10. En comptant par morceaux de deux, 10 finit un morceau : c’est une étoile. Un doigt touche l’étoile, le ruban se déroule et elle est juste.',
};

export const weaverDemoTranslations: Readonly<Record<Locale, Text>> = {
  en,
  de,
  es,
  fr: french(fr),
};
export const weaverDemoText = (locale: Locale, key: WeaverDemoKey): string =>
  weaverDemoTranslations[locale][key];
