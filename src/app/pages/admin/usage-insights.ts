import { rounds, type UsageReport } from '../../core/analytics/usage-report';
import {
  change,
  count,
  dayLabel,
  hourRange,
  isWeekend,
  percent,
  WEEKDAYS,
  type UsageNames,
} from './usage-format';

/** One sentence at the top of the dashboard that says what the numbers mean. */
export interface UsageInsight {
  readonly kind: 'trend' | 'weekend' | 'funnel' | 'game' | 'quit' | 'time' | 'health';
  /** How it reads: good news, worth a look, or neither. */
  readonly tone: 'good' | 'watch' | 'neutral';
  readonly text: string;
}

const average = (values: readonly number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

/**
 * Up to six plain sentences about the period, most useful first. Each is only said when the
 * numbers behind it are big enough to mean something.
 */
export function usageInsights(report: UsageReport, names: UsageNames): UsageInsight[] {
  const insights: UsageInsight[] = [];
  const { totals, previous } = report;
  const period = `the ${report.days} days before`;

  // 1. More or fewer visits than before.
  if (totals.visits === 0) {
    insights.push({ kind: 'trend', tone: 'neutral', text: 'No visits yet in this period.' });
    return insights;
  }
  const visits = change(totals.visits, previous.visits);
  insights.push({
    kind: 'trend',
    tone: visits.direction === 'up' ? 'good' : visits.direction === 'down' ? 'watch' : 'neutral',
    text:
      previous.visits === 0
        ? `${count(totals.visits)} visits so far. There is no earlier period to compare with yet.`
        : visits.direction === 'flat'
          ? `${count(totals.visits)} visits, the same as ${period}.`
          : `${count(totals.visits)} visits, ${visits.direction === 'up' ? 'up' : 'down'} ${visits.text.replace(/^[+−]/, '')} on ${period} (${count(previous.visits)}).`,
  });

  // 2. Weekends against weekdays, once both have been seen.
  const weekend = report.daily.filter((day) => isWeekend(day.weekday)).map((day) => day.visits);
  const weekday = report.daily.filter((day) => !isWeekend(day.weekday)).map((day) => day.visits);
  if (weekend.length && weekday.length) {
    const [end, week] = [average(weekend), average(weekday)];
    if (end >= 1.3 * week && end >= 2) {
      insights.push({
        kind: 'weekend',
        tone: 'neutral',
        text: `Weekends are busier: about ${count(end)} visits a day on Saturday and Sunday, ${count(week)} on weekdays.`,
      });
    } else if (week >= 1.3 * end && week >= 2) {
      insights.push({
        kind: 'weekend',
        tone: 'neutral',
        text: `Weekdays are busier: about ${count(week)} visits a day, ${count(end)} on weekend days. School use?`,
      });
    }
  }

  // 3. Where visits stop.
  const [opened, , played, finished] = report.funnel.map((step) => step.visits);
  if (opened >= 5) {
    if (played / opened < 0.5) {
      insights.push({
        kind: 'funnel',
        tone: 'watch',
        text: `Only ${percent(played, opened)} of visits open a level. Most leave from the first screens.`,
      });
    } else if (played >= 3) {
      insights.push({
        kind: 'funnel',
        tone: finished / played >= 0.5 ? 'good' : 'watch',
        text: `${percent(played, opened)} of visits open a level, and ${count(finished)} of those ${count(played)} finish at least one round (${percent(finished, played)}).`,
      });
    }
  }

  // 4. The favourite game.
  const top = report.games[0];
  if (top && top.opened >= 3) {
    insights.push({
      kind: 'game',
      tone: 'neutral',
      text: `${names.game(top.game)} is opened most (${count(top.opened)} times), with ${count(top.finished)} finished ${top.finished === 1 ? 'round' : 'rounds'}.`,
    });
  }

  // 5. The game children walk away from.
  const quitter = report.games
    .filter((game) => rounds(game) >= 4)
    .map((game) => ({ game, share: game.quit / rounds(game) }))
    .sort((a, b) => b.share - a.share)[0];
  if (quitter && quitter.share >= 0.5) {
    insights.push({
      kind: 'quit',
      tone: 'watch',
      text: `${names.game(quitter.game.game)} is left mid-round most often: ${count(quitter.game.quit)} of ${count(rounds(quitter.game))} rounds.`,
    });
  }

  // 6. The busiest moment.
  let busiest = { weekday: 0, hour: 0, visits: 0 };
  report.heat.forEach((hours, weekdayIndex) =>
    hours.forEach((visitsThen, hour) => {
      if (visitsThen > busiest.visits)
        busiest = { weekday: weekdayIndex, hour, visits: visitsThen };
    }),
  );
  const busiestDay = [...report.daily].sort((a, b) => b.visits - a.visits)[0];
  if (busiest.visits >= 3 && busiestDay) {
    insights.push({
      kind: 'time',
      tone: 'neutral',
      text: `Busiest day: ${dayLabel(busiestDay.date, busiestDay.weekday, true)} (${count(busiestDay.visits)} visits). Busiest hour: ${WEEKDAYS[busiest.weekday]}s ${hourRange(busiest.hour)}.`,
    });
  }

  // Health always closes the list, so an error is never cut for a busier-hour note.
  const errors = report.errors.reduce((sum, error) => sum + error.count, 0);
  return [
    ...insights.slice(0, 5),
    errors > 0
      ? {
          kind: 'health',
          tone: 'watch',
          text: `${count(errors)} ${errors === 1 ? 'error was' : 'errors were'} reported. The most common: “${report.errors[0]?.detail ?? ''}”.`,
        }
      : { kind: 'health', tone: 'good', text: 'No errors were reported in this period.' },
  ];
}
