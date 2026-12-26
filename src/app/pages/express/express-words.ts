import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { Clue, Overtaking, Place } from './express-clues';
import type { Theme } from './express-riddles';
import { type Animal, isLuggage, type Luggage, type Thing } from './express-things';

/*
 * What the passengers say. Every clue is one whole sentence with a gap for another passenger, and
 * the gap asks for the form its sentence needs: "hinter dem Bären", "del oso", "de l’ours".
 * Animals speak for themselves, so no sentence needs to know who is a he or a she.
 */

/** One noun in every form a sentence can ask for; the ones a language lacks are the plain form. */
interface Noun {
  /** For a label: "Bear". */
  readonly name: string;
  /** "the bear": the subject, and in English, Spanish and French the object too. */
  readonly the: string;
  /** The same at the start of a sentence: "The bear". */
  readonly The: string;
  /** German after hinter, vor, neben, zwischen, mit: "dem Bären". */
  readonly dat?: string;
  /** German after haben: "den Ball". */
  readonly acc?: string;
  /** Spanish and French after de: "del oso", "de l’ours". */
  readonly del?: string;
}
type Nouns = Readonly<Record<Animal | Luggage, Noun>>;

const en = (name: string): Noun => ({
  name: name[0]!.toUpperCase() + name.slice(1),
  the: `the ${name}`,
  The: `The ${name}`,
});
const de = (name: string, article: 'der' | 'die' | 'das', oblique = name): Noun => ({
  name,
  the: `${article} ${name}`,
  The: `${article[0]!.toUpperCase()}${article.slice(1)} ${name}`,
  dat: `${article === 'die' ? 'der' : 'dem'} ${oblique}`,
  acc: `${article === 'der' ? 'den' : article} ${oblique}`,
});
const es = (name: string, article: 'el' | 'la'): Noun => ({
  name: name[0]!.toUpperCase() + name.slice(1),
  the: `${article} ${name}`,
  The: `${article === 'el' ? 'El' : 'La'} ${name}`,
  del: article === 'el' ? `del ${name}` : `de la ${name}`,
});
/** `l’` before a vowel. "Hibou" begins with an h that is breathed: le hibou, du hibou. */
const fr = (name: string, article: 'le' | 'la' | 'l’'): Noun => {
  const space = article === 'l’' ? '' : ' ';
  return {
    name: name[0]!.toUpperCase() + name.slice(1),
    the: `${article}${space}${name}`,
    The: `${article[0]!.toUpperCase()}${article.slice(1)}${space}${name}`,
    del: article === 'le' ? `du ${name}` : `de ${article}${space}${name}`,
  };
};

const NOUNS: Readonly<Record<Locale, Nouns>> = {
  en: {
    fox: en('fox'),
    bear: en('bear'),
    owl: en('owl'),
    mouse: en('mouse'),
    frog: en('frog'),
    rabbit: en('rabbit'),
    penguin: en('penguin'),
    pig: en('pig'),
    ball: en('ball'),
    umbrella: en('umbrella'),
    cake: en('cake'),
    drum: en('drum'),
    guitar: en('guitar'),
  },
  de: {
    fox: de('Fuchs', 'der'),
    bear: de('Bär', 'der', 'Bären'),
    owl: de('Eule', 'die'),
    mouse: de('Maus', 'die'),
    frog: de('Frosch', 'der'),
    rabbit: de('Hase', 'der', 'Hasen'),
    penguin: de('Pinguin', 'der'),
    pig: de('Schwein', 'das'),
    ball: de('Ball', 'der'),
    umbrella: de('Regenschirm', 'der'),
    cake: de('Torte', 'die'),
    drum: de('Trommel', 'die'),
    guitar: de('Gitarre', 'die'),
  },
  es: {
    fox: es('zorro', 'el'),
    bear: es('oso', 'el'),
    owl: es('búho', 'el'),
    mouse: es('ratón', 'el'),
    frog: es('rana', 'la'),
    rabbit: es('conejo', 'el'),
    penguin: es('pingüino', 'el'),
    pig: es('cerdito', 'el'),
    ball: es('pelota', 'la'),
    umbrella: es('paraguas', 'el'),
    cake: es('tarta', 'la'),
    drum: es('tambor', 'el'),
    guitar: es('guitarra', 'la'),
  },
  fr: {
    fox: fr('renard', 'le'),
    bear: fr('ours', 'l’'),
    owl: fr('hibou', 'le'),
    mouse: fr('souris', 'la'),
    frog: fr('grenouille', 'la'),
    rabbit: fr('lapin', 'le'),
    penguin: fr('pingouin', 'le'),
    pig: fr('cochon', 'le'),
    ball: fr('ballon', 'le'),
    umbrella: fr('parapluie', 'le'),
    cake: fr('gâteau', 'le'),
    drum: fr('tambour', 'le'),
    guitar: fr('guitare', 'la'),
  },
};

