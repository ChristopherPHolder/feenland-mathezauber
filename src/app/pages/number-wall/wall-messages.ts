import { french } from '../../core/french';
import { Locale } from '../../core/messages';

/**
 * The words of the wall kinds that came with levels 12 to 20, which only the game needs, so
 * they stay out of the start download. `{x}` and `{d}` are the language's times and divide signs.
 */
const en = {
  wallRuleTimes:
    'Blue walls work with times: two bricks side by side, multiplied, make the one above.',
  wallRuleHundred: 'The brick with the crown is always 100. Work your way down from it.',
  wallTwinsAsk: 'These two are twins: the same number twice. Which number is it?',
  wallTimesAsk: 'Blue wall, so it is times! Which number is missing?',
  wallWrongFind: 'The troll has swapped one brick. Which one is wrong? Tap it!',
  wallWrongFound: 'Found it! Which number belongs there?',
  wallOrderFind: 'Swap the loose bricks until {t} is at the top. Tap the first one.',
  wallOrderSecond: 'And now the brick it should change places with.',
  wallOrderNow: 'Now {n} is at the top. You want {t}.',
  wallOrderDone: 'Yes! {n} is at the top.',
  wallOrderWish: 'Wanted',
  wallOrderTop: 'At the top now',
  wallBrickLoose: 'Loose brick with {n}, place {c} of {total}',
  wallBrickPlace: 'Brick with {n}, row {r}, brick {c}',
  wallHintTwins: 'Trick: ? + ? = {t}, and both are the same number.',
  wallHintBothTwins: '{t} is both twins together. How much does one of them have?',
  wallHintMultiply: 'Trick: {a} {x} {b} = ? Multiply the two bricks below.',
  wallHintShare: 'Trick: {a} {x} ? = {t}. Or share: {t} {d} {a}.',
  wallHintAddedFactors: 'That is {a} + {b}. On a blue wall you work out {a} {x} {b}.',
  wallHintTookFactor: 'Nothing is taken away here. How many times does {a} go into {t}?',
  wallHintFits: 'That brick is right. Look for two bricks that don’t make the one above.',
  wallHintBroken: 'Something is wrong here: {a} + {b} is not {t}. Check these three bricks.',
  wallHintMiddle3: 'Trick: the brick in the middle counts twice, because two bricks sit on it.',
  wallHintMiddle4: 'Trick: the two bricks in the middle count three times each.',
  wallDemoTwins: 'Two twins hold the same number',
  wallDemoTwinsShare: 'Which number twice makes 12?',
  wallDemoHundred: 'The crown brick is always 100',
  wallDemoDown: 'Take away, and go down a row',
  wallDemoWrong: 'The troll swapped one brick',
  wallDemoCheck: '3 + 2 is not 8. Tap the wrong one!',
  wallDemoRepair: 'Now put the right number in',
  wallDemoOrder: 'You want 13 at the top',
  wallDemoSwap: 'Tap two bricks: they change places',
  wallDemoSwapped: 'All the bricks above change too',
  wallDemoTimes: 'A blue wall works with times',
  wallDemoTimesDown: 'How many times does 4 go into 24?',
  wallDemoMaster: 'Every wall is a different kind',
  wallDemoSummaryTwins:
    'A short film: two empty bricks with a bow each lie under 12. A finger taps one, and both fill with the same number.',
  wallDemoSummaryHundred:
    'A short film: the top brick wears a crown and says 100. The empty bricks below it fill from the top down, by taking away.',
  wallDemoSummaryWrong:
    'A short film: 3 and 2 lie under a brick with 8. A finger taps the 8, it turns into an empty brick, and the right number goes in.',
  wallDemoSummaryOrder:
    'A short film: a sign over the wall wants 13. A finger taps two bottom bricks, they change places, the bricks above change, and 13 is at the top.',
  wallDemoSummaryTimes:
    'A short film: a blue wall with times signs between its bricks. The two bottom bricks light up and their product fills the empty brick above.',
  wallDemoSummaryTimesTall:
    'A short film: a blue wall with three rows. The top brick and its neighbour light up, sharing fills the first gap, and then the one below it.',
  wallDemoSummaryMaster:
    'A short film: twins, a wall with a wrong brick, loose bricks to swap and a blue times wall, one after the other.',
};

export type WallWord = keyof typeof en;
type Words = Record<WallWord, string>;

