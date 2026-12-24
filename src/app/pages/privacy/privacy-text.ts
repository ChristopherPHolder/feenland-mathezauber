import type { Locale } from '../../core/messages';
import { french } from '../../core/french';

/**
 * The privacy notice, for parents and teachers. It describes exactly what
 * `core/analytics` sends (docs/analytics.md) and what the accounts keep (migrations/,
 * docs/architecture/accounts.md): change them together.
 */
export interface PrivacySection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly list?: readonly string[];
  /** A paragraph after the list. */
  readonly after?: readonly string[];
}

export interface PrivacyText {
  readonly title: string;
  readonly updated: string;
  readonly intro: string;
  readonly back: string;
  readonly sections: readonly PrivacySection[];
}

const CONTACT = 'github.com/ChristopherPHolder/feenland-mathezauber';

const en: PrivacyText = {
  title: 'Privacy',
  updated: 'Last updated: 24 December 2026',
  intro:
    'Scoluna is a learning game for children, starting with maths. It has no adverts. Children can play as guests without any account; grown-ups can make a free account for a family or a classroom. This page explains which data the game handles and why.',
  back: 'Back to the adventure',
  sections: [
    {
      heading: 'Who is responsible',
      paragraphs: [
        `Christopher Holder, who makes Scoluna. Contact: through the project page at ${CONTACT}.`,
      ],
    },
    {
      heading: 'Playing as a guest',
      paragraphs: [
        'Progress, stars, dragons, horses and settings are saved in this browser so the game can carry on where it stopped. The last finished rounds (level, time, right answers, mistakes and stars) are kept here too, so a grown-up can see what goes well and what is tricky, and so is which sums your child already knows, so the games can bring the tricky ones back. A guest’s data is never sent to us. Clearing the browser’s data for this site deletes it.',
      ],
    },
    {
      heading: 'Accounts for families and classrooms',
      paragraphs: ['When a grown-up makes an account, our server keeps:'],
      list: [
        'the grown-up’s name, email address and password (the password only as a secure hash)',
        'the families and classrooms they make, and the other grown-ups they share them with',
        'for each child they add: a name or nickname, a username for the login card, the picture password (only as a secure hash) and, if the grown-up fills them in, age, school year, birth month, gender, favourite colour and avatar',
        'each child’s saved progress (stars, dragons, collections, game settings) and a list of finished rounds: game, level, date, time taken, right answers, mistakes and stars',
      ],
      after: [
        'This lets a child carry on from any device and lets the grown-up see how the child is getting on. Children never need an email address. Legal basis: providing the account the grown-up asked for (Art. 6(1)(b) GDPR).',
        'Signing in as a grown-up sets one cookie that only keeps the session open; it is needed for the account to work and is used for nothing else. We do not keep the IP address or browser of a session.',
        'The accounts are stored in Cloudflare D1 (see Hosting) for as long as the account exists. A grown-up can remove a child, delete a family or classroom, or delete the whole account at any time in the grown-ups’ area; the data on our server is then deleted straight away.',
        'To help when something goes wrong and to keep things tidy, the operator of Scoluna can see the names, email addresses and usernames, who is in which family or classroom, and how much and when a child last played. The operator can take someone out of a family or classroom, put them back, or delete an account, a child or a group.',
      ],
    },
    {
      heading: 'Anonymous usage statistics',
      paragraphs: [
        'To learn which games are played and where they get too hard, the game sends anonymous events to its own server while it is open:',
      ],
      list: [
        'which pages and levels are opened, and whether a level was finished (with its stars), lost or left early, with the time it took',
        'settings switched during the visit: sound, calm motion, language',
        'when the 3D view cannot start, and the game’s error messages',
        'campaign labels (UTM tags) on shared links that brought visitors to the game',
        'the game’s language and version, the kind of device (phone, tablet or computer), the browser family and the country',
      ],
      after: [
        'The events of one visit share a random number that exists only while the page is open. It is never stored on the device, and it is not linked to any other visit. We never store names or anything a child types, individual answers, saved progress or IP addresses in the statistics, and they use no cookies or similar techniques.',
        'To count how many different devices visit in a day, our server turns the network address and the browser’s identification into a scrambled value (a hash), using a random key that changes every day. It keeps only that value, only to avoid counting the same device twice that day, and stores it apart from the events. When the next day’s count begins, the key and all these values are deleted, so nobody can be recognised on another day.',
        'Legal basis: our legitimate interest in making the games better (Art. 6(1)(f) GDPR). Nothing is stored on or read from the device for the statistics.',
        'The events are kept in Cloudflare Workers Analytics Engine for three months and then deleted automatically.',
        'You can switch the statistics off in Settings; the game then remembers that choice on this device and sends nothing. Nothing is sent either when the browser asks for it with Global Privacy Control or Do Not Track.',
      ],
    },
    {
      heading: 'Hosting',
      paragraphs: [
        'Cloudflare, Inc. (101 Townsend St, San Francisco, CA 94107, USA) delivers the game on our behalf under a data processing agreement. To deliver the pages, Cloudflare has to process connection data such as the IP address; we do not receive or keep it. Cloudflare is certified under the EU–U.S. Data Privacy Framework.',
      ],
    },
    {
      heading: 'Your rights',
      paragraphs: [
        'You have the right to access, rectification, erasure, restriction of processing and objection (Art. 15–21 GDPR). Because the statistics hold nothing that identifies a person, we usually cannot tell which events belong to whom.',
        'You can complain to the Austrian Data Protection Authority (Datenschutzbehörde, Barichgasse 40–42, 1030 Vienna, dsb.gv.at) or to the authority where you live.',
      ],
    },
  ],
};

