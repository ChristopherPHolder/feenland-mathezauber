import type { Locale } from '../../core/messages';
import { french } from '../../core/french';

/**
 * The captions, the pretend button and the summaries of the bridge's "how to play" films. The
 * captions are five words at most on purpose: the film shows the move, the words only name the
 * rule. Every number in them is the film's own made-up one.
 */
const en = {
  demoReplay: 'Play the film again',
  demoPause: 'Pause the film',
  demoNext: 'Show the next picture',
  demoChomp: 'Chomp!',
  capLook: 'How wide is the gap?',
  capReadEnd: 'The gap ends at 6.',
  capSlide: 'Slide the cut mark.',
  capChomp: 'Tap Chomp!',
  capFits: 'It fits!',
  capFew: 'Only some numbers show.',
  capCountOn: 'Count on from 5.',
  capStartsAt: 'The gap starts at 2.',
  capNotEnd: 'Cut at 7? Try it.',
  capTooLong: 'Too long! It rolls off.',
  capCountSteps: 'Count the steps instead.',
  capFiveSteps: 'Five steps: cut at 5.',
  capSign: 'The sign names the gap.',
  capDm: '1 dm = 10 cm',
  capMore: 'Then 3 cm more.',
  capTiny: 'Little marks are millimetres.',
  capWholeCm: 'First 2 whole centimetres.',
  capLittle: 'Then 4 little marks.',
  capPieceThere: 'A piece lies there already.',
  capMissing: 'How much is missing?',
  capTakeAway: '12 take away 7.',
  capNoRuler: 'No ruler on this gap.',
  capPicture: 'Picture it on the log.',
  capClose: 'Close enough still fits!',
  capHands: 'How many hands wide?',
  capHand: 'One hand: about 10 cm.',
  capFingers: 'Then three fingers more.',
  capPick: 'Tap the log that fits.',
  summaryBody:
    'A short film: one hand and three fingers lie across a gap in the bridge. A hand is about 10 cm wide and a finger about 1 cm. The cut mark on the log slides to 10 for the hand and three centimetres further for the fingers, and a finger taps Chomp. The piece fits and the hedgehogs walk across.',
  summaryPick:
    'A short film: a sign over the gap says 1 dm 3 cm, and three logs lie ready with their lengths: 4 cm, 103 mm and 130 mm. The first decimetre lights up on the ruler, then three centimetres more. A finger taps the log of 130 mm. It fits and the hedgehogs walk across.',
  summaryRead:
    'A short film: a ruler lies across a gap in the bridge from 0 and the gap ends at 6. A finger slides the cut mark on the log to 6 and taps Chomp. Benno the beaver gnaws the log through, the piece flies into the gap and fits, and the hedgehogs walk across.',
  summaryMarks:
    'A short film: the ruler across the gap only shows the numbers 0, 5 and 10. The gap ends two marks after 5, so two hops are counted on from 5. A finger slides the cut mark on the log to the same place and taps Chomp. The piece fits and the hedgehogs walk across.',
  summaryZero:
    'A short film: the ruler across the gap does not start at 0 there: the gap starts at 2 and ends at 7. First the log is cut at 7: the piece is too long, sticks out and rolls off. Then the steps from 2 to 7 are counted: five. The log is cut at 5, the piece fits and the hedgehogs walk across.',
  summarySign:
    'A short film: a sign over the gap says 1 dm 3 cm. On the ruler under the log the first decimetre lights up: 1 dm is 10 cm. Three centimetres more are counted, the cut mark stands at 13, and a finger taps Chomp. The piece fits and the hedgehogs walk across.',
  summaryFine:
    'A short film: a sign over the gap says 2 cm 4 mm, and the ruler under the log shows every millimetre. The cut mark goes to 2 whole centimetres and then four little marks further. A finger taps Chomp, the piece fits and the hedgehogs walk across.',
  summaryRest:
    'A short film: a sign says the whole gap is 12 cm, and a piece of 7 cm already lies in it. 12 take away 7 is what is missing. A finger slides the cut mark there and taps Chomp. The piece fills the rest of the gap and the hedgehogs walk across.',
  summaryEye:
    'A short film: this gap has no ruler and no sign. A picture of the gap slides down onto the log to see how long it is. A finger slides the cut mark to its end and taps Chomp. The piece is close enough, it fits, and the hedgehogs walk across.',
};

