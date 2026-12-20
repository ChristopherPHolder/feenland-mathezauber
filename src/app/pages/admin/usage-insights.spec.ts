import { describe, expect, it } from 'vite-plus/test';
import { EMPTY_TOTALS } from '../../core/analytics/usage-report';
import { WORLD_CATALOG } from '../../core/catalog';
import { TestBed } from '@angular/core/testing';
import { usageNames } from './usage-format';
import { usageInsights } from './usage-insights';
import { sampleReport } from './testing-report';

const names = () => usageNames(TestBed.inject(WORLD_CATALOG));

describe('usageInsights', () => {
  it('says what a week of numbers means, in plain sentences', () => {
    const insights = usageInsights(sampleReport(), names());
    expect(insights.map((insight) => insight.kind)).toEqual([
      'trend',
      'weekend',
      'funnel',
      'game',
      'quit',
      'health',
    ]);
    expect(insights[0]).toEqual({
      kind: 'trend',
      tone: 'good',
      text: '76 visits, up 52% on the 7 days before (50).',
    });
    expect(insights[1].text).toBe(
      'Weekends are busier: about 25 visits a day on Saturday and Sunday, 5 on weekdays.',
    );
    expect(insights[2]).toMatchObject({
      tone: 'good',
      text: '53% of visits open a level, and 22 of those 40 finish at least one round (55%).',
    });
    expect(insights[3].text).toMatch(/is opened most \(19 times\), with 6 finished rounds\.$/);
    // The bakery is left in 6 of its 7 rounds.
    expect(insights[4]).toMatchObject({ tone: 'watch' });
    expect(insights[4].text).toMatch(/is left mid-round most often: 6 of 7 rounds\.$/);
    expect(insights[5]).toEqual({
      kind: 'health',
      tone: 'good',
      text: 'No errors were reported in this period.',
    });
  });

  it('always keeps the errors, even when there is a lot else to say', () => {
    const report = sampleReport({
      errors: [
        {
          detail: 'Error: NG0750',
          page: '/games',
          browser: 'safari',
          app: 'abc',
          count: 2,
          last: '2026-12-20T10:00:00.000Z',
        },
      ],
    });
    const insights = usageInsights(report, names());
    expect(insights).toHaveLength(6);
    expect(insights.at(-1)).toEqual({
      kind: 'health',
      tone: 'watch',
      text: '2 errors were reported. The most common: “Error: NG0750”.',
    });
  });

  it('warns when most visits never open a level, and says when there is nothing to compare', () => {
    const report = sampleReport({
      previous: EMPTY_TOTALS,
      funnel: [
        { step: 'opened', visits: 76 },
        { step: 'explored', visits: 30 },
        { step: 'played', visits: 10 },
        { step: 'finished', visits: 4 },
      ],
    });
    const [trend, , funnel] = usageInsights(report, names());
    expect(trend.text).toBe('76 visits so far. There is no earlier period to compare with yet.');
    expect(funnel).toEqual({
      kind: 'funnel',
      tone: 'watch',
      text: 'Only 13% of visits open a level. Most leave from the first screens.',
    });
  });

  it('says only that nothing happened in an empty period', () => {
    const report = sampleReport({ totals: EMPTY_TOTALS });
    expect(usageInsights(report, names())).toEqual([
      { kind: 'trend', tone: 'neutral', text: 'No visits yet in this period.' },
    ]);
  });
});
