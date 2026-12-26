import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { Compass, Continent, Country, Water } from './globe-geo';
import type { BIG_COUNTRIES, EUROPEANS, Riddle, Subject, WithCapital, Zone } from './globe-places';

/**
 * The names of the world, side by side in English, German, Spanish and French, so that a mistake
 * in one of them stands out. Only facts that stay true are in here, and none that people argue about.
 */
export type Words = readonly [en: string, de: string, es: string, fr: string];
const LANGUAGE: Readonly<Record<Locale, 0 | 1 | 2 | 3>> = { en: 0, de: 1, es: 2, fr: 3 };
export const say = (words: Words, locale: Locale): string =>
  locale === 'fr' ? french(words[3]) : words[LANGUAGE[locale]];

export type Area = Continent | Water;
/** `name` is what stands on the globe, `at` ends the sentence "You are …". */
export const AREAS: Readonly<Record<Area, { readonly name: Words; readonly at: Words }>> = {
  af: {
    name: ['Africa', 'Afrika', 'África', 'Afrique'],
    at: ['in Africa', 'in Afrika', 'en África', 'en Afrique'],
  },
  as: {
    name: ['Asia', 'Asien', 'Asia', 'Asie'],
    at: ['in Asia', 'in Asien', 'en Asia', 'en Asie'],
  },
  eu: {
    name: ['Europe', 'Europa', 'Europa', 'Europe'],
    at: ['in Europe', 'in Europa', 'en Europa', 'en Europe'],
  },
  na: {
    name: ['North America', 'Nordamerika', 'América del Norte', 'Amérique du Nord'],
    at: ['in North America', 'in Nordamerika', 'en América del Norte', 'en Amérique du Nord'],
  },
  sa: {
    name: ['South America', 'Südamerika', 'América del Sur', 'Amérique du Sud'],
    at: ['in South America', 'in Südamerika', 'en América del Sur', 'en Amérique du Sud'],
  },
  oc: {
    name: ['Australia and Oceania', 'Australien und Ozeanien', 'Oceanía', 'Océanie'],
    at: ['in Australia and Oceania', 'in Australien und Ozeanien', 'en Oceanía', 'en Océanie'],
  },
  an: {
    name: ['Antarctica', 'Antarktis', 'Antártida', 'Antarctique'],
    at: ['in Antarctica', 'in der Antarktis', 'en la Antártida', 'en Antarctique'],
  },
  pacific: {
    name: ['Pacific Ocean', 'Pazifischer Ozean', 'Océano Pacífico', 'Océan Pacifique'],
    at: [
      'over the Pacific Ocean',
      'über dem Pazifischen Ozean',
      'sobre el océano Pacífico',
      'au-dessus de l’océan Pacifique',
    ],
  },
  atlantic: {
    name: ['Atlantic Ocean', 'Atlantischer Ozean', 'Océano Atlántico', 'Océan Atlantique'],
    at: [
      'over the Atlantic Ocean',
      'über dem Atlantischen Ozean',
      'sobre el océano Atlántico',
      'au-dessus de l’océan Atlantique',
    ],
  },
  indian: {
    name: ['Indian Ocean', 'Indischer Ozean', 'Océano Índico', 'Océan Indien'],
    at: [
      'over the Indian Ocean',
      'über dem Indischen Ozean',
      'sobre el océano Índico',
      'au-dessus de l’océan Indien',
    ],
  },
  southern: {
    name: ['Southern Ocean', 'Südlicher Ozean', 'Océano Antártico', 'Océan Austral'],
    at: [
      'over the Southern Ocean',
      'über dem Südlichen Ozean',
      'sobre el océano Antártico',
      'au-dessus de l’océan Austral',
    ],
  },
  arctic: {
    name: ['Arctic Ocean', 'Arktischer Ozean', 'Océano Ártico', 'Océan Arctique'],
    at: [
      'over the Arctic Ocean',
      'über dem Arktischen Ozean',
      'sobre el océano Ártico',
      'au-dessus de l’océan Arctique',
    ],
  },
  med: {
    name: ['Mediterranean Sea', 'Mittelmeer', 'Mar Mediterráneo', 'Mer Méditerranée'],
    at: [
      'over the Mediterranean Sea',
      'über dem Mittelmeer',
      'sobre el mar Mediterráneo',
      'au-dessus de la mer Méditerranée',
    ],
  },
  sea: {
    name: ['A small sea', 'Ein kleines Meer', 'Un mar pequeño', 'Une petite mer'],
    at: [
      'over a small sea',
      'über einem kleinen Meer',
      'sobre un mar pequeño',
      'au-dessus d’une petite mer',
    ],
  },
};

/** What Ria tells when a continent or an ocean is found. */
export const AREA_FACTS: Readonly<Record<Exclude<Area, 'med' | 'sea'>, Words>> = {
  af: [
    'That is Africa. The equator runs right across it.',
    'Das ist Afrika. Der Äquator läuft mitten hindurch.',
    'Es África. El ecuador la cruza por el medio.',
    'C’est l’Afrique. L’équateur la traverse en plein milieu.',
  ],
  as: [
    'That is Asia, the biggest continent of all.',
    'Das ist Asien, der größte Kontinent von allen.',
    'Es Asia, el continente más grande de todos.',
    'C’est l’Asie, le plus grand continent de tous.',
  ],
  eu: [
    'That is Europe. There is no sea between Europe and Asia.',
    'Das ist Europa. Zwischen Europa und Asien liegt kein Meer.',
    'Es Europa. Entre Europa y Asia no hay ningún mar.',
    'C’est l’Europe. Aucune mer ne la sépare de l’Asie.',
  ],
  na: [
    'That is North America, from the icy north to the warm Caribbean.',
    'Das ist Nordamerika, vom eisigen Norden bis zur warmen Karibik.',
    'Es América del Norte, del norte helado al cálido Caribe.',
    'C’est l’Amérique du Nord, du Nord glacé aux chaudes Caraïbes.',
  ],
  sa: [
    'That is South America. The biggest rainforest in the world grows here.',
    'Das ist Südamerika. Hier wächst der größte Regenwald der Welt.',
    'Es América del Sur. Aquí crece la selva más grande del mundo.',
    'C’est l’Amérique du Sud. La plus grande forêt tropicale du monde y pousse.',
  ],
  oc: [
    'That is Australia. Thousands of islands in the Pacific belong to this continent, too.',
    'Das ist Australien. Tausende Inseln im Pazifik gehören auch zu diesem Kontinent.',
    'Es Australia. Miles de islas del Pacífico también son de este continente.',
    'C’est l’Australie. Des milliers d’îles du Pacifique font aussi partie de ce continent.',
  ],
  an: [
    'That is Antarctica, the land under the ice. Penguins live here, but no polar bears.',
    'Das ist die Antarktis, das Land unter dem Eis. Hier leben Pinguine, aber keine Eisbären.',
    'Es la Antártida, la tierra bajo el hielo. Aquí viven pingüinos, pero no osos polares.',
    'C’est l’Antarctique, la terre sous la glace. Des manchots y vivent, mais pas d’ours blancs.',
  ],
  pacific: [
    'That is the Pacific, the biggest ocean of all.',
    'Das ist der Pazifik, der größte Ozean von allen.',
    'Es el Pacífico, el océano más grande de todos.',
    'C’est le Pacifique, le plus grand océan de tous.',
  ],
  atlantic: [
    'That is the Atlantic. America lies on one side, Europe and Africa on the other.',
    'Das ist der Atlantik. Auf der einen Seite liegt Amerika, auf der anderen Europa und Afrika.',
    'Es el Atlántico. A un lado está América, al otro Europa y África.',
    'C’est l’Atlantique. D’un côté l’Amérique, de l’autre l’Europe et l’Afrique.',
  ],
  indian: [
    'That is the Indian Ocean, between Africa, Asia and Australia.',
    'Das ist der Indische Ozean, zwischen Afrika, Asien und Australien.',
    'Es el océano Índico, entre África, Asia y Australia.',
    'C’est l’océan Indien, entre l’Afrique, l’Asie et l’Australie.',
  ],
  southern: [
    'That is the Southern Ocean. It goes all the way round Antarctica.',
    'Das ist der Südliche Ozean. Er liegt rings um die Antarktis.',
    'Es el océano Antártico. Rodea toda la Antártida.',
    'C’est l’océan Austral. Il fait tout le tour de l’Antarctique.',
  ],
  arctic: [
    'That is the Arctic Ocean, the smallest of all. Ice floats on it.',
    'Das ist der Arktische Ozean, der kleinste von allen. Auf ihm schwimmt Eis.',
    'Es el océano Ártico, el más pequeño de todos. Sobre él flota hielo.',
    'C’est l’océan Arctique, le plus petit de tous. De la glace y flotte.',
  ],
};

