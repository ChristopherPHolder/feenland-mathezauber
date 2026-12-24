import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { Emblem, Icon, Loader } from '@feenland/ui';
import { GrownUpApi, type KidPractice } from '../../core/accounts/grown-up-api';
import { MAX_PICKS } from '../../core/accounts/practice-picks';
import { pickSources } from '../../core/adventure/pickable-levels';
import { findLevel, type Level, WORLD_CATALOG } from '../../core/catalog';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { localQuestion, questionWords } from '../../core/practice';
import { accountTranslator, errorMessage, shortDate } from './account-text';
import { loadable } from '../../shared/loadable';
import { practiceTranslator } from './practice-text';

type Drafts = Readonly<Record<string, readonly string[]>>;

/**
 * "Practise this week" (issue #637): a grown-up picks a few levels for one kid or for all of a
 * family or class, by school-book page or by game, and sees who has played them.
 */
@Component({
  selector: 'app-practice-page',
  imports: [Emblem, Icon, Loader],
  templateUrl: './practice-page.html',
  styleUrls: ['./account.css', './practice-page.css'],
})
export class PracticePage {
  protected readonly t = accountTranslator();
  protected readonly p = practiceTranslator();
  protected readonly i = inject(LocaleService);
  private readonly api = inject(GrownUpApi);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly route = inject(ActivatedRoute);
  protected readonly errorKey = errorMessage;
  protected readonly total = MAX_PICKS;

  private readonly groupId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('group') ?? '')),
    { initialValue: '' },
  );
  private readonly asked = toSignal(
    this.route.queryParamMap.pipe(map((query) => query.get('kid') ?? '')),
    { initialValue: '' },
  );
  protected readonly practice = loadable({
    params: () => this.groupId() || undefined,
    loader: ({ params }) => this.api.practice(params),
  });
  /** What the server says after a save, until the page loads again. */
  private readonly answer = signal<readonly KidPractice[] | null>(null);
  protected readonly kids = computed(() => this.answer() ?? this.practice.value() ?? []);

  /** A kid's id, or empty for everyone. A page opened from one kid starts with that kid. */
  protected readonly who = linkedSignal(() => {
    const kids = this.kids();
    if (kids.length === 1) return kids[0]!.id;
    return kids.some((kid) => kid.id === this.asked()) ? this.asked() : '';
  });
  private readonly drafts = linkedSignal<Drafts>(() =>
    Object.fromEntries(this.kids().map((kid) => [kid.id, kid.picks.map((pick) => pick.level)])),
  );
  /** The kids the page changes now. */
  private readonly targets = computed(() =>
    this.who() ? [this.who()] : this.kids().map((kid) => kid.id),
  );
  /** Picked for every kid the page changes now. */
  protected readonly selected = computed<readonly string[]>(() => {
    const [first = [], ...others] = this.targets().map((id) => this.drafts()[id] ?? []);
    return first.filter((level) => others.every((levels) => levels.includes(level)));
  });
  protected readonly full = computed(() => this.selected().length >= MAX_PICKS);
  protected readonly dirty = computed(() =>
    this.kids().some(
      (kid) => (this.drafts()[kid.id] ?? []).join() !== kid.picks.map((pick) => pick.level).join(),
    ),
  );

  private readonly sources = pickSources(this.catalog);
  protected readonly bookSources = this.sources.filter((source) => source.bookChapter);
  protected readonly gameSources = this.sources.filter((source) => !source.bookChapter);
  /** The school book is an Austrian one; everywhere else the games come first. */
  protected readonly sourceId = signal(
    (this.i.locale() === 'de' ? this.bookSources : this.gameSources)[0]?.id ?? '',
  );
  protected readonly source = computed(() =>
    this.sources.find((source) => source.id === this.sourceId()),
  );

  private readonly words = questionWords((key) => this.i.t(key));
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly anyPicked = computed(() => this.kids().some((kid) => kid.picks.length > 0));

  protected bookChapter(number: number) {
    return this.i.t(`zrChapter${number}` as MessageKey);
  }

  protected found(levelId: string) {
    return findLevel(this.catalog, levelId);
  }

  protected levelName(levelId: string) {
    const found = this.found(levelId);
    return found ? this.i.t(found.level.title) : levelId;
  }

  /** "The Clock Tower · Full hours", or the page for a lesson of the school book. */
  protected gameName(levelId: string) {
    const found = this.found(levelId);
    if (!found) return '';
    return found.level.pages
      ? this.i.t('bookPages', { pages: found.level.pages })
      : this.i.t(found.chapter.title);
  }

  /** A sum the level asks, like "8 + 5 = □". Many levels of one game share a title. */
  protected example({ example, practice }: Level) {
    if (typeof example === 'function') return example((key, values) => this.i.t(key, values));
    const sum = example ?? practice?.example;
    return sum && localQuestion(sum, this.words);
  }

  protected date(iso: string) {
    return shortDate(this.i.locale(), iso);
  }

  protected value(event: Event) {
    return (event.target as HTMLSelectElement).value;
  }

  protected toggle(level: string) {
    this.saved.set(false);
    const drop = this.selected().includes(level);
    if (!drop && this.full()) return;
    const shared = this.selected();
    this.drafts.update((drafts) => ({
      ...drafts,
      ...Object.fromEntries(
        this.targets().map((id) => {
          const levels = drafts[id] ?? [];
          if (drop) return [id, levels.filter((other) => other !== level)];
          if (levels.includes(level)) return [id, levels];
          // Room for everyone's pick: a full week lets go of what only this kid had.
          const own = levels.findIndex((other) => !shared.includes(other));
          const kept = levels.length < MAX_PICKS ? levels : levels.filter((_, at) => at !== own);
          return [id, [...kept, level]];
        }),
      ),
    }));
  }

  protected async save() {
    if (this.busy() || !this.dirty()) return;
    this.busy.set(true);
    this.failure.set(null);
    const who = this.who();
    try {
      const drafts = this.drafts();
      const changed = this.kids().filter(
        (kid) => (drafts[kid.id] ?? []).join() !== kid.picks.map((pick) => pick.level).join(),
      );
      const answer = await this.api.setPractice(
        this.groupId(),
        Object.fromEntries(changed.map((kid) => [kid.id, drafts[kid.id] ?? []])),
      );
      // What was changed while the save was on its way stays, for the next save.
      const newer = this.drafts();
      this.answer.set(answer);
      if (newer !== drafts) this.drafts.set(newer);
      this.who.set(who);
      this.saved.set(true);
    } catch (error) {
      this.failure.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
