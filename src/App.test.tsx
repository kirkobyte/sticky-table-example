import { render, screen, waitFor } from '@solidjs/testing-library';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import App from './App';
import { mciObservations, secondTestLocation, testLocation } from './data/locationFixtures';
import type { LocationIndex, LocationSummary, RegionSeriesData } from './data/riverEcology';

const thirdTestLocation: LocationSummary = {
  ...testLocation,
  id: 'LAWA-TEST-003',
  name: 'Waikato River @ Bridge',
  region: 'Waikato',
  regionSlug: 'waikato',
  dataFile: 'waikato.json',
  agency: 'Waikato Regional Council',
  catchment: 'Waikato River',
  indicatorIds: ['mci'],
};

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
    locationCount: 3,
    seriesCount: 3,
    observationCount: 12,
    repeatedDateCount: 0,
    invalidOrMissing: 0,
  },
  regions: [
    { name: 'Auckland', slug: 'auckland', file: 'auckland.json', locationCount: 2, sampleCount: 8 },
    { name: 'Waikato', slug: 'waikato', file: 'waikato.json', locationCount: 1, sampleCount: 4 },
  ],
  locations: [testLocation, secondTestLocation, thirdTestLocation],
};

const aucklandData: RegionSeriesData = {
  region: 'Auckland',
  locationCount: 2,
  sampleCount: 8,
  series: {
    [testLocation.id]: { mci: mciObservations },
    [secondTestLocation.id]: { mci: mciObservations },
  },
};

const waikatoData: RegionSeriesData = {
  region: 'Waikato',
  locationCount: 1,
  sampleCount: 4,
  series: {
    [thirdTestLocation.id]: { mci: mciObservations },
  },
};

const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
  const url = String(input);
  const data = url.endsWith('index.json')
    ? indexData
    : url.endsWith('auckland.json')
      ? aucklandData
      : waikatoData;
  return { ok: true, json: async () => data } as Response;
});

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal('IntersectionObserver', undefined);
  vi.stubGlobal('fetch', fetchMock);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('loads multiple regions and shows every matching row without a cap', async () => {
    const { container } = render(() => <App />);

    await screen.findByText('Measuring-point trends');
    await waitFor(() => expect(container.querySelectorAll('.sticky-table tbody tr')).toHaveLength(3));
    await waitFor(() => expect(container.querySelectorAll('.sparkline-chart')).toHaveLength(3));

    const requestedUrls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(requestedUrls).toEqual(expect.arrayContaining([
      '/data/river-ecology/auckland.json',
      '/data/river-ecology/waikato.json',
    ]));
    expect((screen.getByLabelText('Filter region (optional)') as HTMLSelectElement).value).toBe('all');
    expect(screen.queryByText('Show more measuring points')).toBeNull();
    expect(container.querySelector('.indicator-grid')).toBeNull();
    container.querySelectorAll('.sparkline-chart').forEach((sparkline) => {
      expect(sparkline.closest('td')).not.toBeNull();
    });
  });
});
