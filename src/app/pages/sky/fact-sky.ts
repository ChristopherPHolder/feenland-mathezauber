import { Component, computed, ElementRef, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import {
  CHART_FACTS,
  CHART_LINES,
  type ChartPlace,
  FACT_SIGNS,
  factAt,
  type FactSign,
  isChartFact,
  keyAt,
} from '../../core/facts/fact-key';
import { levelForFact } from '../../core/facts/fact-levels';
import { FactMemory } from '../../core/facts/fact-memory';
import { type FactMessageKey, factText } from '../../core/facts/fact-messages';
import type { FactState } from '../../core/facts/fact-schedule';
import { LocaleService } from '../../core/locale';
import { localQuestion, questionWords } from '../../core/practice';

/** How a star looks: asleep, on its way (tricky), shining, or gold. */
export type StarLook = 'waiting' | 'tricky' | 'shining' | 'gold';
const LOOKS: readonly StarLook[] = ['gold', 'shining', 'tricky', 'waiting'];

export function starLook(fact: FactState | undefined): StarLook {
  if (!fact) return 'waiting';
  if (fact.gold) return 'gold';
  return fact.tricky ? 'tricky' : 'shining';
}

interface Star extends ChartPlace {
  readonly look: StarLook;
  readonly name: string;
  /** Gold stars side by side join up, so whole rows grow into pictures of light. */
  readonly right: boolean;
  readonly down: boolean;
}

/**
 * The starry sky: one star per fact to know by heart, in four skies for plus, minus, times and
 * sharing. A star turns to gold once its sum was right on several days, in whichever game
 * (`FactMemory`). It never shows a slip: a tricky fact is a star on its way.
 */
@Component({
  selector: 'app-fact-sky',
  imports: [Icon, RouterLink],
  templateUrl: './fact-sky.html',
  styleUrl: './fact-sky.css',
})
export class FactSky {
  private readonly memory = inject(FactMemory);
  private readonly i = inject(LocaleService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly signs = FACT_SIGNS;
  protected readonly looks = LOOKS;
  /** The sky the child knows most of comes first. */
  protected readonly sign = signal<FactSign>(this.busiest());
  protected readonly lines = computed(() => CHART_LINES[this.sign()]);
  private readonly words = computed(() => questionWords((key) => this.i.t(key)));
  protected readonly rows = computed(() => {
    const [facts, sign, lines] = [this.memory.facts(), this.sign(), this.lines()];
    const look = (row: number, col: number) =>
      lines.includes(row) && lines.includes(col)
        ? starLook(facts[keyAt({ sign, row, col })])
        : undefined;
    return lines.map((row) => ({
      row,
      stars: lines.map((col): Star => {
        const own = look(row, col)!;
        return {
          sign,
          row,
          col,
          look: own,
          name: `${this.sum({ sign, row, col })}, ${this.t(own)}`,
          right: own === 'gold' && look(row, col + 1) === 'gold',
          down: own === 'gold' && look(row + 1, col) === 'gold',
        };
      }),
    }));
  });
  protected readonly gold = computed(() => this.count(this.sign()));
  protected readonly total = computed(() => CHART_FACTS[this.sign()].size);
  /** The star the panel talks about; another sky starts with its first star that is not gold. */
  protected readonly picked = linkedSignal<FactSign, ChartPlace>({
    source: this.sign,
    computation: () => this.first(),
  });
  protected readonly star = computed(() => {
    const { sign, row, col } = this.picked();
    const { answer } = factAt({ sign, row, col });
    const key = keyAt({ sign, row, col });
    const look = starLook(this.memory.facts()[key]);
    return {
      look,
      // Only a fact that sits shows its answer; the others are for the child to find.
      sum: `${this.sum({ sign, row, col })} = ${look === 'gold' ? answer : '?'}`,
      level: levelForFact(key),
    };
  });

  protected t(key: FactMessageKey, values?: Record<string, string | number>) {
    return factText(this.i.locale(), key, values);
  }
  protected shown(sign: FactSign) {
    return localQuestion(sign, this.words());
  }
  /** "7 × 8", with the signs as the child's school writes them. */
  protected sum(place: ChartPlace) {
    const { a, b } = factAt(place);
    return localQuestion(`${a} ${place.sign} ${b}`, this.words());
  }
  protected count(sign: FactSign) {
    const facts = this.memory.facts();
    return [...CHART_FACTS[sign]].filter((key) => facts[key]?.gold).length;
  }
  protected isPicked({ row, col }: ChartPlace) {
    return this.picked().row === row && this.picked().col === col;
  }

  /** The table is one stop for the keyboard; the arrows walk from star to star. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { sign, row, col } = this.picked();
    const [down, right] =
      {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      }[event.key] ?? [];
    if (down === undefined || right === undefined) return;
    const next = { sign, row: row + down, col: col + right };
    if (!this.lines().includes(next.row) || !this.lines().includes(next.col)) return;
    event.preventDefault();
    this.picked.set(next);
    this.host.nativeElement
      .querySelector<HTMLElement>(`[data-star="${next.row}-${next.col}"]`)
      ?.focus();
  }

  private first(): ChartPlace {
    const sign = this.sign();
    const facts = this.memory.facts();
    const places = CHART_LINES[sign].flatMap((row) =>
      CHART_LINES[sign].map((col) => ({ sign, row, col })),
    );
    const by = (look: StarLook) => places.find((place) => starLook(facts[keyAt(place)]) === look);
    return by('tricky') ?? by('shining') ?? by('waiting') ?? places[0];
  }

  private busiest(): FactSign {
    const met = Object.keys(this.memory.facts()).filter(isChartFact);
    const count = (sign: FactSign) => met.filter((key) => CHART_FACTS[sign].has(key)).length;
    return [...FACT_SIGNS].sort((a, b) => count(b) - count(a))[0];
  }
}
