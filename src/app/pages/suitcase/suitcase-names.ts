import type { Locale } from '../../core/messages';
import type { Kind, Thing, Tint } from './suitcase-things';

// Apart from the things themselves: the catalog needs those on every page, the names only here.

/** Masculine, feminine, neuter; `mp`, `fp` and `p` for things that only come in pairs. */
type Gender = 'm' | 'f' | 'n' | 'mp' | 'fp' | 'p';
type Noun = readonly [word: string, gender: Gender];

const NOUNS: Readonly<Record<Locale, Readonly<Record<Kind, Noun>>>> = {
  en: {
    shirt: ['T-shirt', 'n'],
    toothbrush: ['toothbrush', 'n'],
    teddy: ['teddy bear', 'n'],
    book: ['book', 'n'],
    ball: ['ball', 'n'],
    sunhat: ['sun hat', 'n'],
    sunglasses: ['sunglasses', 'p'],
    bucket: ['bucket', 'n'],
    ring: ['swim ring', 'n'],
    umbrella: ['umbrella', 'n'],
    camera: ['camera', 'n'],
    torch: ['torch', 'n'],
    sleepingbag: ['sleeping bag', 'n'],
    compass: ['compass', 'n'],
    boots: ['boots', 'p'],
    map: ['map', 'n'],
    scarf: ['scarf', 'n'],
    mittens: ['mittens', 'p'],
    hat: ['woolly hat', 'n'],
    sled: ['sledge', 'n'],
    flask: ['flask', 'n'],
    crown: ['crown', 'n'],
    wand: ['magic wand', 'n'],
    apple: ['apple', 'n'],
    guitar: ['guitar', 'n'],
    rocket: ['rocket', 'n'],
    robot: ['robot', 'n'],
    telescope: ['telescope', 'n'],
    clock: ['alarm clock', 'n'],
    duck: ['rubber duck', 'n'],
    banana: ['banana', 'n'],
    key: ['key', 'n'],
    gift: ['present', 'n'],
    drum: ['drum', 'n'],
    socks: ['socks', 'p'],
  },
  de: {
    shirt: ['T-Shirt', 'n'],
    toothbrush: ['Zahnbürste', 'f'],
    teddy: ['Teddy', 'm'],
    book: ['Buch', 'n'],
    ball: ['Ball', 'm'],
    sunhat: ['Sonnenhut', 'm'],
    sunglasses: ['Sonnenbrille', 'f'],
    bucket: ['Eimer', 'm'],
    ring: ['Schwimmring', 'm'],
    umbrella: ['Regenschirm', 'm'],
    camera: ['Kamera', 'f'],
    torch: ['Taschenlampe', 'f'],
    sleepingbag: ['Schlafsack', 'm'],
    compass: ['Kompass', 'm'],
    boots: ['Stiefel', 'p'],
    map: ['Landkarte', 'f'],
    scarf: ['Schal', 'm'],
    mittens: ['Handschuhe', 'p'],
    hat: ['Mütze', 'f'],
    sled: ['Schlitten', 'm'],
    flask: ['Trinkflasche', 'f'],
    crown: ['Krone', 'f'],
    wand: ['Zauberstab', 'm'],
    apple: ['Apfel', 'm'],
    guitar: ['Gitarre', 'f'],
    rocket: ['Rakete', 'f'],
    robot: ['Roboter', 'm'],
    telescope: ['Fernrohr', 'n'],
    clock: ['Wecker', 'm'],
    duck: ['Badeente', 'f'],
    banana: ['Banane', 'f'],
    key: ['Schlüssel', 'm'],
    gift: ['Geschenk', 'n'],
    drum: ['Trommel', 'f'],
    socks: ['Socken', 'p'],
  },
  es: {
    shirt: ['camiseta', 'f'],
    toothbrush: ['cepillo de dientes', 'm'],
    teddy: ['osito', 'm'],
    book: ['libro', 'm'],
    ball: ['pelota', 'f'],
    sunhat: ['sombrero', 'm'],
    sunglasses: ['gafas de sol', 'fp'],
    bucket: ['cubo', 'm'],
    ring: ['flotador', 'm'],
    umbrella: ['paraguas', 'm'],
    camera: ['cámara', 'f'],
    torch: ['linterna', 'f'],
    sleepingbag: ['saco de dormir', 'm'],
    compass: ['brújula', 'f'],
    boots: ['botas', 'fp'],
    map: ['mapa', 'm'],
    scarf: ['bufanda', 'f'],
    mittens: ['manoplas', 'fp'],
    hat: ['gorro', 'm'],
    sled: ['trineo', 'm'],
    flask: ['cantimplora', 'f'],
    crown: ['corona', 'f'],
    wand: ['varita mágica', 'f'],
    apple: ['manzana', 'f'],
    guitar: ['guitarra', 'f'],
    rocket: ['cohete', 'm'],
    robot: ['robot', 'm'],
    telescope: ['telescopio', 'm'],
    clock: ['despertador', 'm'],
    duck: ['patito', 'm'],
    banana: ['plátano', 'm'],
    key: ['llave', 'f'],
    gift: ['regalo', 'm'],
    drum: ['tambor', 'm'],
    socks: ['calcetines', 'mp'],
  },
  fr: {
    shirt: ['t-shirt', 'm'],
    toothbrush: ['brosse à dents', 'f'],
    teddy: ['nounours', 'm'],
    book: ['livre', 'm'],
    ball: ['ballon', 'm'],
    sunhat: ['chapeau', 'm'],
    sunglasses: ['lunettes de soleil', 'fp'],
    bucket: ['seau', 'm'],
    ring: ['bouée', 'f'],
    umbrella: ['parapluie', 'm'],
    camera: ['appareil photo', 'm'],
    torch: ['lampe de poche', 'f'],
    sleepingbag: ['sac de couchage', 'm'],
    compass: ['boussole', 'f'],
    boots: ['bottes', 'fp'],
    map: ['carte', 'f'],
    scarf: ['écharpe', 'f'],
    mittens: ['moufles', 'fp'],
    hat: ['bonnet', 'm'],
    sled: ['luge', 'f'],
    flask: ['gourde', 'f'],
    crown: ['couronne', 'f'],
    wand: ['baguette magique', 'f'],
    apple: ['pomme', 'f'],
    guitar: ['guitare', 'f'],
    rocket: ['fusée', 'f'],
    robot: ['robot', 'm'],
    telescope: ['télescope', 'm'],
    clock: ['réveil', 'm'],
    duck: ['canard', 'm'],
    banana: ['banane', 'f'],
    key: ['clé', 'f'],
    gift: ['cadeau', 'm'],
    drum: ['tambour', 'm'],
    socks: ['chaussettes', 'fp'],
  },
};