// ---- The sentences -----------------------------------------------------------------------------------------

type PlaceKey = `${'at' | 'notAt'}_${Place}`;
type SeatKey =
  | PlaceKey
  | 'before'
  | 'beforeFar'
  | 'behind'
  | 'behindFar'
  | 'between'
  | 'beside'
  | 'notBeside'
  | 'either'
  | 'apart'
  | 'apartTwo';
/** A piece of luggage is somewhere, or somebody sits beside the carriage it is in. */
type LuggageKey = `thing_${PlaceKey}` | 'beforeThing' | 'behindThing' | 'with' | 'notWith';
type ValueKey = 'value' | 'notValue' | 'moreBy' | 'lessBy' | 'more' | 'less' | 'most' | 'least';
type WeightKey = ValueKey | 'double' | 'half';
/** In a line from tall to small the same clues speak of who is taller. */
type LineKey =
  | 'at_first'
  | 'at_second'
  | 'at_nextToLast'
  | 'at_last'
  | 'notAt_first'
  | 'notAt_last'
  | 'beforeFar'
  | 'behindFar';
type RaceKey = Exclude<
  SeatKey,
  'beside' | 'notBeside' | 'either' | 'apart' | 'apartTwo' | `${string}_middle`
>;
type OvertakeKey =
  | 'pass'
  | 'passNextToLast'
  | 'passMany'
  | 'passed'
  | 'passedMany'
  | 'chase'
  | 'before';

interface Sentences {
  readonly train: Readonly<Record<SeatKey, string>>;
  readonly luggage: Readonly<Record<LuggageKey, string>>;
  readonly race: Readonly<Record<RaceKey, string>>;
  readonly height: Readonly<Record<ValueKey, string>>;
  readonly weight: Readonly<Record<WeightKey, string>>;
  readonly line: Readonly<Record<LineKey, string>>;
  readonly you: Readonly<Record<OvertakeKey, string>>;
}

