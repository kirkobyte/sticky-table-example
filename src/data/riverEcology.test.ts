import { describe, expect, it } from 'vitest';
import { mciObservations, richnessObservations, testLocation } from './locationFixtures';
import {
  getChangeSentiment,
  getLocationChangeSummary,
  getLocationIndicatorRow,
} from './riverEcology';

describe('location-level river ecology data', () => {
  it('calculates change from the first and latest samples at one location', () => {
    const negative = getLocationChangeSummary('mci', mciObservations);
    expect(negative).toMatchObject({
      firstDate: '2020-01-15',
      latestDate: '2024-03-20',
      firstValue: 120,
      latestValue: 80,
      change: -40,
      direction: 'down',
      sentiment: 'negative',
    });
    expect(getLocationChangeSummary('taxa-richness', richnessObservations)?.sentiment).toBe('positive');
    expect(getLocationChangeSummary('mci', [['2024-03-20', 80]])).toMatchObject({
      change: 0,
      direction: 'flat',
      sentiment: 'neutral',
    });
    expect(getLocationChangeSummary('mci', [])).toBeNull();
  });

  it('builds one series row per location while preserving every observation', () => {
    const repeated = [...mciObservations, mciObservations[0]];
    const row = getLocationIndicatorRow(testLocation, 'mci', repeated);
    expect(row).toMatchObject({
      location: testLocation.name,
      region: 'Auckland',
      catchment: 'Anns Creek',
      agency: 'Auckland Council',
      firstValue: 120,
      latestValue: 80,
      minimum: 80,
      maximum: 120,
      sampleCount: 5,
    });
    expect(row?.observations).toHaveLength(5);
    expect(getLocationIndicatorRow(testLocation, 'mci', [])).toBeNull();
    expect(getChangeSentiment('down', false)).toBe('positive');
    expect(getChangeSentiment('up', false)).toBe('negative');
  });
});