const de: Words = {
  wallRuleTimes:
    'Blaue Mauern rechnen mal: Zwei Steine nebeneinander, malgenommen, ergeben den Stein darüber.',
  wallRuleHundred: 'Der Stein mit der Krone ist immer 100. Rechne dich von ihm nach unten.',
  wallTwinsAsk: 'Diese zwei sind Zwillinge: zweimal dieselbe Zahl. Welche ist es?',
  wallTimesAsk: 'Blaue Mauer, also mal! Welche Zahl fehlt?',
  wallWrongFind: 'Der Troll hat einen Stein vertauscht. Welcher ist falsch? Tippe ihn an!',
  wallWrongFound: 'Erwischt! Welche Zahl gehört dorthin?',
  wallOrderFind: 'Vertausche die losen Steine, bis oben {t} steht. Tippe den ersten an.',
  wallOrderSecond: 'Und jetzt den Stein, mit dem er den Platz tauscht.',
  wallOrderNow: 'Jetzt steht oben {n}. Du willst {t}.',
  wallOrderDone: 'Ja! Oben steht {n}.',
  wallOrderWish: 'Gesucht',
  wallOrderTop: 'Jetzt oben',
  wallBrickLoose: 'Loser Stein mit {n}, Platz {c} von {total}',
  wallBrickPlace: 'Stein mit {n}, Reihe {r}, Stein {c}',
  wallHintTwins: 'Trick: ? + ? = {t}, und beide sind dieselbe Zahl.',
  wallHintBothTwins: '{t} haben beide Zwillinge zusammen. Wie viel hat einer allein?',
  wallHintMultiply: 'Trick: {a} {x} {b} = ? Nimm die zwei Steine darunter mal.',
  wallHintShare: 'Trick: {a} {x} ? = {t}. Oder teile: {t} {d} {a}.',
  wallHintAddedFactors: 'Das ist {a} + {b}. In einer blauen Mauer rechnest du {a} {x} {b}.',
  wallHintTookFactor: 'Hier wird nichts abgezogen. Wie oft passt {a} in {t}?',
  wallHintFits: 'Der Stein stimmt. Suche zwei Steine, die nicht den Stein darüber ergeben.',
  wallHintBroken: 'Hier stimmt etwas nicht: {a} + {b} ist nicht {t}. Prüfe diese drei Steine.',
  wallHintMiddle3: 'Trick: Der Stein in der Mitte zählt doppelt, denn auf ihm liegen zwei Steine.',
  wallHintMiddle4: 'Trick: Die zwei Steine in der Mitte zählen jeder dreimal.',
  wallDemoTwins: 'Zwei Zwillinge haben dieselbe Zahl',
  wallDemoTwinsShare: 'Zweimal welche Zahl ergibt 12?',
  wallDemoHundred: 'Der Stein mit der Krone ist immer 100',
  wallDemoDown: 'Zieh ab und geh eine Reihe tiefer',
  wallDemoWrong: 'Der Troll hat einen Stein vertauscht',
  wallDemoCheck: '3 + 2 ist nicht 8. Tippe den falschen an!',
  wallDemoRepair: 'Jetzt kommt die richtige Zahl hinein',
  wallDemoOrder: 'Oben soll 13 stehen',
  wallDemoSwap: 'Tippe zwei Steine an: Sie tauschen den Platz',
  wallDemoSwapped: 'Alle Steine darüber ändern sich mit',
  wallDemoTimes: 'Eine blaue Mauer rechnet mal',
  wallDemoTimesDown: 'Wie oft passt 4 in 24?',
  wallDemoMaster: 'Jede Mauer ist anders',
  wallDemoSummaryTwins:
    'Ein kurzer Film: Unter der 12 liegen zwei leere Steine mit Schleife. Ein Finger tippt einen an, und beide bekommen dieselbe Zahl.',
  wallDemoSummaryHundred:
    'Ein kurzer Film: Der oberste Stein trägt eine Krone und die Zahl 100. Die leeren Steine darunter füllen sich von oben nach unten durch Abziehen.',
  wallDemoSummaryWrong:
    'Ein kurzer Film: 3 und 2 liegen unter einem Stein mit 8. Ein Finger tippt die 8 an, der Stein wird leer, und die richtige Zahl kommt hinein.',
  wallDemoSummaryOrder:
    'Ein kurzer Film: Ein Schild über der Mauer wünscht sich 13. Ein Finger tippt zwei untere Steine an, sie tauschen den Platz, die Steine darüber ändern sich, und oben steht 13.',
  wallDemoSummaryTimes:
    'Ein kurzer Film: eine blaue Mauer mit Malzeichen zwischen den Steinen. Die zwei unteren Steine leuchten, und ihr Malergebnis füllt den leeren Stein darüber.',
  wallDemoSummaryTimesTall:
    'Ein kurzer Film: eine blaue Mauer mit drei Reihen. Der oberste Stein und sein Nachbar leuchten, Teilen füllt die erste Lücke und dann die darunter.',
  wallDemoSummaryMaster:
    'Ein kurzer Film: Zwillinge, eine Mauer mit einem falschen Stein, lose Steine zum Tauschen und eine blaue Malmauer, eine nach der anderen.',
};

