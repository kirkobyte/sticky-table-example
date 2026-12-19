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

export interface LocationObservationRow {
  id: string;
  sampleDate: string;
  indicatorId: IndicatorId;
  indicator: string;
  value: number;
  locationId: string;
  location: string;
  region: string;
  catchment: string;
  agency: string;
  landCover: string;
  latitude: number | null;
  longitude: number | null;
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

export function getObservationRows(location: LocationSummary, indicatorId: IndicatorId, observations: IndicatorObservation[]): LocationObservationRow[] {
  return observations.map((observation, index) => ({
    id: `${location.id}-${indicatorId}-${index}`,
    sampleDate: observation[0],
    indicatorId,
    indicator: indicatorMeta[indicatorId].shortName,
    value: observation[1],
    locationId: location.id,
    location: location.name,
    region: location.region,
    catchment: location.catchment,
    agency: location.agency,
    landCover: location.landCover,
    latitude: location.latitude,
    longitude: location.longitude,
  }));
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
