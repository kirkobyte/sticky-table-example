import { render, screen, waitFor } from '@solidjs/testing-library';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import App from './App';
import { mciObservations, secondTestLocation, testLocation } from './data/locationFixtures';
import type { LocationIndex, RegionSeriesData } from './data/riverEcology';

const indexData: LocationIndex = {
  source: {
    name: 'LAWA river ecology monitoring data',
    workbook: 'test.xlsx',
    published: '2026-10-27',
    url: 'https://www.lawa.org.nz/explore-data/river-quality',
    factsheet: 'https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates',
    license: 'Creative Commons Attribution 4.0 International',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'Test attribution',
    modification: 'Test modification',
    locationCount: 2,
    seriesCount: 2,
    observationCount: 8,
    repeatedDateCount: 0,
    invalidOrMissing: 0,
  },
  regions: [
    { name: 'Auckland', slug: 'auckland', file: 'auckland.json', locationCount: 2, sampleCount: 8 },
  ],
  locations: [testLocation, secondTestLocation],
};

const regionData: RegionSeriesData = {
  region: 'Auckland',
  locationCount: 2,
  sampleCount: 8,
  series: {
    [testLocation.id]: { mci: mciObservations },
    [secondTestLocation.id]: { mci: mciObservations },
  },
};

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const data = url.endsWith('index.json') ? indexData : regionData;
    return { ok: true, json: async () => data } as Response;
  }));
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('renders measuring-point sparklines only within the table', async () => {
    const { container } = render(() => <App />);

    await screen.findByText('Measuring-point trends');
    await waitFor(() => expect(container.querySelectorAll('.sparkline-chart')).toHaveLength(2));

    expect(container.querySelectorAll('.sticky-table tbody tr')).toHaveLength(2);
    expect(container.querySelector('.indicator-grid')).toBeNull();
    container.querySelectorAll('.sparkline-chart').forEach((sparkline) => {
      expect(sparkline.closest('td')).not.toBeNull();
    });
  });
});
