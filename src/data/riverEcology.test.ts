import { describe, expect, it } from 'vitest';
import {
  annualRows,
  getChangeSentiment,
  getChangeSummary,
  indicatorSeries,
} from './riverEcology';

describe('river ecology data', () => {
  it('contains complete annual ranges and sample counts for all five indicators', () => {
    expect(indicatorSeries).toHaveLength(5);
    expect(annualRows).toHaveLength(110);
    for (const series of indicatorSeries) {
      expect(series.annual).toHaveLength(22);
      expect(series.annual[0].year).toBe(2004);
      expect(series.annual[series.annual.length - 1].year).toBe(2025);
      expect(series.minimum).toBeLessThanOrEqual(series.maximum);
      expect(series.siteCount).toBeGreaterThan(0);
      expect(series.invalidOrMissing).toBe(0);
      expect(series.annual.reduce((total, point) => total + point.samples, 0)).toBe(series.sampleCount);
      for (const point of series.annual) {
        expect(point.minimum).toBeLessThanOrEqual(point.average);
        expect(point.average).toBeLessThanOrEqual(point.maximum);
      }
    }
  });

  it('assigns sentiment from the observed direction and LAWA guidance', () => {
    const expected = {
      mci: 'negative',
      qmci: 'negative',
      aspm: 'negative',
      ept: 'negative',
      'taxa-richness': 'positive',
    } as const;
    for (const series of indicatorSeries) {
      expect(getChangeSummary(series).sentiment).toBe(expected[series.id]);
    }
    expect(getChangeSentiment('up', true)).toBe('positive');
    expect(getChangeSentiment('down', true)).toBe('negative');
    expect(getChangeSentiment('down', false)).toBe('positive');
    expect(getChangeSentiment('up', false)).toBe('negative');
    expect(getChangeSentiment('flat', true)).toBe('neutral');
  });
});