const de: PrivacyText = {
  title: 'Datenschutz',
  updated: 'Stand: 24. Dezember 2026',
  intro:
    'Scoluna ist ein Lernspiel für Kinder, das mit Mathe beginnt. Es hat keine Werbung. Kinder können ohne Konto als Gast spielen; Erwachsene können ein kostenloses Konto für eine Familie oder eine Klasse anlegen. Diese Seite erklärt, welche Daten das Spiel verarbeitet und warum.',
  back: 'Zurück zum Abenteuer',
  sections: [
    {
      heading: 'Verantwortlich',
      paragraphs: [
        `Christopher Holder, der Scoluna entwickelt. Kontakt: über die Projektseite ${CONTACT}.`,
      ],
    },
    {
      heading: 'Spielen als Gast',
      paragraphs: [
        'Fortschritt, Sterne, Drachen, Pferde und Einstellungen werden in diesem Browser gespeichert, damit das Spiel dort weitergeht, wo es aufgehört hat. Auch die letzten gespielten Runden (Level, Zeit, richtige Antworten, Fehler und Sterne) bleiben hier, damit Erwachsene sehen, was gut klappt und was noch knifflig ist, und welche Rechnungen das Kind schon kann, damit die Spiele die kniffligen wiederbringen. Die Daten eines Gastes werden nie an uns gesendet. Wer die Browserdaten dieser Website löscht, löscht auch sie.',
      ],
    },
    {
      heading: 'Konten für Familien und Klassen',
      paragraphs: ['Legt ein Erwachsener ein Konto an, speichert unser Server:'],
      list: [
        'Name, E-Mail-Adresse und Passwort des Erwachsenen (das Passwort nur als sicherer Hash)',
        'die angelegten Familien und Klassen und die anderen Erwachsenen, mit denen sie geteilt werden',
        'für jedes hinzugefügte Kind: einen Namen oder Spitznamen, einen Benutzernamen für die Anmeldekarte, das Bilder-Passwort (nur als sicherer Hash) und, falls der Erwachsene sie ausfüllt, Alter, Schulstufe, Geburtsmonat, Geschlecht, Lieblingsfarbe und Avatar',
        'den gespeicherten Fortschritt jedes Kindes (Sterne, Drachen, Sammlungen, Spieleinstellungen) und eine Liste gespielter Runden: Spiel, Level, Datum, Dauer, richtige Antworten, Fehler und Sterne',
      ],
      after: [
        'So kann ein Kind auf jedem Gerät weiterspielen, und der Erwachsene sieht, wie es dem Kind geht. Kinder brauchen nie eine E-Mail-Adresse. Rechtsgrundlage: die Bereitstellung des Kontos, das der Erwachsene angelegt hat (Art. 6 Abs. 1 lit. b DSGVO).',
        'Die Anmeldung als Erwachsener setzt ein Cookie, das nur die Sitzung offen hält; es ist für das Konto nötig und wird für nichts anderes verwendet. IP-Adresse und Browser einer Sitzung speichern wir nicht.',
        'Die Konten werden in Cloudflare D1 gespeichert (siehe Hosting), solange das Konto besteht. Ein Erwachsener kann jederzeit im Bereich für Erwachsene ein Kind entfernen, eine Familie oder Klasse löschen oder das ganze Konto löschen; die Daten auf unserem Server werden dann sofort gelöscht.',
        'Um bei Problemen zu helfen und Ordnung zu halten, kann der Betreiber von Scoluna die Namen, E-Mail-Adressen und Benutzernamen sehen, wer in welcher Familie oder Klasse ist und wie viel und wann ein Kind zuletzt gespielt hat. Der Betreiber kann jemanden aus einer Familie oder Klasse herausnehmen, wieder hinzufügen oder ein Konto, ein Kind oder eine Gruppe löschen.',
      ],
    },
    {
      heading: 'Anonyme Nutzungsstatistik',
      paragraphs: [
        'Damit wir sehen, welche Spiele gespielt werden und wo sie zu schwer werden, sendet das Spiel, solange es offen ist, anonyme Ereignisse an seinen eigenen Server:',
      ],
      list: [
        'welche Seiten und Level geöffnet werden und ob ein Level geschafft (mit seinen Sternen), verloren oder vorzeitig verlassen wurde, mit der Dauer',
        'Einstellungen, die während des Besuchs umgeschaltet werden: Ton, ruhige Bewegung, Sprache',
        'wenn die 3D-Ansicht nicht starten kann, und Fehlermeldungen des Spiels',
        'Kampagnenbezeichnungen (UTM-Tags) aus geteilten Links zum Spiel',
        'Sprache und Version des Spiels, die Art des Geräts (Handy, Tablet oder Computer), die Browserfamilie und das Land',
      ],
      after: [
        'Die Ereignisse eines Besuchs teilen eine Zufallszahl, die nur existiert, solange die Seite offen ist. Sie wird nie auf dem Gerät gespeichert, und sie wird mit keinem anderen Besuch verbunden. In der Statistik speichern wir nie Namen oder etwas, das ein Kind eintippt, keine einzelnen Antworten, keinen gespeicherten Fortschritt und keine IP-Adressen; sie verwendet keine Cookies oder ähnlichen Techniken.',
        'Um zu zählen, wie viele verschiedene Geräte an einem Tag zu Besuch sind, macht unser Server aus der Netzwerkadresse und der Browserkennung mit einem zufälligen, täglich neuen Schlüssel einen Prüfwert (Hash). Nur dieser Wert wird gespeichert, getrennt von den Ereignissen und nur, damit dasselbe Gerät an diesem Tag nicht doppelt zählt. Sobald die Zählung des nächsten Tages beginnt, werden der Schlüssel und alle diese Werte gelöscht, sodass niemand an einem anderen Tag wiedererkannt werden kann.',
        'Rechtsgrundlage: unser berechtigtes Interesse, die Spiele zu verbessern (Art. 6 Abs. 1 lit. f DSGVO). Für die Statistik wird nichts auf dem Gerät gespeichert oder von dort ausgelesen.',
        'Die Ereignisse werden drei Monate in Cloudflare Workers Analytics Engine aufbewahrt und danach automatisch gelöscht.',
        'In den Einstellungen lässt sich die Statistik ausschalten; das Spiel merkt sich diese Wahl dann auf diesem Gerät und sendet nichts. Ebenso wird nichts gesendet, wenn der Browser das mit Global Privacy Control oder Do Not Track verlangt.',
      ],
    },
    {
      heading: 'Hosting',
      paragraphs: [
        'Cloudflare, Inc. (101 Townsend St, San Francisco, CA 94107, USA) liefert das Spiel in unserem Auftrag aus, auf Grundlage eines Auftragsverarbeitungsvertrags. Um die Seiten auszuliefern, muss Cloudflare Verbindungsdaten wie die IP-Adresse verarbeiten; wir erhalten oder speichern sie nicht. Cloudflare ist nach dem EU-US Data Privacy Framework zertifiziert.',
      ],
    },
    {
      heading: 'Deine Rechte',
      paragraphs: [
        'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Widerspruch (Art. 15–21 DSGVO). Da die Statistik nichts enthält, das eine Person erkennbar macht, können wir meist nicht sagen, welche Ereignisse zu wem gehören.',
        'Beschwerden kannst du bei der österreichischen Datenschutzbehörde (Barichgasse 40–42, 1030 Wien, dsb.gv.at) oder bei der Aufsichtsbehörde deines Wohnorts einreichen.',
      ],
    },
  ],
};

