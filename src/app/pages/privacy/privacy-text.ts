import type { Locale } from '../../core/messages';

/**
 * The privacy notice, for parents and teachers. It describes exactly what
 * `core/analytics` sends (docs/analytics.md): change both together.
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
  updated: 'Last updated: 11 December 2026',
  intro:
    'Feenland Mathezauber is a maths game for children. It has no accounts, no adverts and no cookies. This page explains which data the game handles and why.',
  back: 'Back to the adventure',
  sections: [
    {
      heading: 'Who is responsible',
      paragraphs: [
        `Christopher Holder, who makes Feenland Mathezauber. Contact: through the project page at ${CONTACT}.`,
      ],
    },
    {
      heading: 'What stays on this device',
      paragraphs: [
        'Progress, stars, dragons, horses and settings are saved in this browser so the game can carry on where it stopped. They are never sent to us. Clearing the browser’s data for this site deletes them.',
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
        'the game’s language and version, the kind of device (phone, tablet or computer), the browser family and the country',
      ],
      after: [
        'The events of one visit share a random number that exists only while the page is open. It is never stored on the device, so a later visit cannot be linked to an earlier one. We never collect names or anything a child types, individual answers, saved progress, IP addresses or any other identifier, and the statistics use no cookies or similar techniques.',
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
  updated: 'Stand: 11. Dezember 2026',
  intro:
    'Feenland Mathezauber ist ein Mathespiel für Kinder. Es hat keine Konten, keine Werbung und keine Cookies. Diese Seite erklärt, welche Daten das Spiel verarbeitet und warum.',
  back: 'Zurück zum Abenteuer',
  sections: [
    {
      heading: 'Verantwortlich',
      paragraphs: [
        `Christopher Holder, der Feenland Mathezauber entwickelt. Kontakt: über die Projektseite ${CONTACT}.`,
      ],
    },
    {
      heading: 'Was auf diesem Gerät bleibt',
      paragraphs: [
        'Fortschritt, Sterne, Drachen, Pferde und Einstellungen werden in diesem Browser gespeichert, damit das Spiel dort weitergeht, wo es aufgehört hat. Sie werden nie an uns gesendet. Wer die Browserdaten dieser Website löscht, löscht auch sie.',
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
        'Sprache und Version des Spiels, die Art des Geräts (Handy, Tablet oder Computer), die Browserfamilie und das Land',
      ],
      after: [
        'Die Ereignisse eines Besuchs teilen eine Zufallszahl, die nur existiert, solange die Seite offen ist. Sie wird nie auf dem Gerät gespeichert, daher lässt sich ein späterer Besuch nicht mit einem früheren verbinden. Wir erfassen nie Namen oder etwas, das ein Kind eintippt, keine einzelnen Antworten, keinen gespeicherten Fortschritt, keine IP-Adressen und keine anderen Kennungen; die Statistik verwendet keine Cookies oder ähnlichen Techniken.',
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
  updated: 'Última actualización: 11 de diciembre de 2026',
  intro:
    'Feenland Mathezauber es un juego de matemáticas para niños. No tiene cuentas, ni anuncios, ni cookies. Esta página explica qué datos trata el juego y por qué.',
  back: 'Volver a la aventura',
  sections: [
    {
      heading: 'Responsable',
      paragraphs: [
        `Christopher Holder, quien crea Feenland Mathezauber. Contacto: a través de la página del proyecto, ${CONTACT}.`,
      ],
    },
    {
      heading: 'Lo que se queda en este dispositivo',
      paragraphs: [
        'El progreso, las estrellas, los dragones, los caballos y los ajustes se guardan en este navegador para que el juego siga donde lo dejaste. Nunca se nos envían. Al borrar los datos del navegador para este sitio, se borran.',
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
        'el idioma y la versión del juego, el tipo de dispositivo (móvil, tableta u ordenador), la familia del navegador y el país',
      ],
      after: [
        'Los eventos de una visita comparten un número aleatorio que solo existe mientras la página está abierta. Nunca se guarda en el dispositivo, así que una visita posterior no puede relacionarse con una anterior. Nunca recogemos nombres ni nada que escriba un niño, respuestas individuales, progreso guardado, direcciones IP ni otros identificadores, y las estadísticas no usan cookies ni técnicas parecidas.',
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
  updated: 'Dernière mise à jour : 11 décembre 2026',
  intro:
    'Feenland Mathezauber est un jeu de maths pour les enfants. Il n’a ni comptes, ni publicités, ni cookies. Cette page explique quelles données le jeu traite et pourquoi.',
  back: 'Retour à l’aventure',
  sections: [
    {
      heading: 'Responsable',
      paragraphs: [
        `Christopher Holder, qui crée Feenland Mathezauber. Contact : via la page du projet, ${CONTACT}.`,
      ],
    },
    {
      heading: 'Ce qui reste sur cet appareil',
      paragraphs: [
        'La progression, les étoiles, les dragons, les chevaux et les réglages sont enregistrés dans ce navigateur pour que le jeu reprenne là où il s’est arrêté. Ils ne nous sont jamais envoyés. Effacer les données du navigateur pour ce site les supprime.',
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
        'la langue et la version du jeu, le type d’appareil (téléphone, tablette ou ordinateur), la famille du navigateur et le pays',
      ],
      after: [
        'Les événements d’une visite partagent un nombre aléatoire qui n’existe que tant que la page est ouverte. Il n’est jamais enregistré sur l’appareil : une visite ultérieure ne peut donc pas être reliée à une précédente. Nous ne collectons jamais de noms ni rien de ce qu’un enfant tape, aucune réponse individuelle, aucune progression enregistrée, aucune adresse IP ni aucun autre identifiant, et les statistiques n’utilisent ni cookies ni techniques similaires.',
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

export const privacyText: Record<Locale, PrivacyText> = { en, de, es, fr };