export type BridgeDemoKey = keyof typeof en;
type Text = Record<BridgeDemoKey, string>;

const de: Text = {
  demoReplay: 'Film noch einmal ansehen',
  demoPause: 'Film anhalten',
  demoNext: 'Nächstes Bild zeigen',
  demoChomp: 'Nagen!',
  capLook: 'Wie breit ist die Lücke?',
  capReadEnd: 'Die Lücke endet bei 6.',
  capSlide: 'Schiebe die Schnittmarke.',
  capChomp: 'Tippe auf Nagen!',
  capFits: 'Passt genau!',
  capFew: 'Nur manche Zahlen stehen da.',
  capCountOn: 'Zähle von 5 weiter.',
  capStartsAt: 'Die Lücke beginnt bei 2.',
  capNotEnd: 'Bei 7 schneiden? Probier es.',
  capTooLong: 'Zu lang! Es rollt weg.',
  capCountSteps: 'Zähle lieber die Schritte.',
  capFiveSteps: 'Fünf Schritte: Schnitt bei 5.',
  capSign: 'Das Schild nennt die Breite.',
  capDm: '1 dm = 10 cm',
  capMore: 'Dann noch 3 cm.',
  capTiny: 'Kleine Striche sind Millimeter.',
  capWholeCm: 'Erst 2 ganze Zentimeter.',
  capLittle: 'Dann 4 kleine Striche.',
  capPieceThere: 'Ein Stück liegt schon da.',
  capMissing: 'Wie viel fehlt noch?',
  capTakeAway: '12 minus 7.',
  capNoRuler: 'Kein Lineal an der Lücke.',
  capPicture: 'Leg sie an den Stamm.',
  capClose: 'Fast genau passt auch!',
  capHands: 'Wie viele Hände breit?',
  capHand: 'Eine Hand: etwa 10 cm.',
  capFingers: 'Dann noch drei Finger.',
  capPick: 'Tippe den passenden Stamm an.',
  summaryBody:
    'Ein kurzer Film: Eine Hand und drei Finger liegen über einer Lücke in der Brücke. Eine Hand ist etwa 10 cm breit, ein Finger etwa 1 cm. Die Schnittmarke am Stamm gleitet für die Hand auf 10 und für die Finger drei Zentimeter weiter, und ein Finger tippt auf Nagen. Das Stück passt und die Igel laufen hinüber.',
  summaryPick:
    'Ein kurzer Film: Auf einem Schild über der Lücke steht 1 dm 3 cm, und drei Stämme liegen mit ihrer Länge bereit: 4 cm, 103 mm und 130 mm. Am Lineal leuchtet der erste Dezimeter, dann noch drei Zentimeter. Ein Finger tippt auf den Stamm mit 130 mm. Er passt und die Igel laufen hinüber.',
  summaryRead:
    'Ein kurzer Film: Ein Lineal liegt ab 0 über einer Lücke in der Brücke, die Lücke endet bei 6. Ein Finger schiebt die Schnittmarke am Stamm auf 6 und tippt auf Nagen. Biber Benno nagt den Stamm durch, das Stück fliegt in die Lücke und passt, und die Igel laufen hinüber.',
  summaryMarks:
    'Ein kurzer Film: Am Lineal über der Lücke stehen nur die Zahlen 0, 5 und 10. Die Lücke endet zwei Striche nach der 5, also wird von 5 zwei Hüpfer weitergezählt. Ein Finger schiebt die Schnittmarke am Stamm an dieselbe Stelle und tippt auf Nagen. Das Stück passt und die Igel laufen hinüber.',
  summaryZero:
    'Ein kurzer Film: Das Lineal über der Lücke beginnt dort nicht bei 0: Die Lücke beginnt bei 2 und endet bei 7. Zuerst wird der Stamm bei 7 geschnitten: Das Stück ist zu lang, steht über und rollt weg. Dann werden die Schritte von 2 bis 7 gezählt: fünf. Der Stamm wird bei 5 geschnitten, das Stück passt und die Igel laufen hinüber.',
  summarySign:
    'Ein kurzer Film: Auf einem Schild über der Lücke steht 1 dm 3 cm. Am Lineal unter dem Stamm leuchtet der erste Dezimeter: 1 dm sind 10 cm. Drei Zentimeter werden weitergezählt, die Schnittmarke steht bei 13, und ein Finger tippt auf Nagen. Das Stück passt und die Igel laufen hinüber.',
  summaryFine:
    'Ein kurzer Film: Auf einem Schild über der Lücke steht 2 cm 4 mm, und das Lineal unter dem Stamm zeigt jeden Millimeter. Die Schnittmarke geht auf 2 ganze Zentimeter und dann vier kleine Striche weiter. Ein Finger tippt auf Nagen, das Stück passt und die Igel laufen hinüber.',
  summaryRest:
    'Ein kurzer Film: Auf einem Schild steht, dass die ganze Lücke 12 cm breit ist, und ein Stück von 7 cm liegt schon darin. 12 minus 7 fehlt noch. Ein Finger schiebt die Schnittmarke dorthin und tippt auf Nagen. Das Stück füllt den Rest der Lücke und die Igel laufen hinüber.',
  summaryEye:
    'Ein kurzer Film: Diese Lücke hat kein Lineal und kein Schild. Ein Bild der Lücke gleitet hinunter auf den Stamm und zeigt, wie lang sie ist. Ein Finger schiebt die Schnittmarke an ihr Ende und tippt auf Nagen. Das Stück ist fast genau, es passt, und die Igel laufen hinüber.',
};