const es: Words = {
  wallRuleTimes:
    'Los muros azules multiplican: dos ladrillos juntos, multiplicados, dan el de arriba.',
  wallRuleHundred: 'El ladrillo con corona siempre es 100. Ve bajando desde él.',
  wallTwinsAsk: 'Estos dos son gemelos: el mismo número dos veces. ¿Qué número es?',
  wallTimesAsk: '¡Muro azul: aquí se multiplica! ¿Qué número falta?',
  wallWrongFind: 'El trol ha cambiado un ladrillo. ¿Cuál está mal? ¡Tócalo!',
  wallWrongFound: '¡Lo encontraste! ¿Qué número va ahí?',
  wallOrderFind:
    'Cambia de sitio los ladrillos sueltos hasta que arriba ponga {t}. Toca el primero.',
  wallOrderSecond: 'Y ahora el ladrillo con el que cambia de sitio.',
  wallOrderNow: 'Ahora arriba hay {n}. Tú quieres {t}.',
  wallOrderDone: '¡Sí! Arriba hay {n}.',
  wallOrderWish: 'Se busca',
  wallOrderTop: 'Arriba ahora',
  wallBrickLoose: 'Ladrillo suelto con {n}, sitio {c} de {total}',
  wallBrickPlace: 'Ladrillo con {n}, fila {r}, ladrillo {c}',
  wallHintTwins: 'Truco: ? + ? = {t}, y los dos son el mismo número.',
  wallHintBothTwins: '{t} es lo que tienen los dos gemelos juntos. ¿Cuánto tiene uno solo?',
  wallHintMultiply: 'Truco: {a} {x} {b} = ? Multiplica los dos ladrillos de abajo.',
  wallHintShare: 'Truco: {a} {x} ? = {t}. O reparte: {t} {d} {a}.',
  wallHintAddedFactors: 'Eso es {a} + {b}. En un muro azul calculas {a} {x} {b}.',
  wallHintTookFactor: 'Aquí no se quita nada. ¿Cuántas veces cabe {a} en {t}?',
  wallHintFits: 'Ese ladrillo está bien. Busca dos ladrillos que no den el de arriba.',
  wallHintBroken: 'Aquí hay algo mal: {a} + {b} no es {t}. Mira bien estos tres ladrillos.',
  wallHintMiddle3: 'Truco: el ladrillo del centro cuenta dos veces, porque sostiene dos ladrillos.',
  wallHintMiddle4: 'Truco: los dos ladrillos del centro cuentan tres veces cada uno.',
  wallDemoTwins: 'Dos gemelos tienen el mismo número',
  wallDemoTwinsShare: '¿Qué número, dos veces, da 12?',
  wallDemoHundred: 'El ladrillo con corona siempre es 100',
  wallDemoDown: 'Resta y baja una fila',
  wallDemoWrong: 'El trol ha cambiado un ladrillo',
  wallDemoCheck: '3 + 2 no es 8. ¡Toca el que está mal!',
  wallDemoRepair: 'Ahora pon el número correcto',
  wallDemoOrder: 'Arriba tiene que poner 13',
  wallDemoSwap: 'Toca dos ladrillos: cambian de sitio',
  wallDemoSwapped: 'Los de arriba también cambian',
  wallDemoTimes: 'En un muro azul se multiplica',
  wallDemoTimesDown: '¿Cuántas veces cabe 4 en 24?',
  wallDemoMaster: 'Cada muro es distinto',
  wallDemoSummaryTwins:
    'Una película corta: bajo el 12 hay dos ladrillos vacíos con un lazo. Un dedo toca uno y los dos se llenan con el mismo número.',
  wallDemoSummaryHundred:
    'Una película corta: el ladrillo de arriba lleva una corona y el número 100. Los ladrillos vacíos se llenan de arriba abajo, restando.',
  wallDemoSummaryWrong:
    'Una película corta: el 3 y el 2 están debajo de un 8. Un dedo toca el 8, el ladrillo se queda vacío y entra el número correcto.',
  wallDemoSummaryOrder:
    'Una película corta: un cartel sobre el muro pide 13. Un dedo toca dos ladrillos de abajo, cambian de sitio, los de arriba cambian y arriba sale 13.',
  wallDemoSummaryTimes:
    'Una película corta: un muro azul con signos de multiplicar entre los ladrillos. Los dos de abajo se iluminan y su producto llena el ladrillo vacío de arriba.',
  wallDemoSummaryTimesTall:
    'Una película corta: un muro azul de tres filas. El ladrillo de arriba y su vecino se iluminan, al repartir se llena el primer hueco y luego el de más abajo.',
  wallDemoSummaryMaster:
    'Una película corta: gemelos, un muro con un ladrillo mal puesto, ladrillos sueltos para cambiar y un muro azul de multiplicar, uno tras otro.',
};