export const ZONES: Readonly<Record<Zone, { readonly name: Words; readonly fact: Words }>> = {
  northPole: {
    name: ['The North Pole', 'Der Nordpol', 'El Polo Norte', 'Le pôle Nord'],
    fact: [
      'The North Pole! Here the ice floats on the sea.',
      'Der Nordpol! Hier schwimmt das Eis auf dem Meer.',
      '¡El Polo Norte! Aquí el hielo flota en el mar.',
      'Le pôle Nord ! Ici, la glace flotte sur la mer.',
    ],
  },
  southPole: {
    name: ['The South Pole', 'Der Südpol', 'El Polo Sur', 'Le pôle Sud'],
    fact: [
      'The South Pole! Here the ice lies on land.',
      'Der Südpol! Hier liegt das Eis auf festem Land.',
      '¡El Polo Sur! Aquí el hielo está sobre tierra firme.',
      'Le pôle Sud ! Ici, la glace est posée sur la terre ferme.',
    ],
  },
  equator: {
    name: ['The equator', 'Der Äquator', 'El ecuador', 'L’équateur'],
    fact: [
      'The equator! It goes right round the middle of the Earth.',
      'Der Äquator! Er läuft einmal rund um die Mitte der Erde.',
      '¡El ecuador! Da la vuelta a la Tierra justo por el medio.',
      'L’équateur ! Il fait le tour de la Terre en plein milieu.',
    ],
  },
  northHalf: {
    name: ['The northern half', 'Die Nordhalbkugel', 'La mitad norte', 'La moitié nord'],
    fact: [
      'The northern half. Most of the land on Earth lies here.',
      'Die Nordhalbkugel. Hier liegt das meiste Land der Erde.',
      'La mitad norte. Aquí está casi toda la tierra firme.',
      'La moitié nord. C’est là que se trouve la plus grande partie des terres.',
    ],
  },
  southHalf: {
    name: ['The southern half', 'Die Südhalbkugel', 'La mitad sur', 'La moitié sud'],
    fact: [
      'The southern half. When it is winter in the north, it is summer here.',
      'Die Südhalbkugel. Wenn im Norden Winter ist, ist hier Sommer.',
      'La mitad sur. Cuando en el norte es invierno, aquí es verano.',
      'La moitié sud. Quand c’est l’hiver au nord, c’est l’été ici.',
    ],
  },
};

export const RIDDLE_TEXTS: Readonly<Record<Riddle, Words>> = {
  southOfEurope: [
    'The continent south of Europe',
    'Der Kontinent südlich von Europa',
    'El continente al sur de Europa',
    'Le continent au sud de l’Europe',
  ],
  eastOfEurope: [
    'The continent east of Europe',
    'Der Kontinent östlich von Europa',
    'El continente al este de Europa',
    'Le continent à l’est de l’Europe',
  ],
  southOfNorthAmerica: [
    'The continent south of North America',
    'Der Kontinent südlich von Nordamerika',
    'El continente al sur de América del Norte',
    'Le continent au sud de l’Amérique du Nord',
  ],
  northOfSouthAmerica: [
    'The continent north of South America',
    'Der Kontinent nördlich von Südamerika',
    'El continente al norte de América del Sur',
    'Le continent au nord de l’Amérique du Sud',
  ],
  southEastOfAsia: [
    'The continent south-east of Asia',
    'Der Kontinent südöstlich von Asien',
    'El continente al sureste de Asia',
    'Le continent au sud-est de l’Asie',
  ],
  farthestSouth: [
    'The continent farthest south',
    'Der südlichste Kontinent',
    'El continente que está más al sur',
    'Le continent le plus au sud',
  ],
  westOfAsia: [
    'The continent west of Asia',
    'Der Kontinent westlich von Asien',
    'El continente al oeste de Asia',
    'Le continent à l’ouest de l’Asie',
  ],
  westOfAfrica: [
    'The ocean west of Africa',
    'Der Ozean westlich von Afrika',
    'El océano al oeste de África',
    'L’océan à l’ouest de l’Afrique',
  ],
  eastOfAfrica: [
    'The ocean east of Africa',
    'Der Ozean östlich von Afrika',
    'El océano al este de África',
    'L’océan à l’est de l’Afrique',
  ],
  westOfAmerica: [
    'The ocean west of South America',
    'Der Ozean westlich von Südamerika',
    'El océano al oeste de América del Sur',
    'L’océan à l’ouest de l’Amérique du Sud',
  ],
  eastOfAmerica: [
    'The ocean east of North America',
    'Der Ozean östlich von Nordamerika',
    'El océano al este de América del Norte',
    'L’océan à l’est de l’Amérique du Nord',
  ],
  northOfEurope: [
    'The ocean right in the north',
    'Der Ozean ganz im Norden',
    'El océano que está al norte del todo',
    'L’océan tout au nord',
  ],
  betweenAfricaAustralia: [
    'The ocean between Africa and Australia',
    'Der Ozean zwischen Afrika und Australien',
    'El océano entre África y Australia',
    'L’océan entre l’Afrique et l’Australie',
  ],
  betweenAsiaAmerica: [
    'The ocean between Asia and North America',
    'Der Ozean zwischen Asien und Nordamerika',
    'El océano entre Asia y América del Norte',
    'L’océan entre l’Asie et l’Amérique du Nord',
  ],
};

