import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import { THINGS, type ThingId } from './museum-things';

/**
 * What the things are called, something to go by, and what they have to tell once they are in their
 * place. The clue is about how a thing works or what it is made of; it never says when it was.
 */
export type Fact = readonly [name: string, clue: string, tells: string];
type Facts = Readonly<Record<ThingId, Fact>>;

const en: Facts = {
  dino: ['the dinosaur', 'Did any person ever see one alive?', 'The big dinosaurs had died out long before there were people.'], // prettier-ignore
  flute: ['the bone flute', 'It is made from the bone of a big bird.', 'Found in a cave in Germany: one of the oldest instruments in the world.'], // prettier-ignore
  cave: ['the cave painting', 'Painted on rock with coloured earth and charcoal.', 'People of the Ice Age painted bison, horses and their own hands.'], // prettier-ignore
  spear: ['the stone spear', 'Its tip is a stone, tied on with cord.', 'Hunters of the Ice Age made it from wood, stone and sinew.'], // prettier-ignore
  knife: ['the stone knife', 'There is no metal on it at all.', 'Flint breaks so sharply that you can cut meat and fur with it.'], // prettier-ignore
  cart: ['the cart', 'Its wheel is made of thick planks.', 'The first wheels had no spokes. Oxen pulled the heavy carts.'], // prettier-ignore
  clay: ['the clay tablet', 'The signs were pressed into wet clay.', 'One of the oldest kinds of writing. It is called cuneiform.'], // prettier-ignore
  pyramid: ['the pyramid', 'Millions of blocks of stone, and not one crane with an engine.', 'The Great Pyramid is the tomb of King Khufu of Egypt.'], // prettier-ignore
  sphinx: ['the Sphinx', 'A lion with a human head, cut out of the rock.', 'It lies beside the great pyramids and is 73 metres long.'], // prettier-ignore
  papyrus: ['the papyrus scroll', 'It is made of reeds from the Nile, not of paper.', 'The Egyptians wrote on it with picture signs: hieroglyphs.'], // prettier-ignore
  mummy: ['the mummy’s coffin', 'Somebody from the land of the Nile was laid to rest in it.', 'The Egyptians painted faces and magic signs on their coffins.'], // prettier-ignore
  coin: ['the owl coin', 'Somebody stamped the owl on it by hand.', 'Coins were still quite new then. Before, people mostly swapped things.'], // prettier-ignore
  arena: ['the Colosseum', 'Stone arches on top of each other, for 50,000 people.', 'It stands in Rome. The Romans watched fights and shows there.'], // prettier-ignore
  legion: ['the Roman helmet', 'It leaves the face free and has a red crest on top.', 'With helmets like this, Roman soldiers marched through half of Europe.'], // prettier-ignore
  amphora: ['the amphora', 'A clay jug with two handles, for oil and wine.', 'The Romans carried oil and wine across the sea in jugs like this.'], // prettier-ignore
  wax: ['the wax tablet', 'You scratch into the wax and then smooth it out again.', 'Roman children practised writing on it.'], // prettier-ignore
  lamp: ['the oil lamp', 'A clay pot with oil in it and a wick.', 'In Roman houses, little flames like this one were the light for the evening.'], // prettier-ignore
  codex: ['the painted book', 'Every letter in it was written by hand, with a feather.', 'Nobody in Europe printed books yet. Monks often needed years for one.'], // prettier-ignore
  viking: ['the Viking ship', 'It has one sail and many oars.', 'In ships like this the Vikings sailed as far as America.'], // prettier-ignore
  castle: ['the castle', 'Thick walls against bows and arrows.', 'Knights lived in castles. In winter it was bitterly cold there.'], // prettier-ignore
  shield: ['the knight’s shield', 'The lion tells you who is hiding inside the armour.', 'Every noble family had a picture of its own: a lion, an eagle, a rose.'], // prettier-ignore
  visor: ['the knight’s helmet', 'When you close it, you can only see through a slit.', 'In a helmet like this it was hot, dark and very loud.'], // prettier-ignore
  lance: ['the tournament lance', 'You hold it while you are riding a horse.', 'At tournaments knights tried to push each other off their horses.'], // prettier-ignore
  press: ['the printing press', 'It presses metal letters onto paper, again and again.', 'In Mainz, Johannes Gutenberg printed whole books with it.'], // prettier-ignore
  caravel: ['Columbus’ ship', 'A wooden ship with several sails, for the open sea.', 'Columbus set off from Spain and landed on islands off America.'], // prettier-ignore
  potato: ['the potatoes', 'This plant comes from the mountains of South America.', 'Ships brought them to Europe. Before that, nobody there knew chips!'], // prettier-ignore
  telescope: ['the telescope', 'Two glass lenses make far things look big.', 'Galileo turned one to the sky and saw mountains on the moon.'], // prettier-ignore
  balloon: ['the hot-air balloon', 'Hot air carries it up. It has no engine.', 'The first passengers were a sheep, a duck and a cockerel!'], // prettier-ignore
  train: ['the steam train', 'It needs coal, fire and water.', 'In England, steam trains began to carry people.'], // prettier-ignore
  camera: ['the old camera', 'A wooden box with a lens. Its pictures have no colours.', 'For the first photos people had to sit still for minutes.'], // prettier-ignore
  bigwheel: ['the penny-farthing', 'It has no chain: the pedals sit on the big wheel.', 'It was fast, but people often fell off, head first.'], // prettier-ignore
  phone: ['the wall telephone', 'It has a wire and a crank, and no numbers to tap.', 'In this year Alexander Graham Bell made the first telephone call.'], // prettier-ignore
  bulb: ['the light bulb', 'Electricity makes a thin thread glow in it.', 'Edison’s bulbs shone for many hours. Before, there were candles and gas lamps.'], // prettier-ignore
  car: ['the first car', 'It looks like a coach. But where are the horses?', 'Carl Benz built it. It went about as fast as a bicycle.'], // prettier-ignore
  gramophone: ['the gramophone', 'You wind it up by hand. It needs no electricity.', 'Emile Berliner invented it: music on a flat disc.'], // prettier-ignore
  teddy: ['the teddy bear', 'It is named after a president of the United States.', 'Many people called President Theodore Roosevelt “Teddy”.'], // prettier-ignore
  plane: ['the double-decker plane', 'Wood, cloth and a small engine.', 'The Wright brothers’ first flight took only 12 seconds.'], // prettier-ignore
  slate: ['the school slate', 'You wipe it clean with a sponge.', 'Children learned to write on slates, because paper was expensive.'], // prettier-ignore
  radio: ['the wooden radio', 'You can only hear something. There is nothing to see.', 'In the evening the whole family sat round it and listened.'], // prettier-ignore
  tv: ['the old television', 'Its picture is black and white.', 'Only a few families had one. The neighbours came to watch too.'], // prettier-ignore
  rocket: ['the moon rocket', 'It is as high as a building with 36 floors.', 'Neil Armstrong was the first person to walk on the moon.'], // prettier-ignore
  cassette: ['the cassette player', 'The music is on a tape, and you can take it for a walk.', 'Now you could listen to your own music in the street.'], // prettier-ignore
  computer: ['the home computer', 'It has a screen like a small television, and no internet.', 'Suddenly there were computers in children’s bedrooms.'], // prettier-ignore
  mobile: ['the brick phone', 'No wire! It is nearly as heavy as a bag of flour.', 'It charged for ten hours, and you could talk for half an hour.'], // prettier-ignore
  handheld: ['the pocket game', 'It runs on batteries, and its picture has no colours.', 'Millions of children took it along on long car journeys.'], // prettier-ignore
  robot: ['the robot vacuum cleaner', 'It finds its way through the rooms by itself.', 'Since then robots have been cleaning in many homes.'], // prettier-ignore
  smartphone: ['the smartphone', 'It has no keys: you tap on the glass.', 'Telephone, camera, map and music, all in one thing.'], // prettier-ignore
  scooter: ['the electric scooter', 'There is a big battery under your feet.', 'In many cities you can rent one with your phone.'], // prettier-ignore
  heli: ['the Mars helicopter', 'It flies where no person has ever been.', 'It was the first helicopter on another planet.'], // prettier-ignore
};

