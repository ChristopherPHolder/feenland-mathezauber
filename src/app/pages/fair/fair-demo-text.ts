import { french } from '../../core/french';
import type { Locale } from '../../core/messages';

/**
 * The captions and summaries of the "how to play" films. A caption is five words at most: the
 * film shows the move. Every bag, wheel and shelf in them is made up.
 */
const en = {
  demoReplay: 'Play the film again',
  demoPause: 'Pause the film',
  demoNext: 'Show the next picture',
  capLook: 'Look at every ball.',
  capOther: 'Yellow can come out too.',
  capPossible: 'So: possible, not certain.',
  capDraw: 'Every ball goes back in.',
  capCount: 'Count both colours.',
  capMore: 'More blue: more likely.',
  capOthers: 'Look at the others too.',
  capMost: 'Here most are yellow.',
  capOrder: 'Yellow more likely than blue!',
  capPut: 'Put yellow balls in.',
  capReady: 'Done? Tap Ready!',
  capFields: 'Count the fields.',
  capPaint: 'Tap to paint a field.',
  capPairs: 'Which pairs make 7?',
  capSix: 'Six ways for 7!',
  capTwo: 'For 2 only one way.',
  capKeep: 'Keep the flavour.',
  capSwap: 'Change the topping.',
  capShelf: 'And onto the shelf!',
  capHang: 'Tap one lantern after another.',
  capRow: 'A new row!',
  capOne: 'One flavour: 2 ice creams.',
  capAll: '2 flavours: 2 and 2.',
  capProof: 'See? 4 ice creams.',
  capCame: 'These came out.',
  capWhere: 'Where is a green one?',
  capOnly: 'Only in the left bag!',
  capTwice: 'Both red: two at once?',
  capAlone: 'Only one red is there.',
  capNever: 'So it is impossible.',
  capOutside: 'What comes out stays out.',
  capWorst: 'Bad luck: blue, blue first!',
  capThen: 'Then yellow must come.',
  capModel: 'One red, two blue.',
  capDouble: 'Now twice as many.',
  capMany: 'Blue has more fields.',
  capRoom: 'But red has more room!',
  capEven: 'Even: 2, 4 and 6.',
  capSingle: 'Six: only one side.',
  capThree: 'Three sides beat one.',
  capBan: 'Never mint with cherry!',
  capSeat: 'Tap two guests.',
  capRound: 'Swapped seats: the same pair.',
  summaryWord:
    'A short film: a glass bag holds four green balls and one yellow ball. The guest wishes for a green one. A yellow one could come out too, so a finger taps “possible, but not certain”. Then balls are drawn, and each goes back in.',
  summaryMore:
    'A short film: a bag holds two red and four blue balls. Both colours are counted. There are more blue ones, so a finger taps blue: it is more likely.',
  summaryBags:
    'A short film: the guest wishes for a yellow ball. One bag has two yellow balls and one green, the other has three yellow balls and six green. In the first bag most balls are yellow, so a finger taps that one.',
  summaryFill:
    'A short film: a yellow ball is to be more likely than a blue one. The bag holds one yellow and two blue balls. A finger puts yellow balls in until there are more of them, and taps Ready.',
  summaryWheel:
    'A short film: a wheel has four red fields and two blue ones. A finger taps a red field and it turns blue. Now there are three of each: the wheel is fair.',
  summaryDice:
    'A short film: which sum comes more often with two dice, 7 or 2? There are six ways to roll 7 and only one way to roll 2. A finger taps 7.',
  summaryWays:
    'A short film: two flavours and two toppings. Two ice creams with mint stand on the shelf. A finger takes chocolate with a cherry, then keeps the chocolate and changes the topping. All four stand on the shelf.',
  summaryRow:
    'A short film: three lanterns and a rail with three hooks. A finger taps one lantern after another, they hang in a new row, and the row goes onto the shelf.',
  summaryCount:
    'A short film: two flavours and two toppings. One flavour gives 2 ice creams, the other flavour 2 more. A finger taps 4, and all four appear.',
  summaryWhich:
    'A short film: a red and a green ball came out of one of two bags. Only the left bag holds a green ball, so a finger taps the left bag.',
  summaryPair:
    'A short film: two balls are drawn at once, and both are to be red. The bag holds only one red ball, so a finger taps “impossible”.',
  summarySure:
    'A short film: a bag holds two blue and two yellow balls. How many must come out to be certain of a yellow one? With the worst luck both blue ones come first, then a yellow one. A finger taps 3.',
  summaryTwin:
    'A short film: the left bag holds one red and two blue balls. The right one gets twice as many of each: two red and four blue. Then red is just as likely.',
  summarySpin:
    'A short film: on a wheel blue has three narrow fields and red one very wide field. Red has more room, so a finger taps red.',
  summaryFaces:
    'A short film: one die, and the question is whether an even number or a 6 comes more often. Three sides are even, only one is a 6. A finger taps the even number.',
  summaryBan:
    'A short film: two flavours and two toppings, but nobody may have mint with a cherry. Mint with a wafer stands on the shelf. A finger makes chocolate with a cherry and chocolate with a wafer. More there cannot be.',
  summaryBoats:
    'A short film: fox, bunny and bear want to ride in swan boats, two in each. Fox and bunny have a boat already. A finger taps bear and fox, and the new pair rides off. Who sits on the left does not matter.',
};

