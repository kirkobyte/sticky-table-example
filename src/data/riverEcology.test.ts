import { describe, expect, it } from 'vitest';
import { mciObservations, richnessObservations, testLocation } from './locationFixtures';
import {
  getChangeSentiment,
  getLocationChangeSummary,
  getObservationRows,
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

  it('preserves every observation and its location metadata', () => {
    const repeated = [...mciObservations, mciObservations[0]];
    const rows = getObservationRows(testLocation, 'mci', repeated);
    expect(rows).toHaveLength(5);
    expect(new Set(rows.map((row) => row.id)).size).toBe(5);
    expect(rows[0]).toMatchObject({
      sampleDate: '2020-01-15',
      value: 120,
      location: testLocation.name,
      region: 'Auckland',
      catchment: 'Anns Creek',
      agency: 'Auckland Council',
    });
    expect(getChangeSentiment('down', false)).toBe('positive');
    expect(getChangeSentiment('up', false)).toBe('negative');
  });
});