const de: Facts = {
  dino: ['der Dinosaurier', 'Hat je ein Mensch einen lebendigen gesehen?', 'Die großen Dinosaurier waren längst ausgestorben, als es Menschen gab.'], // prettier-ignore
  flute: ['die Knochenflöte', 'Sie ist aus dem Knochen eines großen Vogels.', 'Gefunden in einer Höhle in Deutschland: eines der ältesten Instrumente der Welt.'], // prettier-ignore
  cave: ['das Höhlenbild', 'Mit farbiger Erde und Kohle auf den Fels gemalt.', 'Menschen der Eiszeit malten Wisente, Pferde und ihre eigenen Hände.'], // prettier-ignore
  spear: ['der Steinspeer', 'Die Spitze ist ein Stein, mit Schnur festgebunden.', 'Jäger der Eiszeit bauten ihn aus Holz, Stein und Sehnen.'], // prettier-ignore
  knife: ['das Steinmesser', 'Daran ist überhaupt kein Metall.', 'Feuerstein bricht so scharf, dass man Fleisch und Fell damit schneiden kann.'], // prettier-ignore
  cart: ['der Karren', 'Sein Rad ist aus dicken Brettern.', 'Die ersten Räder hatten keine Speichen. Ochsen zogen die schweren Karren.'], // prettier-ignore
  clay: ['die Tontafel', 'Die Zeichen wurden in feuchten Ton gedrückt.', 'Eine der ältesten Schriften der Welt. Sie heißt Keilschrift.'], // prettier-ignore
  pyramid: ['die Pyramide', 'Millionen Steinblöcke, und kein einziger Kran mit Motor.', 'Die große Pyramide ist das Grab von König Cheops in Ägypten.'], // prettier-ignore
  sphinx: ['die Sphinx', 'Ein Löwe mit Menschenkopf, aus dem Fels gehauen.', 'Sie liegt neben den großen Pyramiden und ist 73 Meter lang.'], // prettier-ignore
  papyrus: ['die Papyrusrolle', 'Sie ist aus Schilf vom Nil, nicht aus Papier.', 'Die Ägypter schrieben darauf mit Bildzeichen: den Hieroglyphen.'], // prettier-ignore
  mummy: ['der Mumiensarg', 'Darin wurde jemand aus dem Land am Nil begraben.', 'Die Ägypter malten Gesichter und Zauberzeichen auf ihre Särge.'], // prettier-ignore
  coin: ['die Eulenmünze', 'Jemand hat die Eule von Hand hineingeschlagen.', 'Münzen waren noch ziemlich neu. Davor wurde meistens getauscht.'], // prettier-ignore
  arena: ['das Kolosseum', 'Steinbögen übereinander, für 50 000 Menschen.', 'Es steht in Rom. Dort schauten die Römer Kämpfe und Vorführungen an.'], // prettier-ignore
  legion: ['der Römerhelm', 'Er lässt das Gesicht frei und hat oben einen roten Kamm.', 'Mit solchen Helmen zogen römische Soldaten durch halb Europa.'], // prettier-ignore
  amphora: ['die Amphore', 'Ein Tonkrug mit zwei Henkeln, für Öl und Wein.', 'In solchen Krügen brachten die Römer Öl und Wein über das Meer.'], // prettier-ignore
  wax: ['die Wachstafel', 'Man ritzt ins Wachs und streicht es wieder glatt.', 'Römische Kinder übten darauf das Schreiben.'], // prettier-ignore
  lamp: ['das Öllämpchen', 'Ein Topf aus Ton mit Öl darin und einem Docht.', 'Im alten Rom machten solche kleinen Flammen abends das Haus hell.'], // prettier-ignore
  codex: ['das gemalte Buch', 'Jeder Buchstabe darin ist von Hand geschrieben, mit einer Feder.', 'In Europa druckte man noch nicht. Mönche brauchten oft Jahre für ein Buch.'], // prettier-ignore
  viking: ['das Wikingerschiff', 'Es hat ein Segel und viele Ruder.', 'Mit solchen Schiffen segelten die Wikinger bis nach Amerika.'], // prettier-ignore
  castle: ['die Burg', 'Dicke Mauern gegen Pfeil und Bogen.', 'Auf Burgen wohnten Ritter. Im Winter war es dort bitterkalt.'], // prettier-ignore
  shield: ['der Ritterschild', 'Der Löwe verrät, wer in der Rüstung steckt.', 'Jede Ritterfamilie hatte ihr eigenes Bild: Löwe, Adler oder Rose.'], // prettier-ignore
  visor: ['der Ritterhelm', 'Klappt man ihn zu, sieht man nur durch einen Schlitz.', 'In so einem Helm war es heiß, dunkel und sehr laut.'], // prettier-ignore
  lance: ['die Turnierlanze', 'Man hält sie, während man auf einem Pferd reitet.', 'Beim Turnier wollten sich die Ritter gegenseitig vom Pferd stoßen.'], // prettier-ignore
  press: ['die Druckerpresse', 'Sie drückt Buchstaben aus Metall auf Papier, immer wieder.', 'In Mainz druckte Johannes Gutenberg damit ganze Bücher.'], // prettier-ignore
  caravel: ['das Schiff von Kolumbus', 'Ein Holzschiff mit mehreren Segeln, für das offene Meer.', 'Kolumbus fuhr in Spanien los und landete auf Inseln vor Amerika.'], // prettier-ignore
  potato: ['die Kartoffeln', 'Diese Pflanze kommt aus den Bergen von Südamerika.', 'Schiffe brachten sie nach Europa. Davor kannte dort niemand Pommes!'], // prettier-ignore
  telescope: ['das Fernrohr', 'Zwei Linsen aus Glas machen Fernes groß.', 'Galileo schaute damit in den Himmel und sah Berge auf dem Mond.'], // prettier-ignore
  balloon: ['der Heißluftballon', 'Heiße Luft trägt ihn nach oben. Einen Motor hat er nicht.', 'Die ersten Fahrgäste waren ein Schaf, eine Ente und ein Hahn!'], // prettier-ignore
  train: ['die Dampflok', 'Sie braucht Kohle, Feuer und Wasser.', 'In England fingen Dampfloks an, Menschen zu befördern.'], // prettier-ignore
  camera: ['die alte Kamera', 'Ein Holzkasten mit Linse. Die Bilder haben keine Farben.', 'Für die ersten Fotos musste man minutenlang stillsitzen.'], // prettier-ignore
  bigwheel: ['das Hochrad', 'Es hat keine Kette: Die Pedale sitzen am großen Rad.', 'Es war schnell, aber man fiel oft herunter, mit dem Kopf voran.'], // prettier-ignore
  phone: ['das Wandtelefon', 'Es hat ein Kabel und eine Kurbel, aber keine Zahlen zum Tippen.', 'In diesem Jahr führte Alexander Graham Bell das erste Telefongespräch.'], // prettier-ignore
  bulb: ['die Glühbirne', 'Strom bringt darin einen dünnen Faden zum Glühen.', 'Edisons Birnen leuchteten viele Stunden. Davor gab es Kerzen und Gaslampen.'], // prettier-ignore
  car: ['das erste Auto', 'Es sieht aus wie eine Kutsche. Aber wo sind die Pferde?', 'Carl Benz hat es gebaut. Es fuhr etwa so schnell wie ein Fahrrad.'], // prettier-ignore
  gramophone: ['das Grammofon', 'Man zieht es von Hand auf. Strom braucht es nicht.', 'Emil Berliner hat es erfunden: Musik auf einer flachen Platte.'], // prettier-ignore
  teddy: ['der Teddybär', 'Er heißt nach einem Präsidenten der USA.', 'Den Präsidenten Theodore Roosevelt nannten viele Leute „Teddy“.'], // prettier-ignore
  plane: ['der Doppeldecker', 'Holz, Stoff und ein kleiner Motor.', 'Der erste Flug der Brüder Wright dauerte nur 12 Sekunden.'], // prettier-ignore
  slate: ['die Schiefertafel', 'Man wischt sie mit einem Schwamm wieder sauber.', 'Kinder lernten darauf schreiben, denn Papier war teuer.'], // prettier-ignore
  radio: ['das Holzradio', 'Man kann nur etwas hören. Zu sehen gibt es nichts.', 'Abends saß die ganze Familie davor und hörte zu.'], // prettier-ignore
  tv: ['der alte Fernseher', 'Sein Bild ist schwarz-weiß.', 'Nur wenige Familien hatten einen. Da kamen auch die Nachbarn zum Schauen.'], // prettier-ignore
  rocket: ['die Mondrakete', 'Sie ist so hoch wie ein Haus mit 36 Stockwerken.', 'Neil Armstrong war der erste Mensch auf dem Mond.'], // prettier-ignore
  cassette: ['der Kassettenspieler', 'Die Musik ist auf einem Band, und man kann sie mitnehmen.', 'Jetzt konnte man auf der Straße seine eigene Musik hören.'], // prettier-ignore
  computer: ['der Heimcomputer', 'Er hat einen Bildschirm wie ein kleiner Fernseher und kein Internet.', 'Auf einmal standen Computer in Kinderzimmern.'], // prettier-ignore
  mobile: ['das Riesenhandy', 'Ohne Kabel! Es ist fast so schwer wie eine Packung Mehl.', 'Es lud zehn Stunden, und dann konnte man eine halbe Stunde reden.'], // prettier-ignore
  handheld: ['das Taschenspiel', 'Es läuft mit Batterien, und sein Bild hat keine Farben.', 'Millionen Kinder nahmen es auf lange Autofahrten mit.'], // prettier-ignore
  robot: ['der Saugroboter', 'Er findet ganz allein den Weg durch die Wohnung.', 'Seitdem putzen in vielen Wohnungen Roboter.'], // prettier-ignore
  smartphone: ['das Smartphone', 'Es hat keine Tasten: Man tippt auf das Glas.', 'Telefon, Kamera, Landkarte und Musik, alles in einem.'], // prettier-ignore
  scooter: ['der E-Scooter', 'Unter den Füßen steckt ein großer Akku.', 'In vielen Städten kann man einen mit dem Handy ausleihen.'], // prettier-ignore
  heli: ['der Mars-Hubschrauber', 'Er fliegt dort, wo noch nie ein Mensch war.', 'Er war der erste Hubschrauber auf einem anderen Planeten.'], // prettier-ignore
};

