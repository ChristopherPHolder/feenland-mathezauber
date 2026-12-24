import type { Locale } from '../../core/messages';
import { STORY_PAGES } from '../../core/adventure/story-length';
import { french } from '../../core/french';

/** What the picture of a page shows; `story-world.ts` builds it. */
export interface StoryScene {
  /** The place, by its landmark on the games map (or `sea` for open water). */
  readonly place: string;
  readonly sky: 'dusk' | 'night' | 'dawn' | 'day';
  /** Where the moon is: hidden while she sleeps, coming out of the sea, or up in the sky. */
  readonly moon?: 'sea' | 'low' | 'up';
  /** How many of the moon's lights float round the hero. */
  readonly lights: number;
  /** One more light, waiting in the picture to be found. */
  readonly find?: boolean;
  readonly whale?: boolean;
  readonly bubbles?: boolean;
  readonly mood?: 'cheer' | 'wave' | 'calm';
}

/** One page: its picture, and its words in every language. Written for this app. */
export interface StoryPage {
  readonly scene: StoryScene;
  readonly text: Readonly<Record<Locale, string>>;
}

/**
 * "The sleeping moon": the moon has fallen asleep under the sea, and her seven lights are
 * hidden all over the islands. One page comes with every finished adventure. The hero is
 * always "you", so the story fits every child, and it never asks for anything to be paid back:
 * a page waits as long as it has to.
 */
