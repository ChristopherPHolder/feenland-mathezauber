import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { PartId, PatientId } from './xray-parts';
import type { Side, SidedId } from './xray-stages';

/** What a part is called, and where it is, in words: that is the help. */
export interface PartWords {
  readonly name: string;
  readonly the: string;
  /** "Where are the ribs?", not "Where is". */
  readonly many?: true;
  readonly where: string;
  /** What it does, as a question. */
  readonly does?: string;
}
export type PartTable = Readonly<Record<PartId, PartWords>>;
export type Named = readonly [name: string, the: string];

const en: PartTable = {
  skull: { name: 'Skull', the: 'the skull', where: 'It is the bone of the head.', does: 'Which bone protects your brain like a helmet?' }, // prettier-ignore
  spine: { name: 'Backbone', the: 'the backbone', where: 'It is a long row of many small bones in the back.', does: 'Which little bones hold you upright and still let you bend?' }, // prettier-ignore
  ribs: { name: 'Ribs', the: 'the ribs', many: true, where: 'They go round the chest like the bars of a cage.', does: 'Which bones lie round your heart and lungs like a cage?' }, // prettier-ignore
  pelvis: { name: 'Pelvis', the: 'the pelvis', where: 'It looks like a bowl, and the legs begin there.', does: 'Which bone do you sit on?' }, // prettier-ignore
  upperArm: { name: 'Upper arm bone', the: 'the upper arm bone', where: 'It goes from the shoulder to the elbow.' }, // prettier-ignore
  foreArm: { name: 'Forearm bones', the: 'the forearm bones', many: true, where: 'There are two of them, between the elbow and the hand.' }, // prettier-ignore
  hand: { name: 'Hand bones', the: 'the hand bones', many: true, where: 'They are at the end of the arm.', does: 'Which bones do you need to hold a pencil?' }, // prettier-ignore
  thigh: { name: 'Thigh bone', the: 'the thigh bone', where: 'It goes from the hip to the knee.', does: 'Which bone is the longest of all?' }, // prettier-ignore
  knee: { name: 'Kneecap', the: 'the kneecap', where: 'It is small and round, in the middle of the leg.', does: 'Which small round bone protects your knee like a shield?' }, // prettier-ignore
  shin: { name: 'Shin bone', the: 'the shin bone', where: 'It is between the knee and the foot.' },
  foot: { name: 'Foot bones', the: 'the foot bones', many: true, where: 'Nothing is further down.', does: 'Which bones carry you with every step?' }, // prettier-ignore
  neck: { name: 'Neck bones', the: 'the neck bones', many: true, where: 'They join the head to the body.' }, // prettier-ignore
  tail: { name: 'Tail bones', the: 'the tail bones', many: true, where: 'The back goes on there, thinner and thinner.' }, // prettier-ignore
  wing: { name: 'Wing bones', the: 'the wing bones', many: true, where: 'They begin at the shoulder, like an arm.' }, // prettier-ignore
  frontLeg: { name: 'Front leg', the: 'the bones of the front leg', many: true, where: 'They are under the chest.' }, // prettier-ignore
  hindLeg: { name: 'Hind leg', the: 'the bones of the hind leg', many: true, where: 'They begin at the back end of the body.' }, // prettier-ignore
  brain: { name: 'Brain', the: 'the brain', where: 'It is inside the head, right at the top.', does: 'What do you think and dream with?' }, // prettier-ignore
  nose: { name: 'Nose', the: 'the nose', where: 'You can smell with it.' },
  mouth: { name: 'Mouth', the: 'the mouth', where: 'Your teeth are in it.' },
  gullet: { name: 'Gullet', the: 'the gullet', where: 'It is a thin tube from the mouth down to the stomach.', does: 'Through which tube does your food slide down?' }, // prettier-ignore
  windpipe: { name: 'Windpipe', the: 'the windpipe', where: 'It is a tube in the neck, and it ends at the lungs.', does: 'Through which tube does your breath go?' }, // prettier-ignore
  lungs: { name: 'Lungs', the: 'the lungs', many: true, where: 'There are two, one left and one right in the chest.', does: 'What fills up with air when you breathe in?' }, // prettier-ignore
  heart: { name: 'Heart', the: 'the heart', where: 'It is in the chest, between the lungs.', does: 'What beats and pumps the blood through your body?' }, // prettier-ignore
  liver: { name: 'Liver', the: 'the liver', where: 'It is dark brown, beside the stomach.' },
  stomach: { name: 'Stomach', the: 'the stomach', where: 'It is a bag at the end of the gullet.', does: 'Where is your food kneaded to a soft mash?' }, // prettier-ignore
  smallGut: { name: 'Small intestine', the: 'the small intestine', where: 'It is a long thin tube, folded up in the middle of the tummy.', does: 'Where does the good in your food go over into your blood?' }, // prettier-ignore
  largeGut: { name: 'Large intestine', the: 'the large intestine', where: 'It is a thick tube, and it goes round the thin one like a frame.', does: 'What takes the water out of what is left of your food?' }, // prettier-ignore
};
const de: PartTable = {
  skull: { name: 'Schädel', the: 'der Schädel', where: 'Das ist der Knochen vom Kopf.', does: 'Welcher Knochen schützt dein Gehirn wie ein Helm?' }, // prettier-ignore
  spine: { name: 'Wirbelsäule', the: 'die Wirbelsäule', where: 'Sie ist eine lange Reihe aus vielen kleinen Knochen im Rücken.', does: 'Welche kleinen Knochen halten dich aufrecht, und du kannst dich trotzdem bücken?' }, // prettier-ignore
  ribs: { name: 'Rippen', the: 'die Rippen', many: true, where: 'Sie gehen um die Brust herum, wie die Stäbe von einem Käfig.', does: 'Welche Knochen liegen wie ein Käfig um dein Herz und deine Lunge?' }, // prettier-ignore
  pelvis: { name: 'Becken', the: 'das Becken', where: 'Es sieht aus wie eine Schüssel, und dort fangen die Beine an.', does: 'Auf welchem Knochen sitzt du?' }, // prettier-ignore
  upperArm: { name: 'Oberarmknochen', the: 'der Oberarmknochen', where: 'Er geht von der Schulter bis zum Ellenbogen.' }, // prettier-ignore
  foreArm: { name: 'Unterarmknochen', the: 'die Unterarmknochen', many: true, where: 'Es sind zwei, zwischen Ellenbogen und Hand.' }, // prettier-ignore
  hand: { name: 'Handknochen', the: 'die Handknochen', many: true, where: 'Sie sind ganz am Ende vom Arm.', does: 'Welche Knochen brauchst du, um einen Stift zu halten?' }, // prettier-ignore
  thigh: { name: 'Oberschenkelknochen', the: 'der Oberschenkelknochen', where: 'Er geht von der Hüfte bis zum Knie.', does: 'Welcher Knochen ist der längste von allen?' }, // prettier-ignore
  knee: { name: 'Kniescheibe', the: 'die Kniescheibe', where: 'Sie ist klein und rund, in der Mitte vom Bein.', does: 'Welcher kleine runde Knochen schützt dein Knie wie ein Schild?' }, // prettier-ignore
  shin: { name: 'Schienbein', the: 'das Schienbein', where: 'Es ist zwischen Knie und Fuß.' },
  foot: { name: 'Fußknochen', the: 'die Fußknochen', many: true, where: 'Weiter unten ist nichts mehr.', does: 'Welche Knochen tragen dich bei jedem Schritt?' }, // prettier-ignore
  neck: { name: 'Halsknochen', the: 'die Halsknochen', many: true, where: 'Sie verbinden den Kopf mit dem Körper.' }, // prettier-ignore
  tail: { name: 'Schwanzknochen', the: 'die Schwanzknochen', many: true, where: 'Dort geht der Rücken weiter, immer dünner.' }, // prettier-ignore
  wing: { name: 'Flügelknochen', the: 'die Flügelknochen', many: true, where: 'Sie fangen an der Schulter an, wie ein Arm.' }, // prettier-ignore
  frontLeg: { name: 'Vorderbein', the: 'die Knochen vom Vorderbein', many: true, where: 'Sie sind unter der Brust.' }, // prettier-ignore
  hindLeg: { name: 'Hinterbein', the: 'die Knochen vom Hinterbein', many: true, where: 'Sie fangen hinten am Körper an.' }, // prettier-ignore
  brain: { name: 'Gehirn', the: 'das Gehirn', where: 'Es steckt im Kopf, ganz oben.', does: 'Womit denkst und träumst du?' }, // prettier-ignore
  nose: { name: 'Nase', the: 'die Nase', where: 'Mit ihr kannst du riechen.' },
  mouth: { name: 'Mund', the: 'der Mund', where: 'Darin sind deine Zähne.' },
  gullet: { name: 'Speiseröhre', the: 'die Speiseröhre', where: 'Sie ist ein dünnes Rohr vom Mund hinunter zum Magen.', does: 'Durch welches Rohr rutscht dein Essen hinunter?' }, // prettier-ignore
  windpipe: { name: 'Luftröhre', the: 'die Luftröhre', where: 'Sie ist ein Rohr im Hals und endet an der Lunge.', does: 'Durch welches Rohr geht dein Atem?' }, // prettier-ignore
  lungs: { name: 'Lunge', the: 'die Lunge', where: 'Sie hat zwei Flügel, links und rechts in der Brust.', does: 'Was füllt sich mit Luft, wenn du einatmest?' }, // prettier-ignore
  heart: { name: 'Herz', the: 'das Herz', where: 'Es ist in der Brust, zwischen den Lungenflügeln.', does: 'Was schlägt und pumpt das Blut durch deinen Körper?' }, // prettier-ignore
  liver: { name: 'Leber', the: 'die Leber', where: 'Sie ist dunkelbraun, neben dem Magen.' },
  stomach: { name: 'Magen', the: 'der Magen', where: 'Er ist ein Beutel am Ende der Speiseröhre.', does: 'Wo wird dein Essen zu einem weichen Brei geknetet?' }, // prettier-ignore
  smallGut: { name: 'Dünndarm', the: 'der Dünndarm', where: 'Er ist ein langer dünner Schlauch, mitten im Bauch zusammengefaltet.', does: 'Wo geht das Gute aus deinem Essen ins Blut über?' }, // prettier-ignore
  largeGut: { name: 'Dickdarm', the: 'der Dickdarm', where: 'Er ist ein dicker Schlauch und liegt wie ein Rahmen um den dünnen.', does: 'Was holt das Wasser aus dem, was vom Essen übrig ist?' }, // prettier-ignore
};
const es: PartTable = {
  skull: { name: 'Cráneo', the: 'el cráneo', where: 'Es el hueso de la cabeza.', does: '¿Qué hueso protege tu cerebro como un casco?' }, // prettier-ignore
  spine: { name: 'Columna', the: 'la columna', where: 'Es una fila larga de muchos huesos pequeños en la espalda.', does: '¿Qué huesos pequeños te mantienen derecho y aun así te dejan doblarte?' }, // prettier-ignore
  ribs: { name: 'Costillas', the: 'las costillas', many: true, where: 'Rodean el pecho como los barrotes de una jaula.', does: '¿Qué huesos rodean tu corazón y tus pulmones como una jaula?' }, // prettier-ignore
  pelvis: { name: 'Pelvis', the: 'la pelvis', where: 'Parece un cuenco, y ahí empiezan las piernas.', does: '¿Sobre qué hueso te sientas?' }, // prettier-ignore
  upperArm: { name: 'Hueso del brazo', the: 'el hueso del brazo', where: 'Va del hombro al codo.' },
  foreArm: { name: 'Huesos del antebrazo', the: 'los huesos del antebrazo', many: true, where: 'Son dos y están entre el codo y la mano.' }, // prettier-ignore
  hand: { name: 'Huesos de la mano', the: 'los huesos de la mano', many: true, where: 'Están al final del brazo.', does: '¿Qué huesos necesitas para sujetar un lápiz?' }, // prettier-ignore
  thigh: { name: 'Hueso del muslo', the: 'el hueso del muslo', where: 'Va de la cadera a la rodilla.', does: '¿Cuál es el hueso más largo de todos?' }, // prettier-ignore
  knee: { name: 'Rótula', the: 'la rótula', where: 'Es pequeña y redonda, en mitad de la pierna.', does: '¿Qué hueso pequeño y redondo protege tu rodilla como un escudo?' }, // prettier-ignore
  shin: { name: 'Tibia', the: 'la tibia', where: 'Está entre la rodilla y el pie.' },
  foot: { name: 'Huesos del pie', the: 'los huesos del pie', many: true, where: 'Más abajo ya no hay nada.', does: '¿Qué huesos te llevan en cada paso?' }, // prettier-ignore
  neck: { name: 'Huesos del cuello', the: 'los huesos del cuello', many: true, where: 'Unen la cabeza con el cuerpo.' }, // prettier-ignore
  tail: { name: 'Huesos de la cola', the: 'los huesos de la cola', many: true, where: 'Ahí sigue la espalda, cada vez más fina.' }, // prettier-ignore
  wing: { name: 'Huesos del ala', the: 'los huesos del ala', many: true, where: 'Empiezan en el hombro, como un brazo.' }, // prettier-ignore
  frontLeg: { name: 'Pata delantera', the: 'los huesos de la pata delantera', many: true, where: 'Están debajo del pecho.' }, // prettier-ignore
  hindLeg: { name: 'Pata trasera', the: 'los huesos de la pata trasera', many: true, where: 'Empiezan en la parte de atrás del cuerpo.' }, // prettier-ignore
  brain: { name: 'Cerebro', the: 'el cerebro', where: 'Está dentro de la cabeza, arriba del todo.', does: '¿Con qué piensas y sueñas?' }, // prettier-ignore
  nose: { name: 'Nariz', the: 'la nariz', where: 'Con ella puedes oler.' },
  mouth: { name: 'Boca', the: 'la boca', where: 'Dentro están tus dientes.' },
  gullet: { name: 'Esófago', the: 'el esófago', where: 'Es un tubo fino que baja de la boca al estómago.', does: '¿Por qué tubo baja tu comida?' }, // prettier-ignore
  windpipe: { name: 'Tráquea', the: 'la tráquea', where: 'Es un tubo del cuello que termina en los pulmones.', does: '¿Por qué tubo pasa tu respiración?' }, // prettier-ignore
  lungs: { name: 'Pulmones', the: 'los pulmones', many: true, where: 'Son dos: uno a la izquierda y otro a la derecha del pecho.', does: '¿Qué se llena de aire cuando inspiras?' }, // prettier-ignore
  heart: { name: 'Corazón', the: 'el corazón', where: 'Está en el pecho, entre los pulmones.', does: '¿Qué late y bombea la sangre por tu cuerpo?' }, // prettier-ignore
  liver: {
    name: 'Hígado',
    the: 'el hígado',
    where: 'Es marrón oscuro y está al lado del estómago.',
  },
  stomach: { name: 'Estómago', the: 'el estómago', where: 'Es una bolsa al final del esófago.', does: '¿Dónde se amasa tu comida hasta que queda blanda?' }, // prettier-ignore
  smallGut: { name: 'Intestino delgado', the: 'el intestino delgado', where: 'Es un tubo largo y fino, plegado en medio de la barriga.', does: '¿Dónde pasa lo bueno de tu comida a la sangre?' }, // prettier-ignore
  largeGut: { name: 'Intestino grueso', the: 'el intestino grueso', where: 'Es un tubo ancho que rodea al fino como un marco.', does: '¿Qué saca el agua de lo que queda de la comida?' }, // prettier-ignore
};
const fr: PartTable = {
  skull: { name: 'Crâne', the: 'le crâne', where: 'C’est l’os de la tête.', does: 'Quel os protège ton cerveau comme un casque ?' }, // prettier-ignore
  spine: { name: 'Colonne vertébrale', the: 'la colonne vertébrale', where: 'C’est une longue rangée de petits os dans le dos.', does: 'Quels petits os te tiennent droit et te laissent quand même te pencher ?' }, // prettier-ignore
  ribs: { name: 'Côtes', the: 'les côtes', many: true, where: 'Elles entourent la poitrine comme les barreaux d’une cage.', does: 'Quels os entourent ton cœur et tes poumons comme une cage ?' }, // prettier-ignore
  pelvis: { name: 'Bassin', the: 'le bassin', where: 'Il ressemble à un bol, et les jambes commencent là.', does: 'Sur quel os es-tu assis ?' }, // prettier-ignore
  upperArm: { name: 'Os du bras', the: 'l’os du bras', where: 'Il va de l’épaule au coude.' },
  foreArm: { name: 'Os de l’avant-bras', the: 'les os de l’avant-bras', many: true, where: 'Il y en a deux, entre le coude et la main.' }, // prettier-ignore
  hand: { name: 'Os de la main', the: 'les os de la main', many: true, where: 'Ils sont au bout du bras.', does: 'Quels os te faut-il pour tenir un crayon ?' }, // prettier-ignore
  thigh: { name: 'Os de la cuisse', the: 'l’os de la cuisse', where: 'Il va de la hanche au genou.', does: 'Quel os est le plus long de tous ?' }, // prettier-ignore
  knee: { name: 'Rotule', the: 'la rotule', where: 'Elle est petite et ronde, au milieu de la jambe.', does: 'Quel petit os rond protège ton genou comme un bouclier ?' }, // prettier-ignore
  shin: { name: 'Tibia', the: 'le tibia', where: 'Il est entre le genou et le pied.' },
  foot: { name: 'Os du pied', the: 'les os du pied', many: true, where: 'Plus bas, il n’y a plus rien.', does: 'Quels os te portent à chaque pas ?' }, // prettier-ignore
  neck: { name: 'Os du cou', the: 'les os du cou', many: true, where: 'Ils relient la tête au corps.' }, // prettier-ignore
  tail: { name: 'Os de la queue', the: 'les os de la queue', many: true, where: 'Le dos continue là, de plus en plus fin.' }, // prettier-ignore
  wing: { name: 'Os de l’aile', the: 'les os de l’aile', many: true, where: 'Ils commencent à l’épaule, comme un bras.' }, // prettier-ignore
  frontLeg: { name: 'Patte avant', the: 'les os de la patte avant', many: true, where: 'Ils sont sous la poitrine.' }, // prettier-ignore
  hindLeg: { name: 'Patte arrière', the: 'les os de la patte arrière', many: true, where: 'Ils commencent à l’arrière du corps.' }, // prettier-ignore
  brain: { name: 'Cerveau', the: 'le cerveau', where: 'Il est dans la tête, tout en haut.', does: 'Avec quoi penses-tu et rêves-tu ?' }, // prettier-ignore
  nose: { name: 'Nez', the: 'le nez', where: 'Avec lui, tu peux sentir.' },
  mouth: { name: 'Bouche', the: 'la bouche', where: 'Tes dents sont dedans.' },
  gullet: { name: 'Œsophage', the: 'l’œsophage', where: 'C’est un tube fin qui descend de la bouche à l’estomac.', does: 'Par quel tube descend ta nourriture ?' }, // prettier-ignore
  windpipe: { name: 'Trachée', the: 'la trachée', where: 'C’est un tube dans le cou qui finit aux poumons.', does: 'Par quel tube passe ton souffle ?' }, // prettier-ignore
  lungs: { name: 'Poumons', the: 'les poumons', many: true, where: 'Il y en a deux, à gauche et à droite dans la poitrine.', does: 'Qu’est-ce qui se remplit d’air quand tu inspires ?' }, // prettier-ignore
  heart: { name: 'Cœur', the: 'le cœur', where: 'Il est dans la poitrine, entre les poumons.', does: 'Qu’est-ce qui bat et pompe le sang dans ton corps ?' }, // prettier-ignore
  liver: { name: 'Foie', the: 'le foie', where: 'Il est brun foncé, à côté de l’estomac.' },
  stomach: { name: 'Estomac', the: 'l’estomac', where: 'C’est une poche au bout de l’œsophage.', does: 'Où ta nourriture devient-elle une purée toute molle ?' }, // prettier-ignore
  smallGut: { name: 'Intestin grêle', the: 'l’intestin grêle', where: 'C’est un long tube fin, plié au milieu du ventre.', does: 'Où ce qui est bon dans ta nourriture passe-t-il dans le sang ?' }, // prettier-ignore
  largeGut: { name: 'Gros intestin', the: 'le gros intestin', where: 'C’est un gros tube qui entoure le petit comme un cadre.', does: 'Qu’est-ce qui reprend l’eau de ce qui reste de la nourriture ?' }, // prettier-ignore
};
export const PART_WORDS: Readonly<Record<Locale, PartTable>> = { en, de, es, fr: french(fr) };