const es: Text = {
  demoReplay: 'Ver la película otra vez',
  demoPause: 'Pausar la película',
  demoNext: 'Mostrar la imagen siguiente',
  demoChomp: '¡A roer!',
  capLook: '¿Cuánto mide el hueco?',
  capReadEnd: 'El hueco acaba en 6.',
  capSlide: 'Desliza la marca de corte.',
  capChomp: '¡Toca «A roer»!',
  capFits: '¡Encaja!',
  capFew: 'Solo hay algunos números.',
  capCountOn: 'Sigue contando desde 5.',
  capStartsAt: 'El hueco empieza en 2.',
  capNotEnd: '¿Cortar en 7? Pruébalo.',
  capTooLong: '¡Muy largo! Se cae rodando.',
  capCountSteps: 'Mejor cuenta los pasos.',
  capFiveSteps: 'Cinco pasos: corta en 5.',
  capSign: 'El cartel dice la medida.',
  capDm: '1 dm = 10 cm',
  capMore: 'Y 3 cm más.',
  capTiny: 'Las rayitas son milímetros.',
  capWholeCm: 'Primero 2 centímetros enteros.',
  capLittle: 'Luego 4 rayitas.',
  capPieceThere: 'Ya hay un trozo.',
  capMissing: '¿Cuánto falta?',
  capTakeAway: '12 menos 7.',
  capNoRuler: 'Este hueco no tiene regla.',
  capPicture: 'Imagínalo sobre el tronco.',
  capClose: '¡Casi justo también encaja!',
  capHands: '¿Cuántas manos de ancho?',
  capHand: 'Una mano: unos 10 cm.',
  capFingers: 'Y tres dedos más.',
  capPick: 'Toca el tronco que encaja.',
  summaryBody:
    'Una película corta: una mano y tres dedos cubren un hueco del puente. Una mano mide unos 10 cm de ancho y un dedo, más o menos 1 cm. La marca de corte del tronco se desliza hasta 10 por la mano y tres centímetros más por los dedos, y un dedo toca «A roer». El trozo encaja y los erizos cruzan.',
  summaryPick:
    'Una película corta: un cartel sobre el hueco dice 1 dm 3 cm, y hay tres troncos listos con su medida: 4 cm, 103 mm y 130 mm. En la regla se ilumina el primer decímetro y luego tres centímetros más. Un dedo toca el tronco de 130 mm. Encaja y los erizos cruzan.',
  summaryRead:
    'Una película corta: una regla cruza un hueco del puente desde el 0 y el hueco acaba en 6. Un dedo desliza la marca de corte del tronco hasta 6 y toca «A roer». El castor Benno roe el tronco, el trozo vuela al hueco y encaja, y los erizos cruzan.',
  summaryMarks:
    'Una película corta: la regla sobre el hueco solo muestra los números 0, 5 y 10. El hueco acaba dos rayas después del 5, así que se cuentan dos saltos desde 5. Un dedo desliza la marca de corte del tronco al mismo sitio y toca «A roer». El trozo encaja y los erizos cruzan.',
  summaryZero:
    'Una película corta: la regla sobre el hueco no empieza allí en 0: el hueco empieza en 2 y acaba en 7. Primero se corta el tronco en 7: el trozo es demasiado largo, sobresale y se cae rodando. Luego se cuentan los pasos de 2 a 7: cinco. Se corta el tronco en 5, el trozo encaja y los erizos cruzan.',
  summarySign:
    'Una película corta: un cartel sobre el hueco dice 1 dm 3 cm. En la regla bajo el tronco se ilumina el primer decímetro: 1 dm son 10 cm. Se cuentan tres centímetros más, la marca de corte queda en 13 y un dedo toca «A roer». El trozo encaja y los erizos cruzan.',
  summaryFine:
    'Una película corta: un cartel sobre el hueco dice 2 cm 4 mm, y la regla bajo el tronco muestra cada milímetro. La marca de corte va a 2 centímetros enteros y luego cuatro rayitas más. Un dedo toca «A roer», el trozo encaja y los erizos cruzan.',
  summaryRest:
    'Una película corta: un cartel dice que todo el hueco mide 12 cm, y ya hay dentro un trozo de 7 cm. 12 menos 7 es lo que falta. Un dedo desliza la marca de corte hasta allí y toca «A roer». El trozo llena el resto del hueco y los erizos cruzan.',
  summaryEye:
    'Una película corta: este hueco no tiene regla ni cartel. Una imagen del hueco baja hasta el tronco para ver cuánto mide. Un dedo desliza la marca de corte hasta su final y toca «A roer». El trozo es casi justo, encaja, y los erizos cruzan.',
};