/** `a` completes "Look, …!", and `fact` is told when this was what the order asked for. */
export const SUBJECTS: Readonly<
  Record<Subject, { readonly name: Words; readonly a: Words; readonly fact?: Words }>
> = {
  lion: {
    name: ['Lion', 'Löwe', 'León', 'Lion'],
    a: ['a lion', 'ein Löwe', 'un león', 'un lion'],
    fact: [
      'Most lions live in Africa, in big families.',
      'Die meisten Löwen leben in Afrika, in großen Familien.',
      'Casi todos los leones viven en África, en grandes familias.',
      'La plupart des lions vivent en Afrique, en grandes familles.',
    ],
  },
  giraffe: {
    name: ['Giraffe', 'Giraffe', 'Jirafa', 'Girafe'],
    a: ['a giraffe', 'eine Giraffe', 'una jirafa', 'une girafe'],
    fact: [
      'Giraffes live in Africa. No animal is taller.',
      'Giraffen leben in Afrika. Kein Tier ist höher.',
      'Las jirafas viven en África. Ningún animal es más alto.',
      'Les girafes vivent en Afrique. Aucun animal n’est plus grand.',
    ],
  },
  zebra: {
    name: ['Zebra', 'Zebra', 'Cebra', 'Zèbre'],
    a: ['a zebra', 'ein Zebra', 'una cebra', 'un zèbre'],
    fact: [
      'Zebras live in Africa. No two have the same stripes.',
      'Zebras leben in Afrika. Keine zwei haben die gleichen Streifen.',
      'Las cebras viven en África. No hay dos con las mismas rayas.',
      'Les zèbres vivent en Afrique. Aucun n’a les mêmes rayures qu’un autre.',
    ],
  },
  gorilla: {
    name: ['Gorilla', 'Gorilla', 'Gorila', 'Gorille'],
    a: ['a gorilla', 'ein Gorilla', 'un gorila', 'un gorille'],
    fact: [
      'Gorillas live in the forests of Africa. They build a new nest every evening.',
      'Gorillas leben in den Wäldern Afrikas. Jeden Abend bauen sie sich ein neues Nest.',
      'Los gorilas viven en las selvas de África. Cada noche se hacen un nido nuevo.',
      'Les gorilles vivent dans les forêts d’Afrique. Chaque soir, ils se font un nouveau nid.',
    ],
  },
  lemur: {
    name: ['Lemur', 'Lemur', 'Lémur', 'Lémurien'],
    a: ['a lemur', 'ein Lemur', 'un lémur', 'un lémurien'],
    fact: [
      'Lemurs are at home on Madagascar, a big island that belongs to Africa.',
      'Lemuren sind auf Madagaskar zu Hause, einer großen Insel, die zu Afrika gehört.',
      'Los lémures viven en Madagascar, una isla grande de África.',
      'Les lémuriens vivent à Madagascar, une grande île d’Afrique.',
    ],
  },
  panda: {
    name: ['Panda', 'Panda', 'Panda', 'Panda'],
    a: ['a panda', 'ein Panda', 'un panda', 'un panda'],
    fact: [
      'Pandas live in Asia, in the mountains of China. They eat bamboo nearly all day.',
      'Pandas leben in Asien, in den Bergen von China. Sie fressen fast den ganzen Tag Bambus.',
      'Los pandas viven en Asia, en las montañas de China. Comen bambú casi todo el día.',
      'Les pandas vivent en Asie, dans les montagnes de Chine. Ils mangent du bambou presque toute la journée.',
    ],
  },
  tiger: {
    name: ['Tiger', 'Tiger', 'Tigre', 'Tigre'],
    a: ['a tiger', 'ein Tiger', 'un tigre', 'un tigre'],
    fact: [
      'Tigers live in Asia. They love to swim.',
      'Tiger leben in Asien. Sie schwimmen gern.',
      'Los tigres viven en Asia. Les encanta nadar.',
      'Les tigres vivent en Asie. Ils adorent nager.',
    ],
  },
  orangutan: {
    name: ['Orangutan', 'Orang-Utan', 'Orangután', 'Orang-outan'],
    a: ['an orangutan', 'ein Orang-Utan', 'un orangután', 'un orang-outan'],
    fact: [
      'Orangutans live in Asia, high up in the trees of Borneo and Sumatra.',
      'Orang-Utans leben in Asien, hoch in den Bäumen von Borneo und Sumatra.',
      'Los orangutanes viven en Asia, en lo alto de los árboles de Borneo y Sumatra.',
      'Les orangs-outans vivent en Asie, tout en haut des arbres de Bornéo et de Sumatra.',
    ],
  },
  ibex: {
    name: ['Alpine ibex', 'Alpensteinbock', 'Íbice de los Alpes', 'Bouquetin des Alpes'],
    a: ['an ibex', 'ein Steinbock', 'un íbice', 'un bouquetin'],
    fact: [
      'The Alpine ibex lives in Europe. It climbs the steepest rocks of the Alps.',
      'Der Alpensteinbock lebt in Europa. Er klettert auf die steilsten Felsen der Alpen.',
      'El íbice de los Alpes vive en Europa. Trepa por las rocas más empinadas.',
      'Le bouquetin des Alpes vit en Europe. Il grimpe sur les rochers les plus raides.',
    ],
  },
  bison: {
    name: ['Bison', 'Bison', 'Bisonte', 'Bison'],
    a: ['a bison', 'ein Bison', 'un bisonte', 'un bison'],
    fact: [
      'Most bison live on the wide grasslands of North America.',
      'Die meisten Bisons leben auf den weiten Wiesen von Nordamerika.',
      'Casi todos los bisontes viven en las grandes praderas de América del Norte.',
      'La plupart des bisons vivent dans les grandes prairies d’Amérique du Nord.',
    ],
  },
  prairiedog: {
    name: ['Prairie dog', 'Präriehund', 'Perrito de la pradera', 'Chien de prairie'],
    a: ['a prairie dog', 'ein Präriehund', 'un perrito de la pradera', 'un chien de prairie'],
    fact: [
      'Prairie dogs live in North America, in whole towns under the ground.',
      'Präriehunde leben in Nordamerika, in ganzen Städten unter der Erde.',
      'Los perritos de la pradera viven en América del Norte, en ciudades bajo tierra.',
      'Les chiens de prairie vivent en Amérique du Nord, dans de vraies villes sous la terre.',
    ],
  },
  llama: {
    name: ['Llama', 'Lama', 'Llama', 'Lama'],
    a: ['a llama', 'ein Lama', 'una llama', 'un lama'],
    fact: [
      'Llamas come from South America, from the high mountains of the Andes.',
      'Lamas kommen aus Südamerika, aus den hohen Bergen der Anden.',
      'Las llamas vienen de América del Sur, de las altas montañas de los Andes.',
      'Les lamas viennent d’Amérique du Sud, des hautes montagnes des Andes.',
    ],
  },
  capybara: {
    name: ['Capybara', 'Capybara', 'Capibara', 'Capybara'],
    a: ['a capybara', 'ein Capybara', 'un capibara', 'un capybara'],
    fact: [
      'Capybaras live in South America. They look like giant guinea pigs.',
      'Capybaras leben in Südamerika. Sie sehen aus wie riesige Meerschweinchen.',
      'Los capibaras viven en América del Sur. Parecen cobayas gigantes.',
      'Les capybaras vivent en Amérique du Sud. On dirait des cochons d’Inde géants.',
    ],
  },
  kangaroo: {
    name: ['Kangaroo', 'Känguru', 'Canguro', 'Kangourou'],
    a: ['a kangaroo', 'ein Känguru', 'un canguro', 'un kangourou'],
    fact: [
      'Kangaroos live in Australia. The baby rides in its mother’s pouch.',
      'Kängurus leben in Australien. Das Baby reist im Beutel der Mutter mit.',
      'Los canguros viven en Australia. La cría viaja en la bolsa de su madre.',
      'Les kangourous vivent en Australie. Le bébé voyage dans la poche de sa mère.',
    ],
  },
  koala: {
    name: ['Koala', 'Koala', 'Koala', 'Koala'],
    a: ['a koala', 'ein Koala', 'un koala', 'un koala'],
    fact: [
      'Koalas live in Australia. They sleep for most of the day.',
      'Koalas leben in Australien. Sie schlafen fast den ganzen Tag.',
      'Los koalas viven en Australia. Duermen casi todo el día.',
      'Les koalas vivent en Australie. Ils dorment presque toute la journée.',
    ],
  },
  penguin: {
    name: ['Emperor penguin', 'Kaiserpinguin', 'Pingüino emperador', 'Manchot empereur'],
    a: ['an emperor penguin', 'ein Kaiserpinguin', 'un pingüino emperador', 'un manchot empereur'],
    fact: [
      'Emperor penguins live in Antarctica. The father keeps the egg warm on his feet.',
      'Kaiserpinguine leben in der Antarktis. Der Vater wärmt das Ei auf seinen Füßen.',
      'Los pingüinos emperador viven en la Antártida. El padre calienta el huevo sobre sus patas.',
      'Les manchots empereurs vivent en Antarctique. Le père garde l’œuf au chaud sur ses pattes.',
    ],
  },
  polarbear: {
    name: ['Polar bear', 'Eisbär', 'Oso polar', 'Ours blanc'],
    a: ['a polar bear', 'ein Eisbär', 'un oso polar', 'un ours blanc'],
    fact: [
      'Polar bears live in the Arctic, right at the top of the globe.',
      'Eisbären leben in der Arktis, ganz oben auf dem Globus.',
      'Los osos polares viven en el Ártico, arriba del todo en el globo.',
      'Les ours blancs vivent dans l’Arctique, tout en haut du globe.',
    ],
  },
  walrus: {
    name: ['Walrus', 'Walross', 'Morsa', 'Morse'],
    a: ['a walrus', 'ein Walross', 'una morsa', 'un morse'],
    fact: [
      'Walruses live in the Arctic. Their tusks help them climb onto the ice.',
      'Walrosse leben in der Arktis. Mit ihren Stoßzähnen ziehen sie sich aufs Eis.',
      'Las morsas viven en el Ártico. Sus colmillos las ayudan a subir al hielo.',
      'Les morses vivent dans l’Arctique. Leurs défenses les aident à monter sur la glace.',
    ],
  },
  whale: {
    name: ['Blue whale', 'Blauwal', 'Ballena azul', 'Baleine bleue'],
    a: ['a blue whale', 'ein Blauwal', 'una ballena azul', 'une baleine bleue'],
    fact: [
      'The blue whale swims through the great oceans. It is the biggest animal of all.',
      'Der Blauwal schwimmt durch die großen Ozeane. Er ist das größte Tier von allen.',
      'La ballena azul nada por los grandes océanos. Es el animal más grande de todos.',
      'La baleine bleue nage dans les grands océans. C’est le plus gros animal de tous.',
    ],
  },
  eiffel: {
    name: ['Eiffel Tower', 'Eiffelturm', 'Torre Eiffel', 'Tour Eiffel'],
    a: ['the Eiffel Tower', 'der Eiffelturm', 'la Torre Eiffel', 'la tour Eiffel'],
    fact: [
      'The Eiffel Tower stands in Paris, in France. It is made of iron.',
      'Der Eiffelturm steht in Paris, in Frankreich. Er ist aus Eisen.',
      'La Torre Eiffel está en París, en Francia. Es de hierro.',
      'La tour Eiffel se trouve à Paris, en France. Elle est en fer.',
    ],
  },
  bigben: {
    name: ['Big Ben', 'Big Ben', 'Big Ben', 'Big Ben'],
    a: ['Big Ben', 'Big Ben', 'el Big Ben', 'Big Ben'],
    fact: [
      'Big Ben stands in London. It is really the name of the bell in the tower.',
      'Big Ben steht in London. Eigentlich heißt so die Glocke im Turm.',
      'El Big Ben está en Londres. En realidad así se llama la campana de la torre.',
      'Big Ben est à Londres. En fait, c’est le nom de la cloche dans la tour.',
    ],
  },
  colosseum: {
    name: ['Colosseum', 'Kolosseum', 'Coliseo', 'Colisée'],
    a: ['the Colosseum', 'das Kolosseum', 'el Coliseo', 'le Colisée'],
    fact: [
      'The Colosseum stands in Rome, in Italy. It is almost 2,000 years old.',
      'Das Kolosseum steht in Rom, in Italien. Es ist fast 2000 Jahre alt.',
      'El Coliseo está en Roma, en Italia. Tiene casi 2000 años.',
      'Le Colisée se trouve à Rome, en Italie. Il a presque 2 000 ans.',
    ],
  },
  gate: {
    name: [
      'Brandenburg Gate',
      'Brandenburger Tor',
      'Puerta de Brandeburgo',
      'Porte de Brandebourg',
    ],
    a: [
      'the Brandenburg Gate',
      'das Brandenburger Tor',
      'la Puerta de Brandeburgo',
      'la porte de Brandebourg',
    ],
    fact: [
      'The Brandenburg Gate stands in Berlin, in Germany. Four horses pull a chariot on top.',
      'Das Brandenburger Tor steht in Berlin, in Deutschland. Oben ziehen vier Pferde einen Wagen.',
      'La Puerta de Brandeburgo está en Berlín, en Alemania. Arriba, cuatro caballos tiran de un carro.',
      'La porte de Brandebourg se trouve à Berlin, en Allemagne. Tout en haut, quatre chevaux tirent un char.',
    ],
  },
  pyramids: {
    name: ['Pyramids of Giza', 'Pyramiden von Gizeh', 'Pirámides de Guiza', 'Pyramides de Gizeh'],
    a: ['the pyramids', 'die Pyramiden', 'las pirámides', 'les pyramides'],
    fact: [
      'The pyramids stand in Egypt, in Africa. They are more than 4,000 years old.',
      'Die Pyramiden stehen in Ägypten, in Afrika. Sie sind über 4000 Jahre alt.',
      'Las pirámides están en Egipto, en África. Tienen más de 4000 años.',
      'Les pyramides se trouvent en Égypte, en Afrique. Elles ont plus de 4 000 ans.',
    ],
  },
  kili: {
    name: ['Kilimanjaro', 'Kilimandscharo', 'Kilimanjaro', 'Kilimandjaro'],
    a: ['Kilimanjaro', 'der Kilimandscharo', 'el Kilimanjaro', 'le Kilimandjaro'],
    fact: [
      'Kilimanjaro is the highest mountain in Africa. There is ice on its top.',
      'Der Kilimandscharo ist der höchste Berg Afrikas. Ganz oben liegt Eis.',
      'El Kilimanjaro es la montaña más alta de África. En la cima hay hielo.',
      'Le Kilimandjaro est la plus haute montagne d’Afrique. Il y a de la glace au sommet.',
    ],
  },
  taj: {
    name: ['Taj Mahal', 'Taj Mahal', 'Taj Mahal', 'Taj Mahal'],
    a: ['the Taj Mahal', 'das Taj Mahal', 'el Taj Mahal', 'le Taj Mahal'],
    fact: [
      'The Taj Mahal stands in India, in Asia. It is built of white marble.',
      'Das Taj Mahal steht in Indien, in Asien. Es ist aus weißem Marmor.',
      'El Taj Mahal está en la India, en Asia. Es de mármol blanco.',
      'Le Taj Mahal se trouve en Inde, en Asie. Il est en marbre blanc.',
    ],
  },
  wall: {
    name: [
      'Great Wall of China',
      'Chinesische Mauer',
      'Gran Muralla china',
      'Grande Muraille de Chine',
    ],
    a: [
      'the Great Wall of China',
      'die Chinesische Mauer',
      'la Gran Muralla china',
      'la Grande Muraille de Chine',
    ],
    fact: [
      'The Great Wall winds over the mountains of China, in Asia.',
      'Die Chinesische Mauer schlängelt sich über die Berge von China, in Asien.',
      'La Gran Muralla serpentea por las montañas de China, en Asia.',
      'La Grande Muraille serpente sur les montagnes de Chine, en Asie.',
    ],
  },
  liberty: {
    name: [
      'Statue of Liberty',
      'Freiheitsstatue',
      'Estatua de la Libertad',
      'Statue de la Liberté',
    ],
    a: [
      'the Statue of Liberty',
      'die Freiheitsstatue',
      'la Estatua de la Libertad',
      'la statue de la Liberté',
    ],
    fact: [
      'The Statue of Liberty stands in New York, in North America. She came there by ship, in pieces.',
      'Die Freiheitsstatue steht in New York, in Nordamerika. Sie kam in Einzelteilen mit dem Schiff.',
      'La Estatua de la Libertad está en Nueva York, en América del Norte. Llegó en barco, a piezas.',
      'La statue de la Liberté est à New York, en Amérique du Nord. Elle est arrivée en morceaux, par bateau.',
    ],
  },
  machu: {
    name: ['Machu Picchu', 'Machu Picchu', 'Machu Picchu', 'Machu Picchu'],
    a: ['Machu Picchu', 'Machu Picchu', 'Machu Picchu', 'le Machu Picchu'],
    fact: [
      'Machu Picchu is a town of the Inca, high up in the mountains of Peru, in South America.',
      'Machu Picchu ist eine Stadt der Inka, hoch in den Bergen von Peru, in Südamerika.',
      'Machu Picchu es una ciudad de los incas, en lo alto de las montañas del Perú, en América del Sur.',
      'Le Machu Picchu est une cité des Incas, tout en haut des montagnes du Pérou, en Amérique du Sud.',
    ],
  },
  boat: {
    name: ['Sailing boat', 'Segelboot', 'Velero', 'Voilier'],
    a: ['a sailing boat', 'ein Segelboot', 'un velero', 'un voilier'],
  },
  fox: {
    name: ['Fox', 'Fuchs', 'Zorro', 'Renard'],
    a: ['a fox', 'ein Fuchs', 'un zorro', 'un renard'],
  },
  camel: {
    name: ['Camel', 'Kamel', 'Camello', 'Chameau'],
    a: ['a camel', 'ein Kamel', 'un camello', 'un chameau'],
  },
  case: {
    name: [
      'The beeping suitcase',
      'Der piepsende Koffer',
      'La maleta que pita',
      'La valise qui bipe',
    ],
    a: ['a suitcase', 'ein Koffer', 'una maleta', 'une valise'],
  },
  parcel: {
    name: ['Parcel', 'Paket', 'Paquete', 'Colis'],
    a: ['a parcel', 'ein Paket', 'un paquete', 'un colis'],
  },
};