type Names = Readonly<Record<PatientId, Named>>;
export const PATIENT_NAMES: Readonly<Record<Locale, Names>> = {
  en: {
    dog: ['Dog', 'the dog'],
    cat: ['Cat', 'the cat'],
    child: ['Child', 'the child'],
    rabbit: ['Rabbit', 'the rabbit'],
    fish: ['Fish', 'the fish'],
    elephant: ['Elephant', 'the elephant'],
    snake: ['Snake', 'the snake'],
    frog: ['Frog', 'the frog'],
    bat: ['Bat', 'the bat'],
    giraffe: ['Giraffe', 'the giraffe'],
    turtle: ['Tortoise', 'the tortoise'],
    parrot: ['Parrot', 'the parrot'],
    penguin: ['Penguin', 'the penguin'],
  },
  de: {
    dog: ['Hund', 'der Hund'],
    cat: ['Katze', 'die Katze'],
    child: ['Kind', 'das Kind'],
    rabbit: ['Kaninchen', 'das Kaninchen'],
    fish: ['Fisch', 'der Fisch'],
    elephant: ['Elefant', 'der Elefant'],
    snake: ['Schlange', 'die Schlange'],
    frog: ['Frosch', 'der Frosch'],
    bat: ['Fledermaus', 'die Fledermaus'],
    giraffe: ['Giraffe', 'die Giraffe'],
    turtle: ['Schildkröte', 'die Schildkröte'],
    parrot: ['Papagei', 'der Papagei'],
    penguin: ['Pinguin', 'der Pinguin'],
  },
  es: {
    dog: ['Perro', 'el perro'],
    cat: ['Gato', 'el gato'],
    child: ['Niño', 'el niño'],
    rabbit: ['Conejo', 'el conejo'],
    fish: ['Pez', 'el pez'],
    elephant: ['Elefante', 'el elefante'],
    snake: ['Serpiente', 'la serpiente'],
    frog: ['Rana', 'la rana'],
    bat: ['Murciélago', 'el murciélago'],
    giraffe: ['Jirafa', 'la jirafa'],
    turtle: ['Tortuga', 'la tortuga'],
    parrot: ['Loro', 'el loro'],
    penguin: ['Pingüino', 'el pingüino'],
  },
  fr: {
    dog: ['Chien', 'le chien'],
    cat: ['Chat', 'le chat'],
    child: ['Enfant', 'l’enfant'],
    rabbit: ['Lapin', 'le lapin'],
    fish: ['Poisson', 'le poisson'],
    elephant: ['Éléphant', 'l’éléphant'],
    snake: ['Serpent', 'le serpent'],
    frog: ['Grenouille', 'la grenouille'],
    bat: ['Chauve-souris', 'la chauve-souris'],
    giraffe: ['Girafe', 'la girafe'],
    turtle: ['Tortue', 'la tortue'],
    parrot: ['Perroquet', 'le perroquet'],
    penguin: ['Manchot', 'le manchot'],
  },
};