const SENTENCES: Readonly<Record<Locale, Sentences>> = {
  en: {
    train: {
      at_first: "I'm in the first carriage.",
      at_second: "I'm in the second carriage.",
      at_third: "I'm in the third carriage.",
      at_middle: "I'm in the middle carriage.",
      at_nextToLast: "I'm in the second to last carriage.",
      at_last: "I'm in the last carriage.",
      notAt_first: "I'm not in the first carriage.",
      notAt_second: "I'm not in the second carriage.",
      notAt_third: "I'm not in the third carriage.",
      notAt_middle: "I'm not in the middle carriage.",
      notAt_nextToLast: "I'm not in the second to last carriage.",
      notAt_last: "I'm not in the last carriage.",
      before: "I'm directly in front of {the}.",
      beforeFar: "I'm somewhere in front of {the}.",
      behind: "I'm directly behind {the}.",
      behindFar: "I'm somewhere behind {the}.",
      between: "I'm somewhere between {the} and {the2}.",
      beside: "I'm in the carriage next to {the}.",
      notBeside: "I'm not in the carriage next to {the}.",
      either: "I'm in the {p} or the {q} carriage.",
      apart: 'There is exactly one carriage between me and {the}.',
      apartTwo: 'There are exactly two carriages between me and {the}.',
    },
    luggage: {
      thing_at_first: '{The} is in the first carriage.',
      thing_at_second: '{The} is in the second carriage.',
      thing_at_third: '{The} is in the third carriage.',
      thing_at_middle: '{The} is in the middle carriage.',
      thing_at_nextToLast: '{The} is in the second to last carriage.',
      thing_at_last: '{The} is in the last carriage.',
      thing_notAt_first: '{The} is not in the first carriage.',
      thing_notAt_second: '{The} is not in the second carriage.',
      thing_notAt_third: '{The} is not in the third carriage.',
      thing_notAt_middle: '{The} is not in the middle carriage.',
      thing_notAt_nextToLast: '{The} is not in the second to last carriage.',
      thing_notAt_last: '{The} is not in the last carriage.',
      beforeThing: "I'm directly in front of the carriage with {the}.",
      behindThing: "I'm directly behind the carriage with {the}.",
      with: 'I have {the}.',
      notWith: "I don't have {the}.",
    },
    race: {
      at_first: 'I came in first.',
      at_second: 'I came in second.',
      at_third: 'I came in third.',
      at_nextToLast: 'I came in second to last.',
      at_last: 'I came in last.',
      notAt_first: "I didn't come in first.",
      notAt_second: "I didn't come in second.",
      notAt_third: "I didn't come in third.",
      notAt_nextToLast: "I didn't come in second to last.",
      notAt_last: "I didn't come in last.",
      before: 'I came in directly ahead of {the}.',
      beforeFar: 'I came in somewhere ahead of {the}.',
      behind: 'I came in directly behind {the}.',
      behindFar: 'I came in somewhere behind {the}.',
      between: 'I came in somewhere between {the} and {the2}.',
    },
    height: {
      value: "I'm {value} tall.",
      notValue: "I'm not {value} tall.",
      moreBy: "I'm {by} taller than {the}.",
      lessBy: "I'm {by} shorter than {the}.",
      more: "I'm taller than {the}.",
      less: "I'm shorter than {the}.",
      most: "I'm the tallest of all.",
      least: "I'm the shortest of all.",
    },
    weight: {
      value: 'I weigh {value}.',
      notValue: "I don't weigh {value}.",
      moreBy: 'I weigh {by} more than {the}.',
      lessBy: 'I weigh {by} less than {the}.',
      more: 'I weigh more than {the}.',
      less: 'I weigh less than {the}.',
      most: 'I weigh the most of all.',
      least: 'I weigh the least of all.',
      double: 'I weigh twice as much as {the}.',
      half: 'I weigh half as much as {the}.',
    },
    line: {
      at_first: "I'm the tallest.",
      at_second: 'Only one of us is taller than me.',
      at_nextToLast: 'Only one of us is shorter than me.',
      at_last: "I'm the shortest.",
      notAt_first: "I'm not the tallest.",
      notAt_last: "I'm not the shortest.",
      beforeFar: "I'm taller than {the}.",
      behindFar: "I'm shorter than {the}.",
    },
    you: {
      pass: 'Five children run a race. You overtake the child in {place} place. Which place are you in now?',
      passNextToLast:
        'Five children run a race. You overtake the child who is second to last. Which place are you in now?',
      passMany:
        "Five children run a race. You're in {place} place and overtake two children. Which place are you in now?",
      passed:
        "Five children run a race. You're in {place} place and one child overtakes you. Which place are you in now?",
      passedMany:
        "Five children run a race. You're in {place} place and two children overtake you. Which place are you in now?",
      chase: "Five children run a race. You're in {place} place and overtake {up}. Then {down}.",
      before:
        "Five children run a race. You have just overtaken {up}. Now you're in {place} place.",
    },
  },
  de: {
    train: {
      at_first: 'Ich sitze im ersten Wagen.',
      at_second: 'Ich sitze im zweiten Wagen.',
      at_third: 'Ich sitze im dritten Wagen.',
      at_middle: 'Ich sitze im mittleren Wagen.',
      at_nextToLast: 'Ich sitze im vorletzten Wagen.',
      at_last: 'Ich sitze im letzten Wagen.',
      notAt_first: 'Ich sitze nicht im ersten Wagen.',
      notAt_second: 'Ich sitze nicht im zweiten Wagen.',
      notAt_third: 'Ich sitze nicht im dritten Wagen.',
      notAt_middle: 'Ich sitze nicht im mittleren Wagen.',
      notAt_nextToLast: 'Ich sitze nicht im vorletzten Wagen.',
      notAt_last: 'Ich sitze nicht im letzten Wagen.',
      before: 'Ich sitze direkt vor {dat}.',
      beforeFar: 'Ich sitze irgendwo vor {dat}.',
      behind: 'Ich sitze direkt hinter {dat}.',
      behindFar: 'Ich sitze irgendwo hinter {dat}.',
      between: 'Ich sitze irgendwo zwischen {dat} und {dat2}.',
      beside: 'Ich sitze im Wagen neben {dat}.',
      notBeside: 'Ich sitze nicht im Wagen neben {dat}.',
      either: 'Ich sitze im {p} oder im {q} Wagen.',
      apart: 'Zwischen mir und {dat} ist genau ein Wagen.',
      apartTwo: 'Zwischen mir und {dat} sind genau zwei Wagen.',
    },
    luggage: {
      thing_at_first: '{The} ist im ersten Wagen.',
      thing_at_second: '{The} ist im zweiten Wagen.',
      thing_at_third: '{The} ist im dritten Wagen.',
      thing_at_middle: '{The} ist im mittleren Wagen.',
      thing_at_nextToLast: '{The} ist im vorletzten Wagen.',
      thing_at_last: '{The} ist im letzten Wagen.',
      thing_notAt_first: '{The} ist nicht im ersten Wagen.',
      thing_notAt_second: '{The} ist nicht im zweiten Wagen.',
      thing_notAt_third: '{The} ist nicht im dritten Wagen.',
      thing_notAt_middle: '{The} ist nicht im mittleren Wagen.',
      thing_notAt_nextToLast: '{The} ist nicht im vorletzten Wagen.',
      thing_notAt_last: '{The} ist nicht im letzten Wagen.',
      beforeThing: 'Ich sitze direkt vor dem Wagen mit {dat}.',
      behindThing: 'Ich sitze direkt hinter dem Wagen mit {dat}.',
      with: 'Ich habe {acc}.',
      notWith: 'Ich habe {acc} nicht.',
    },
    race: {
      at_first: 'Ich kam auf den ersten Platz.',
      at_second: 'Ich kam auf den zweiten Platz.',
      at_third: 'Ich kam auf den dritten Platz.',
      at_nextToLast: 'Ich kam auf den vorletzten Platz.',
      at_last: 'Ich kam auf den letzten Platz.',
      notAt_first: 'Ich kam nicht auf den ersten Platz.',
      notAt_second: 'Ich kam nicht auf den zweiten Platz.',
      notAt_third: 'Ich kam nicht auf den dritten Platz.',
      notAt_nextToLast: 'Ich kam nicht auf den vorletzten Platz.',
      notAt_last: 'Ich kam nicht auf den letzten Platz.',
      before: 'Ich kam direkt vor {dat} ins Ziel.',
      beforeFar: 'Ich kam irgendwo vor {dat} ins Ziel.',
      behind: 'Ich kam direkt hinter {dat} ins Ziel.',
      behindFar: 'Ich kam irgendwo hinter {dat} ins Ziel.',
      between: 'Ich kam irgendwo zwischen {dat} und {dat2} ins Ziel.',
    },
    height: {
      value: 'Ich bin {value} groß.',
      notValue: 'Ich bin nicht {value} groß.',
      moreBy: 'Ich bin {by} größer als {the}.',
      lessBy: 'Ich bin {by} kleiner als {the}.',
      more: 'Ich bin größer als {the}.',
      less: 'Ich bin kleiner als {the}.',
      most: 'Ich bin am größten von allen.',
      least: 'Ich bin am kleinsten von allen.',
    },
    weight: {
      value: 'Ich wiege {value}.',
      notValue: 'Ich wiege nicht {value}.',
      moreBy: 'Ich wiege {by} mehr als {the}.',
      lessBy: 'Ich wiege {by} weniger als {the}.',
      more: 'Ich wiege mehr als {the}.',
      less: 'Ich wiege weniger als {the}.',
      most: 'Ich wiege am meisten von allen.',
      least: 'Ich wiege am wenigsten von allen.',
      double: 'Ich wiege doppelt so viel wie {the}.',
      half: 'Ich wiege halb so viel wie {the}.',
    },
    line: {
      at_first: 'Ich bin am größten.',
      at_second: 'Nur ein Tier ist größer als ich.',
      at_nextToLast: 'Nur ein Tier ist kleiner als ich.',
      at_last: 'Ich bin am kleinsten.',
      notAt_first: 'Ich bin nicht am größten.',
      notAt_last: 'Ich bin nicht am kleinsten.',
      beforeFar: 'Ich bin größer als {the}.',
      behindFar: 'Ich bin kleiner als {the}.',
    },
    you: {
      pass: 'Fünf Kinder laufen um die Wette. Du überholst das Kind auf Platz {place}. Auf welchem Platz bist du jetzt?',
      passNextToLast:
        'Fünf Kinder laufen um die Wette. Du überholst das Kind auf dem vorletzten Platz. Auf welchem Platz bist du jetzt?',
      passMany:
        'Fünf Kinder laufen um die Wette. Du bist auf Platz {place} und überholst zwei Kinder. Auf welchem Platz bist du jetzt?',
      passed:
        'Fünf Kinder laufen um die Wette. Du bist auf Platz {place} und ein Kind überholt dich. Auf welchem Platz bist du jetzt?',
      passedMany:
        'Fünf Kinder laufen um die Wette. Du bist auf Platz {place} und zwei Kinder überholen dich. Auf welchem Platz bist du jetzt?',
      chase:
        'Fünf Kinder laufen um die Wette. Du bist auf Platz {place} und überholst {up}. Dann {down}.',
      before:
        'Fünf Kinder laufen um die Wette. Du hast gerade {up} überholt. Jetzt bist du auf Platz {place}.',
    },
  },
  es: {
    train: {
      at_first: 'Voy en el primer vagón.',
      at_second: 'Voy en el segundo vagón.',
      at_third: 'Voy en el tercer vagón.',
      at_middle: 'Voy en el vagón del medio.',
      at_nextToLast: 'Voy en el penúltimo vagón.',
      at_last: 'Voy en el último vagón.',
      notAt_first: 'No voy en el primer vagón.',
      notAt_second: 'No voy en el segundo vagón.',
      notAt_third: 'No voy en el tercer vagón.',
      notAt_middle: 'No voy en el vagón del medio.',
      notAt_nextToLast: 'No voy en el penúltimo vagón.',
      notAt_last: 'No voy en el último vagón.',
      before: 'Voy justo delante {del}.',
      beforeFar: 'Voy en algún vagón delante {del}.',
      behind: 'Voy justo detrás {del}.',
      behindFar: 'Voy en algún vagón detrás {del}.',
      between: 'Voy en algún vagón entre {the} y {the2}.',
      beside: 'Voy en el vagón de al lado {del}.',
      notBeside: 'No voy en el vagón de al lado {del}.',
      either: 'Voy en el {p} o en el {q} vagón.',
      apart: 'Entre {the} y yo hay exactamente un vagón.',
      apartTwo: 'Entre {the} y yo hay exactamente dos vagones.',
    },
    luggage: {
      thing_at_first: '{The} va en el primer vagón.',
      thing_at_second: '{The} va en el segundo vagón.',
      thing_at_third: '{The} va en el tercer vagón.',
      thing_at_middle: '{The} va en el vagón del medio.',
      thing_at_nextToLast: '{The} va en el penúltimo vagón.',
      thing_at_last: '{The} va en el último vagón.',
      thing_notAt_first: '{The} no va en el primer vagón.',
      thing_notAt_second: '{The} no va en el segundo vagón.',
      thing_notAt_third: '{The} no va en el tercer vagón.',
      thing_notAt_middle: '{The} no va en el vagón del medio.',
      thing_notAt_nextToLast: '{The} no va en el penúltimo vagón.',
      thing_notAt_last: '{The} no va en el último vagón.',
      beforeThing: 'Voy justo delante del vagón con {the}.',
      behindThing: 'Voy justo detrás del vagón con {the}.',
      with: 'Yo llevo {the}.',
      notWith: 'Yo no llevo {the}.',
    },
    race: {
      at_first: 'Llegué en primer lugar.',
      at_second: 'Llegué en segundo lugar.',
      at_third: 'Llegué en tercer lugar.',
      at_nextToLast: 'Llegué en penúltimo lugar.',
      at_last: 'Llegué en último lugar.',
      notAt_first: 'No llegué en primer lugar.',
      notAt_second: 'No llegué en segundo lugar.',
      notAt_third: 'No llegué en tercer lugar.',
      notAt_nextToLast: 'No llegué en penúltimo lugar.',
      notAt_last: 'No llegué en último lugar.',
      before: 'Llegué justo delante {del}.',
      beforeFar: 'Llegué en algún lugar delante {del}.',
      behind: 'Llegué justo detrás {del}.',
      behindFar: 'Llegué en algún lugar detrás {del}.',
      between: 'Llegué en algún lugar entre {the} y {the2}.',
    },
    height: {
      value: 'Mido {value}.',
      notValue: 'No mido {value}.',
      moreBy: 'Mido {by} más que {the}.',
      lessBy: 'Mido {by} menos que {the}.',
      more: 'Mido más que {the}.',
      less: 'Mido menos que {the}.',
      most: 'Soy quien más mide.',
      least: 'Soy quien menos mide.',
    },
    weight: {
      value: 'Peso {value}.',
      notValue: 'No peso {value}.',
      moreBy: 'Peso {by} más que {the}.',
      lessBy: 'Peso {by} menos que {the}.',
      more: 'Peso más que {the}.',
      less: 'Peso menos que {the}.',
      most: 'Soy quien más pesa.',
      least: 'Soy quien menos pesa.',
      double: 'Peso el doble que {the}.',
      half: 'Peso la mitad que {the}.',
    },
    line: {
      at_first: 'Soy quien más mide.',
      at_second: 'Solo un animal mide más que yo.',
      at_nextToLast: 'Solo un animal mide menos que yo.',
      at_last: 'Soy quien menos mide.',
      notAt_first: 'No soy quien más mide.',
      notAt_last: 'No soy quien menos mide.',
      beforeFar: 'Mido más que {the}.',
      behindFar: 'Mido menos que {the}.',
    },
    you: {
      pass: 'Cinco niños hacen una carrera. Adelantas a quien va en el puesto {place}. ¿En qué puesto vas ahora?',
      passNextToLast:
        'Cinco niños hacen una carrera. Adelantas a quien va en el penúltimo puesto. ¿En qué puesto vas ahora?',
      passMany:
        'Cinco niños hacen una carrera. Vas en el puesto {place} y adelantas a dos niños. ¿En qué puesto vas ahora?',
      passed:
        'Cinco niños hacen una carrera. Vas en el puesto {place} y un niño te adelanta. ¿En qué puesto vas ahora?',
      passedMany:
        'Cinco niños hacen una carrera. Vas en el puesto {place} y dos niños te adelantan. ¿En qué puesto vas ahora?',
      chase:
        'Cinco niños hacen una carrera. Vas en el puesto {place} y adelantas a {up}. Luego {down}.',
      before:
        'Cinco niños hacen una carrera. Acabas de adelantar a {up}. Ahora vas en el puesto {place}.',
    },
  },
  fr: french({
    train: {
      at_first: 'Je suis dans le premier wagon.',
      at_second: 'Je suis dans le deuxième wagon.',
      at_third: 'Je suis dans le troisième wagon.',
      at_middle: 'Je suis dans le wagon du milieu.',
      at_nextToLast: 'Je suis dans l’avant-dernier wagon.',
      at_last: 'Je suis dans le dernier wagon.',
      notAt_first: 'Je ne suis pas dans le premier wagon.',
      notAt_second: 'Je ne suis pas dans le deuxième wagon.',
      notAt_third: 'Je ne suis pas dans le troisième wagon.',
      notAt_middle: 'Je ne suis pas dans le wagon du milieu.',
      notAt_nextToLast: 'Je ne suis pas dans l’avant-dernier wagon.',
      notAt_last: 'Je ne suis pas dans le dernier wagon.',
      before: 'Je suis juste devant {the}.',
      beforeFar: 'Je suis quelque part devant {the}.',
      behind: 'Je suis juste derrière {the}.',
      behindFar: 'Je suis quelque part derrière {the}.',
      between: 'Je suis quelque part entre {the} et {the2}.',
      beside: 'Je suis dans le wagon à côté {del}.',
      notBeside: 'Je ne suis pas dans le wagon à côté {del}.',
      either: 'Je suis dans le {p} ou le {q} wagon.',
      apart: 'Entre {the} et moi, il y a exactement un wagon.',
      apartTwo: 'Entre {the} et moi, il y a exactement deux wagons.',
    },
    luggage: {
      thing_at_first: '{The} est dans le premier wagon.',
      thing_at_second: '{The} est dans le deuxième wagon.',
      thing_at_third: '{The} est dans le troisième wagon.',
      thing_at_middle: '{The} est dans le wagon du milieu.',
      thing_at_nextToLast: '{The} est dans l’avant-dernier wagon.',
      thing_at_last: '{The} est dans le dernier wagon.',
      thing_notAt_first: '{The} n’est pas dans le premier wagon.',
      thing_notAt_second: '{The} n’est pas dans le deuxième wagon.',
      thing_notAt_third: '{The} n’est pas dans le troisième wagon.',
      thing_notAt_middle: '{The} n’est pas dans le wagon du milieu.',
      thing_notAt_nextToLast: '{The} n’est pas dans l’avant-dernier wagon.',
      thing_notAt_last: '{The} n’est pas dans le dernier wagon.',
      beforeThing: 'Je suis juste devant le wagon avec {the}.',
      behindThing: 'Je suis juste derrière le wagon avec {the}.',
      with: 'J’ai {the}.',
      notWith: 'Je n’ai pas {the}.',
    },
    race: {
      at_first: 'J’ai eu la première place.',
      at_second: 'J’ai eu la deuxième place.',
      at_third: 'J’ai eu la troisième place.',
      at_nextToLast: 'J’ai eu l’avant-dernière place.',
      at_last: 'J’ai eu la dernière place.',
      notAt_first: 'Je n’ai pas eu la première place.',
      notAt_second: 'Je n’ai pas eu la deuxième place.',
      notAt_third: 'Je n’ai pas eu la troisième place.',
      notAt_nextToLast: 'Je n’ai pas eu l’avant-dernière place.',
      notAt_last: 'Je n’ai pas eu la dernière place.',
      before: 'J’ai fini juste devant {the}.',
      beforeFar: 'J’ai fini quelque part devant {the}.',
      behind: 'J’ai fini juste derrière {the}.',
      behindFar: 'J’ai fini quelque part derrière {the}.',
      between: 'J’ai fini quelque part entre {the} et {the2}.',
    },
    height: {
      value: 'Je mesure {value}.',
      notValue: 'Je ne mesure pas {value}.',
      moreBy: 'Je mesure {by} de plus que {the}.',
      lessBy: 'Je mesure {by} de moins que {the}.',
      more: 'Je mesure plus que {the}.',
      less: 'Je mesure moins que {the}.',
      most: 'C’est moi qui mesure le plus.',
      least: 'C’est moi qui mesure le moins.',
    },
    weight: {
      value: 'Je pèse {value}.',
      notValue: 'Je ne pèse pas {value}.',
      moreBy: 'Je pèse {by} de plus que {the}.',
      lessBy: 'Je pèse {by} de moins que {the}.',
      more: 'Je pèse plus que {the}.',
      less: 'Je pèse moins que {the}.',
      most: 'C’est moi qui pèse le plus.',
      least: 'C’est moi qui pèse le moins.',
      double: 'Je pèse le double {del}.',
      half: 'Je pèse la moitié {del}.',
    },
    line: {
      at_first: 'C’est moi qui mesure le plus.',
      at_second: 'Un seul animal mesure plus que moi.',
      at_nextToLast: 'Un seul animal mesure moins que moi.',
      at_last: 'C’est moi qui mesure le moins.',
      notAt_first: 'Ce n’est pas moi qui mesure le plus.',
      notAt_last: 'Ce n’est pas moi qui mesure le moins.',
      beforeFar: 'Je mesure plus que {the}.',
      behindFar: 'Je mesure moins que {the}.',
    },
    you: {
      pass: 'Cinq enfants font la course. Tu doubles l’enfant à la {place} place. À quelle place es-tu maintenant ?',
      passNextToLast:
        'Cinq enfants font la course. Tu doubles l’enfant à l’avant-dernière place. À quelle place es-tu maintenant ?',
      passMany:
        'Cinq enfants font la course. Tu es à la {place} place et tu doubles deux enfants. À quelle place es-tu maintenant ?',
      passed:
        'Cinq enfants font la course. Tu es à la {place} place et un enfant te double. À quelle place es-tu maintenant ?',
      passedMany:
        'Cinq enfants font la course. Tu es à la {place} place et deux enfants te doublent. À quelle place es-tu maintenant ?',
      chase:
        'Cinq enfants font la course. Tu es à la {place} place et tu doubles {up}. Ensuite, {down}.',
      before:
        'Cinq enfants font la course. Tu viens de doubler {up}. Maintenant, tu es à la {place} place.',
    },
  }),
};

