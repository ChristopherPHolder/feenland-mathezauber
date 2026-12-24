/**
 * Zahlenreise 2 pages that other games practise. Many pages of the book are not sums to work
 * out (clock times, money, weights, charts, shapes, number walls, place value) and many times
 * tables are better drilled by derivation than in the castle. Each entry links one existing game
 * level to the chapter whose pages it practises; the hub shows it in that chapter's tab after
 * the lessons, and it plays as the game's own level with its own stars and best score.
 *
 * A level is listed only when everything it asks has been taught by the last page it names
 * (`book-links.spec.ts` checks every sum it can ask against `knowledgeAt`), and only in one
 * chapter. docs/schoolbook.md lists the pages that no game fits yet.
 */
export interface BookLink {
  /** 1 to 10, or 11 for "Fit für die 3. Klasse": the tab the card sits in. */
  readonly chapter: number;
  /** The book pages it practises, as the card shows them: "128", "144–145", "46, 156". */
  readonly pages: string;
  /**
   * The level as the hub knows it: a catalog level id, or `number-wall-<n>` for one level of
   * the magic walls (one catalog level whose levels open with `?level=n`).
   */
  readonly levelId: string;
}

const link = (chapter: number, pages: string, levelId: string): BookLink => ({
  chapter,
  pages,
  levelId,
});

