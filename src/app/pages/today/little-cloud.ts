import type { StoryPage } from './story';

/**
 * "The little cloud": Nimbo is too heavy to fly, because it picks up everything that is pretty.
 * Island by island the things go back to their owners, and Nimbo floats a little higher each time.
 * What stays is its own rain, held back so nobody gets sad, until it dares to let go.
 */
export const LITTLE_CLOUD: readonly StoryPage[] = [
  {
    scene: {
      place: 'sea',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0, things: 6, look: 'worried' },
      mood: 'calm',
    },
    text: {
      en: 'One morning a little cloud is lying on the beach. It sighs so deeply that the sand flies.',
      de: 'Eines Morgens liegt eine kleine Wolke am Strand. Sie seufzt so tief, dass der Sand fliegt.',
      es: 'Una mañana hay una nubecita tumbada en la playa. Suspira tan fuerte que la arena vuela.',
      fr: 'Un matin, un petit nuage est couché sur la plage. Il soupire si fort que le sable s’envole.',
    },
  },
  {
    scene: {
      place: 'sea',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0, things: 6, look: 'worried' },
      mood: 'wave',
    },
    text: {
      en: '“I am Nimbo,” says the cloud. “I am too heavy to fly. And I have no idea why.”',
      de: '„Ich bin Nimbo“, sagt die Wolke. „Ich bin zu schwer zum Fliegen. Und ich weiß überhaupt nicht, warum.“',
      es: '«Soy Nimbo», dice la nube. «Peso demasiado para volar. Y no tengo ni idea de por qué».',
      fr: '« Je suis Nimbo », dit le nuage. « Je suis trop lourd pour voler. Et je ne sais pas du tout pourquoi. »',
    },
  },
  {
    scene: {
      place: 'scales',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0, things: 6, look: 'worried' },
    },
    text: {
      en: 'The giant lifts Nimbo up and puts it down again at once. Far too heavy! Something rattles inside.',
      de: 'Der Riese hebt Nimbo hoch und setzt sie gleich wieder ab. Viel zu schwer! In der Wolke klappert etwas.',
      es: 'El gigante levanta a Nimbo y la suelta enseguida. ¡Pesa demasiado! Algo suena dentro de la nube.',
      fr: 'Le géant soulève Nimbo et le repose aussitôt. Bien trop lourd ! Quelque chose cliquette dans le nuage.',
    },
  },
  {
    scene: {
      place: 'scales',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.12, things: 5, look: 'happy', gives: 'button' },
      mood: 'cheer',
    },
    text: {
      en: '“I pick up things that are pretty,” Nimbo whispers. “My button!” cries the giant. It is as big as a plate.',
      de: '„Ich sammle Sachen, die schön sind“, flüstert Nimbo. „Mein Knopf!“, ruft der Riese. Der Knopf ist so groß wie ein Teller.',
      es: '«Recojo cosas bonitas», susurra Nimbo. «¡Mi botón!», grita el gigante. Es tan grande como un plato.',
      fr: '« Je ramasse les jolies choses », murmure Nimbo. « Mon bouton ! » s’écrie le géant. Il est grand comme une assiette.',
    },
  },
  {
    scene: {
      place: 'clock-tower',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.22, things: 4, look: 'happy', gives: 'hand' },
      mood: 'cheer',
    },
    text: {
      en: 'The clock tower gets its hand back. For three whole days it had been lunchtime there.',
      de: 'Der Uhrenturm bekommt seinen Zeiger zurück. Drei Tage lang war dort immer nur Mittagessen.',
      es: 'La torre del reloj recupera su aguja. Llevaba tres días enteros siendo la hora de comer.',
      fr: 'La tour de l’horloge retrouve son aiguille. Depuis trois jours, il y était toujours midi.',
    },
  },
  {
    scene: {
      place: 'compare-crocodile',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.25, things: 4, look: 'happy' },
    },
    text: {
      en: 'Only the crocodile is a little sad about it. Three days of lunch were just right for him.',
      de: 'Nur das Krokodil ist ein bisschen traurig. Drei Tage Mittagessen, das war genau sein Geschmack.',
      es: 'Solo el cocodrilo está un poco triste. Tres días de comida eran justo lo que él quería.',
      fr: 'Seul le crocodile est un peu triste. Trois jours de déjeuner, c’était parfait pour lui.',
    },
  },
  {
    scene: {
      place: 'meadow',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.3, things: 4, look: 'happy' },
      mood: 'wave',
    },
    text: {
      en: 'Now Nimbo floats as high as your knees. From there you can look into every rabbit hole.',
      de: 'Jetzt schwebt Nimbo so hoch wie deine Knie. Von dort kann man in jeden Hasenbau schauen.',
      es: 'Ahora Nimbo flota a la altura de tus rodillas. Desde ahí se ve el fondo de todas las madrigueras.',
      fr: 'Maintenant, Nimbo flotte à la hauteur de tes genoux. De là, on voit dans tous les terriers.',
    },
  },
  {
    scene: {
      place: 'story-theatre',
      sky: 'dusk',
      lights: 0,
      cloud: { lift: 0.4, things: 3, look: 'happy', gives: 'crown' },
      mood: 'cheer',
    },
    text: {
      en: 'In the theatre the king has been playing with a saucepan on his head. Now he has his crown again.',
      de: 'Im Theater hat der König mit einem Kochtopf auf dem Kopf gespielt. Jetzt hat er seine Krone wieder.',
      es: 'En el teatro, el rey actuaba con una cazuela en la cabeza. Ahora vuelve a tener su corona.',
      fr: 'Au théâtre, le roi jouait avec une casserole sur la tête. Maintenant, il a retrouvé sa couronne.',
    },
  },
  {
    scene: {
      place: 'bakery',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.5, things: 2, look: 'happy', gives: 'spoon' },
      mood: 'cheer',
    },
    text: {
      en: 'The bakers have been stirring with a carrot. “Our spoon!” they shout, and give you a warm bun.',
      de: 'In der Bäckerei haben sie mit einer Karotte gerührt. „Unser Löffel!“, rufen alle und schenken dir ein warmes Brötchen.',
      es: 'En la panadería removían la masa con una zanahoria. «¡Nuestra cuchara!», gritan, y te dan un bollo calentito.',
      fr: 'À la boulangerie, on remuait la pâte avec une carotte. « Notre cuillère ! » Et tu reçois un petit pain tout chaud.',
    },
  },
  {
    scene: {
      place: 'picnic',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.52, things: 2, look: 'happy' },
      mood: 'calm',
    },
    text: {
      en: 'You share the bun. Nimbo only eats the smell. That is how clouds do it.',
      de: 'Ihr teilt euch das Brötchen. Nimbo isst nur den Duft. So machen Wolken das.',
      es: 'Compartís el bollo. Nimbo solo se come el olor. Así lo hacen las nubes.',
      fr: 'Vous partagez le petit pain. Nimbo ne mange que l’odeur. C’est comme ça, les nuages.',
    },
  },
  {
    scene: {
      place: 'pack-my-suitcase',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.62, things: 1, look: 'happy', gives: 'sock' },
      mood: 'cheer',
    },
    text: {
      en: 'In the big suitcase a sock has been waiting for its other sock. Now the two of them are cuddling.',
      de: 'Im großen Koffer hat eine Socke auf ihre zweite Socke gewartet. Jetzt kuscheln die beiden.',
      es: 'En la maleta grande, un calcetín esperaba a su pareja. Ahora los dos se dan un abrazo.',
      fr: 'Dans la grande valise, une chaussette attendait sa jumelle. Maintenant, elles se font un câlin.',
    },
  },
  {
    scene: {
      place: 'wishing-fair',
      sky: 'night',
      lights: 0,
      cloud: { lift: 0, things: 1, look: 'worried', gives: 'balloon' },
    },
    text: {
      en: 'At the fair Nimbo gives back a balloon, too. Plop, down it sinks. That was the wrong thing!',
      de: 'Auf dem Jahrmarkt gibt Nimbo auch einen Luftballon zurück. Plumps, liegt sie unten. Das war das Falsche!',
      es: 'En la feria, Nimbo devuelve también un globo. Y, ¡plof!, se cae al suelo. ¡Eso no había que devolverlo!',
      fr: 'À la fête, Nimbo rend aussi un ballon. Et plouf, le voilà par terre. Il ne fallait pas rendre ça !',
    },
  },
  {
    scene: {
      place: 'wishing-fair',
      sky: 'night',
      lights: 0,
      cloud: { lift: 0.7, things: 1, look: 'happy', balloon: true },
      mood: 'cheer',
    },
    text: {
      en: 'Rosa the raccoon laughs and ties the balloon back on. “It is a present. You can keep a present.”',
      de: 'Waschbärin Rosa lacht und bindet den Ballon wieder fest. „Der ist ein Geschenk. Geschenke darf man behalten.“',
      es: 'La mapache Rosa se ríe y vuelve a atar el globo. «Es un regalo. Los regalos te los puedes quedar».',
      fr: 'Rosa la raton laveuse rit et rattache le ballon. « C’est un cadeau. Un cadeau, on le garde. »',
    },
  },
  {
    scene: {
      place: 'unicorn-race',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.85, things: 0, look: 'happy', gives: 'horseshoe', balloon: true },
      mood: 'cheer',
    },
    text: {
      en: 'The last thing is a golden horseshoe. Without it, the unicorn was running: clip, clop, clip, plop.',
      de: 'Zuletzt kommt ein goldenes Hufeisen. Ohne das lief das Einhorn so: klipp, klapp, klipp, plopp.',
      es: 'Lo último es una herradura dorada. Sin ella, el unicornio corría así: clip, clop, clip, plop.',
      fr: 'Il reste un fer à cheval en or. Sans lui, la licorne courait comme ça : clip, clop, clip, plop.',
    },
  },
  {
    scene: {
      place: 'star-catcher',
      sky: 'night',
      lights: 0,
      cloud: { lift: 0.95, things: 0, look: 'happy', balloon: true },
      mood: 'wave',
    },
    text: {
      en: 'Now Nimbo is empty. It floats as high as your nose. But not a bit higher.',
      de: 'Jetzt ist Nimbo leer. Sie schwebt so hoch wie deine Nase. Aber kein bisschen höher.',
      es: 'Ahora Nimbo está vacía. Flota a la altura de tu nariz. Pero ni un poquito más.',
      fr: 'Maintenant, Nimbo est vide. Il flotte à la hauteur de ton nez. Mais pas un poil plus haut.',
    },
  },
  {
    scene: {
      place: 'sea',
      sky: 'night',
      lights: 0,
      cloud: { lift: 0.9, things: 0, look: 'worried', balloon: true },
      mood: 'calm',
    },
    text: {
      en: '“There is one more thing,” it whispers in the dark. “Something big. I would rather not say.”',
      de: '„Da ist noch etwas“, flüstert sie im Dunkeln. „Etwas Großes. Ich sage es lieber nicht.“',
      es: '«Hay algo más», susurra en la oscuridad. «Algo grande. Prefiero no decirlo».',
      fr: '« Il y a encore quelque chose », murmure-t-il dans le noir. « Quelque chose de gros. Je préfère ne rien dire. »',
    },
  },
  {
    scene: {
      place: 'hundred-garden',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.85, things: 0, look: 'worried', grey: true, balloon: true },
    },
    text: {
      en: 'In the garden all the flowers hang their heads. They look up at Nimbo. And Nimbo turns quite grey.',
      de: 'Im Garten lassen alle Blumen die Köpfe hängen. Sie schauen zu Nimbo. Und Nimbo wird ganz grau.',
      es: 'En el jardín, todas las flores están mustias. Miran a Nimbo. Y Nimbo se pone gris, muy gris.',
      fr: 'Au jardin, toutes les fleurs baissent la tête. Elles regardent Nimbo. Et Nimbo devient tout gris.',
    },
  },
  {
    scene: {
      place: 'hundred-garden',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.8, things: 0, look: 'worried', grey: true, balloon: true },
      mood: 'calm',
    },
    text: {
      en: '“It is the rain,” says Nimbo. “I am holding it in. Rain makes everybody sad.”',
      de: '„Es ist der Regen“, sagt Nimbo. „Ich halte ihn fest. Regen macht doch alle traurig.“',
      es: '«Es la lluvia», dice Nimbo. «No la dejo salir. La lluvia pone triste a todo el mundo».',
      fr: '« C’est la pluie », dit Nimbo. « Je la retiens. La pluie rend tout le monde triste. »',
    },
  },
  {
    scene: {
      place: 'hundred-garden',
      sky: 'day',
      lights: 0,
      cloud: { lift: 0.8, things: 0, look: 'worried', grey: true, balloon: true },
      mood: 'wave',
    },
    text: {
      en: 'You hold Nimbo’s hand, as well as you can with a cloud. “Let it out. I am staying right here.”',
      de: 'Du hältst Nimbos Hand, so gut das bei einer Wolke geht. „Lass ihn raus. Ich bleibe bei dir.“',
      es: 'Le das la mano a Nimbo, todo lo que se puede con una nube. «Déjala salir. Yo me quedo contigo».',
      fr: 'Tu tiens la main de Nimbo, comme on peut avec un nuage. « Laisse-la sortir. Je reste avec toi. »',
    },
  },
  {
    scene: {
      place: 'hundred-garden',
      sky: 'day',
      lights: 0,
      cloud: { lift: 1.1, things: 0, look: 'happy', grey: true, rain: true, balloon: true },
      mood: 'cheer',
    },
    text: {
      en: 'And then it rains. First three drops, then a thousand. The flowers drink, and the rabbit dances.',
      de: 'Und dann regnet es. Erst drei Tropfen, dann tausend. Die Blumen trinken, und der Hase tanzt.',
      es: 'Y entonces llueve. Primero tres gotas, luego mil. Las flores beben y el conejo baila.',
      fr: 'Et alors il pleut. D’abord trois gouttes, puis mille. Les fleurs boivent, et le lapin danse.',
    },
  },
  {
    scene: {
      place: 'mushroom-drums',
      sky: 'day',
      lights: 0,
      cloud: { lift: 1.2, things: 0, look: 'happy', rain: true, balloon: true },
      mood: 'cheer',
    },
    text: {
      en: 'The mushroom drums play plip, plop, plop. You jump into the biggest puddle. Twice.',
      de: 'Die Pilztrommeln spielen plitsch, platsch, platsch. Du springst in die größte Pfütze. Zweimal.',
      es: 'Los tambores seta tocan plic, ploc, ploc. Saltas en el charco más grande. Dos veces.',
      fr: 'Les tambours champignons jouent plic, ploc, ploc. Tu sautes dans la plus grande flaque. Deux fois.',
    },
  },
  {
    scene: {
      place: 'hundred-garden',
      sky: 'day',
      lights: 0,
      cloud: { lift: 1.45, things: 0, look: 'happy', balloon: true },
      mood: 'cheer',
      rainbow: true,
    },
    text: {
      en: 'Nimbo is white again, and as light as a feather. And where the rain was, there is a rainbow.',
      de: 'Nimbo ist wieder weiß und leicht wie eine Feder. Und wo der Regen war, steht ein Regenbogen.',
      es: 'Nimbo vuelve a ser blanca y ligera como una pluma. Y donde llovía, hay un arcoíris.',
      fr: 'Nimbo est de nouveau blanc et léger comme une plume. Et là où il pleuvait, il y a un arc-en-ciel.',
    },
  },
  {
    scene: {
      place: 'gondola',
      sky: 'day',
      lights: 0,
      cloud: { lift: 1.72, things: 0, look: 'happy', balloon: true },
      mood: 'wave',
    },
    text: {
      en: 'Up it goes, higher than the gondola, higher than the mountain. Its balloon waves goodbye.',
      de: 'Sie steigt und steigt, höher als die Gondel, höher als der Berg. Ihr Luftballon winkt dir zu.',
      es: 'Sube y sube, más alto que el teleférico, más alto que la montaña. Su globo te dice adiós.',
      fr: 'Il monte, plus haut que la télécabine, plus haut que la montagne. Son ballon te fait au revoir.',
    },
  },
  {
    scene: {
      place: 'book',
      sky: 'day',
      lights: 0,
      cloud: { lift: 1.7, things: 0, look: 'happy', balloon: true },
      mood: 'wave',
    },
    text: {
      en: 'And if a small shadow tickles your nose on a hot day, that is Nimbo. It is saying hello.',
      de: 'Und wenn dich an einem heißen Tag ein kleiner Schatten an der Nase kitzelt, ist das Nimbo. Sie sagt Hallo.',
      es: 'Y si un día de calor una sombra pequeñita te hace cosquillas en la nariz, es Nimbo. Te dice hola.',
      fr: 'Et si, un jour de chaleur, une petite ombre te chatouille le nez, c’est Nimbo. Il te dit bonjour.',
    },
  },
];