/** The two carriages of "in the first or the last carriage". */
const EITHER: Readonly<Record<Locale, Readonly<Partial<Record<Place, string>>>>> = {
  en: { first: 'first', second: 'second', last: 'last' },
  de: { first: 'ersten', second: 'zweiten', last: 'letzten' },
  es: { first: 'primer', second: 'segundo', last: 'último' },
  fr: { first: 'premier', second: 'deuxième', last: 'dernier' },
};
/** Whom you overtake, and how many overtake you, from one on. */
const RUNNERS: Readonly<
  Record<Locale, { readonly up: readonly string[]; readonly down: readonly string[] }>
> = {
  en: {
    up: ['one child', 'two children', 'three children'],
    down: ['one child overtakes you', 'two children overtake you'],
  },
  de: {
    up: ['ein Kind', 'zwei Kinder', 'drei Kinder'],
    down: ['überholt dich ein Kind', 'überholen dich zwei Kinder'],
  },
  es: {
    up: ['un niño', 'dos niños', 'tres niños'],
    down: ['te adelanta un niño', 'te adelantan dos niños'],
  },
  fr: {
    up: ['un enfant', 'deux enfants', 'trois enfants'],
    down: ['un enfant te double', 'deux enfants te doublent'],
  },
};

/** "2nd place", "Platz 2", "puesto 2", "2e place". */
const ORDINALS: Readonly<Record<Locale, readonly string[]>> = {
  en: ['1st', '2nd', '3rd', '4th', '5th'],
  de: ['1', '2', '3', '4', '5'],
  es: ['1', '2', '3', '4', '5'],
  fr: ['1re', '2e', '3e', '4e', '5e'],
};