export type Asked = (typeof BIG_COUNTRIES)[number] | (typeof EUROPEANS)[number];
/** `at` ends the sentence "You are …". */
export const COUNTRIES: Readonly<Record<Country, { readonly name: Words; readonly at: Words }>> = {
  de: {
    name: ['Germany', 'Deutschland', 'Alemania', 'Allemagne'],
    at: ['in Germany', 'in Deutschland', 'en Alemania', 'en Allemagne'],
  },
  fr: {
    name: ['France', 'Frankreich', 'Francia', 'France'],
    at: ['in France', 'in Frankreich', 'en Francia', 'en France'],
  },
  es: {
    name: ['Spain', 'Spanien', 'España', 'Espagne'],
    at: ['in Spain', 'in Spanien', 'en España', 'en Espagne'],
  },
  it: {
    name: ['Italy', 'Italien', 'Italia', 'Italie'],
    at: ['in Italy', 'in Italien', 'en Italia', 'en Italie'],
  },
  gb: {
    name: ['United Kingdom', 'Großbritannien', 'Reino Unido', 'Royaume-Uni'],
    at: ['in the United Kingdom', 'in Großbritannien', 'en el Reino Unido', 'au Royaume-Uni'],
  },
  pl: {
    name: ['Poland', 'Polen', 'Polonia', 'Pologne'],
    at: ['in Poland', 'in Polen', 'en Polonia', 'en Pologne'],
  },
  no: {
    name: ['Norway', 'Norwegen', 'Noruega', 'Norvège'],
    at: ['in Norway', 'in Norwegen', 'en Noruega', 'en Norvège'],
  },
  se: {
    name: ['Sweden', 'Schweden', 'Suecia', 'Suède'],
    at: ['in Sweden', 'in Schweden', 'en Suecia', 'en Suède'],
  },
  fi: {
    name: ['Finland', 'Finnland', 'Finlandia', 'Finlande'],
    at: ['in Finland', 'in Finnland', 'en Finlandia', 'en Finlande'],
  },
  gr: {
    name: ['Greece', 'Griechenland', 'Grecia', 'Grèce'],
    at: ['in Greece', 'in Griechenland', 'en Grecia', 'en Grèce'],
  },
  pt: {
    name: ['Portugal', 'Portugal', 'Portugal', 'Portugal'],
    at: ['in Portugal', 'in Portugal', 'en Portugal', 'au Portugal'],
  },
  ie: {
    name: ['Ireland', 'Irland', 'Irlanda', 'Irlande'],
    at: ['in Ireland', 'in Irland', 'en Irlanda', 'en Irlande'],
  },
  at: {
    name: ['Austria', 'Österreich', 'Austria', 'Autriche'],
    at: ['in Austria', 'in Österreich', 'en Austria', 'en Autriche'],
  },
  ch: {
    name: ['Switzerland', 'Schweiz', 'Suiza', 'Suisse'],
    at: ['in Switzerland', 'in der Schweiz', 'en Suiza', 'en Suisse'],
  },
  is: {
    name: ['Iceland', 'Island', 'Islandia', 'Islande'],
    at: ['in Iceland', 'in Island', 'en Islandia', 'en Islande'],
  },
  nl: {
    name: ['Netherlands', 'Niederlande', 'Países Bajos', 'Pays-Bas'],
    at: ['in the Netherlands', 'in den Niederlanden', 'en los Países Bajos', 'aux Pays-Bas'],
  },
  dk: {
    name: ['Denmark', 'Dänemark', 'Dinamarca', 'Danemark'],
    at: ['in Denmark', 'in Dänemark', 'en Dinamarca', 'au Danemark'],
  },
  be: {
    name: ['Belgium', 'Belgien', 'Bélgica', 'Belgique'],
    at: ['in Belgium', 'in Belgien', 'en Bélgica', 'en Belgique'],
  },
  cz: {
    name: ['Czechia', 'Tschechien', 'Chequia', 'Tchéquie'],
    at: ['in Czechia', 'in Tschechien', 'en Chequia', 'en Tchéquie'],
  },
  hu: {
    name: ['Hungary', 'Ungarn', 'Hungría', 'Hongrie'],
    at: ['in Hungary', 'in Ungarn', 'en Hungría', 'en Hongrie'],
  },
  ro: {
    name: ['Romania', 'Rumänien', 'Rumanía', 'Roumanie'],
    at: ['in Romania', 'in Rumänien', 'en Rumanía', 'en Roumanie'],
  },
  bg: {
    name: ['Bulgaria', 'Bulgarien', 'Bulgaria', 'Bulgarie'],
    at: ['in Bulgaria', 'in Bulgarien', 'en Bulgaria', 'en Bulgarie'],
  },
  hr: {
    name: ['Croatia', 'Kroatien', 'Croacia', 'Croatie'],
    at: ['in Croatia', 'in Kroatien', 'en Croacia', 'en Croatie'],
  },
  ca: {
    name: ['Canada', 'Kanada', 'Canadá', 'Canada'],
    at: ['in Canada', 'in Kanada', 'en Canadá', 'au Canada'],
  },
  us: {
    name: ['USA', 'USA', 'Estados Unidos', 'États-Unis'],
    at: ['in the USA', 'in den USA', 'en Estados Unidos', 'aux États-Unis'],
  },
  mx: {
    name: ['Mexico', 'Mexiko', 'México', 'Mexique'],
    at: ['in Mexico', 'in Mexiko', 'en México', 'au Mexique'],
  },
  br: {
    name: ['Brazil', 'Brasilien', 'Brasil', 'Brésil'],
    at: ['in Brazil', 'in Brasilien', 'en Brasil', 'au Brésil'],
  },
  ar: {
    name: ['Argentina', 'Argentinien', 'Argentina', 'Argentine'],
    at: ['in Argentina', 'in Argentinien', 'en Argentina', 'en Argentine'],
  },
  au: {
    name: ['Australia', 'Australien', 'Australia', 'Australie'],
    at: ['in Australia', 'in Australien', 'en Australia', 'en Australie'],
  },
  jp: {
    name: ['Japan', 'Japan', 'Japón', 'Japon'],
    at: ['in Japan', 'in Japan', 'en Japón', 'au Japon'],
  },
  mg: {
    name: ['Madagascar', 'Madagaskar', 'Madagascar', 'Madagascar'],
    at: ['on Madagascar', 'auf Madagaskar', 'en Madagascar', 'à Madagascar'],
  },
  eg: {
    name: ['Egypt', 'Ägypten', 'Egipto', 'Égypte'],
    at: ['in Egypt', 'in Ägypten', 'en Egipto', 'en Égypte'],
  },
  za: {
    name: ['South Africa', 'Südafrika', 'Sudáfrica', 'Afrique du Sud'],
    at: ['in South Africa', 'in Südafrika', 'en Sudáfrica', 'en Afrique du Sud'],
  },
  in: {
    name: ['India', 'Indien', 'India', 'Inde'],
    at: ['in India', 'in Indien', 'en la India', 'en Inde'],
  },
  cn: {
    name: ['China', 'China', 'China', 'Chine'],
    at: ['in China', 'in China', 'en China', 'en Chine'],
  },
};