const fr: Words = {
  wallRuleTimes:
    'Les murs bleus multiplient : deux briques côte à côte, multipliées, font celle du dessus.',
  wallRuleHundred: 'La brique à la couronne vaut toujours 100. Descends à partir d’elle.',
  wallTwinsAsk: 'Ces deux-là sont jumelles : deux fois le même nombre. Lequel ?',
  wallTimesAsk: 'Mur bleu : on multiplie ! Quel nombre manque ?',
  wallWrongFind: 'Le troll a échangé une brique. Laquelle est fausse ? Touche-la !',
  wallWrongFound: 'Trouvée ! Quel nombre va ici ?',
  wallOrderFind: 'Échange les briques libres jusqu’à avoir {t} tout en haut. Touche la première.',
  wallOrderSecond: 'Et maintenant la brique avec qui elle change de place.',
  wallOrderNow: 'Maintenant il y a {n} en haut. Tu veux {t}.',
  wallOrderDone: 'Oui ! Il y a {n} en haut.',
  wallOrderWish: 'Recherché',
  wallOrderTop: 'En haut maintenant',
  wallBrickLoose: 'Brique libre avec {n}, place {c} sur {total}',
  wallBrickPlace: 'Brique avec {n}, rangée {r}, brique {c}',
  wallHintTwins: 'Astuce : ? + ? = {t}, et les deux sont le même nombre.',
  wallHintBothTwins: '{t}, c’est les deux jumelles ensemble. Combien pour une seule ?',
  wallHintMultiply: 'Astuce : {a} {x} {b} = ? Multiplie les deux briques en dessous.',
  wallHintShare: 'Astuce : {a} {x} ? = {t}. Ou partage : {t} {d} {a}.',
  wallHintAddedFactors: 'Ça, c’est {a} + {b}. Dans un mur bleu, tu calcules {a} {x} {b}.',
  wallHintTookFactor: 'Ici, on n’enlève rien. Combien de fois {a} va dans {t} ?',
  wallHintFits: 'Cette brique est juste. Cherche deux briques qui ne font pas celle du dessus.',
  wallHintBroken: 'Ici, ça ne va pas : {a} + {b} ne fait pas {t}. Vérifie ces trois briques.',
  wallHintMiddle3: 'Astuce : la brique du milieu compte deux fois, car elle porte deux briques.',
  wallHintMiddle4: 'Astuce : les deux briques du milieu comptent trois fois chacune.',
  wallDemoTwins: 'Deux jumelles ont le même nombre',
  wallDemoTwinsShare: 'Quel nombre, deux fois, fait 12 ?',
  wallDemoHundred: 'La brique à la couronne vaut toujours 100',
  wallDemoDown: 'Enlève, puis descends d’une rangée',
  wallDemoWrong: 'Le troll a échangé une brique',
  wallDemoCheck: '3 + 2 ne fait pas 8. Touche la fausse !',
  wallDemoRepair: 'Mets maintenant le bon nombre',
  wallDemoOrder: 'Il faut 13 tout en haut',
  wallDemoSwap: 'Touche deux briques : elles changent de place',
  wallDemoSwapped: 'Les briques du dessus changent aussi',
  wallDemoTimes: 'Un mur bleu multiplie',
  wallDemoTimesDown: 'Combien de fois 4 va dans 24 ?',
  wallDemoMaster: 'Chaque mur est différent',
  wallDemoSummaryTwins:
    'Un petit film : sous le 12, deux briques vides portent un nœud. Un doigt en touche une, et les deux reçoivent le même nombre.',
  wallDemoSummaryHundred:
    'Un petit film : la brique du haut porte une couronne et le nombre 100. Les briques vides se remplissent de haut en bas, en enlevant.',
  wallDemoSummaryWrong:
    'Un petit film : 3 et 2 sont sous une brique 8. Un doigt touche le 8, la brique se vide, et le bon nombre arrive.',
  wallDemoSummaryOrder:
    'Un petit film : un panneau au-dessus du mur demande 13. Un doigt touche deux briques du bas, elles changent de place, celles du dessus changent, et 13 apparaît en haut.',
  wallDemoSummaryTimes:
    'Un petit film : un mur bleu avec des signes fois entre ses briques. Les deux briques du bas s’allument, et leur produit remplit la brique vide au-dessus.',
  wallDemoSummaryTimesTall:
    'Un petit film : un mur bleu à trois rangées. La brique du haut et sa voisine s’allument, le partage remplit le premier trou, puis celui du dessous.',
  wallDemoSummaryMaster:
    'Un petit film : des jumelles, un mur avec une brique fausse, des briques libres à échanger et un mur bleu qui multiplie, l’un après l’autre.',
};

export const wallWords: Readonly<Record<Locale, Words>> = { en, de, es, fr: french(fr) };

export function isWallWord(key: string): key is WallWord {
  return key in en;
}