const es: Facts = {
  dino: ['el dinosaurio', '¿Alguna persona vio uno vivo?', 'Los grandes dinosaurios desaparecieron mucho antes de que hubiera personas.'], // prettier-ignore
  flute: ['la flauta de hueso', 'Está hecha con el hueso de un pájaro grande.', 'Hallada en una cueva de Alemania: uno de los instrumentos más antiguos del mundo.'], // prettier-ignore
  cave: ['la pintura de la cueva', 'Pintada en la roca con tierra de colores y carbón.', 'En la Edad de Hielo se pintaban bisontes, caballos y las propias manos.'], // prettier-ignore
  spear: ['la lanza de piedra', 'La punta es una piedra atada con cuerda.', 'Los cazadores de la Edad de Hielo la hacían con madera, piedra y tendones.'], // prettier-ignore
  knife: ['el cuchillo de piedra', 'No tiene nada de metal.', 'El sílex se rompe con tanto filo que corta carne y pieles.'], // prettier-ignore
  cart: ['el carro', 'Su rueda es de tablas gruesas.', 'Las primeras ruedas no tenían radios. Los bueyes tiraban de los carros.'], // prettier-ignore
  clay: ['la tablilla de barro', 'Los signos se marcaron en barro húmedo.', 'Una de las escrituras más antiguas. Se llama cuneiforme.'], // prettier-ignore
  pyramid: ['la pirámide', 'Millones de bloques de piedra, y ni una sola grúa con motor.', 'La Gran Pirámide es la tumba del rey Keops de Egipto.'], // prettier-ignore
  sphinx: ['la Esfinge', 'Un león con cabeza humana, tallado en la roca.', 'Está junto a las grandes pirámides y mide 73 metros de largo.'], // prettier-ignore
  papyrus: ['el rollo de papiro', 'Es de juncos del Nilo, no de papel.', 'Los egipcios escribían en él con dibujos: los jeroglíficos.'], // prettier-ignore
  mummy: ['el ataúd de la momia', 'En él enterraron a alguien del país del Nilo.', 'Los egipcios pintaban caras y signos mágicos en sus ataúdes.'], // prettier-ignore
  coin: ['la moneda del búho', 'Alguien grabó el búho a golpes, a mano.', 'Las monedas aún eran una novedad. Antes casi siempre se hacían trueques.'], // prettier-ignore
  arena: ['el Coliseo', 'Arcos de piedra unos sobre otros, para 50 000 personas.', 'Está en Roma. Allí los romanos veían luchas y espectáculos.'], // prettier-ignore
  legion: ['el casco romano', 'Deja la cara libre y tiene un penacho rojo.', 'Con cascos así, los soldados romanos cruzaron media Europa.'], // prettier-ignore
  amphora: ['el ánfora', 'Una jarra de barro con dos asas, para aceite y vino.', 'En jarras así llevaban los romanos aceite y vino por el mar.'], // prettier-ignore
  wax: ['la tablilla de cera', 'Se rasca la cera y luego se alisa otra vez.', 'Los niños romanos aprendían a escribir en ella.'], // prettier-ignore
  lamp: ['la lámpara de aceite', 'Una vasija de barro con aceite y una mecha.', 'En la antigua Roma, llamitas como esta daban luz por la noche.'], // prettier-ignore
  codex: ['el libro pintado', 'Cada letra está escrita a mano, con una pluma.', 'En Europa aún no se imprimía. Los monjes tardaban a veces años en un libro.'], // prettier-ignore
  viking: ['el barco vikingo', 'Tiene una vela y muchos remos.', 'En barcos así, los vikingos llegaron hasta América.'], // prettier-ignore
  castle: ['el castillo', 'Muros gruesos contra arcos y flechas.', 'En los castillos vivían caballeros. En invierno hacía un frío terrible.'], // prettier-ignore
  shield: ['el escudo del caballero', 'El león dice quién va dentro de la armadura.', 'Cada familia noble tenía su dibujo: un león, un águila, una rosa.'], // prettier-ignore
  visor: ['el yelmo', 'Si lo cierras, solo ves por una rendija.', 'Dentro de un yelmo así había calor, oscuridad y mucho ruido.'], // prettier-ignore
  lance: ['la lanza de torneo', 'Se lleva en la mano montando a caballo.', 'En los torneos, los caballeros intentaban tirarse del caballo.'], // prettier-ignore
  press: ['la imprenta', 'Aprieta letras de metal sobre el papel, una y otra vez.', 'En Maguncia, Johannes Gutenberg imprimió con ella libros enteros.'], // prettier-ignore
  caravel: ['el barco de Colón', 'Un barco de madera con varias velas, para mar abierto.', 'Colón salió de España y llegó a unas islas de América.'], // prettier-ignore
  potato: ['las patatas', 'Esta planta viene de las montañas de Sudamérica.', 'Los barcos las trajeron a Europa. Antes nadie conocía allí las patatas fritas.'], // prettier-ignore
  telescope: ['el telescopio', 'Dos lentes de cristal agrandan lo que está lejos.', 'Galileo miró el cielo con uno y vio montañas en la Luna.'], // prettier-ignore
  balloon: ['el globo aerostático', 'Sube con aire caliente. No tiene motor.', 'Los primeros pasajeros fueron una oveja, un pato y un gallo.'], // prettier-ignore
  train: ['el tren de vapor', 'Necesita carbón, fuego y agua.', 'En Inglaterra, los trenes de vapor empezaron a llevar viajeros.'], // prettier-ignore
  camera: ['la cámara antigua', 'Una caja de madera con una lente. Sus fotos no tienen colores.', 'Para las primeras fotos había que estar quieto varios minutos.'], // prettier-ignore
  bigwheel: ['el biciclo', 'No tiene cadena: los pedales van en la rueda grande.', 'Era rápido, pero la gente se caía mucho, y de cabeza.'], // prettier-ignore
  phone: ['el teléfono de pared', 'Tiene cable y manivela, pero no números para marcar.', 'Ese año Alexander Graham Bell hizo la primera llamada por teléfono.'], // prettier-ignore
  bulb: ['la bombilla', 'La electricidad pone al rojo un hilo muy fino.', 'Las de Edison lucían muchas horas. Antes había velas y lámparas de gas.'], // prettier-ignore
  car: ['el primer coche', 'Parece un carruaje. Pero ¿dónde están los caballos?', 'Lo construyó Carl Benz. Iba más o menos como una bicicleta.'], // prettier-ignore
  gramophone: ['el gramófono', 'Se le da cuerda a mano. No necesita electricidad.', 'Lo inventó Emile Berliner: música en un disco plano.'], // prettier-ignore
  teddy: ['el osito de peluche', 'En inglés lleva el nombre de un presidente de Estados Unidos.', 'Al presidente Theodore Roosevelt mucha gente lo llamaba «Teddy».'], // prettier-ignore
  plane: ['el avión de dos alas', 'Madera, tela y un motor pequeño.', 'El primer vuelo de los hermanos Wright duró solo 12 segundos.'], // prettier-ignore
  slate: ['la pizarra escolar', 'Se borra con una esponja.', 'Los niños aprendían a escribir en ella, porque el papel era caro.'], // prettier-ignore
  radio: ['la radio de madera', 'Solo se puede escuchar. No hay nada que ver.', 'Por la noche, toda la familia se sentaba a escucharla.'], // prettier-ignore
  tv: ['la tele antigua', 'Su imagen es en blanco y negro.', 'Pocas familias tenían una. Los vecinos venían a verla también.'], // prettier-ignore
  rocket: ['el cohete lunar', 'Es tan alto como un edificio de 36 pisos.', 'Neil Armstrong fue la primera persona que pisó la Luna.'], // prettier-ignore
  cassette: ['el reproductor de casetes', 'La música va en una cinta, y puedes llevarla de paseo.', 'Por fin se podía escuchar la propia música por la calle.'], // prettier-ignore
  computer: ['el ordenador doméstico', 'Tiene una pantalla como una tele pequeña, y no hay internet.', 'De pronto había ordenadores en los cuartos de los niños.'], // prettier-ignore
  mobile: ['el móvil ladrillo', '¡Sin cable! Pesa casi como un paquete de harina.', 'Se cargaba diez horas y se podía hablar media hora.'], // prettier-ignore
  handheld: ['la consola de bolsillo', 'Funciona con pilas, y su imagen no tiene colores.', 'Millones de niños la llevaban en los viajes largos en coche.'], // prettier-ignore
  robot: ['el robot aspirador', 'Encuentra solo el camino por la casa.', 'Desde entonces, en muchas casas limpian robots.'], // prettier-ignore
  smartphone: ['el móvil inteligente', 'No tiene teclas: se toca el cristal.', 'Teléfono, cámara, mapa y música, todo en uno.'], // prettier-ignore
  scooter: ['el patinete eléctrico', 'Bajo los pies lleva una batería grande.', 'En muchas ciudades se puede alquilar uno con el móvil.'], // prettier-ignore
  heli: ['el helicóptero de Marte', 'Vuela donde nunca ha estado una persona.', 'Fue el primer helicóptero en otro planeta.'], // prettier-ignore
};

