import {
  getLocationIndicatorRow,
  type IndicatorObservation,
  type LocationSummary,
} from './riverEcology';

export const testLocation: LocationSummary = {
  id: 'LAWA-TEST-001',
  name: 'Anns Creek @ Hamlins Hill',
  region: 'Auckland',
  regionSlug: 'auckland',
  dataFile: 'auckland.json',
  agency: 'Auckland Council',
  catchment: 'Anns Creek',
  latitude: -36.92307463,
  longitude: 174.83122512,
  landCover: 'Urban',
  firstSampleDate: '2020-01-15',
  lastSampleDate: '2024-03-20',
  sampleCount: 4,
  indicatorIds: ['mci', 'ept', 'taxa-richness'],
};

export const secondTestLocation: LocationSummary = {
  ...testLocation,
  id: 'LAWA-TEST-002',
  name: 'Anns Creek @ Domain',
  landCover: 'Pasture',
};

export const mciObservations: IndicatorObservation[] = [
  ['2020-01-15', 120],
  ['2021-02-10', 110],
  ['2022-03-15', 95],
  ['2024-03-20', 80],
];

export const richnessObservations: IndicatorObservation[] = [
  ['2020-01-15', 10],
  ['2021-02-10', 12],
  ['2022-03-15', 15],
  ['2024-03-20', 18],
];

const makeRow = (location: LocationSummary, observations: IndicatorObservation[]) => {
  const row = getLocationIndicatorRow(location, 'mci', observations);
  if (!row) {
    throw new Error('Expected a location indicator row');
  }
  return row;
};

export const comparisonRows = [
  makeRow(testLocation, mciObservations),
  makeRow(secondTestLocation, mciObservations.map(([date, value]): IndicatorObservation => [date, value + 5])),
];