/** "Where is the child's left hand?", in one piece for every part: the words bend with it. */
type Sided = Readonly<Record<SidedId, readonly [left: string, right: string]>>;
const SIDES: Readonly<Record<Locale, readonly [ask: (what: string) => string, parts: Sided]>> = {
  en: [
    (what) => `Where is the child’s ${what}? Tap it!`,
    {
      hand: ['left hand', 'right hand'],
      foot: ['left foot', 'right foot'],
      knee: ['left knee', 'right knee'],
      foreArm: ['left forearm', 'right forearm'],
      thigh: ['left thigh', 'right thigh'],
    },
  ],
  de: [
    (what) => `Wo ist ${what} vom Kind? Tipp darauf!`,
    {
      hand: ['die linke Hand', 'die rechte Hand'],
      foot: ['der linke Fuß', 'der rechte Fuß'],
      knee: ['das linke Knie', 'das rechte Knie'],
      foreArm: ['der linke Unterarm', 'der rechte Unterarm'],
      thigh: ['der linke Oberschenkel', 'der rechte Oberschenkel'],
    },
  ],
  es: [
    (what) => `¿Dónde está ${what} del niño? ¡Toca ahí!`,
    {
      hand: ['la mano izquierda', 'la mano derecha'],
      foot: ['el pie izquierdo', 'el pie derecho'],
      knee: ['la rodilla izquierda', 'la rodilla derecha'],
      foreArm: ['el antebrazo izquierdo', 'el antebrazo derecho'],
      thigh: ['el muslo izquierdo', 'el muslo derecho'],
    },
  ],
  fr: [
    (what) => french(`Où est ${what} de l’enfant ? Touche !`),
    {
      hand: ['la main gauche', 'la main droite'],
      foot: ['le pied gauche', 'le pied droit'],
      knee: ['le genou gauche', 'le genou droit'],
      foreArm: ['l’avant-bras gauche', 'l’avant-bras droit'],
      thigh: ['la cuisse gauche', 'la cuisse droite'],
    },
  ],
};
export function askSide(locale: Locale, part: SidedId, side: Side): string {
  const [ask, parts] = SIDES[locale];
  return ask(parts[part][side === 'left' ? 0 : 1]);
}