const es: PrivacyText = {
  title: 'Privacidad',
  updated: 'Última actualización: 24 de diciembre de 2026',
  intro:
    'Scoluna es un juego educativo para niños que empieza por las matemáticas. No tiene publicidad. Los niños pueden jugar como invitados sin ninguna cuenta; los adultos pueden crear una cuenta gratuita para una familia o una clase. Esta página explica qué datos maneja el juego y por qué.',
  back: 'Volver a la aventura',
  sections: [
    {
      heading: 'Responsable',
      paragraphs: [
        `Christopher Holder, quien crea Scoluna. Contacto: a través de la página del proyecto, ${CONTACT}.`,
      ],
    },
    {
      heading: 'Jugar como invitado',
      paragraphs: [
        'El progreso, las estrellas, los dragones, los caballos y los ajustes se guardan en este navegador para que el juego continúe donde se quedó. También se guardan aquí las últimas rondas terminadas (nivel, tiempo, aciertos, errores y estrellas), para que un adulto vea qué sale bien y qué cuesta, y qué cuentas ya se sabe tu hijo o hija, para que los juegos repitan las difíciles. Los datos de un invitado nunca se nos envían. Borrar los datos del navegador para este sitio los elimina.',
      ],
    },
    {
      heading: 'Cuentas para familias y clases',
      paragraphs: ['Cuando un adulto crea una cuenta, nuestro servidor guarda:'],
      list: [
        'el nombre, la dirección de correo y la contraseña del adulto (la contraseña solo como hash seguro)',
        'las familias y clases que crea, y los otros adultos con quienes las comparte',
        'para cada niño que añade: un nombre o apodo, un nombre de usuario para la tarjeta de acceso, la contraseña de imágenes (solo como hash seguro) y, si el adulto los rellena, edad, curso, mes de nacimiento, género, color favorito y avatar',
        'el progreso guardado de cada niño (estrellas, dragones, colecciones, ajustes de juego) y una lista de rondas terminadas: juego, nivel, fecha, tiempo, respuestas correctas, errores y estrellas',
      ],
      after: [
        'Así un niño puede seguir jugando en cualquier dispositivo y el adulto puede ver cómo le va. Los niños nunca necesitan una dirección de correo. Base jurídica: prestar la cuenta que el adulto ha pedido (art. 6.1.b del RGPD).',
        'Iniciar sesión como adulto crea una cookie que solo mantiene la sesión abierta; es necesaria para la cuenta y no se usa para nada más. No guardamos la dirección IP ni el navegador de una sesión.',
        'Las cuentas se guardan en Cloudflare D1 (ver Alojamiento) mientras exista la cuenta. Un adulto puede quitar a un niño, borrar una familia o clase, o borrar toda la cuenta en cualquier momento en el área para adultos; los datos de nuestro servidor se borran entonces de inmediato.',
        'Para ayudar cuando algo falla y mantener el orden, el responsable de Scoluna puede ver los nombres, los correos electrónicos y los nombres de usuario, quién está en cada familia o clase, y cuánto y cuándo jugó un niño por última vez. Puede sacar a alguien de una familia o clase, volver a añadirlo, o borrar una cuenta, un niño o un grupo.',
      ],
    },
    {
      heading: 'Estadísticas de uso anónimas',
      paragraphs: [
        'Para saber qué juegos se juegan y dónde se vuelven demasiado difíciles, el juego envía eventos anónimos a su propio servidor mientras está abierto:',
      ],
      list: [
        'qué páginas y niveles se abren, y si un nivel se terminó (con sus estrellas), se perdió o se dejó antes de acabar, con el tiempo que llevó',
        'los ajustes cambiados durante la visita: sonido, movimiento tranquilo, idioma',
        'cuándo la vista 3D no puede arrancar, y los mensajes de error del juego',
        'las etiquetas de campaña (UTM) de los enlaces compartidos al juego',
        'el idioma y la versión del juego, el tipo de dispositivo (móvil, tableta u ordenador), la familia del navegador y el país',
      ],
      after: [
        'Los eventos de una visita comparten un número aleatorio que solo existe mientras la página está abierta. Nunca se guarda en el dispositivo, y no se relaciona con ninguna otra visita. En las estadísticas nunca guardamos nombres ni nada que escriba un niño, respuestas individuales, progreso guardado ni direcciones IP, y no usan cookies ni técnicas parecidas.',
        'Para contar cuántos dispositivos distintos nos visitan en un día, nuestro servidor convierte la dirección de red y la identificación del navegador en un valor codificado (hash), con una clave aleatoria que cambia cada día. Solo guarda ese valor, separado de los eventos y solo para no contar dos veces el mismo dispositivo ese día. Cuando empieza el recuento del día siguiente, se borran la clave y todos esos valores, de modo que nadie puede ser reconocido otro día.',
        'Base jurídica: nuestro interés legítimo en mejorar los juegos (art. 6.1.f RGPD). Para las estadísticas no se guarda ni se lee nada del dispositivo.',
        'Los eventos se guardan tres meses en Cloudflare Workers Analytics Engine y después se borran automáticamente.',
        'Puedes desactivar las estadísticas en Ajustes; el juego recuerda esa elección en este dispositivo y no envía nada. Tampoco se envía nada cuando el navegador lo pide con Global Privacy Control o Do Not Track.',
      ],
    },
    {
      heading: 'Alojamiento',
      paragraphs: [
        'Cloudflare, Inc. (101 Townsend St, San Francisco, CA 94107, EE. UU.) entrega el juego por encargo nuestro, con un contrato de encargo del tratamiento. Para entregar las páginas, Cloudflare tiene que tratar datos de conexión como la dirección IP; nosotros no los recibimos ni los guardamos. Cloudflare está certificada en el Marco de Privacidad de Datos UE-EE. UU.',
      ],
    },
    {
      heading: 'Tus derechos',
      paragraphs: [
        'Tienes derecho de acceso, rectificación, supresión, limitación del tratamiento y oposición (art. 15–21 RGPD). Como las estadísticas no contienen nada que identifique a una persona, normalmente no podemos saber qué eventos son de quién.',
        'Puedes reclamar ante la autoridad austriaca de protección de datos (Datenschutzbehörde, Barichgasse 40–42, 1030 Viena, dsb.gv.at) o ante la autoridad de tu país.',
      ],
    },
  ],
};