export type FairDemoKey = keyof typeof en;
type Text = Readonly<Record<FairDemoKey, string>>;

const de: Text = {
  demoReplay: 'Film noch einmal ansehen',
  demoPause: 'Film anhalten',
  demoNext: 'Nächstes Bild zeigen',
  capLook: 'Schau jede Kugel an.',
  capOther: 'Auch Gelb kann kommen.',
  capPossible: 'Also: möglich, nicht sicher.',
  capDraw: 'Jede Kugel kommt zurück.',
  capCount: 'Zähle beide Farben.',
  capMore: 'Mehr Blau: wahrscheinlicher.',
  capOthers: 'Schau auch die anderen an.',
  capMost: 'Hier ist das meiste gelb.',
  capOrder: 'Gelb wahrscheinlicher als Blau!',
  capPut: 'Leg gelbe Kugeln hinein.',
  capReady: 'Geschafft? Tippe auf Fertig!',
  capFields: 'Zähle die Felder.',
  capPaint: 'Tippen bemalt ein Feld.',
  capPairs: 'Welche Paare ergeben 7?',
  capSix: 'Sechs Würfe für die 7!',
  capTwo: 'Für 2 nur einen.',
  capKeep: 'Die Sorte bleibt.',
  capSwap: 'Tausche die Verzierung.',
  capShelf: 'Und ab ins Regal!',
  capHang: 'Tippe Laterne für Laterne an.',
  capRow: 'Eine neue Reihe!',
  capOne: 'Eine Sorte: 2 Eis.',
  capAll: '2 Sorten: 2 und 2.',
  capProof: 'Siehst du? 4 Eis.',
  capCame: 'Diese kamen heraus.',
  capWhere: 'Wo ist eine grüne?',
  capOnly: 'Nur im linken Beutel!',
  capTwice: 'Beide rot: zwei auf einmal?',
  capAlone: 'Es gibt nur eine rote.',
  capNever: 'Also ist es unmöglich.',
  capOutside: 'Was herauskommt, bleibt draußen.',
  capWorst: 'So ein Pech: zweimal Blau!',
  capThen: 'Dann muss Gelb kommen.',
  capModel: 'Eine rote, zwei blaue.',
  capDouble: 'Jetzt doppelt so viele.',
  capMany: 'Blau hat mehr Felder.',
  capRoom: 'Aber Rot hat mehr Platz!',
  capEven: 'Gerade: 2, 4 und 6.',
  capSingle: 'Sechs: nur eine Seite.',
  capThree: 'Drei Seiten sind mehr.',
  capBan: 'Nie Minze mit Kirsche!',
  capSeat: 'Tippe zwei Gäste an.',
  capRound: 'Plätze getauscht: dasselbe Paar.',
  summaryWord:
    'Ein kurzer Film: In einem gläsernen Beutel liegen vier grüne Kugeln und eine gelbe. Der Gast wünscht sich eine grüne. Es könnte auch die gelbe kommen, darum tippt ein Finger auf „möglich, aber nicht sicher“. Dann werden Kugeln gezogen, und jede kommt zurück.',
  summaryMore:
    'Ein kurzer Film: In einem Beutel liegen zwei rote und vier blaue Kugeln. Beide Farben werden gezählt. Es sind mehr blaue, darum tippt ein Finger auf Blau: Das ist wahrscheinlicher.',
  summaryBags:
    'Ein kurzer Film: Der Gast wünscht sich eine gelbe Kugel. In einem Beutel liegen zwei gelbe und eine grüne, im anderen drei gelbe und sechs grüne. Im ersten Beutel ist das meiste gelb, darum tippt ein Finger auf ihn.',
  summaryFill:
    'Ein kurzer Film: Eine gelbe Kugel soll wahrscheinlicher sein als eine blaue. Im Beutel liegen eine gelbe und zwei blaue. Ein Finger legt gelbe Kugeln dazu, bis es mehr gelbe sind, und tippt auf Fertig.',
  summaryWheel:
    'Ein kurzer Film: Ein Rad hat vier rote und zwei blaue Felder. Ein Finger tippt auf ein rotes Feld, und es wird blau. Jetzt sind es drei von jeder Farbe: Das Rad ist gerecht.',
  summaryDice:
    'Ein kurzer Film: Welche Summe kommt mit zwei Würfeln öfter, 7 oder 2? Für 7 gibt es sechs Würfe, für 2 nur einen. Ein Finger tippt auf 7.',
  summaryWays:
    'Ein kurzer Film: zwei Sorten und zwei Verzierungen. Zwei Eis mit Minze stehen im Regal. Ein Finger nimmt Schokolade mit Kirsche, dann bleibt die Schokolade und die Verzierung wird getauscht. Alle vier stehen im Regal.',
  summaryRow:
    'Ein kurzer Film: drei Laternen und eine Stange mit drei Haken. Ein Finger tippt eine Laterne nach der anderen an, sie hängen in einer neuen Reihe, und die Reihe kommt ins Regal.',
  summaryCount:
    'Ein kurzer Film: zwei Sorten und zwei Verzierungen. Eine Sorte ergibt 2 Eis, die andere noch einmal 2. Ein Finger tippt auf 4, und alle vier erscheinen.',
  summaryWhich:
    'Ein kurzer Film: Eine rote und eine grüne Kugel kamen aus einem von zwei Beuteln. Nur im linken liegt eine grüne, darum tippt ein Finger auf den linken Beutel.',
  summaryPair:
    'Ein kurzer Film: Zwei Kugeln werden auf einmal gezogen, und beide sollen rot sein. Im Beutel liegt nur eine rote, darum tippt ein Finger auf „unmöglich“.',
  summarySure:
    'Ein kurzer Film: In einem Beutel liegen zwei blaue und zwei gelbe Kugeln. Wie viele müssen heraus, damit sicher eine gelbe dabei ist? Beim größten Pech kommen erst beide blauen, dann eine gelbe. Ein Finger tippt auf 3.',
  summaryTwin:
    'Ein kurzer Film: Im linken Beutel liegen eine rote und zwei blaue Kugeln. In den rechten kommen von jeder doppelt so viele: zwei rote und vier blaue. Dann ist Rot genauso wahrscheinlich.',
  summarySpin:
    'Ein kurzer Film: Auf einem Rad hat Blau drei schmale Felder und Rot ein sehr breites. Rot hat mehr Platz, darum tippt ein Finger auf Rot.',
  summaryFaces:
    'Ein kurzer Film: ein Würfel und die Frage, ob eine gerade Zahl oder eine 6 öfter kommt. Drei Seiten sind gerade, nur eine ist die 6. Ein Finger tippt auf die gerade Zahl.',
  summaryBan:
    'Ein kurzer Film: zwei Sorten und zwei Verzierungen, aber Minze mit Kirsche darf niemand haben. Minze mit Waffel steht im Regal. Ein Finger macht Schokolade mit Kirsche und Schokolade mit Waffel. Mehr gibt es nicht.',
  summaryBoats:
    'Ein kurzer Film: Fuchs, Hase und Bär wollen Schwanenboot fahren, immer zu zweit. Fuchs und Hase haben schon ein Boot. Ein Finger tippt auf Bär und Fuchs, und das neue Paar fährt los. Wer links sitzt, ist egal.',
};
const es: Text = {
  demoReplay: 'Ver la película otra vez',
  demoPause: 'Parar la película',
  demoNext: 'Mostrar la imagen siguiente',
  capLook: 'Mira todas las bolas.',
  capOther: 'También puede salir amarillo.',
  capPossible: 'O sea: posible, no seguro.',
  capDraw: 'Cada bola vuelve dentro.',
  capCount: 'Cuenta los dos colores.',
  capMore: 'Más azul: más probable.',
  capOthers: 'Mira también las otras.',
  capMost: 'Aquí casi todas son amarillas.',
  capOrder: '¡Amarillo más probable que azul!',
  capPut: 'Pon bolas amarillas.',
  capReady: '¿Ya está? ¡Toca Listo!',
  capFields: 'Cuenta los campos.',
  capPaint: 'Toca para pintar un campo.',
  capPairs: '¿Qué parejas suman 7?',
  capSix: '¡Seis maneras para el 7!',
  capTwo: 'Para el 2, solo una.',
  capKeep: 'Deja el mismo sabor.',
  capSwap: 'Cambia el adorno.',
  capShelf: '¡Y al estante!',
  capHang: 'Toca un farolillo tras otro.',
  capRow: '¡Una fila nueva!',
  capOne: 'Un sabor: 2 helados.',
  capAll: '2 sabores: 2 y 2.',
  capProof: '¿Ves? 4 helados.',
  capCame: 'Estas salieron.',
  capWhere: '¿Dónde hay una verde?',
  capOnly: '¡Solo en la izquierda!',
  capTwice: '¿Las dos rojas a la vez?',
  capAlone: 'Solo hay una roja.',
  capNever: 'Entonces es imposible.',
  capOutside: 'Lo que sale queda fuera.',
  capWorst: 'Mala suerte: ¡azul, azul primero!',
  capThen: 'Luego sale amarillo seguro.',
  capModel: 'Una roja, dos azules.',
  capDouble: 'Ahora el doble.',
  capMany: 'El azul tiene más campos.',
  capRoom: '¡Pero el rojo ocupa más!',
  capEven: 'Pares: 2, 4 y 6.',
  capSingle: 'Seis: solo una cara.',
  capThree: 'Tres caras son más.',
  capBan: '¡Nunca menta con cereza!',
  capSeat: 'Toca dos invitados.',
  capRound: 'Al revés: la misma pareja.',
  summaryWord:
    'Una película corta: en una bolsa de cristal hay cuatro bolas verdes y una amarilla. El invitado desea una verde. También podría salir la amarilla, así que un dedo toca «posible, pero no seguro». Luego se sacan bolas y cada una vuelve a la bolsa.',
  summaryMore:
    'Una película corta: en una bolsa hay dos bolas rojas y cuatro azules. Se cuentan los dos colores. Hay más azules, así que un dedo toca el azul: es más probable.',
  summaryBags:
    'Una película corta: el invitado desea una bola amarilla. Una bolsa tiene dos amarillas y una verde; la otra, tres amarillas y seis verdes. En la primera casi todas son amarillas, así que un dedo la toca.',
  summaryFill:
    'Una película corta: una bola amarilla tiene que ser más probable que una azul. En la bolsa hay una amarilla y dos azules. Un dedo pone bolas amarillas hasta que hay más, y toca Listo.',
  summaryWheel:
    'Una película corta: una rueda tiene cuatro campos rojos y dos azules. Un dedo toca un campo rojo y se vuelve azul. Ahora hay tres de cada uno: la rueda es justa.',
  summaryDice:
    'Una película corta: ¿qué suma sale más veces con dos dados, 7 o 2? Hay seis maneras de sacar 7 y solo una de sacar 2. Un dedo toca el 7.',
  summaryWays:
    'Una película corta: dos sabores y dos adornos. En el estante hay dos helados de menta. Un dedo toma chocolate con cereza, luego deja el chocolate y cambia el adorno. Los cuatro están en el estante.',
  summaryRow:
    'Una película corta: tres farolillos y una barra con tres ganchos. Un dedo toca un farolillo tras otro, cuelgan en una fila nueva y la fila va al estante.',
  summaryCount:
    'Una película corta: dos sabores y dos adornos. Un sabor da 2 helados y el otro 2 más. Un dedo toca el 4 y aparecen los cuatro.',
  summaryWhich:
    'Una película corta: de una de las dos bolsas salieron una bola roja y una verde. Solo en la izquierda hay una verde, así que un dedo toca la bolsa izquierda.',
  summaryPair:
    'Una película corta: se sacan dos bolas a la vez y las dos tienen que ser rojas. En la bolsa solo hay una roja, así que un dedo toca «imposible».',
  summarySure:
    'Una película corta: en una bolsa hay dos bolas azules y dos amarillas. ¿Cuántas hay que sacar para tener seguro una amarilla? Con la peor suerte salen primero las dos azules y luego una amarilla. Un dedo toca el 3.',
  summaryTwin:
    'Una película corta: en la bolsa izquierda hay una bola roja y dos azules. En la derecha se pone el doble de cada una: dos rojas y cuatro azules. Así el rojo es igual de probable.',
  summarySpin:
    'Una película corta: en una rueda el azul tiene tres campos estrechos y el rojo uno muy ancho. El rojo ocupa más, así que un dedo toca el rojo.',
  summaryFaces:
    'Una película corta: un dado y la pregunta de si sale más veces un número par o un 6. Tres caras son pares y solo una es el 6. Un dedo toca el número par.',
  summaryBan:
    'Una película corta: dos sabores y dos adornos, pero nadie puede tener menta con cereza. La menta con barquillo está en el estante. Un dedo hace chocolate con cereza y chocolate con barquillo. No puede haber más.',
  summaryBoats:
    'Una película corta: el zorro, el conejo y el oso quieren ir en barca de cisne, siempre de dos en dos. El zorro y el conejo ya tienen barca. Un dedo toca al oso y al zorro, y la nueva pareja se va. No importa quién va a la izquierda.',
};
const fr: Text = {
  demoReplay: 'Revoir le film',
  demoPause: 'Mettre le film en pause',
  demoNext: 'Montrer l’image suivante',
  capLook: 'Regarde toutes les boules.',
  capOther: 'Le jaune peut sortir aussi.',
  capPossible: 'Donc : possible, pas certain.',
  capDraw: 'Chaque boule retourne dedans.',
  capCount: 'Compte les deux couleurs.',
  capMore: 'Plus de bleu : plus probable.',
  capOthers: 'Regarde aussi les autres.',
  capMost: 'Ici, presque tout est jaune.',
  capOrder: 'Jaune plus probable que bleu !',
  capPut: 'Mets des boules jaunes.',
  capReady: 'Fini ? Touche Prêt !',
  capFields: 'Compte les cases.',
  capPaint: 'Touche pour peindre.',
  capPairs: 'Quelles paires font 7 ?',
  capSix: 'Six façons de faire 7 !',
  capTwo: 'Une seule pour 2.',
  capKeep: 'Garde le parfum.',
  capSwap: 'Change la décoration.',
  capShelf: 'Et sur l’étagère !',
  capHang: 'Touche un lampion après l’autre.',
  capRow: 'Un nouveau rang !',
  capOne: 'Un parfum : 2 glaces.',
  capAll: '2 parfums : 2 et 2.',
  capProof: 'Tu vois ? 4 glaces.',
  capCame: 'Celles-ci sont sorties.',
  capWhere: 'Où y a-t-il du vert ?',
  capOnly: 'Seulement à gauche !',
  capTwice: 'Deux rouges à la fois ?',
  capAlone: 'Il n’y a qu’une rouge.',
  capNever: 'Alors c’est impossible.',
  capOutside: 'Ce qui sort reste dehors.',
  capWorst: 'Pas de chance : deux bleues !',
  capThen: 'Après, le jaune sort forcément.',
  capModel: 'Une rouge, deux bleues.',
  capDouble: 'Maintenant, le double.',
  capMany: 'Le bleu a plus de cases.',
  capRoom: 'Le rouge a plus de place !',
  capEven: 'Pairs : 2, 4 et 6.',
  capSingle: 'Six : une seule face.',
  capThree: 'Trois faces, c’est plus.',
  capBan: 'Jamais menthe avec cerise !',
  capSeat: 'Touche deux visiteurs.',
  capRound: 'À l’envers : la même paire.',
  summaryWord:
    'Un petit film : un sac en verre contient quatre boules vertes et une jaune. Le visiteur voudrait une verte. La jaune pourrait sortir aussi, alors un doigt touche « possible, mais pas certain ». Puis on tire des boules, et chacune retourne dans le sac.',
  summaryMore:
    'Un petit film : un sac contient deux boules rouges et quatre bleues. On compte les deux couleurs. Il y a plus de bleues, alors un doigt touche le bleu : il est plus probable.',
  summaryBags:
    'Un petit film : le visiteur voudrait une boule jaune. Un sac contient deux jaunes et une verte, l’autre trois jaunes et six vertes. Dans le premier, presque tout est jaune, alors un doigt le touche.',
  summaryFill:
    'Un petit film : une boule jaune doit être plus probable qu’une bleue. Le sac contient une jaune et deux bleues. Un doigt ajoute des boules jaunes jusqu’à ce qu’il y en ait plus, puis touche Prêt.',
  summaryWheel:
    'Un petit film : une roue a quatre cases rouges et deux bleues. Un doigt touche une case rouge et elle devient bleue. Il y en a maintenant trois de chaque : la roue est juste.',
  summaryDice:
    'Un petit film : quelle somme sort le plus souvent avec deux dés, 7 ou 2 ? Il y a six façons de faire 7 et une seule de faire 2. Un doigt touche 7.',
  summaryWays:
    'Un petit film : deux parfums et deux décorations. Deux glaces à la menthe sont sur l’étagère. Un doigt prend chocolat et cerise, puis garde le chocolat et change la décoration. Les quatre sont sur l’étagère.',
  summaryRow:
    'Un petit film : trois lampions et une barre avec trois crochets. Un doigt touche les lampions un par un, ils forment un nouveau rang, et le rang va sur l’étagère.',
  summaryCount:
    'Un petit film : deux parfums et deux décorations. Un parfum donne 2 glaces, l’autre 2 de plus. Un doigt touche 4, et les quatre apparaissent.',
  summaryWhich:
    'Un petit film : une boule rouge et une verte sont sorties d’un des deux sacs. Seul le sac de gauche contient une verte, alors un doigt touche le sac de gauche.',
  summaryPair:
    'Un petit film : on tire deux boules à la fois, et les deux doivent être rouges. Le sac n’a qu’une rouge, alors un doigt touche « impossible ».',
  summarySure:
    'Un petit film : un sac contient deux boules bleues et deux jaunes. Combien faut-il en sortir pour être certain d’avoir une jaune ? Avec la pire malchance, les deux bleues sortent d’abord, puis une jaune. Un doigt touche 3.',
  summaryTwin:
    'Un petit film : le sac de gauche contient une boule rouge et deux bleues. Celui de droite en reçoit deux fois plus : deux rouges et quatre bleues. Le rouge est alors aussi probable.',
  summarySpin:
    'Un petit film : sur une roue, le bleu a trois cases étroites et le rouge une case très large. Le rouge a plus de place, alors un doigt touche le rouge.',
  summaryFaces:
    'Un petit film : un dé, et la question est de savoir si un nombre pair ou un 6 sort le plus souvent. Trois faces sont paires, une seule est le 6. Un doigt touche le nombre pair.',
  summaryBan:
    'Un petit film : deux parfums et deux décorations, mais personne ne peut avoir menthe et cerise. Menthe et gaufrette est sur l’étagère. Un doigt fait chocolat et cerise, puis chocolat et gaufrette. Il ne peut pas y en avoir plus.',
  summaryBoats:
    'Un petit film : le renard, le lapin et l’ours veulent monter dans les barques-cygnes, deux par deux. Le renard et le lapin ont déjà une barque. Un doigt touche l’ours et le renard, et la nouvelle paire part. Peu importe qui est à gauche.',
};

export const fairDemoTranslations: Readonly<Record<Locale, Text>> = { en, de, es, fr: french(fr) };
export const fairDemoText = (locale: Locale, key: FairDemoKey): string =>
  fairDemoTranslations[locale][key];