export const bookLinks: readonly BookLink[] = [
  // Chapter 1, pages 7–21: back to numbers to 20.
  // Counting the class and making tally lists; numbers to 9, no sums.
  link(1, '7', 'meadow-1'),
  // The Rechenmauer of page 8: two bricks to 5, the top to 10.
  link(1, '8', 'number-wall-5'),
  // Word problems: "Finde die wichtigen Zahlen", then plus or minus. Coming and going to 10.
  link(1, '11', 'theatre-1'),
  link(1, '11', 'theatre-2'),
  // "Zerlege und rechne": fill the ten, then the rest (8 + 5 = 8 + 2 + 3).
  link(1, '14', 'gondola-4'),
  // "Rechne wie Zahra": down to the ten, then the rest (13 − 5 = 13 − 3 − 2).
  link(1, '15', 'gondola-5'),
  // The same stories across ten, and one with a number nobody needs.
  link(1, '11, 16', 'theatre-3'),
  link(1, '11, 16', 'theatre-12'),
  // Mirror pictures continued across a red line on squared paper.
  link(1, '17', 'glass-1'),
  // Tally lists of what was counted; adding two tallies crosses ten at most to 14.
  link(1, '17', 'meadow-2'),
  // The 0–100 number line in tens: only whole tens, posts at every ten.
  link(1, '18', 'star-catcher-4'),
  // Tens towers and loose ones make a two-digit number: 4 tens 9 ones is 49.
  link(1, '19', 'mine-1'),
  // Amounts laid with euro coins, to 12 € (the book uses 10-€ notes and 1-€ coins).
  link(1, '19', 'market-1'),
  // "Kopfnüsse: Knobelvierecke": four crates and their four sums, forwards, mixed and backwards.
  link(1, '20', 'express-9'),
  link(1, '20', 'express-10'),
  link(1, '20', 'express-11'),

  // Chapter 2, pages 22–41: missing numbers, comparing, ×2, whole tens.
  // Missing numbers to 20: 15 − ? = 9 is the book's Minusergänzung.
  link(2, '22', 'dragon-duel-7'),
  // "Stibitzgeschichten": how many were there before?
  link(2, '22', 'theatre-4'),
  // > and < between numbers to 20.
  link(2, '23–25', 'crocodile-1'),
  // A sum against a number: 7 + 2 < 10, 14 + 5 = 19.
  link(2, '25', 'crocodile-3'),
  // A difference against a number: 14 − 2 > 13, 20 − 7 = 13.
  link(2, '25', 'crocodile-4'),
  // Who has more, and how many more.
  link(2, '23–25', 'theatre-5'),
  link(2, '23–25', 'theatre-6'),
  // "Jedes Bild steht für eine Zahl": picture charts, one picture for one animal.
  link(2, '38', 'meadow-3'),
  // Picture charts where one picture stands for 2 (the 2 times table is page 31).
  link(2, '38', 'meadow-4'),
  // Paying an amount exactly with notes and coins, several ways (whole euros to 20).
  link(2, '39', 'market-2'),
  // Adding prices, then paying the total, like the circus families.
  link(2, '39', 'market-6'),
  // "Wie viel Geld bekommt jede Familie zurück?": change from a 10-€ note.
  link(2, '39', 'market-8'),
  // Change from a 20-€ note.
  link(2, '39', 'market-9'),

  // Chapter 3, pages 42–68: ×10, tens and ones, shapes and solids, ×5.
  // < and > to 100 with the digit-swap pairs (69 ○ 96).
  link(3, '46', 'crocodile-2'),
  // Numbers on the 0–100 number line with every ten labelled.
  link(3, '46', 'star-catcher-5'),
  // The Hunderterfeld: one stone right is 1 more, one stone down is 10 more.
  link(3, '47', 'garden-1'),
  link(3, '47', 'garden-2'),
  // "Wo wohnt die Zahl?": finding a number on the whole square, by its tens and ones.
  link(3, '47', 'garden-11'),
  // "Alle Zahlen mit 7 Einern", "mit 9 Zehnern": whole columns and rows.
  link(3, '47', 'garden-14'),
  // "Ausschnitte aus dem Hunderterfeld: Ergänze die fehlenden Zahlen!"
  link(3, '48', 'garden-3'),
  link(3, '48', 'garden-5'),
  // Cut-outs at the rim: after 40 the next row starts with 41.
  link(3, '48', 'garden-6'),
  // Laying out an outline with triangles, squares and rectangles.
  link(3, '53', 'glass-5'),
  // The same, turning the pieces to fit.
  link(3, '53', 'glass-6'),
  // "Fläche oder Körper?": a rectangle or a cuboid, a circle or a ball.
  link(3, '54', 'glass-14'),
  // Corners, edges and faces of the cube and the cuboid: 8, 12 and 6.
  link(3, '55–57', 'glass-15'),
  // "Zähle die Würfel!": cube buildings, hidden cubes included.
  link(3, '58', 'glass-9'),
  // Trays of rows of 2, 5 and 10: the tables known by page 60.
  link(3, '60', 'bakery-1'),
  // The 2, 5 and 10 times tables.
  link(3, '60', 'dragon-duel-6'),
  link(3, '60', 'unicorn-race-7'),
  // A 2, 5 or 10 times fact against a number.
  link(3, '60', 'crocodile-13'),
  // Centimetres: a ruler laid across the gap from 0, the log cut to the same length.
  link(3, '61–62', 'bridge-1'),
  // Measuring and drawing with the ruler, up to 20 cm.
  link(3, '62–63', 'bridge-2'),
  // A ruler that shows only the fives: count the marks on from the last number.
  link(3, '62–63', 'bridge-3'),
  // "Beginne bei 0!": a ruler put down any old way, so the steps are counted from the start.
  link(3, '62', 'bridge-4'),
  // 1 dm = 10 cm: "2 dm 8 cm = □ cm".
  link(3, '66', 'bridge-5'),
  // Mathe-Check 3: the four neighbours of a number as a cross.
  link(3, '67', 'garden-4'),
  // The treasure map: follow the arrows from a number, first two ways, then all four.
  link(3, '67', 'garden-9'),
  link(3, '67', 'garden-10'),
  // "3 Zeilen über 74": rows above and below, the number before and after, row ends.
  link(3, '67', 'garden-12'),

  // Chapter 4, pages 69–84: tens and ones to 100 without crossing, charts, sharing.
  // Counting on in tens from any number: 3, 13, 23 is page 75's 34 + 20.
  link(4, '75–76', 'drums-4'),
  // Counting back in tens: 97, 87, 77 is page 76's 67 − 30.
  link(4, '76', 'drums-7'),
  // Adding and taking whole tens: 34 + 20, 76 − 30.
  link(4, '75–76', 'dragon-duel-5'),
  // Comparing sums and differences with whole tens: 40 + 8 ○ 50.
  link(4, '75–76', 'crocodile-6'),
  // Bar charts: reading and drawing, most and least.
  link(4, '77', 'meadow-5'),
  link(4, '77', 'meadow-6'),
  // "In welchem Monat …?": how many more on a bar chart, numbers to 18.
  link(4, '77', 'meadow-8'),
  // Sharing by 2, 5 and 10 with the sharing sign.
  link(4, '81–82', 'unicorn-race-21'),
  link(4, '81–82', 'crocodile-16'),

  // Chapter 5, pages 85–116: grouping, key and swap facts, ×4.
  // Swap facts: rows of 7 turned round into rows of 5 (5 × 7 = 7 × 5).
  link(5, '94', 'bakery-2'),
  // ×4 as double ×2, as the book builds it.
  link(5, '95–96', 'bakery-5'),
  // Equal-groups stories, like the ones on pages 43–44, with 2, 3, 4, 5 and 10.
  link(5, '43–44, 100', 'theatre-8'),
  // "Kopfnüsse: Logicals": who sits in which carriage, and the first clue is not the first step.
  link(5, '115', 'express-2'),
  link(5, '115', 'express-3'),
  link(5, '115', 'express-5'),

  // Chapter 6, pages 117–134: money, ×3, clock times.
  // The cent coins, then "45 c + □ c = 1 €".
  link(6, '117', 'market-13'),
  link(6, '117', 'market-14'),
  // Two ways to write money: 1,40 € is 1 € 40 c, and 1,04 € is not.
  link(6, '118', 'market-15'),
  // Bakery prices from 1,10 € to 7,95 €.
  link(6, '119', 'market-16'),
  // "Kann David … kaufen?": is the money enough?
  link(6, '119', 'market-3'),
  // Enough? and what is left, from 20 € pocket money.
  link(6, '119', 'market-5'),
  // ×3 as ×2 and one more row.
  link(6, '120–121', 'bakery-3'),
  // The 3 and 4 times tables.
  link(6, '120–121', 'unicorn-race-8'),
  // Sharing stories with 2, 3, 4 and 5: how many each, how many plates.
  link(6, '122–125', 'theatre-9'),
  // "Welches Rechenzeichen passt?" on page 111: the same numbers, plus or times.
  link(6, '111, 125', 'theatre-10'),
  // The year calendar: its 12 months in order, and how many days each has.
  link(6, '126', 'calendar-4'),
  link(6, '126', 'calendar-7'),
  // "Welcher Wochentag ist der 1. Mai?": find a date on its page, then read its weekday.
  link(6, '126', 'calendar-8'),
  link(6, '126', 'calendar-9'),
  // The family's week plan: the day before, the day after, "5 Tage später".
  link(6, '127', 'calendar-1'),
  link(6, '127', 'calendar-2'),
  // The 3rd month is März.
  link(6, '127', 'calendar-5'),
  // Skiing for 3 days from 3 Jänner: counting on on the page.
  link(6, '127', 'calendar-11'),
  // "Hat Severin am 31. Juni Namenstag?": dates no calendar has.
  link(6, '126–127', 'calendar-13'),
  // Full hours, then half hours ("halb 3" is 2:30), then quarter hours.
  link(6, '128', 'clock-1'),
  link(6, '130', 'clock-2'),
  link(6, '131', 'clock-3'),
  link(6, '131', 'clock-4'),
  // The second half of the day: 15:00, 22:15.
  link(6, '128, 131', 'clock-8'),
  link(6, '128, 131', 'clock-9'),

  // Chapter 7, pages 135–150: two-digit sums, crossing a ten, weights.
  // Ten ones change into a ten: 48 + 5 with notes and coins, bars and gems.
  link(7, '140', 'mine-5'),
  // "Rechne wie Zahra": to the next ten first (47 + 8 = 47 + 3 + 5).
  link(7, '140–141', 'gondola-7'),
  // 37 + 5 on the number line.
  link(7, '141', 'star-catcher-9'),
  // + 9 is + 10 − 1: the lock's +10 and −1 spells.
  link(7, '143', 'treasure-lock-4'),
  // Heavier or lighter on the balance, in kg.
  link(7, '144', 'scales-1'),
  // Laying a weight with a set of weights (10, 5, 2, 1 kg), like page 145's dag weights.
  link(7, '144–145', 'scales-3'),
  // The dag weight set itself: 82 dag = 50 + 20 + 10 + 2.
  link(7, '145', 'scales-13'),
  // "Verteile alle Gewichte so, dass die Waagen im Gleichgewicht sind": 7 + □ = 4 + 5.
  link(7, '146', 'scales-7'),
  // 72 dag + □ dag = 1 kg.
  link(7, '146', 'scales-14'),
  // Balance puzzles: what does the box weigh?
  link(7, '147', 'scales-8'),
  // "Mit Gewichten rechnen": three sacks of 4 kg.
  link(7, '147', 'scales-9'),
  // Four radishes weigh 12 dag; twice the recipe; what is left of 1 kg of flour.
  link(7, '147–148', 'scales-15'),
  // "Kopfnüsse: Logicals": heights (1 m 40 cm, 5 cm less) and weights matched to children.
  link(7, '149', 'express-7'),

  // Chapter 8, pages 151–165: doubling and halving, ×6, ×8.
  // Doubling as ×2 to 40: 2 × 17 crosses a ten, which the book doubles from page 157 on
  // (9 × 6 as double 27); page 152 only doubles 41, 22, 34.
  link(8, '151–152, 157', 'treasure-lock-6'),
  // Halving whole tens and two-digit numbers.
  link(8, '154–156', 'treasure-lock-8'),
  // Doubling and halving to 100 on one dial.
  link(8, '151–157', 'treasure-lock-9'),
  link(8, '154–156', 'unicorn-race-20'),
  link(8, '154–156', 'crocodile-15'),
  // "Trage am Zahlenstrahl ungefähr die Hälfte ein": an unmarked 0–100 line, halfway stars.
  link(8, '46, 156', 'star-catcher-7'),
  // ×6 as ×5 and one more row, and as double ×3.
  link(8, '157', 'bakery-4'),
  link(8, '157–158', 'bakery-7'),
  // ×8 as double ×4.
  link(8, '159–160', 'bakery-6'),

  // Chapter 9, pages 166–180: crossing a ten with two-digit numbers, ×9, ×7, walls.
  // "Rechne wie Zahra": down to the ten first (43 − 7 = 43 − 3 − 4).
  link(9, '166', 'gondola-8'),
  // − 9 is − 10 + 1, and the same with two-digit numbers.
  link(9, '167, 169', 'gondola-11'),
  // Two-digit plus two-digit across a ten: 38 + 25.
  link(9, '168', 'mine-6'),
  // Two-digit minus two-digit across a ten: 62 − 27.
  link(9, '169', 'mine-9'),
  // Two-digit sums on the number line, estimated.
  link(9, '168–169', 'star-catcher-10'),
  // "Unterschied": stories that compare two amounts to 100.
  link(9, '170–171', 'theatre-7'),
  // "Welcher Körper hat diesen Abdruck gemacht?"
  link(9, '59, 173', 'glass-16'),
  // ×9 as ×10 less one row.
  link(9, '174–175', 'bakery-8'),
  // ×7 as ×5 and ×2.
  link(9, '176', 'bakery-9'),
  // The calendar page of the 7 times table: whole weeks and some days, the dates of a weekday.
  link(9, '176', 'calendar-3'),
  link(9, '176', 'calendar-10'),
  // "Kopfnüsse: Rechenmauern": where to start, hidden bricks up and down.
  link(9, '179', 'number-wall-4'),
  link(9, '179', 'number-wall-10'),

  // Chapter 10, pages 181–197: symmetry, all the tables, numbers to 1000.
  // A mirror line across the middle, like the pattern of page 181.
  link(10, '181', 'glass-2'),
  // Ways to work out any times fact.
  link(10, '182–185', 'bakery-10'),
  link(10, '182–185', 'bakery-11'),
  // Sharing by every number.
  link(10, '182–185', 'unicorn-race-22'),
  link(10, '182–185', 'crocodile-17'),
  // Equal jumps of 3 and 4 on the number line, forwards and back.
  link(10, '184', 'drums-10'),
  link(10, '184', 'drums-11'),
  // "Rechenwege": two things happen one after the other.
  link(10, '186–190', 'theatre-11'),
  // Hundreds plates, tens bars and ones: 253 is 2 H 5 T 3 O.
  link(10, '192–193', 'mine-2'),
  // Zeros in the tens or ones: 108, 830.
  link(10, '194–195', 'mine-3'),
  // "Kopfnüsse: Logicals": the runners' places, second to last, and the overtaking question.
  link(10, '196', 'express-8'),

  // Fit für die 3. Klasse, pages 198–203: the whole year mixed.
  link(11, '198–203', 'unicorn-race-19'),
  link(11, '198–203', 'unicorn-race-15'),
  link(11, '198–203', 'dragon-duel-8'),
  link(11, '198–203', 'bakery-12'),
  // "Welche Geschichte passt zu 4 · 2?", then every kind of word problem in turn.
  link(11, '199, 203', 'theatre-13'),
  link(11, '198–203', 'theatre-14'),
  // 1 m = 100 cm on a two-metre tape: "1 m 30 cm" is 130 cm, so numbers past 100 (page 192).
  link(11, '64, 200', 'bridge-6'),
  // The piece still missing from a length, like "1 m − 90 cm", here in centimetres to 20.
  link(11, '200', 'bridge-8'),
  // Judging a length by eye before measuring it, like the body measures.
  link(11, '201–202', 'bridge-9'),
  // The body measures themselves: a hand is about 10 cm, a finger 1 cm, a big step 1 m.
  link(11, '201–202', 'bridge-12'),
  // How many corners and edges has a cuboid, a cube, a pyramid?
  link(11, '57, 202', 'glass-17'),
  // Riddles about solids: "Ich habe 6 Flächen …"
  link(11, '56, 202', 'glass-18'),
  // Cut-outs of the hundred square again, bigger and with one number only.
  link(11, '200', 'garden-8'),
  // Everything on the hundred square in turn: riddles, ways and big cut-outs.
  link(11, '200', 'garden-13'),
];

/** The last page a link names: everything the level asks is taught by then. */
export function linkPage(link: Pick<BookLink, 'pages'>): number {
  return Math.max(...(link.pages.match(/\d+/g) ?? []).map(Number));
}

/** The links shown in a chapter's tab, in the order listed. */
export function chapterLinks(chapter: number): readonly BookLink[] {
  return bookLinks.filter((link) => link.chapter === chapter);
}

/** The magic-walls level a link opens, or undefined when it links an ordinary level. */
export function wallLevelOf(levelId: string): number | undefined {
  const match = /^number-wall-(\d+)$/.exec(levelId);
  return match ? Number(match[1]) : undefined;
}