const fr: PrivacyText = {
  title: 'Confidentialité',
  updated: 'Dernière mise à jour : 24 décembre 2026',
  intro:
    'Scoluna est un jeu éducatif pour les enfants qui commence par les maths. Il n’a pas de publicité. Les enfants peuvent jouer en invité, sans aucun compte ; les adultes peuvent créer un compte gratuit pour une famille ou une classe. Cette page explique quelles données le jeu traite et pourquoi.',
  back: 'Retour à l’aventure',
  sections: [
    {
      heading: 'Responsable',
      paragraphs: [
        `Christopher Holder, qui crée Scoluna. Contact : via la page du projet, ${CONTACT}.`,
      ],
    },
    {
      heading: 'Jouer en invité',
      paragraphs: [
        'La progression, les étoiles, les dragons, les chevaux et les réglages sont enregistrés dans ce navigateur pour que le jeu reprenne là où il s’est arrêté. Les dernières manches terminées (niveau, temps, bonnes réponses, erreurs et étoiles) y restent aussi, pour qu’un adulte voie ce qui va bien et ce qui est difficile, ainsi que les calculs que votre enfant connaît déjà, pour que les jeux lui reproposent les plus difficiles. Les données d’un invité ne nous sont jamais envoyées. Effacer les données du navigateur pour ce site les supprime.',
      ],
    },
    {
      heading: 'Comptes pour les familles et les classes',
      paragraphs: ['Quand un adulte crée un compte, notre serveur conserve :'],
      list: [
        'le nom, l’adresse e-mail et le mot de passe de l’adulte (le mot de passe uniquement sous forme de hachage sécurisé)',
        'les familles et les classes qu’il crée, et les autres adultes avec qui il les partage',
        'pour chaque enfant ajouté : un prénom ou surnom, un nom d’utilisateur pour la carte de connexion, le mot de passe en images (uniquement sous forme de hachage sécurisé) et, si l’adulte les renseigne, l’âge, la classe, le mois de naissance, le genre, la couleur préférée et l’avatar',
        'la progression enregistrée de chaque enfant (étoiles, dragons, collections, réglages des jeux) et une liste des manches terminées : jeu, niveau, date, durée, bonnes réponses, erreurs et étoiles',
      ],
      after: [
        'Ainsi, un enfant peut continuer sur n’importe quel appareil et l’adulte voit comment il avance. Les enfants n’ont jamais besoin d’adresse e-mail. Base juridique : la fourniture du compte demandé par l’adulte (art. 6, par. 1, point b du RGPD).',
        'La connexion en tant qu’adulte dépose un cookie qui sert uniquement à garder la session ouverte ; il est nécessaire au compte et ne sert à rien d’autre. Nous ne conservons ni l’adresse IP ni le navigateur d’une session.',
        'Les comptes sont stockés dans Cloudflare D1 (voir Hébergement) tant que le compte existe. Un adulte peut à tout moment retirer un enfant, supprimer une famille ou une classe, ou supprimer tout le compte dans l’espace des adultes ; les données sur notre serveur sont alors supprimées immédiatement.',
        'Pour aider en cas de problème et garder de l’ordre, l’exploitant de Scoluna peut voir les noms, les adresses e-mail et les noms d’utilisateur, qui est dans quelle famille ou classe, ainsi que combien et quand un enfant a joué pour la dernière fois. Il peut retirer quelqu’un d’une famille ou d’une classe, l’y remettre, ou supprimer un compte, un enfant ou un groupe.',
      ],
    },
    {
      heading: 'Statistiques d’utilisation anonymes',
      paragraphs: [
        'Pour savoir quels jeux sont joués et où ils deviennent trop difficiles, le jeu envoie des événements anonymes à son propre serveur tant qu’il est ouvert :',
      ],
      list: [
        'quelles pages et quels niveaux sont ouverts, et si un niveau a été réussi (avec ses étoiles), perdu ou quitté avant la fin, avec le temps passé',
        'les réglages changés pendant la visite : son, mouvements calmes, langue',
        'quand la vue 3D ne peut pas démarrer, et les messages d’erreur du jeu',
        'les libellés de campagne (UTM) des liens partagés vers le jeu',
        'la langue et la version du jeu, le type d’appareil (téléphone, tablette ou ordinateur), la famille du navigateur et le pays',
      ],
      after: [
        'Les événements d’une visite partagent un nombre aléatoire qui n’existe que tant que la page est ouverte. Il n’est jamais enregistré sur l’appareil : il n’est relié à aucune autre visite. Dans les statistiques, nous n’enregistrons jamais de noms ni rien de ce qu’un enfant tape, aucune réponse individuelle, aucune progression ni aucune adresse IP, et elles n’utilisent ni cookies ni techniques similaires.',
        'Pour compter combien d’appareils différents viennent en une journée, notre serveur transforme l’adresse réseau et l’identification du navigateur en une empreinte (hash), avec une clé aléatoire qui change chaque jour. Il ne garde que cette empreinte, à part des événements et seulement pour ne pas compter deux fois le même appareil ce jour-là. Quand le comptage du jour suivant commence, la clé et toutes ces empreintes sont supprimées : personne ne peut être reconnu un autre jour.',
        'Base juridique : notre intérêt légitime à améliorer les jeux (art. 6, par. 1, point f du RGPD). Rien n’est enregistré sur l’appareil ni lu depuis celui-ci pour les statistiques.',
        'Les événements sont conservés trois mois dans Cloudflare Workers Analytics Engine, puis supprimés automatiquement.',
        'Tu peux désactiver les statistiques dans les Réglages ; le jeu retient alors ce choix sur cet appareil et n’envoie rien. Rien n’est envoyé non plus quand le navigateur le demande avec Global Privacy Control ou Do Not Track.',
      ],
    },
    {
      heading: 'Hébergement',
      paragraphs: [
        'Cloudflare, Inc. (101 Townsend St, San Francisco, CA 94107, États-Unis) diffuse le jeu pour notre compte, dans le cadre d’un accord de sous-traitance. Pour diffuser les pages, Cloudflare doit traiter des données de connexion comme l’adresse IP ; nous ne les recevons ni ne les conservons. Cloudflare est certifiée selon le cadre de protection des données UE–États-Unis.',
      ],
    },
    {
      heading: 'Tes droits',
      paragraphs: [
        'Tu as le droit d’accès, de rectification, d’effacement, de limitation du traitement et d’opposition (art. 15 à 21 du RGPD). Comme les statistiques ne contiennent rien qui identifie une personne, nous ne pouvons en général pas savoir quels événements appartiennent à qui.',
        'Tu peux introduire une réclamation auprès de l’autorité autrichienne de protection des données (Datenschutzbehörde, Barichgasse 40–42, 1030 Vienne, dsb.gv.at) ou auprès de l’autorité de ton pays.',
      ],
    },
  ],
};

export const privacyText: Record<Locale, PrivacyText> = { en, de, es, fr: french(fr) };