const GERMAN_COLOURS: Record<Tint, string> = {
  red: 'rot',
  blue: 'blau',
  yellow: 'gelb',
  green: 'grün',
};
/** Masculine, feminine, and their plurals. */
const COLOURS: Record<'es' | 'fr', Record<Tint, readonly [string, string, string, string]>> = {
  es: {
    red: ['rojo', 'roja', 'rojos', 'rojas'],
    blue: ['azul', 'azul', 'azules', 'azules'],
    yellow: ['amarillo', 'amarilla', 'amarillos', 'amarillas'],
    green: ['verde', 'verde', 'verdes', 'verdes'],
  },
  fr: {
    red: ['rouge', 'rouge', 'rouges', 'rouges'],
    blue: ['bleu', 'bleue', 'bleus', 'bleues'],
    yellow: ['jaune', 'jaune', 'jaunes', 'jaunes'],
    green: ['vert', 'verte', 'verts', 'vertes'],
  },
};
const FORMS: Readonly<Record<Gender, 0 | 1 | 2 | 3>> = { m: 0, n: 0, f: 1, mp: 2, p: 2, fp: 3 };

/** What stands under a thing on the shelf: "blue scarf", "blauer Schal". */
export function thingName(locale: Locale, { kind, tint }: Thing): string {
  const [word, gender] = NOUNS[locale][kind];
  if (!tint) return word;
  if (locale === 'en') return `${tint} ${word}`;
  if (locale === 'de') {
    const ending = gender === 'm' ? 'er' : gender === 'n' ? 'es' : 'e';
    return `${GERMAN_COLOURS[tint]}${ending} ${word}`;
  }
  return `${word} ${COLOURS[locale][tint][FORMS[gender]]}`;
}

/**
 * A thing the way the game's sentence takes it ("I'm packing … a blue scarf"): with its article,
 * in German in the accusative ("einen blauen Schal").
 */
export function thingPhrase(locale: Locale, one: Thing): string {
  const [word, gender] = NOUNS[locale][one.kind];
  const name = thingName(locale, one);
  switch (locale) {
    case 'en':
      return gender === 'p' ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
    case 'de': {
      if (gender === 'p') return name;
      if (gender !== 'm') return `${gender === 'f' ? 'eine' : 'ein'} ${name}`;
      return `einen ${one.tint ? `${GERMAN_COLOURS[one.tint]}en ` : ''}${word}`;
    }
    case 'es':
      return `${['un', 'una', 'unos', 'unas'][FORMS[gender]]} ${name}`;
    case 'fr':
      return `${['un', 'une', 'des', 'des'][FORMS[gender]]} ${name}`;
  }
}