const fr: Facts = {
  dino: ['le dinosaure', 'Est-ce qu’un humain en a déjà vu un vivant ?', 'Les grands dinosaures avaient disparu bien avant les premiers humains.'], // prettier-ignore
  flute: ['la flûte en os', 'Elle est faite dans l’os d’un grand oiseau.', 'Trouvée dans une grotte en Allemagne : un des plus vieux instruments du monde.'], // prettier-ignore
  cave: ['la peinture de grotte', 'Peinte sur la roche avec de la terre colorée et du charbon.', 'À l’âge de glace, on peignait des bisons, des chevaux et ses propres mains.'], // prettier-ignore
  spear: ['la lance en pierre', 'Sa pointe est une pierre attachée avec de la ficelle.', 'Les chasseurs de l’âge de glace la faisaient en bois, en pierre et en tendons.'], // prettier-ignore
  knife: ['le couteau en pierre', 'Il n’y a pas du tout de métal.', 'Le silex casse si net qu’on peut couper de la viande et des peaux.'], // prettier-ignore
  cart: ['la charrette', 'Sa roue est faite de grosses planches.', 'Les premières roues n’avaient pas de rayons. Des bœufs tiraient les charrettes.'], // prettier-ignore
  clay: ['la tablette d’argile', 'Les signes ont été enfoncés dans l’argile humide.', 'Une des plus vieilles écritures. Elle s’appelle le cunéiforme.'], // prettier-ignore
  pyramid: ['la pyramide', 'Des millions de blocs de pierre, et pas une seule grue à moteur.', 'La grande pyramide est le tombeau du roi Khéops, en Égypte.'], // prettier-ignore
  sphinx: ['le Sphinx', 'Un lion à tête humaine, taillé dans la roche.', 'Il est couché près des grandes pyramides et mesure 73 mètres de long.'], // prettier-ignore
  papyrus: ['le rouleau de papyrus', 'Il est fait de roseaux du Nil, pas de papier.', 'Les Égyptiens y écrivaient avec des dessins : les hiéroglyphes.'], // prettier-ignore
  mummy: ['le cercueil de la momie', 'Quelqu’un du pays du Nil y a été enterré.', 'Les Égyptiens peignaient des visages et des signes magiques sur leurs cercueils.'], // prettier-ignore
  coin: ['la pièce à la chouette', 'Quelqu’un a frappé la chouette à la main.', 'Les pièces étaient encore toutes nouvelles. Avant, on faisait surtout du troc.'], // prettier-ignore
  arena: ['le Colisée', 'Des arcs de pierre les uns sur les autres, pour 50 000 personnes.', 'Il est à Rome. Les Romains y regardaient des combats et des spectacles.'], // prettier-ignore
  legion: ['le casque romain', 'Il laisse le visage libre et porte une crête rouge.', 'Avec ces casques, les soldats romains ont traversé la moitié de l’Europe.'], // prettier-ignore
  amphora: ['l’amphore', 'Une cruche en argile à deux anses, pour l’huile et le vin.', 'Dans ces cruches, les Romains transportaient huile et vin par la mer.'], // prettier-ignore
  wax: ['la tablette de cire', 'On gratte la cire, puis on la lisse de nouveau.', 'Les enfants romains y apprenaient à écrire.'], // prettier-ignore
  lamp: ['la lampe à huile', 'Un petit pot en terre, avec de l’huile et une mèche.', 'Dans la Rome antique, de petites flammes comme celle-ci éclairaient le soir.'], // prettier-ignore
  codex: ['le livre peint', 'Chaque lettre a été écrite à la main, avec une plume.', 'En Europe, on n’imprimait pas encore. Un livre prenait parfois des années aux moines.'], // prettier-ignore
  viking: ['le bateau viking', 'Il a une voile et beaucoup de rames.', 'Avec ces bateaux, les Vikings sont allés jusqu’en Amérique.'], // prettier-ignore
  castle: ['le château fort', 'Des murs épais contre les arcs et les flèches.', 'Des chevaliers vivaient dans les châteaux. L’hiver, il y faisait très froid.'], // prettier-ignore
  shield: ['le bouclier du chevalier', 'Le lion dit qui se cache dans l’armure.', 'Chaque famille noble avait son image : un lion, un aigle, une rose.'], // prettier-ignore
  visor: ['le heaume', 'Une fois fermé, on ne voit que par une fente.', 'Dans ce casque, il faisait chaud et sombre, et le bruit était énorme.'], // prettier-ignore
  lance: ['la lance de tournoi', 'On la tient en montant à cheval.', 'Au tournoi, les chevaliers essayaient de se faire tomber de cheval.'], // prettier-ignore
  press: ['la presse à imprimer', 'Elle appuie des lettres en métal sur le papier, encore et encore.', 'À Mayence, Johannes Gutenberg a imprimé des livres entiers avec elle.'], // prettier-ignore
  caravel: ['le bateau de Colomb', 'Un bateau en bois à plusieurs voiles, pour la haute mer.', 'Colomb est parti d’Espagne et a atteint des îles d’Amérique.'], // prettier-ignore
  potato: ['les pommes de terre', 'Cette plante vient des montagnes d’Amérique du Sud.', 'Des bateaux les ont apportées en Europe. Avant, personne n’y mangeait de frites !'], // prettier-ignore
  telescope: ['la lunette astronomique', 'Deux lentilles de verre grossissent ce qui est loin.', 'Galilée l’a tournée vers le ciel et a vu des montagnes sur la Lune.'], // prettier-ignore
  balloon: ['la montgolfière', 'L’air chaud la fait monter. Elle n’a pas de moteur.', 'Les premiers passagers étaient un mouton, un canard et un coq !'], // prettier-ignore
  train: ['le train à vapeur', 'Il lui faut du charbon, du feu et de l’eau.', 'En Angleterre, les trains à vapeur ont commencé à transporter des gens.'], // prettier-ignore
  camera: ['le vieil appareil photo', 'Une boîte en bois avec une lentille. Ses images n’ont pas de couleurs.', 'Pour les premières photos, il fallait rester immobile plusieurs minutes.'], // prettier-ignore
  bigwheel: ['le grand-bi', 'Pas de chaîne : les pédales sont sur la grande roue.', 'Il était rapide, mais on tombait souvent, la tête la première.'], // prettier-ignore
  phone: ['le téléphone mural', 'Il a un fil et une manivelle, mais pas de chiffres à taper.', 'Cette année-là, Alexander Graham Bell a passé le premier appel.'], // prettier-ignore
  bulb: ['l’ampoule', 'L’électricité y fait briller un fil très fin.', 'Celles d’Edison brillaient des heures. Avant, il y avait des bougies et du gaz.'], // prettier-ignore
  car: ['la première voiture', 'On dirait une calèche. Mais où sont les chevaux ?', 'Carl Benz l’a construite. Elle roulait à peu près comme un vélo.'], // prettier-ignore
  gramophone: ['le gramophone', 'On le remonte à la main. Il marche sans électricité.', 'Emile Berliner l’a inventé : de la musique sur un disque plat.'], // prettier-ignore
  teddy: ['l’ours en peluche', 'En anglais, il porte le nom d’un président des États-Unis.', 'Beaucoup de gens appelaient le président Theodore Roosevelt « Teddy ».'], // prettier-ignore
  plane: ['l’avion à deux ailes', 'Du bois, du tissu et un petit moteur.', 'Le premier vol des frères Wright n’a duré que 12 secondes.'], // prettier-ignore
  slate: ['l’ardoise d’école', 'On l’efface avec une éponge.', 'Les enfants y apprenaient à écrire, car le papier coûtait cher.'], // prettier-ignore
  radio: ['la radio en bois', 'On peut seulement écouter. Il n’y a rien à voir.', 'Le soir, toute la famille s’asseyait autour pour écouter.'], // prettier-ignore
  tv: ['la vieille télé', 'Son image est en noir et blanc.', 'Peu de familles en avaient une. Les voisins venaient aussi la regarder.'], // prettier-ignore
  rocket: ['la fusée lunaire', 'Elle est haute comme un immeuble de 36 étages.', 'Neil Armstrong a été le premier à marcher sur la Lune.'], // prettier-ignore
  cassette: ['le lecteur de cassettes', 'La musique est sur une bande, et on peut l’emporter en promenade.', 'On pouvait enfin écouter sa propre musique dans la rue.'], // prettier-ignore
  computer: ['l’ordinateur familial', 'Il a un écran comme une petite télé, et pas d’internet.', 'Tout à coup, il y avait des ordinateurs dans les chambres d’enfants.'], // prettier-ignore
  mobile: ['le téléphone brique', 'Sans fil ! Il pèse presque autant qu’un paquet de farine.', 'Il chargeait dix heures, et on pouvait parler une demi-heure.'], // prettier-ignore
  handheld: ['la console de poche', 'Elle marche avec des piles, et son image n’a pas de couleurs.', 'Des millions d’enfants l’emportaient pour les longs trajets en voiture.'], // prettier-ignore
  robot: ['le robot aspirateur', 'Il trouve tout seul son chemin dans la maison.', 'Depuis, des robots font le ménage dans beaucoup de maisons.'], // prettier-ignore
  smartphone: ['le smartphone', 'Il n’a pas de touches : on tape sur le verre.', 'Téléphone, appareil photo, carte et musique, tout en un.'], // prettier-ignore
  scooter: ['la trottinette électrique', 'Une grosse batterie se cache sous les pieds.', 'Dans beaucoup de villes, on peut en louer une avec son téléphone.'], // prettier-ignore
  heli: ['l’hélicoptère de Mars', 'Il vole là où aucun humain n’est jamais allé.', 'C’était le premier hélicoptère sur une autre planète.'], // prettier-ignore
};

