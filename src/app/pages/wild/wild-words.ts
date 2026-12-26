import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { KindId } from './wild-kinds';

/**
 * The names of the plants and animals. `the` is one of them, `them` are all of them. Sentences only ever
 * need these forms: in German the plural is the same as subject and object; where a plant has no plural,
 * `food` says it as an object.
 */
export interface KindWords {
  readonly name: string;
  readonly the: string;
  readonly many: string;
  readonly them: string;
  readonly food?: string;
  /** A plant whose name stays singular: "the grass is gone". */
  readonly mass?: true;
}
const w = (name: string, the: string, many: string, them: string): KindWords => ({
  name,
  the,
  many,
  them,
});
const mass = (name: string, the: string, food?: string): KindWords => ({
  name,
  the,
  // Without its article, as in "come trébol".
  many: the.replace(/^(?:\p{L}+ |l’)/u, ''),
  them: the,
  mass: true,
  ...(food ? { food } : {}),
});
type Words = Readonly<Record<KindId, KindWords>>;

/** English names are regular but for a few. */
const e = (name: string, many = `${name}s`): KindWords => {
  const [one, all] = [name.toLowerCase(), many.toLowerCase()];
  return w(name, `the ${one}`, all, `the ${all}`);
};
const en: Words = {
  algae: { ...e('Algae', 'Algae'), the: 'the algae' },
  flea: e('Water flea'),
  stickleback: e('Stickleback'),
  heron: e('Heron'),
  kingfisher: e('Kingfisher'),
  grass: mass('Grass', 'the grass'),
  grasshopper: e('Grasshopper'),
  frog: e('Frog'),
  snake: e('Grass snake'),
  clover: mass('Clover', 'the clover'),
  hare: e('Hare'),
  mouse: e('Mouse', 'Mice'),
  fox: e('Fox', 'Foxes'),
  owl: e('Barn owl'),
  oakleaf: e('Oak leaf', 'Oak leaves'),
  caterpillar: e('Caterpillar'),
  tit: e('Blue tit'),
  sparrowhawk: e('Sparrowhawk'),
  hazelnut: e('Hazelnut'),
  squirrel: e('Squirrel'),
  marten: e('Marten'),
  krill: w('Krill', 'the krill', 'krill', 'the krill'),
  herring: e('Herring', 'Herrings'),
  gannet: e('Gannet'),
  kelp: mass('Kelp', 'the kelp'),
  urchin: e('Sea urchin'),
  otter: e('Sea otter'),
  zebra: e('Zebra'),
  gazelle: e('Gazelle'),
  lion: e('Lion'),
  penguin: e('Penguin'),
  orca: e('Orca'),
};
const de: Words = {
  algae: w('Alge', 'die Alge', 'Algen', 'die Algen'),
  flea: w('Wasserfloh', 'der Wasserfloh', 'Wasserflöhe', 'die Wasserflöhe'),
  stickleback: w('Stichling', 'der Stichling', 'Stichlinge', 'die Stichlinge'),
  heron: w('Reiher', 'der Reiher', 'Reiher', 'die Reiher'),
  kingfisher: w('Eisvogel', 'der Eisvogel', 'Eisvögel', 'die Eisvögel'),
  grass: mass('Gras', 'das Gras'),
  grasshopper: w('Heuschrecke', 'die Heuschrecke', 'Heuschrecken', 'die Heuschrecken'),
  frog: w('Frosch', 'der Frosch', 'Frösche', 'die Frösche'),
  snake: w('Ringelnatter', 'die Ringelnatter', 'Ringelnattern', 'die Ringelnattern'),
  clover: mass('Klee', 'der Klee', 'den Klee'),
  hare: w('Hase', 'der Hase', 'Hasen', 'die Hasen'),
  mouse: w('Maus', 'die Maus', 'Mäuse', 'die Mäuse'),
  fox: w('Fuchs', 'der Fuchs', 'Füchse', 'die Füchse'),
  owl: w('Schleiereule', 'die Schleiereule', 'Schleiereulen', 'die Schleiereulen'),
  oakleaf: w('Eichenblatt', 'das Eichenblatt', 'Eichenblätter', 'die Eichenblätter'),
  caterpillar: w('Raupe', 'die Raupe', 'Raupen', 'die Raupen'),
  tit: w('Blaumeise', 'die Blaumeise', 'Blaumeisen', 'die Blaumeisen'),
  sparrowhawk: w('Sperber', 'der Sperber', 'Sperber', 'die Sperber'),
  hazelnut: w('Haselnuss', 'die Haselnuss', 'Haselnüsse', 'die Haselnüsse'),
  squirrel: w('Eichhörnchen', 'das Eichhörnchen', 'Eichhörnchen', 'die Eichhörnchen'),
  marten: w('Marder', 'der Marder', 'Marder', 'die Marder'),
  krill: w('Krillkrebs', 'der Krillkrebs', 'Krillkrebse', 'die Krillkrebse'),
  herring: w('Hering', 'der Hering', 'Heringe', 'die Heringe'),
  gannet: w('Basstölpel', 'der Basstölpel', 'Basstölpel', 'die Basstölpel'),
  kelp: mass('Seetang', 'der Seetang', 'den Seetang'),
  urchin: w('Seeigel', 'der Seeigel', 'Seeigel', 'die Seeigel'),
  otter: w('Seeotter', 'der Seeotter', 'Seeotter', 'die Seeotter'),
  zebra: w('Zebra', 'das Zebra', 'Zebras', 'die Zebras'),
  gazelle: w('Gazelle', 'die Gazelle', 'Gazellen', 'die Gazellen'),
  lion: w('Löwe', 'der Löwe', 'Löwen', 'die Löwen'),
  penguin: w('Pinguin', 'der Pinguin', 'Pinguine', 'die Pinguine'),
  orca: w('Orca', 'der Orca', 'Orcas', 'die Orcas'),
};
const es: Words = {
  algae: w('Alga', 'el alga', 'algas', 'las algas'),
  flea: w('Pulga de agua', 'la pulga de agua', 'pulgas de agua', 'las pulgas de agua'),
  stickleback: w('Espinoso', 'el espinoso', 'espinosos', 'los espinosos'),
  heron: w('Garza', 'la garza', 'garzas', 'las garzas'),
  kingfisher: w(
    'Martín pescador',
    'el martín pescador',
    'martines pescadores',
    'los martines pescadores',
  ),
  grass: mass('Hierba', 'la hierba'),
  grasshopper: w('Saltamontes', 'el saltamontes', 'saltamontes', 'los saltamontes'),
  frog: w('Rana', 'la rana', 'ranas', 'las ranas'),
  snake: w('Culebra', 'la culebra', 'culebras', 'las culebras'),
  clover: mass('Trébol', 'el trébol'),
  hare: w('Liebre', 'la liebre', 'liebres', 'las liebres'),
  mouse: w('Ratón', 'el ratón', 'ratones', 'los ratones'),
  fox: w('Zorro', 'el zorro', 'zorros', 'los zorros'),
  owl: w('Lechuza', 'la lechuza', 'lechuzas', 'las lechuzas'),
  oakleaf: w('Hoja de roble', 'la hoja de roble', 'hojas de roble', 'las hojas de roble'),
  caterpillar: w('Oruga', 'la oruga', 'orugas', 'las orugas'),
  tit: w('Herrerillo', 'el herrerillo', 'herrerillos', 'los herrerillos'),
  sparrowhawk: w('Gavilán', 'el gavilán', 'gavilanes', 'los gavilanes'),
  hazelnut: w('Avellana', 'la avellana', 'avellanas', 'las avellanas'),
  squirrel: w('Ardilla', 'la ardilla', 'ardillas', 'las ardillas'),
  marten: w('Marta', 'la marta', 'martas', 'las martas'),
  krill: w('Kril', 'el kril', 'kriles', 'los kriles'),
  herring: w('Arenque', 'el arenque', 'arenques', 'los arenques'),
  gannet: w('Alcatraz', 'el alcatraz', 'alcatraces', 'los alcatraces'),
  kelp: w('Alga gigante', 'el alga gigante', 'algas gigantes', 'las algas gigantes'),
  urchin: w('Erizo de mar', 'el erizo de mar', 'erizos de mar', 'los erizos de mar'),
  otter: w('Nutria marina', 'la nutria marina', 'nutrias marinas', 'las nutrias marinas'),
  zebra: w('Cebra', 'la cebra', 'cebras', 'las cebras'),
  gazelle: w('Gacela', 'la gacela', 'gacelas', 'las gacelas'),
  lion: w('León', 'el león', 'leones', 'los leones'),
  penguin: w('Pingüino', 'el pingüino', 'pingüinos', 'los pingüinos'),
  orca: w('Orca', 'la orca', 'orcas', 'las orcas'),
};
const fr: Words = {
  algae: w('Algue', 'l’algue', 'algues', 'les algues'),
  flea: w('Puce d’eau', 'la puce d’eau', 'puces d’eau', 'les puces d’eau'),
  stickleback: w('Épinoche', 'l’épinoche', 'épinoches', 'les épinoches'),
  heron: w('Héron', 'le héron', 'hérons', 'les hérons'),
  kingfisher: w('Martin-pêcheur', 'le martin-pêcheur', 'martins-pêcheurs', 'les martins-pêcheurs'),
  grass: mass('Herbe', 'l’herbe'),
  grasshopper: w('Sauterelle', 'la sauterelle', 'sauterelles', 'les sauterelles'),
  frog: w('Grenouille', 'la grenouille', 'grenouilles', 'les grenouilles'),
  snake: w('Couleuvre', 'la couleuvre', 'couleuvres', 'les couleuvres'),
  clover: mass('Trèfle', 'le trèfle'),
  hare: w('Lièvre', 'le lièvre', 'lièvres', 'les lièvres'),
  mouse: w('Souris', 'la souris', 'souris', 'les souris'),
  fox: w('Renard', 'le renard', 'renards', 'les renards'),
  owl: w('Effraie', 'l’effraie', 'effraies', 'les effraies'),
  oakleaf: w('Feuille de chêne', 'la feuille de chêne', 'feuilles de chêne', 'les feuilles de chêne'), // prettier-ignore
  caterpillar: w('Chenille', 'la chenille', 'chenilles', 'les chenilles'),
  tit: w('Mésange', 'la mésange', 'mésanges', 'les mésanges'),
  sparrowhawk: w('Épervier', 'l’épervier', 'éperviers', 'les éperviers'),
  hazelnut: w('Noisette', 'la noisette', 'noisettes', 'les noisettes'),
  squirrel: w('Écureuil', 'l’écureuil', 'écureuils', 'les écureuils'),
  marten: w('Martre', 'la martre', 'martres', 'les martres'),
  krill: w('Krill', 'le krill', 'krills', 'les krills'),
  herring: w('Hareng', 'le hareng', 'harengs', 'les harengs'),
  gannet: w('Fou de Bassan', 'le fou de Bassan', 'fous de Bassan', 'les fous de Bassan'),
  kelp: mass('Varech', 'le varech'),
  urchin: w('Oursin', 'l’oursin', 'oursins', 'les oursins'),
  otter: w('Loutre de mer', 'la loutre de mer', 'loutres de mer', 'les loutres de mer'),
  zebra: w('Zèbre', 'le zèbre', 'zèbres', 'les zèbres'),
  gazelle: w('Gazelle', 'la gazelle', 'gazelles', 'les gazelles'),
  lion: w('Lion', 'le lion', 'lions', 'les lions'),
  penguin: w('Manchot', 'le manchot', 'manchots', 'les manchots'),
  orca: w('Orque', 'l’orque', 'orques', 'les orques'),
};
export const KIND_WORDS: Readonly<Record<Locale, Words>> = { en, de, es, fr: french(fr) };
export const foodName = (words: KindWords): string => words.food ?? words.them;