const NBSP = '\u00a0';

/** "1 m 40 cm" or "36 kg", never broken across two lines. Heights are centimetres over a metre. */
export const measureText = (theme: Theme, value: number): string =>
  theme === 'height' ? ['1', 'm', value, 'cm'].join(NBSP) : `${value}${NBSP}kg`;
const byText = (theme: Theme, by: number) => `${by}${NBSP}${theme === 'height' ? 'cm' : 'kg'}`;

/** What a passenger or a bag is called on its own: "Bear", "Ball". */
export const thingName = (locale: Locale, thing: Animal | Luggage): string =>
  NOUNS[locale][thing].name;
/** The same as the one a sentence is about: "The bear", "Der Bär". */
export const theThing = (locale: Locale, thing: Animal | Luggage): string =>
  NOUNS[locale][thing].The;

/** Which sentence a clue is said with. */
function patternOf(clue: Clue, theme: Theme, sentences: Sentences): string {
  switch (clue.kind) {
    case 'at': {
      const key = `${clue.not ? 'notAt' : 'at'}_${clue.place}` as const;
      if (isLuggage(clue.who)) return sentences.luggage[`thing_${key}`];
      if (theme === 'line') return sentences.line[key as LineKey];
      return theme === 'race' ? sentences.race[key as RaceKey] : sentences.train[key];
    }
    case 'before':
    case 'behind': {
      if (isLuggage(clue.of)) return sentences.luggage[`${clue.kind}Thing`];
      const key = clue.close ? clue.kind : (`${clue.kind}Far` as const);
      if (theme === 'line') return sentences.line[key as LineKey];
      return sentences[theme === 'race' ? 'race' : 'train'][key];
    }
    case 'between':
      return sentences[theme === 'race' ? 'race' : 'train'].between;
    case 'either':
      return sentences.train.either;
    case 'apart':
      return sentences.train[clue.count === 1 ? 'apart' : 'apartTwo'];
    case 'double':
    case 'half':
      return sentences.weight[clue.kind];
    case 'beside':
      return sentences.train[clue.not ? 'notBeside' : 'beside'];
    case 'with':
      return sentences.luggage[clue.not ? 'notWith' : 'with'];
    case 'overtake':
      return sentences.you[overtakeKey(clue.ask)];
    default: {
      const words = sentences[theme === 'height' ? 'height' : 'weight'];
      if (clue.kind === 'value') return words[clue.not ? 'notValue' : 'value'];
      if (clue.kind === 'most' || clue.kind === 'least') return words[clue.kind];
      return words[clue.by === null ? clue.kind : (`${clue.kind}By` as const)];
    }
  }
}
const overtakeKey = (ask: Overtaking): OvertakeKey =>
  ask.type === 'passed' && ask.count > 1 ? 'passedMany' : ask.type;

