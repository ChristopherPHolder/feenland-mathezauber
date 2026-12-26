import type { GuideLocale } from './pages';

/** One game as the guides list it: its name in the app and what a child practises in it. */
export interface GuideGame {
  readonly play: string;
  /** The message in the app that holds the game's name; `guides.spec.ts` keeps the two alike. */
  readonly message: string;
  readonly names: Readonly<Record<GuideLocale, string>>;
  readonly skills: Readonly<Record<GuideLocale, string>>;
  /** Its picture in `guides/images`, for the games a guide shows. */
  readonly picture?: string;
}

type Words = readonly [de: string, en: string, fr: string, es: string];
const each = ([de, en, fr, es]: Words) => ({ de, en, fr, es });
const game = (
  play: string,
  message: string,
  names: Words,
  skills: Words,
  picture?: string,
): GuideGame => ({
  play: `/adventure/${play}`,
  message,
  names: each(names),
  skills: each(skills),
  ...(picture && { picture }),
});

export const GAMES: readonly GuideGame[] = [
  game(
    'defend-fairy-castle',
    'fairyCastle',
    [
      'Beschütze das Feenschloss',
      'Defend the Fairy Castle',
      'Protège le château des fées',
      'Defiende el Castillo de las Hadas',
    ],
    [
      'Verliebte Zahlen, Plus und Minus, Einmaleins, Teilen',
      'number bonds, adding, taking away, times tables, sharing',
      'compléments à 10, additions, soustractions, tables, partages',
      'amigos del 10, sumas, restas, tablas y repartos',
    ],
    'castle',
  ),
  game(
    'crocodile-1',
    'crocodileChapter',
    [
      'Das hungrige Krokodil',
      'The Hungry Crocodile',
      'Le crocodile affamé',
      'El cocodrilo hambriento',
    ],
    [
      'größer, kleiner oder gleich',
      'greater than, less than or equal',
      'plus grand, plus petit ou égal',
      'mayor que, menor que o igual',
    ],
    'crocodile',
  ),
  game(
    'number-wall',
    'numberWalls',
    ['Zaubermauern', 'Magic Walls', 'Murs magiques', 'Muros mágicos'],
    [
      'Zahlenmauern mit zwei, drei und vier Reihen',
      'number walls with two, three and four rows',
      'pyramides additives à deux, trois et quatre étages',
      'pirámides numéricas de dos, tres y cuatro pisos',
    ],
    'walls',
  ),
  game(
    'unicorn-race-1',
    'raceChapter',
    [
      'Einhorn-Regenbogenrennen',
      'Unicorn Rainbow Race',
      'Course arc-en-ciel des licornes',
      'Carrera arcoíris de unicornios',
    ],
    [
      'flüssiges Kopfrechnen bis 100',
      'fluent mental maths to 100',
      'calcul mental fluide jusqu’à 100',
      'cálculo mental ágil hasta 100',
    ],
    'race',
  ),
  game(
    'gondola-1',
    'gondolaChapter',
    [
      'Die Bergbahn',
      'The Mountain Gondola',
      'Le téléphérique de la montagne',
      'El teleférico de la montaña',
    ],
    [
      'Rechnen über den Zehner',
      'bridging through ten',
      'passage de la dizaine',
      'sumas y restas pasando por el 10',
    ],
    'gondola',
  ),
  game(
    'bakery-1',
    'bakeryChapter',
    [
      'Die Feenbäckerei',
      'The Fairy Bakery',
      'La boulangerie des fées',
      'La pastelería de las hadas',
    ],
    [
      'Einmaleins verstehen und herleiten',
      'understanding and working out times tables',
      'comprendre et retrouver les tables',
      'entender y deducir las tablas',
    ],
    'bakery',
  ),
  game(
    'ferry-1',
    'ferryChapter',
    [
      'Die Pinguin-Fähre',
      'The Penguin Ferry',
      'Le ferry des manchots',
      'El ferri de los pingüinos',
    ],
    ['Teilen mit Rest', 'division with remainders', 'division avec reste', 'división con resto'],
    'ferry',
  ),
  game(
    'carpet-1',
    'carpetChapter',
    [
      'Die fliegenden Teppiche',
      'The Flying Carpets',
      'Les tapis volants',
      'Las alfombras voladoras',
    ],
    [
      'Malnehmen und Teilen über das kleine Einmaleins hinaus',
      'multiplying and dividing past the tables',
      'multiplier et diviser au-delà des tables',
      'multiplicar y dividir más allá de las tablas',
    ],
  ),
  game(
    'garden-1',
    'gardenChapter',
    ['Der Hundertergarten', 'The Hundred Garden', 'Le jardin des cent', 'El jardín del cien'],
    [
      'Hunderterfeld und seine Ausschnitte',
      'the hundred chart and pieces of it',
      'le tableau des nombres jusqu’à 100',
      'la tabla del 100',
    ],
    'garden',
  ),
  game(
    'mine-1',
    'mineChapter',
    ['Die Edelsteinmine', 'The Gem Mine', 'La mine de gemmes', 'La mina de gemas'],
    [
      'Stellenwert: Einer, Zehner, Hunderter',
      'place value: ones, tens, hundreds',
      'unités, dizaines, centaines',
      'unidades, decenas y centenas',
    ],
  ),
  game(
    'dive-1',
    'diveChapter',
    ['Die Tiefseetaucher', 'The Deep Dive', 'La grande plongée', 'La gran inmersión'],
    [
      'Zahlen bis 10000, Runden, Schätzen',
      'numbers to 10,000, rounding, estimating',
      'nombres jusqu’à 10 000, arrondis, estimation',
      'números hasta 10 000, redondeo y estimación',
    ],
    'dive',
  ),
  game(
    'star-catcher-1',
    'starCatcherChapter',
    ['Der Sternenfänger', 'The Star Catcher', 'L’attrapeuse d’étoiles', 'La cazadora de estrellas'],
    [
      'Zahlen auf dem Zahlenstrahl',
      'numbers on the number line',
      'placer des nombres sur la droite numérique',
      'números en la recta numérica',
    ],
  ),
  game(
    'fireworks-1',
    'fireworksChapter',
    ['Das Feuerwerk', 'The Firework Show', 'Le grand feu d’artifice', 'El espectáculo de fuegos'],
    [
      'Mengen auf einen Blick erkennen',
      'seeing how many without counting',
      'reconnaître une quantité d’un coup d’œil',
      'reconocer cantidades de un vistazo',
    ],
    'fireworks',
  ),
  game(
    'drums-1',
    'drumsChapter',
    ['Die Pilztrommeln', 'The Mushroom Drums', 'Les tambours-champignons', 'Los tambores de setas'],
    [
      'Zählen in Schritten im Takt',
      'skip counting to a beat',
      'compter de 2 en 2, 5 en 5, 10 en 10 en rythme',
      'contar a saltos con ritmo',
    ],
  ),
  game(
    'treasure-lock-1',
    'lockChapter',
    ['Das Schatzschloss', 'The Treasure Lock', 'La serrure au trésor', 'La cerradura del tesoro'],
    [
      'Rechentricks und Rechenwege',
      'mental maths tricks and strategies',
      'astuces et stratégies de calcul',
      'trucos y estrategias de cálculo',
    ],
  ),
  game(
    'potion-1',
    'potionChapter',
    ['Der Zauberkessel', 'The Potion Cauldron', 'Le chaudron magique', 'El caldero mágico'],
    [
      'mit gegebenen Zahlen eine Zielzahl bauen',
      'making a target from given numbers',
      'atteindre un nombre cible',
      'llegar a un número dado',
    ],
  ),
  game(
    'market-1',
    'marketChapter',
    ['Der Feenmarkt', 'The Fairy Market', 'Le marché des fées', 'El mercado de las hadas'],
    [
      'Rechnen mit Euro und Cent, Rückgeld',
      'paying and giving change in euros',
      'payer et rendre la monnaie',
      'pagar y dar el cambio en euros',
    ],
    'market',
  ),
  game(
    'clock-1',
    'clockChapter',
    ['Der Uhrenturm', 'The Clock Tower', 'La tour de l’horloge', 'La torre del reloj'],
    [
      'Uhrzeit lesen und stellen, Zeitspannen',
      'telling the time and how long things last',
      'lire l’heure et calculer des durées',
      'leer la hora y calcular duraciones',
    ],
    'clock',
  ),
  game(
    'calendar-1',
    'calChapter',
    ['Das Kalenderhaus', 'The Calendar House', 'La maison du calendrier', 'La Casa del Calendario'],
    [
      'Wochentage, Monate, Datum',
      'weekdays, months and dates',
      'jours, mois et dates',
      'días, meses y fechas',
    ],
  ),
  game(
    'bridge-1',
    'bridgeChapter',
    ['Die Biberbrücke', 'Beaver Bridge', 'Le pont du castor', 'El puente del castor'],
    [
      'Längen messen: mm, cm, dm, m',
      'measuring lengths: mm, cm, dm, m',
      'mesurer des longueurs : mm, cm, dm, m',
      'medir longitudes: mm, cm, dm, m',
    ],
  ),
  game(
    'scales-1',
    'scalesChapter',
    ['Die Riesenwaage', 'The Giant’s Scales', 'La balance du géant', 'La balanza del gigante'],
    [
      'Gewichte, Liter und das Gleichheitszeichen',
      'weight, capacity and the equals sign',
      'masses, contenances et le signe égal',
      'peso, capacidad y el signo igual',
    ],
  ),
  game(
    'picnic-1',
    'picnicChapter',
    ['Das Feenpicknick', 'The Fairy Picnic', 'Le pique-nique des fées', 'El picnic de las hadas'],
    [
      'Brüche als gleich große Teile',
      'fractions as equal parts',
      'les fractions comme parts égales',
      'fracciones como partes iguales',
    ],
  ),
  game(
    'pasture-1',
    'pastureChapter',
    ['Die Drachenweiden', 'Dragon Meadows', 'Les enclos des dragons', 'El valle de los dragones'],
    ['Umfang und Fläche', 'area and perimeter', 'aire et périmètre', 'área y perímetro'],
    'pasture',
  ),
  game(
    'glass-1',
    'glassChapter',
    ['Die Glaswerkstatt', 'The Glass Workshop', 'L’atelier de verre', 'El taller de cristal'],
    [
      'Spiegelbilder, Formen und Körper',
      'symmetry, shapes and solids',
      'symétrie, figures et solides',
      'simetría, figuras y cuerpos',
    ],
  ),
  game(
    'weaver-1',
    'weaverChapter',
    ['Die Musterweberin', 'The Pattern Weaver', 'La tisseuse de motifs', 'La tejedora de patrones'],
    [
      'Muster erkennen und fortsetzen',
      'finding and continuing patterns',
      'trouver et continuer un motif',
      'descubrir y continuar patrones',
    ],
  ),
  game(
    'theatre-1',
    'theatreChapter',
    [
      'Das Geschichtentheater',
      'The Story Theatre',
      'Le théâtre des histoires',
      'El teatro de los cuentos',
    ],
    [
      'Textaufgaben mit Handpuppen',
      'word problems with hand puppets',
      'problèmes joués par des marionnettes',
      'problemas contados con títeres',
    ],
  ),
  game(
    'meadow-1',
    'meadowChapter',
    ['Die Wiesenzählung', 'The Meadow Count', 'Le recensement de la prairie', 'El censo del prado'],
    [
      'Strichlisten und Diagramme',
      'tallies and bar charts',
      'tableaux et diagrammes',
      'tablas de conteo y gráficos',
    ],
  ),
  game(
    'fair-1',
    'fairChapter',
    ['Der Jahrmarkt der Wünsche', 'The Wishing Fair', 'La fête des vœux', 'La feria de los deseos'],
    [
      'sicher, möglich, unmöglich; Kombinationen',
      'chance and combinations',
      'probabilités et combinaisons',
      'probabilidad y combinaciones',
    ],
  ),
  game(
    'post-1',
    'postChapter',
    ['Die Drachenpost', 'The Dragon Post', 'La poste du dragon', 'El Correo del Dragón'],
    [
      'Wege, Pläne und Richtungen',
      'routes, plans and directions',
      'trajets, plans et directions',
      'recorridos, planos y direcciones',
    ],
  ),
  game(
    'express-1',
    'expressChapter',
    [
      'Der Rätsel-Express',
      'The Riddle Express',
      'L’Express des énigmes',
      'El Expreso de los Acertijos',
    ],
    [
      'logisches Denken mit Hinweisen',
      'logical thinking with clues',
      'logique avec des indices',
      'lógica con pistas',
    ],
  ),
  game(
    'lake-1',
    'lakeChapter',
    ['Der Laternensee', 'The Lantern Lake', 'Le lac aux lanternes', 'El Lago de los Farolillos'],
    [
      'Rechnen und vorausdenken: drei in einer Reihe',
      'sums and strategy: three in a row',
      'calcul et stratégie : trois à la suite',
      'cálculo y estrategia: tres en raya',
    ],
  ),
  game(
    'turtle-1',
    'turtleChapter',
    ['Schildkrötenland', 'Turtle Land', 'L’Île-Tortue', 'Tierra Tortuga'],
    [
      'Felder mal Häuser: Malnehmen und Vorausplanen',
      'spaces times houses: multiplying and planning ahead',
      'cases fois maisons : multiplier et prévoir',
      'casillas por casas: multiplicar y planear',
    ],
  ),
  game(
    'jam-1',
    'jamChapter',
    ['Raupenstau', 'Caterpillar Jam', 'Chenilles coincées', 'Atasco de orugas'],
    [
      'Schiebepuzzle: vorausdenken und Platz machen',
      'a sliding puzzle: thinking ahead and making room',
      'puzzle à glisser : prévoir et faire de la place',
      'rompecabezas deslizante: pensar antes y hacer sitio',
    ],
  ),
  game(
    'wash-1',
    'washChapter',
    ['Waschtag', 'Washing Day', 'Jour de lessive', 'Día de colada'],
    [
      'Zahlenfolgen und gleiche Zahlen ordnen und umordnen',
      'sorting and re-sorting number runs and matching numbers',
      'classer et reclasser des suites et des nombres égaux',
      'ordenar y reordenar series y números iguales',
    ],
  ),
  game(
    'awake-1',
    'awakeChapter',
    [
      'Wer ist noch wach?',
      'Who Is Still Awake?',
      'Qui ne dort pas\u00a0?',
      '¿Quién sigue despierto?',
    ],
    [
      'logisch schließen mit Ja-Nein-Fragen, Mengen halbieren',
      'logical deduction with yes-or-no questions, halving a set',
      'déduire par des questions oui ou non, partager en deux',
      'deducir con preguntas de sí o no, dividir por la mitad',
    ],
  ),
  game(
    'robots-1',
    'robotsChapter',
    [
      'Die schläfrigen Roboter',
      'The Sleepy Robots',
      'Les robots endormis',
      'Los robots dormilones',
    ],
    [
      'räumliches Denken: Formen drehen, umklappen und lückenlos einpassen',
      'spatial thinking: turning, flipping and fitting shapes without a gap',
      'la vision dans l’espace : tourner, retourner et emboîter des formes sans trou',
      'pensamiento espacial: girar, voltear y encajar formas sin huecos',
    ],
  ),
  game(
    'dig-1',
    'digChapter',
    [
      'Die Erdmännchen graben',
      'The Meerkat Dig',
      'Les suricates fouillent',
      'Las suricatas excavan',
    ],
    [
      'logisches Schließen: aus Zahlen herausfinden, wo etwas sein muss',
      'deduction: working out from numbers where something must be',
      'la déduction : trouver avec des nombres où il y a forcément quelque chose',
      'deducción: averiguar con números dónde tiene que haber algo',
    ],
  ),
  game(
    'globe-1',
    'globeChapter',
    ['Einmal um die Welt', 'Around the World', 'Le tour du monde', 'La vuelta al mundo'],
    [
      'Erdkunde: Kontinente, Ozeane, Himmelsrichtungen, Länder und Hauptstädte',
      'geography: continents, oceans, compass directions, countries and capitals',
      'géographie : continents, océans, points cardinaux, pays et capitales',
      'geografía: continentes, océanos, puntos cardinales, países y capitales',
    ],
  ),
  game(
    'snow-1',
    'snowChapter',
    ['Schneehunde', 'Snow Dogs', 'Les chiens des neiges', 'Perros de nieve'],
    [
      'Pläne lesen: Felder wie C4 benennen und finden, und Punkte im Koordinatensystem',
      'reading a map: naming and finding squares such as C4, and points with two coordinates',
      'lire un plan : nommer et trouver des cases comme C4, et des points avec deux coordonnées',
      'leer un plano: nombrar y encontrar casillas como C4, y puntos con dos coordenadas',
    ],
  ),
  game(
    'nuts-1',
    'nutsChapter',
    ['Die Nussmaschine', 'The Nut Machine', 'La machine à noix', 'La máquina de nueces'],
    [
      'Logisches Denken: einem Ablauf Schritt für Schritt folgen und eine Maschine mit Weichen selbst bauen',
      'logical thinking: following a process step by step and building a machine with switches',
      'le raisonnement logique : suivre un mécanisme pas à pas et construire une machine à bascules',
      'el pensamiento lógico: seguir un proceso paso a paso y construir una máquina con balancines',
    ],
  ),
  game(
    'ball-1',
    'ballChapter',
    [
      'Der Schmetterlingsball',
      'The Butterfly Ball',
      'Le bal des papillons',
      'El baile de las mariposas',
    ],
    [
      'genaues Hinschauen: mehrere Merkmale gleichzeitig vergleichen und Trios finden, die alle gleich oder alle verschieden sind',
      'looking closely: comparing several features at once and finding trios that are all the same or all different',
      'l’observation : comparer plusieurs caractéristiques à la fois et trouver des trios tous pareils ou tous différents',
      'la observación: comparar varias características a la vez y encontrar tríos todos iguales o todos distintos',
    ],
  ),
  game(
    'popup-1',
    'popupChapter',
    ['Das Pop-up-Buch', 'The Pop-up Book', 'Le livre pop-up', 'El libro pop-up'],
    [
      'das Lesen und Schreiben von Wörtern: Buchstaben zu Lauten finden, Fehler entdecken und kurze Sätze verstehen',
      'reading and spelling words: finding the letters for sounds, spotting mistakes and understanding short sentences',
      'la lecture et l’écriture de mots : trouver les lettres des sons, repérer des erreurs et comprendre de courtes phrases',
      'la lectura y la escritura de palabras: encontrar las letras de los sonidos, descubrir errores y entender frases cortas',
    ],
  ),
  game(
    'xray-1',
    'xrayChapter',
    ['Die Röntgenklinik', 'The X-ray Clinic', 'La clinique des rayons X', 'La clínica de rayos X'],
    [
      'das Wissen über den Körper: Knochen und Organe finden, benennen und verstehen, wozu sie da sind',
      'knowing the body: finding and naming bones and organs, and understanding what they are for',
      'la connaissance du corps : trouver et nommer les os et les organes, et comprendre à quoi ils servent',
      'el conocimiento del cuerpo: encontrar y nombrar huesos y órganos, y entender para qué sirven',
    ],
  ),
  game(
    'wild-1',
    'wildChapter',
    ['Die kleine Wildnis', 'The Little Wilderness', 'Le petit coin sauvage', 'El rincón salvaje'],
    [
      'das Wissen über die Natur: Nahrungsketten legen, vorausdenken und verstehen, was passiert, wenn eine Art fehlt',
      'knowing nature: putting food chains in order, thinking ahead and understanding what happens when one kind is missing',
      'la connaissance de la nature : reconstituer des chaînes alimentaires, prévoir et comprendre ce qui arrive quand une espèce disparaît',
      'el conocimiento de la naturaleza: ordenar cadenas alimentarias, pensar por adelantado y entender qué pasa cuando falta una especie',
    ],
  ),
  game(
    'volt-1',
    'voltChapter',
    [
      'Das dunkle Puppenhaus',
      'The Dark Doll’s House',
      'La maison de poupée dans le noir',
      'La casa de muñecas a oscuras',
    ],
    [
      'das Verständnis für Strom: Stromkreise schließen, Leiter und Nichtleiter erkennen und Fehler Schritt für Schritt eingrenzen',
      'understanding electricity: closing circuits, telling what conducts from what does not, and tracking down a fault step by step',
      'la compréhension de l’électricité : fermer un circuit, reconnaître ce qui conduit et chercher une panne pas à pas',
      'la comprensión de la electricidad: cerrar circuitos, distinguir lo que conduce de lo que no y buscar un fallo paso a paso',
    ],
  ),
  game(
    'cog-1',
    'cogChapter',
    ['Die große Spieldose', 'The Music Box', 'La grande boîte à musique', 'La gran caja de música'],
    [
      'wie Zahnräder einander drehen: Nachbarn verschieden herum, kleine schneller als große, und mit Riemen über einen Abstand hinweg',
      'how cogs turn each other: neighbours go opposite ways, small ones faster than big ones, and belts carry the turning across a gap',
      'comment les roues dentées s’entraînent : deux voisines tournent en sens contraire, les petites plus vite que les grandes, et une courroie relie celles qui ne se touchent pas',
      'cómo se mueven entre sí las ruedas dentadas: las vecinas giran al revés, las pequeñas más rápido que las grandes, y una correa une las que no se tocan',
    ],
  ),
  game(
    'tub-1',
    'tubChapter',
    [
      'Der Badewannenhafen',
      'The Bathtub Harbour',
      'Le port de la baignoire',
      'El puerto de la bañera',
    ],
    [
      'was schwimmt und was untergeht: Es kommt auf das Material an, nicht auf Größe oder Gewicht. Dazu, wie weit Wasser steigt und wie ein Floß im Gleichgewicht bleibt',
      'what floats and what sinks: the material decides, not size or weight; also how far water rises, and how a raft keeps its balance',
      'ce qui flotte et ce qui coule : c’est la matière qui décide, pas la taille ni le poids ; et aussi jusqu’où l’eau monte et comment un radeau reste en équilibre',
      'qué flota y qué se hunde: lo decide el material, no el tamaño ni el peso; y también cuánto sube el agua y cómo se mantiene en equilibrio una balsa',
    ],
  ),
  game(
    'ray-1',
    'rayChapter',
    [
      'Der Sonnenstrahl-Palast',
      'The Sunbeam Palace',
      'Le palais du rayon de soleil',
      'El palacio del rayo de sol',
    ],
    [
      'wie sich Licht ausbreitet: geradeaus, bis etwas im Weg ist, und am Spiegel um die Ecke. Erst vermuten, dann das Licht hereinlassen und nachsehen',
      'how light travels: straight on until something is in its way, and round the corner at a mirror. First guess, then let the light in and look',
      'comment la lumière se déplace : tout droit jusqu’à un obstacle, et en tournant sur un miroir. D’abord deviner, puis laisser entrer la lumière et regarder',
      'cómo viaja la luz: recta hasta que algo se interpone, y doblando en un espejo. Primero suponer, luego dejar entrar la luz y mirar',
    ],
  ),
  game(
    'maze-1',
    'mazeChapter',
    [
      'Die wandernde Bibliothek',
      'The Wandering Library',
      'La bibliothèque baladeuse',
      'La biblioteca andante',
    ],
    [
      'vorausdenken: sich vorstellen, wo nach einem Zug alles liegt, bevor man ihn macht, und einen ersten Zug finden, der den zweiten vorbereitet',
      'thinking ahead: picturing where everything will be after a move before making it, and finding a first move that gets the second one ready',
      'penser à l’avance : imaginer où tout se trouvera après un coup avant de le jouer, et trouver un premier coup qui prépare le deuxième',
      'pensar por adelantado: imaginar dónde estará todo después de una jugada antes de hacerla, y encontrar una primera jugada que prepare la segunda',
    ],
  ),
  game(
    'agent-1',
    'agentChapter',
    ['Agent Chamäleon', 'Agent Chameleon', 'Agent Caméléon', 'Agente Camaleón'],
    [
      'Geheimschriften lesen, schreiben und knacken: Zeichen den Buchstaben zuordnen, im Alphabet vor- und zurückgehen und aus bekannten Wörtern auf neue schließen',
      'reading, writing and cracking secret codes: matching signs to letters, going on and back in the alphabet, and using known words to work out new ones',
      'lire, écrire et déchiffrer des messages secrets : associer des signes aux lettres, avancer et reculer dans l’alphabet et déduire un mot à partir de mots connus',
      'leer, escribir y descifrar mensajes secretos: unir signos y letras, avanzar y retroceder en el abecedario y deducir palabras nuevas a partir de otras conocidas',
    ],
  ),
  game(
    'farm-1',
    'farmChapter',
    ['Der wachsende Bauernhof', 'The Growing Farm', 'La ferme qui grandit', 'La granja que crece'],
    [
      'vorausplanen mit dem, was man hat: jetzt etwas ausgeben, damit es später jeden Tag mehr gibt, und rechtzeitig wieder anfangen zu sparen',
      'planning with what you have: spending something now so that there is more every day later, and starting to save again in time',
      'planifier avec ce qu’on a : dépenser maintenant pour avoir plus chaque jour ensuite, et recommencer à économiser à temps',
      'planificar con lo que se tiene: gastar algo ahora para tener más cada día después, y volver a ahorrar a tiempo',
    ],
  ),
  game(
    'paint-1',
    'paintChapter',
    ['Frisch gestrichen!', 'Wet Paint!', 'Peinture fraîche !', '¡Recién pintado!'],
    [
      'das vorausschauende Planen: jede Straße genau einmal, wie beim Haus vom Nikolaus, und warum es von manchen Ecken klappt und von anderen nie',
      'planning ahead: every street exactly once, as in the envelope puzzle, and why it works from some corners and never from others',
      'anticiper et planifier : chaque rue une seule fois, comme l’enveloppe tracée d’un seul trait, et pourquoi cela marche depuis certains coins et jamais depuis d’autres',
      'planificar por adelantado: cada calle una sola vez, como el sobre dibujado de un trazo, y por qué desde unas esquinas sale y desde otras nunca',
    ],
  ),
  game(
    'hotel-1',
    'hotelChapter',
    ['Das Geisterhotel', 'The Ghost Hotel', 'L’hôtel des fantômes', 'El hotel de los fantasmas'],
    [
      'das sinnentnehmende Lesen: kleine Wörter wie „unter“, „zwischen“ und „nicht“, wen „er“ oder „sie“ meint und was zwischen den Zeilen steht',
      'reading for meaning: small words such as “under”, “between” and “not”, what “it” stands for, and what is only hinted at',
      'la compréhension de la lecture : les petits mots comme « sous », « entre » et « pas », ce que désigne « il » ou « elle », et ce qui est dit entre les lignes',
      'la comprensión lectora: palabras pequeñas como «debajo», «entre» y «no», a qué se refiere cada frase y lo que solo se insinúa',
    ],
  ),
  game(
    'museum-1',
    'museumChapter',
    ['Das Zeitmuseum', 'The Time Museum', 'Le musée du temps', 'El museo del tiempo'],
    [
      'das Verständnis für Zeit und Geschichte: was früher war und was später, was zu welcher Epoche gehört und wie man Jahreszahlen ordnet',
      'a sense of time and history: what came before what, which things belong to which age, and how to order years',
      'le sens du temps et de l’histoire : ce qui vient avant et après, ce qui appartient à quelle époque et comment ranger des années',
      'la noción del tiempo y de la historia: qué fue antes y qué después, qué pertenece a cada época y cómo ordenar los años',
    ],
  ),
  game(
    'picky-1',
    'pickyChapter',
    [
      'Die Mäkelmonster',
      'The Picky Monsters',
      'Les Monstres difficiles',
      'Los monstruos tiquismiquis',
    ],
    [
      'das Entdecken von Regeln: Beispiele vergleichen, eine Vermutung prüfen und sagen, was alle gemeinsam haben',
      'finding out rules: comparing examples, testing an idea and saying what they all have in common',
      'la découverte de règles : comparer des exemples, vérifier une idée et dire ce qu’ils ont en commun',
      'el descubrimiento de reglas: comparar ejemplos, comprobar una idea y decir qué tienen en común',
    ],
  ),
  game(
    'planets-1',
    'planetsChapter',
    ['Ausgebüxte Planeten', 'The Runaway Planets', 'Les planètes en fuite', 'Los planetas fugados'],
    [
      'Sonnensystem: Reihenfolge, Größe und Merkmale der Planeten',
      'the solar system: order, size and features of the planets',
      'le système solaire : ordre, taille et particularités des planètes',
      'el sistema solar: orden, tamaño y rasgos de los planetas',
    ],
  ),
  game(
    'dragon-duel-1',
    'duelChapter',
    ['Drachenduelle', 'Dragon Duels', 'Duels de dragons', 'Duelos de dragones'],
    [
      'Kopfrechnen Zug um Zug',
      'mental maths, turn by turn',
      'calcul mental au tour par tour',
      'cálculo mental por turnos',
    ],
  ),
  game(
    'suitcase-1',
    'suitcaseChapter',
    ['Ich packe meinen Koffer', 'Pack My Suitcase', 'Dans ma valise', 'Hago mi maleta'],
    ['Merken und Reihenfolge', 'memory and order', 'mémoire et ordre', 'memoria y orden'],
  ),
];