const fr: Text = {
  demoReplay: 'Revoir le film',
  demoPause: 'Mettre le film en pause',
  demoNext: 'Montrer l’image suivante',
  demoChomp: 'Ronge !',
  capLook: 'Quelle largeur, ce trou ?',
  capReadEnd: 'Le trou finit à 6.',
  capSlide: 'Glisse la marque de coupe.',
  capChomp: 'Touche « Ronge ! »',
  capFits: 'Ça rentre !',
  capFew: 'Seuls quelques nombres sont là.',
  capCountOn: 'Compte à partir de 5.',
  capStartsAt: 'Le trou commence à 2.',
  capNotEnd: 'Couper à 7 ? Essaie.',
  capTooLong: 'Trop long ! Il roule.',
  capCountSteps: 'Compte plutôt les pas.',
  capFiveSteps: 'Cinq pas : coupe à 5.',
  capSign: 'Le panneau donne la largeur.',
  capDm: '1 dm = 10 cm',
  capMore: 'Puis 3 cm de plus.',
  capTiny: 'Les petits traits : des millimètres.',
  capWholeCm: 'D’abord 2 centimètres entiers.',
  capLittle: 'Puis 4 petits traits.',
  capPieceThere: 'Un morceau est déjà là.',
  capMissing: 'Combien manque-t-il ?',
  capTakeAway: '12 moins 7.',
  capNoRuler: 'Pas de règle ici.',
  capPicture: 'Imagine-le sur le tronc.',
  capClose: 'Presque juste, ça rentre !',
  capHands: 'Combien de mains de large ?',
  capHand: 'Une main : environ 10 cm.',
  capFingers: 'Puis trois doigts de plus.',
  capPick: 'Touche le bon tronc.',
  summaryBody:
    'Un petit film : une main et trois doigts couvrent un trou du pont. Une main mesure environ 10 cm de large et un doigt environ 1 cm. La marque de coupe du tronc glisse jusqu’à 10 pour la main, puis trois centimètres plus loin pour les doigts, et un doigt touche « Ronge ! ». Le morceau rentre et les hérissons traversent.',
  summaryPick:
    'Un petit film : un panneau au-dessus du trou dit 1 dm 3 cm, et trois troncs sont prêts avec leur longueur : 4 cm, 103 mm et 130 mm. Sur la règle, le premier décimètre s’allume, puis trois centimètres de plus. Un doigt touche le tronc de 130 mm. Il rentre et les hérissons traversent.',
  summaryRead:
    'Un petit film : une règle est posée sur un trou du pont à partir de 0 et le trou finit à 6. Un doigt glisse la marque de coupe du tronc jusqu’à 6 et touche « Ronge ! ». Benno le castor ronge le tronc, le morceau vole dans le trou et rentre, et les hérissons traversent.',
  summaryMarks:
    'Un petit film : la règle sur le trou ne montre que les nombres 0, 5 et 10. Le trou finit deux traits après le 5, alors on compte deux sauts à partir de 5. Un doigt glisse la marque de coupe du tronc au même endroit et touche « Ronge ! ». Le morceau rentre et les hérissons traversent.',
  summaryZero:
    'Un petit film : la règle sur le trou n’y commence pas à 0 : le trou commence à 2 et finit à 7. D’abord le tronc est coupé à 7 : le morceau est trop long, il dépasse et roule. Puis on compte les pas de 2 à 7 : cinq. Le tronc est coupé à 5, le morceau rentre et les hérissons traversent.',
  summarySign:
    'Un petit film : un panneau au-dessus du trou dit 1 dm 3 cm. Sur la règle sous le tronc, le premier décimètre s’allume : 1 dm, c’est 10 cm. On compte trois centimètres de plus, la marque de coupe est à 13 et un doigt touche « Ronge ! ». Le morceau rentre et les hérissons traversent.',
  summaryFine:
    'Un petit film : un panneau au-dessus du trou dit 2 cm 4 mm, et la règle sous le tronc montre chaque millimètre. La marque de coupe va à 2 centimètres entiers, puis quatre petits traits plus loin. Un doigt touche « Ronge ! », le morceau rentre et les hérissons traversent.',
  summaryRest:
    'Un petit film : un panneau dit que tout le trou mesure 12 cm, et un morceau de 7 cm s’y trouve déjà. 12 moins 7, c’est ce qui manque. Un doigt glisse la marque de coupe jusque-là et touche « Ronge ! ». Le morceau remplit le reste du trou et les hérissons traversent.',
  summaryEye:
    'Un petit film : ce trou n’a ni règle ni panneau. Une image du trou descend sur le tronc pour voir sa longueur. Un doigt glisse la marque de coupe jusqu’à son bout et touche « Ronge ! ». Le morceau est presque juste, il rentre, et les hérissons traversent.',
};

export const bridgeDemoTranslations: Record<Locale, Text> = { en, de, es, fr: french(fr) };

export function bridgeDemoText(locale: Locale, key: BridgeDemoKey): string {
  return bridgeDemoTranslations[locale][key];
}