/** What Ria tells when a country is found, by its name or by its flag. */
export const COUNTRY_FACTS: Readonly<Record<Asked | 'be', Words>> = {
  ca: [
    'Canada! The flag has a maple leaf on it.',
    'Kanada! Auf der Flagge ist ein Ahornblatt.',
    '¡Canadá! En la bandera hay una hoja de arce.',
    'Le Canada ! Sur son drapeau, il y a une feuille d’érable.',
  ],
  us: [
    'The USA! The flag has one star for every state.',
    'Die USA! Auf der Flagge ist für jeden Bundesstaat ein Stern.',
    '¡Estados Unidos! En la bandera hay una estrella por cada estado.',
    'Les États-Unis ! Sur leur drapeau, il y a une étoile pour chaque État.',
  ],
  mx: [
    'Mexico! This is where maize first came from.',
    'Mexiko! Von hier kommt der Mais.',
    '¡México! De aquí viene el maíz.',
    'Le Mexique ! C’est de là que vient le maïs.',
  ],
  br: [
    'Brazil, the biggest country in South America!',
    'Brasilien, das größte Land in Südamerika!',
    '¡Brasil, el país más grande de América del Sur!',
    'Le Brésil, le plus grand pays d’Amérique du Sud !',
  ],
  ar: [
    'Argentina! It reaches a very long way south.',
    'Argentinien! Es reicht sehr weit in den Süden.',
    '¡Argentina! Llega muy lejos hacia el sur.',
    'L’Argentine ! Elle descend très loin vers le sud.',
  ],
  au: [
    'Australia! Kangaroos and koalas are at home here.',
    'Australien! Hier sind Kängurus und Koalas zu Hause.',
    '¡Australia! Aquí viven los canguros y los koalas.',
    'L’Australie ! Les kangourous et les koalas y sont chez eux.',
  ],
  jp: [
    'Japan! It is made up of thousands of islands.',
    'Japan! Es besteht aus Tausenden von Inseln.',
    '¡Japón! Está formado por miles de islas.',
    'Le Japon ! Il est fait de milliers d’îles.',
  ],
  mg: [
    'Madagascar! Lemurs live on this island.',
    'Madagaskar! Auf dieser Insel leben Lemuren.',
    '¡Madagascar! En esta isla viven los lémures.',
    'Madagascar ! Des lémuriens vivent sur cette île.',
  ],
  eg: [
    'Egypt! The long river Nile flows through it.',
    'Ägypten! Hier fließt der lange Nil hindurch.',
    '¡Egipto! Lo cruza el largo río Nilo.',
    'L’Égypte ! Le Nil, un très long fleuve, la traverse.',
  ],
  za: [
    'South Africa! It lies right at the bottom of Africa.',
    'Südafrika! Es liegt ganz unten in Afrika.',
    '¡Sudáfrica! Está abajo del todo en África.',
    'L’Afrique du Sud ! Elle est tout en bas de l’Afrique.',
  ],
  in: [
    'India! Tigers and elephants live here.',
    'Indien! Hier leben Tiger und Elefanten.',
    '¡India! Aquí viven tigres y elefantes.',
    'L’Inde ! Des tigres et des éléphants y vivent.',
  ],
  cn: [
    'China! Pandas live here in the mountains.',
    'China! In den Bergen leben hier Pandas.',
    '¡China! En sus montañas viven pandas.',
    'La Chine ! Des pandas vivent dans ses montagnes.',
  ],
  de: [
    'Germany! It has nine neighbouring countries.',
    'Deutschland! Es hat neun Nachbarländer.',
    '¡Alemania! Tiene nueve países vecinos.',
    'L’Allemagne ! Elle a neuf pays voisins.',
  ],
  fr: [
    'France! On the map it almost has six corners.',
    'Frankreich! Auf der Karte hat es fast sechs Ecken.',
    '¡Francia! En el mapa casi tiene seis esquinas.',
    'La France ! Sur la carte, elle a presque six coins.',
  ],
  es: [
    'Spain! It has only two big neighbours: Portugal and France.',
    'Spanien! Es hat nur zwei große Nachbarn: Portugal und Frankreich.',
    '¡España! Solo tiene dos vecinos grandes: Portugal y Francia.',
    'L’Espagne ! Elle n’a que deux grands voisins : le Portugal et la France.',
  ],
  it: [
    'Italy! Can you see the boot?',
    'Italien! Siehst du den Stiefel?',
    '¡Italia! ¿Ves la bota?',
    'L’Italie ! Tu vois la botte ?',
  ],
  gb: [
    'The United Kingdom! Europe’s biggest island is part of it.',
    'Großbritannien! Die größte Insel Europas gehört dazu.',
    '¡El Reino Unido! Tiene la isla más grande de Europa.',
    'Le Royaume-Uni ! La plus grande île d’Europe en fait partie.',
  ],
  pl: [
    'Poland! In the north it lies on the Baltic Sea.',
    'Polen! Im Norden liegt es an der Ostsee.',
    '¡Polonia! Al norte está el mar Báltico.',
    'La Pologne ! Au nord, elle touche la mer Baltique.',
  ],
  no: [
    'Norway! Its long, narrow bays are called fjords.',
    'Norwegen! Die langen, schmalen Buchten heißen Fjorde.',
    '¡Noruega! Sus bahías largas y estrechas se llaman fiordos.',
    'La Norvège ! Ses longues baies étroites s’appellent des fjords.',
  ],
  se: [
    'Sweden! Many moose live in its forests.',
    'Schweden! In seinen Wäldern leben viele Elche.',
    '¡Suecia! En sus bosques viven muchos alces.',
    'La Suède ! Beaucoup d’élans vivent dans ses forêts.',
  ],
  fi: [
    'Finland! There are thousands and thousands of lakes here.',
    'Finnland! Hier gibt es Tausende und Abertausende Seen.',
    '¡Finlandia! Aquí hay miles y miles de lagos.',
    'La Finlande ! Il y a des milliers et des milliers de lacs.',
  ],
  gr: [
    'Greece! The very first Olympic Games were held here.',
    'Griechenland! Hier gab es die allerersten Olympischen Spiele.',
    '¡Grecia! Aquí fueron los primeros Juegos Olímpicos.',
    'La Grèce ! C’est là qu’ont eu lieu les tout premiers Jeux olympiques.',
  ],
  pt: [
    'Portugal! It lies right on the Atlantic.',
    'Portugal! Es liegt direkt am Atlantik.',
    '¡Portugal! Está junto al Atlántico.',
    'Le Portugal ! Il est juste au bord de l’Atlantique.',
  ],
  ie: [
    'Ireland! People call it the green island.',
    'Irland! Man nennt es die grüne Insel.',
    '¡Irlanda! La llaman la isla verde.',
    'L’Irlande ! On l’appelle l’île verte.',
  ],
  at: [
    'Austria! The Alps cover more than half of it.',
    'Österreich! Mehr als die Hälfte davon sind Alpen.',
    '¡Austria! Los Alpes ocupan más de la mitad.',
    'L’Autriche ! Les Alpes en couvrent plus de la moitié.',
  ],
  ch: [
    'Switzerland! It has four languages of its own.',
    'Die Schweiz! Hier gibt es vier Landessprachen.',
    '¡Suiza! Tiene cuatro idiomas propios.',
    'La Suisse ! Elle a quatre langues nationales.',
  ],
  is: [
    'Iceland! There are volcanoes and glaciers here.',
    'Island! Hier gibt es Vulkane und Gletscher.',
    '¡Islandia! Aquí hay volcanes y glaciares.',
    'L’Islande ! Il y a des volcans et des glaciers.',
  ],
  nl: [
    'The Netherlands! Part of the land lies lower than the sea.',
    'Die Niederlande! Ein Teil des Landes liegt tiefer als das Meer.',
    '¡Los Países Bajos! Una parte está más baja que el mar.',
    'Les Pays-Bas ! Une partie du pays est plus basse que la mer.',
  ],
  dk: [
    'Denmark! It has hundreds of islands.',
    'Dänemark! Es hat Hunderte Inseln.',
    '¡Dinamarca! Tiene cientos de islas.',
    'Le Danemark ! Il a des centaines d’îles.',
  ],
  be: [
    'Belgium! It lies between France and the Netherlands.',
    'Belgien! Es liegt zwischen Frankreich und den Niederlanden.',
    '¡Bélgica! Está entre Francia y los Países Bajos.',
    'La Belgique ! Elle est entre la France et les Pays-Bas.',
  ],
};

