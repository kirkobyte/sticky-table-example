import { indicatorMeta, type IndicatorId, type Sentiment } from './indicatorMeta';

export type IndicatorObservation = [sampleDate: string, value: number];
export type LocationSeries = Partial<Record<IndicatorId, IndicatorObservation[]>>;

export interface LocationSummary {
  id: string;
  name: string;
  region: string;
  regionSlug: string;
  dataFile: string;
  agency: string;
  catchment: string;
  latitude: number | null;
  longitude: number | null;
  landCover: string;
  firstSampleDate: string;
  lastSampleDate: string;
  sampleCount: number;
  indicatorIds: IndicatorId[];
}

export interface RegionSummary {
  name: string;
  slug: string;
  file: string;
  locationCount: number;
  sampleCount: number;
}

export interface LocationIndex {
  source: {
    name: string;
    workbook: string;
    published: string;
    url: string;
    factsheet: string;
    license: string;
    licenseUrl: string;
    attribution: string;
    modification: string;
    locationCount: number;
    seriesCount: number;
    observationCount: number;
    repeatedDateCount: number;
    invalidOrMissing: number;
  };
  regions: RegionSummary[];
  locations: LocationSummary[];
}

export interface RegionSeriesData {
  region: string;
  locationCount: number;
  sampleCount: number;
  series: Record<string, LocationSeries>;
}

export type ChangeDirection = 'up' | 'down' | 'flat';

export interface ChangeSummary {
  firstDate: string;
  latestDate: string;
  firstValue: number;
  latestValue: number;
  change: number;
  percentChange: number | null;
  direction: ChangeDirection;
  sentiment: Sentiment;
}

export interface LocationIndicatorRow {
  id: string;
  locationId: string;
  location: string;
  region: string;
  catchment: string;
  agency: string;
  landCover: string;
  indicatorId: IndicatorId;
  indicator: string;
  observations: IndicatorObservation[];
  firstDate: string;
  latestDate: string;
  firstValue: number;
  latestValue: number;
  minimum: number;
  maximum: number;
  sampleCount: number;
  change: ChangeSummary;
}

export function getChangeSentiment(direction: ChangeDirection, higherIsBetter: boolean): Sentiment {
  if (direction === 'flat') {
    return 'neutral';
  }
  return (direction === 'up') === higherIsBetter ? 'positive' : 'negative';
}

export function getLocationChangeSummary(indicatorId: IndicatorId, observations: IndicatorObservation[]): ChangeSummary | null {
  if (observations.length === 0) {
    return null;
  }
  const ordered = [...observations].sort((left, right) => left[0].localeCompare(right[0]));
  const first = ordered[0];
  const latest = ordered[ordered.length - 1];
  const rawChange = latest[1] - first[1];
  const direction: ChangeDirection = rawChange > 0 ? 'up' : rawChange < 0 ? 'down' : 'flat';
  return {
    firstDate: first[0],
    latestDate: latest[0],
    firstValue: first[1],
    latestValue: latest[1],
    change: Number(rawChange.toFixed(4)),
    percentChange: first[1] === 0 ? null : Number(((rawChange / first[1]) * 100).toFixed(1)),
    direction,
    sentiment: getChangeSentiment(direction, indicatorMeta[indicatorId].higherIsBetter),
  };
}

export function getLocationIndicatorRow(location: LocationSummary, indicatorId: IndicatorId, observations: IndicatorObservation[]): LocationIndicatorRow | null {
  const change = getLocationChangeSummary(indicatorId, observations);
  if (!change) {
    return null;
  }
  const values = observations.map((observation) => observation[1]);
  return {
    id: `${location.id}-${indicatorId}`,
    locationId: location.id,
    location: location.name,
    region: location.region,
    catchment: location.catchment,
    agency: location.agency,
    landCover: location.landCover,
    indicatorId,
    indicator: indicatorMeta[indicatorId].shortName,
    observations: [...observations],
    firstDate: change.firstDate,
    latestDate: change.latestDate,
    firstValue: change.firstValue,
    latestValue: change.latestValue,
    minimum: Math.min(...values),
    maximum: Math.max(...values),
    sampleCount: observations.length,
    change,
  };
}

export function formatIndicatorValue(value: number, indicatorId: IndicatorId) {
  return value.toFixed(indicatorMeta[indicatorId].decimals);
}

const observationDateFormatter = new Intl.DateTimeFormat('en-NZ', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatObservationDate(value: string) {
  return observationDateFormatter.format(new Date(`${value}T00:00:00Z`));
}