export const STORY: readonly StoryPage[] = [
  {
    scene: { place: 'book', sky: 'dusk', lights: 0, mood: 'calm' },
    text: {
      en: 'One evening the sky over the islands stays dark. The moon has not come up.',
      de: 'Eines Abends bleibt der Himmel über den Inseln dunkel. Der Mond ist nicht aufgegangen.',
      es: 'Una tarde, el cielo sobre las islas se queda oscuro. La luna no ha salido.',
      fr: 'Un soir, le ciel au-dessus des îles reste noir. La lune ne s’est pas levée.',
    },
  },
  {
    scene: { place: 'star-catcher', sky: 'night', lights: 0, mood: 'wave' },
    text: {
      en: '“The moon is asleep under the sea,” the stars whisper. “Only her seven lights can wake her.”',
      de: '„Der Mond schläft unter dem Meer“, flüstern die Sterne. „Nur seine sieben Lichter können ihn wecken.“',
      es: '«La luna duerme bajo el mar», susurran las estrellas. «Solo sus siete luces pueden despertarla».',
      fr: '« La lune dort sous la mer », murmurent les étoiles. « Seules ses sept lumières peuvent la réveiller. »',
    },
  },
  {
    scene: { place: 'clock-tower', sky: 'night', lights: 0, find: true },
    text: {
      en: 'The first light hangs in the clock tower. Every time the bell rings, it giggles.',
      de: 'Das erste Licht hängt im Uhrenturm. Jedes Mal, wenn die Glocke läutet, kichert es.',
      es: 'La primera luz cuelga en la torre del reloj. Cada vez que suena la campana, se ríe.',
      fr: 'La première lumière est accrochée à la tour de l’horloge. À chaque coup de cloche, elle rit.',
    },
  },
  {
    scene: { place: 'compare-crocodile', sky: 'night', lights: 1, find: true, mood: 'wave' },
    text: {
      en: 'The crocodile has the second one. He thought it was a very round biscuit.',
      de: 'Das Krokodil hat das zweite. Es dachte, das wäre ein besonders runder Keks.',
      es: 'El cocodrilo tiene la segunda. Creía que era una galleta muy redonda.',
      fr: 'Le crocodile a la deuxième. Il croyait que c’était un biscuit bien rond.',
    },
  },
  {
    scene: { place: 'bakery', sky: 'night', lights: 2, find: true },
    text: {
      en: 'The third light has fallen into the dough. The whole cake glows from the inside.',
      de: 'Das dritte Licht ist in den Teig gefallen. Der ganze Kuchen leuchtet von innen.',
      es: 'La tercera luz se ha caído en la masa. Todo el pastel brilla por dentro.',
      fr: 'La troisième lumière est tombée dans la pâte. Tout le gâteau brille de l’intérieur.',
    },
  },
  {
    scene: { place: 'gondola', sky: 'night', lights: 3, find: true },
    text: {
      en: 'The fourth one is riding the gondola. Up and down, up and down. It does not want to get off.',
      de: 'Das vierte fährt Gondel. Rauf und runter, rauf und runter. Es will gar nicht aussteigen.',
      es: 'La cuarta viaja en el teleférico. Arriba y abajo, arriba y abajo. No quiere bajarse.',
      fr: 'La quatrième se promène en télécabine. En haut, en bas, en haut, en bas. Elle ne veut pas descendre.',
    },
  },
  {
    scene: { place: 'gondola', sky: 'night', lights: 4, mood: 'cheer' },
    text: {
      en: 'You tell it a secret: “The moon misses you.” And hop, it jumps into your lantern.',
      de: 'Du verrätst ihm ein Geheimnis: „Der Mond vermisst dich.“ Und hopp, springt es in deine Laterne.',
      es: 'Le cuentas un secreto: «La luna te echa de menos». Y, ¡hop!, salta a tu farol.',
      fr: 'Tu lui dis un secret : « Tu manques à la lune. » Et hop, elle saute dans ta lanterne.',
    },
  },
  {
    scene: { place: 'sea', sky: 'night', lights: 4, bubbles: true },
    text: {
      en: 'Four lights shine in your lantern. And far out at sea, something very big yawns.',
      de: 'Vier Lichter leuchten in deiner Laterne. Und weit draußen im Meer gähnt etwas sehr Großes.',
      es: 'Cuatro luces brillan en tu farol. Y, muy lejos, en el mar, algo enorme bosteza.',
      fr: 'Quatre lumières brillent dans ta lanterne. Et loin, très loin en mer, quelque chose d’énorme bâille.',
    },
  },
  {
    scene: { place: 'mushroom-drums', sky: 'night', lights: 4, mood: 'cheer' },
    text: {
      en: 'The sea snores so loudly that all the boats rock. The mushroom drums keep time with it.',
      de: 'Das Meer schnarcht so laut, dass alle Boote schaukeln. Die Pilztrommeln spielen den Takt dazu.',
      es: 'El mar ronca tan fuerte que todos los barcos se mecen. Los tambores seta le llevan el ritmo.',
      fr: 'La mer ronfle si fort que tous les bateaux se balancent. Les tambours champignons battent la mesure.',
    },
  },
  {
    scene: { place: 'beaver-bridge', sky: 'dusk', lights: 4, mood: 'wave' },
    text: {
      en: 'Benno the beaver builds a bridge out to the snoring. He needs one more log than he thought.',
      de: 'Biber Benno baut eine Brücke bis zum Schnarchen. Er braucht einen Baumstamm mehr als gedacht.',
      es: 'El castor Benno construye un puente hasta los ronquidos. Necesita un tronco más de lo que pensaba.',
      fr: 'Benno le castor construit un pont jusqu’aux ronflements. Il lui faut une bûche de plus que prévu.',
    },
  },
  {
    scene: { place: 'sea', sky: 'night', lights: 4, whale: true, mood: 'wave' },
    text: {
      en: 'At the end of the bridge a whale is waiting. “Psst,” she says. “I am the moon’s pillow.”',
      de: 'Am Ende der Brücke wartet ein Wal. „Pssst“, sagt er. „Ich bin das Kopfkissen vom Mond.“',
      es: 'Al final del puente espera una ballena. «Chist», dice. «Yo soy la almohada de la luna».',
      fr: 'Au bout du pont attend une baleine. « Chut », dit-elle. « Je suis l’oreiller de la lune. »',
    },
  },
  {
    scene: { place: 'meadow', sky: 'dawn', lights: 4, find: true, mood: 'calm' },
    text: {
      en: 'The fifth light is sleeping in a flower. You wait quietly until it wakes up all by itself.',
      de: 'Das fünfte Licht schläft in einer Blume. Du wartest ganz leise, bis es von allein aufwacht.',
      es: 'La quinta luz duerme en una flor. Esperas en silencio hasta que se despierta sola.',
      fr: 'La cinquième lumière dort dans une fleur. Tu attends sans bruit qu’elle se réveille toute seule.',
    },
  },
  {
    scene: { place: 'gem-mine', sky: 'dusk', lights: 5, find: true },
    text: {
      en: 'Deep in the mine a hundred gems sparkle. But only one of them is warm. Number six!',
      de: 'Tief im Bergwerk funkeln hundert Edelsteine. Aber nur einer davon ist warm. Nummer sechs!',
      es: 'En lo hondo de la mina brillan cien gemas. Pero solo una está calentita. ¡La número seis!',
      fr: 'Au fond de la mine scintillent cent pierres. Mais une seule est toute chaude. Et de six !',
    },
  },
  {
    scene: { place: 'treasure-lock', sky: 'night', lights: 6, mood: 'cheer' },
    text: {
      en: 'Now the lantern is full. The treasure chest makes room: “For the moon I will move over.”',
      de: 'Jetzt ist die Laterne voll. Die Schatztruhe macht Platz: „Für den Mond rücke ich gern ein Stück.“',
      es: 'Ahora el farol está lleno. El cofre del tesoro hace sitio: «Por la luna, me aparto un poquito».',
      fr: 'La lanterne est pleine. Le coffre au trésor fait de la place : « Pour la lune, je me pousse un peu. »',
    },
  },
  {
    scene: { place: 'dragon-duel', sky: 'dusk', lights: 6, mood: 'cheer' },
    text: {
      en: 'Two dragons race you to the last light. Nobody wins. They all stop to look at the sunset.',
      de: 'Zwei Drachen fliegen mit dir um die Wette zum letzten Licht. Keiner gewinnt: Alle halten an und schauen den Sonnenuntergang an.',
      es: 'Dos dragones hacen una carrera contigo hasta la última luz. Nadie gana: todos se paran a mirar la puesta de sol.',
      fr: 'Deux dragons font la course avec toi jusqu’à la dernière lumière. Personne ne gagne : tout le monde s’arrête pour regarder le coucher du soleil.',
    },
  },
  {
    scene: { place: 'hundred-garden', sky: 'night', lights: 7, mood: 'cheer' },
    text: {
      en: 'The seventh light is on none of the islands. It has been sitting on your shoulder all along.',
      de: 'Das siebte Licht ist auf keiner Insel. Es sitzt schon die ganze Zeit auf deiner Schulter.',
      es: 'La séptima luz no está en ninguna isla. Lleva todo el tiempo sentada en tu hombro.',
      fr: 'La septième lumière n’est sur aucune île. Depuis le début, elle est assise sur ton épaule.',
    },
  },
  {
    scene: { place: 'book', sky: 'night', lights: 7, mood: 'calm' },
    text: {
      en: 'Seven lights, and the moon still sleeps. So you read the whale a story from the star book.',
      de: 'Sieben Lichter, und der Mond schläft immer noch. Da liest du dem Wal eine Geschichte aus dem Sternenbuch vor.',
      es: 'Siete luces, y la luna sigue dormida. Entonces le lees a la ballena un cuento del libro de estrellas.',
      fr: 'Sept lumières, et la lune dort toujours. Alors tu lis à la baleine une histoire du livre des étoiles.',
    },
  },
  {
    scene: { place: 'sea', sky: 'night', lights: 7, bubbles: true, whale: true },
    text: {
      en: 'The whale laughs so much that she dives. Bubbles rise: small ones first, then one as big as a house.',
      de: 'Der Wal lacht so sehr, dass er untertaucht. Blasen steigen auf: erst kleine, dann eine so groß wie ein Haus.',
      es: 'La ballena se ríe tanto que se sumerge. Suben burbujas: primero pequeñas, luego una tan grande como una casa.',
      fr: 'La baleine rit tellement qu’elle plonge. Des bulles montent : d’abord des petites, puis une grande comme une maison.',
    },
  },
  {
    scene: { place: 'sea', sky: 'night', moon: 'sea', lights: 7, mood: 'cheer' },
    text: {
      en: 'And there she is. The moon rubs her eyes. She still has seaweed on her nose.',
      de: 'Und da ist er. Der Mond reibt sich die Augen. Auf seiner Nase klebt noch Seegras.',
      es: 'Y ahí está. La luna se frota los ojos. Todavía tiene algas en la nariz.',
      fr: 'Et la voilà. La lune se frotte les yeux. Elle a encore une algue sur le nez.',
    },
  },
  {
    scene: { place: 'sea', sky: 'night', moon: 'low', lights: 1 },
    text: {
      en: 'One after the other, the lights hop back to her. The last one waves to you first.',
      de: 'Ein Licht nach dem anderen hüpft zurück zu ihm. Das letzte winkt dir vorher noch zu.',
      es: 'Una tras otra, las luces vuelven a ella de un salto. La última te saluda antes de irse.',
      fr: 'L’une après l’autre, les lumières sautent vers elle. La dernière te fait d’abord un signe.',
    },
  },
  {
    scene: { place: 'unicorn-race', sky: 'night', moon: 'low', lights: 0, mood: 'wave' },
    text: {
      en: '“How do I get back up there?” asks the moon. The unicorn knows: over the rainbow, of course.',
      de: '„Wie komme ich wieder da hoch?“, fragt der Mond. Das Einhorn weiß es: über den Regenbogen natürlich.',
      es: '«¿Cómo vuelvo ahí arriba?», pregunta la luna. El unicornio lo sabe: por el arcoíris, claro.',
      fr: '« Comment je remonte là-haut ? » demande la lune. La licorne le sait : par l’arc-en-ciel, bien sûr.',
    },
  },
  {
    scene: { place: 'compare-crocodile', sky: 'night', moon: 'low', lights: 0, mood: 'cheer' },
    text: {
      en: 'Everybody pushes. The crocodile pushes the hardest, and eats only one small cloud.',
      de: 'Alle schieben mit. Das Krokodil schiebt am meisten und isst dabei nur eine kleine Wolke.',
      es: 'Todos empujan. El cocodrilo empuja más que nadie y solo se come una nube pequeñita.',
      fr: 'Tout le monde pousse. Le crocodile pousse le plus fort, et ne mange qu’un tout petit nuage.',
    },
  },
  {
    scene: { place: 'fireworks', sky: 'night', moon: 'up', lights: 0, mood: 'cheer' },
    text: {
      en: 'The moon is up in the sky again! All the islands shine, and the fireworks sing.',
      de: 'Der Mond steht wieder am Himmel! Alle Inseln leuchten, und das Feuerwerk singt.',
      es: '¡La luna está otra vez en el cielo! Todas las islas brillan y los fuegos artificiales cantan.',
      fr: 'La lune est de nouveau dans le ciel ! Toutes les îles brillent, et le feu d’artifice chante.',
    },
  },
  {
    scene: { place: 'friends-of-ten', sky: 'night', moon: 'up', lights: 0, mood: 'wave' },
    text: {
      en: 'Since then she winks once every night. Not many people know it, but that wink is for you.',
      de: 'Seitdem zwinkert er jede Nacht ein Mal. Das wissen nur wenige: Dieses Zwinkern ist für dich.',
      es: 'Desde entonces guiña un ojo cada noche. Pocos lo saben, pero ese guiño es para ti.',
      fr: 'Depuis, elle fait un clin d’œil chaque nuit. Peu de gens le savent : ce clin d’œil est pour toi.',
    },
  },
];

/** The words and the count in the store must agree; the spec checks it too. */
export function storyPage(index: number): StoryPage {
  const page = STORY[Math.max(0, Math.min(STORY_PAGES - 1, index))]!;
  return { ...page, text: { ...page.text, fr: french(page.text.fr) } };
}