export const FACTS: Readonly<Record<Locale, Facts>> = {
  en,
  de,
  es,
  fr: french(fr),
};
export const nameOf = (locale: Locale, id: ThingId): string => FACTS[locale][id][0];
export const clueOf = (locale: Locale, id: ThingId): string => FACTS[locale][id][1];
export const tellsOf = (locale: Locale, id: ThingId): string => FACTS[locale][id][2];

// ---- When it was ------------------------------------------------------------------------------------------

const WHEN: Readonly<Record<Locale, { ago: string; millions: string; about: string }>> = {
  en: { ago: '{n} years ago', millions: '{n} million years ago', about: 'about {n}' },
  de: { ago: 'vor {n} Jahren', millions: 'vor {n} Millionen Jahren', about: 'um {n}' },
  es: { ago: 'hace {n} años', millions: 'hace {n} millones de años', about: 'hacia {n}' },
  fr: { ago: 'il y a {n} ans', millions: 'il y a {n} millions d’années', about: 'vers {n}' },
};
/** When a thing came about: a year, or so many years ago. `format` writes a big number. */
export function whenOf(locale: Locale, id: ThingId, format: (n: number) => string): string {
  const { year } = THINGS[id];
  const { ago, millions, about } = WHEN[locale];
  if (year <= -1_000_000) return millions.replace('{n}', format(-year / 1_000_000));
  if (year < 0) return ago.replace('{n}', format(-year));
  return 'about' in THINGS[id] ? about.replace('{n}', `${year}`) : `${year}`;
}
/**
 * The same on a sign, where there is little room: the French “il y a” would take a line of its own on
 * the narrow plinths of a small phone, so its signs say how old a thing is.
 */
export const signOf = (locale: Locale, id: ThingId, format: (n: number) => string): string =>
  whenOf(locale, id, format).replace(/^il y a\s/, '');