/** The capital, and the sentence that ties it to its country. */
export const CAPITALS: Readonly<
  Record<WithCapital, { readonly name: Words; readonly fact: Words }>
> = {
  de: {
    name: ['Berlin', 'Berlin', 'Berlín', 'Berlin'],
    fact: [
      'Berlin is the capital of Germany.',
      'Berlin ist die Hauptstadt von Deutschland.',
      'Berlín es la capital de Alemania.',
      'Berlin est la capitale de l’Allemagne.',
    ],
  },
  fr: {
    name: ['Paris', 'Paris', 'París', 'Paris'],
    fact: [
      'Paris is the capital of France.',
      'Paris ist die Hauptstadt von Frankreich.',
      'París es la capital de Francia.',
      'Paris est la capitale de la France.',
    ],
  },
  es: {
    name: ['Madrid', 'Madrid', 'Madrid', 'Madrid'],
    fact: [
      'Madrid is the capital of Spain.',
      'Madrid ist die Hauptstadt von Spanien.',
      'Madrid es la capital de España.',
      'Madrid est la capitale de l’Espagne.',
    ],
  },
  it: {
    name: ['Rome', 'Rom', 'Roma', 'Rome'],
    fact: [
      'Rome is the capital of Italy.',
      'Rom ist die Hauptstadt von Italien.',
      'Roma es la capital de Italia.',
      'Rome est la capitale de l’Italie.',
    ],
  },
  gb: {
    name: ['London', 'London', 'Londres', 'Londres'],
    fact: [
      'London is the capital of the United Kingdom.',
      'London ist die Hauptstadt von Großbritannien.',
      'Londres es la capital del Reino Unido.',
      'Londres est la capitale du Royaume-Uni.',
    ],
  },
  pl: {
    name: ['Warsaw', 'Warschau', 'Varsovia', 'Varsovie'],
    fact: [
      'Warsaw is the capital of Poland.',
      'Warschau ist die Hauptstadt von Polen.',
      'Varsovia es la capital de Polonia.',
      'Varsovie est la capitale de la Pologne.',
    ],
  },
  no: {
    name: ['Oslo', 'Oslo', 'Oslo', 'Oslo'],
    fact: [
      'Oslo is the capital of Norway.',
      'Oslo ist die Hauptstadt von Norwegen.',
      'Oslo es la capital de Noruega.',
      'Oslo est la capitale de la Norvège.',
    ],
  },
  se: {
    name: ['Stockholm', 'Stockholm', 'Estocolmo', 'Stockholm'],
    fact: [
      'Stockholm is the capital of Sweden.',
      'Stockholm ist die Hauptstadt von Schweden.',
      'Estocolmo es la capital de Suecia.',
      'Stockholm est la capitale de la Suède.',
    ],
  },
  fi: {
    name: ['Helsinki', 'Helsinki', 'Helsinki', 'Helsinki'],
    fact: [
      'Helsinki is the capital of Finland.',
      'Helsinki ist die Hauptstadt von Finnland.',
      'Helsinki es la capital de Finlandia.',
      'Helsinki est la capitale de la Finlande.',
    ],
  },
  gr: {
    name: ['Athens', 'Athen', 'Atenas', 'Athènes'],
    fact: [
      'Athens is the capital of Greece.',
      'Athen ist die Hauptstadt von Griechenland.',
      'Atenas es la capital de Grecia.',
      'Athènes est la capitale de la Grèce.',
    ],
  },
  pt: {
    name: ['Lisbon', 'Lissabon', 'Lisboa', 'Lisbonne'],
    fact: [
      'Lisbon is the capital of Portugal.',
      'Lissabon ist die Hauptstadt von Portugal.',
      'Lisboa es la capital de Portugal.',
      'Lisbonne est la capitale du Portugal.',
    ],
  },
  ie: {
    name: ['Dublin', 'Dublin', 'Dublín', 'Dublin'],
    fact: [
      'Dublin is the capital of Ireland.',
      'Dublin ist die Hauptstadt von Irland.',
      'Dublín es la capital de Irlanda.',
      'Dublin est la capitale de l’Irlande.',
    ],
  },
  at: {
    name: ['Vienna', 'Wien', 'Viena', 'Vienne'],
    fact: [
      'Vienna is the capital of Austria.',
      'Wien ist die Hauptstadt von Österreich.',
      'Viena es la capital de Austria.',
      'Vienne est la capitale de l’Autriche.',
    ],
  },
  is: {
    name: ['Reykjavik', 'Reykjavík', 'Reikiavik', 'Reykjavik'],
    fact: [
      'Reykjavik is the capital of Iceland.',
      'Reykjavík ist die Hauptstadt von Island.',
      'Reikiavik es la capital de Islandia.',
      'Reykjavik est la capitale de l’Islande.',
    ],
  },
  nl: {
    name: ['Amsterdam', 'Amsterdam', 'Ámsterdam', 'Amsterdam'],
    fact: [
      'Amsterdam is the capital of the Netherlands.',
      'Amsterdam ist die Hauptstadt der Niederlande.',
      'Ámsterdam es la capital de los Países Bajos.',
      'Amsterdam est la capitale des Pays-Bas.',
    ],
  },
  dk: {
    name: ['Copenhagen', 'Kopenhagen', 'Copenhague', 'Copenhague'],
    fact: [
      'Copenhagen is the capital of Denmark.',
      'Kopenhagen ist die Hauptstadt von Dänemark.',
      'Copenhague es la capital de Dinamarca.',
      'Copenhague est la capitale du Danemark.',
    ],
  },
};

export const WAYS: Readonly<Record<Compass, Words>> = {
  n: ['Farther north!', 'Weiter nach Norden!', '¡Más al norte!', 'Plus au nord !'],
  ne: ['Farther north-east!', 'Weiter nach Nordosten!', '¡Más al noreste!', 'Plus au nord-est !'],
  e: ['Farther east!', 'Weiter nach Osten!', '¡Más al este!', 'Plus à l’est !'],
  se: ['Farther south-east!', 'Weiter nach Südosten!', '¡Más al sureste!', 'Plus au sud-est !'],
  s: ['Farther south!', 'Weiter nach Süden!', '¡Más al sur!', 'Plus au sud !'],
  sw: ['Farther south-west!', 'Weiter nach Südwesten!', '¡Más al suroeste!', 'Plus au sud-ouest !'],
  w: ['Farther west!', 'Weiter nach Westen!', '¡Más al oeste!', 'Plus à l’ouest !'],
  nw: [
    'Farther north-west!',
    'Weiter nach Nordwesten!',
    '¡Más al noroeste!',
    'Plus au nord-ouest !',
  ],
};