/** The clue as the passenger says it, a whole sentence. */
export function clueText(locale: Locale, clue: Clue, theme: Theme): string {
  const nouns = NOUNS[locale];
  const noun = (thing: Thing | undefined): Partial<Noun> =>
    thing === undefined || thing === 'you' ? {} : nouns[thing];
  const who = noun(clue.who);
  const of = noun('of' in clue ? clue.of : undefined);
  const and = noun(clue.kind === 'between' ? clue.and : undefined);
  const words: Record<string, string | undefined> = {
    The: who.The,
    the: of.the,
    dat: of.dat,
    acc: of.acc,
    del: of.del,
    the2: and.the,
    dat2: and.dat,
    value: clue.kind === 'value' ? measureText(theme, clue.value) : undefined,
    by: 'by' in clue && clue.by !== null ? byText(theme, clue.by) : undefined,
    place: clue.kind === 'overtake' ? ORDINALS[locale][placeSaid(clue.ask) - 1] : undefined,
    ...(clue.kind === 'either'
      ? { p: EITHER[locale][clue.place], q: EITHER[locale][clue.or] }
      : {}),
    ...(clue.kind === 'overtake' ? runners(locale, clue.ask) : {}),
  };
  return patternOf(clue, theme, SENTENCES[locale]).replace(
    /\{(\w+)\}/g,
    (gap, name: string) => words[name] ?? gap,
  );
}
/** The place the overtaking riddle names. */
export function placeSaid(ask: Overtaking): number {
  switch (ask.type) {
    case 'pass':
      return ask.place;
    case 'passNextToLast':
      return 1;
    case 'before':
      return ask.now;
    default:
      return ask.from;
  }
}
function runners(locale: Locale, ask: Overtaking): Record<string, string | undefined> {
  const { up, down } = RUNNERS[locale];
  if (ask.type === 'before') return { up: up[ask.count - 1] };
  return ask.type === 'chase' ? { up: up[ask.up - 1], down: down[ask.down - 1] } : {};
}

/** For the specs: every sentence of a language. */
export const allSentences = (locale: Locale): readonly string[] =>
  Object.values(SENTENCES[locale]).flatMap((group: Readonly<Record<string, string>>) =>
    Object.values(group),
  );
