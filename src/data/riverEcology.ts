import rawData from './river-ecology.json';
import { indicatorMeta, type IndicatorId, type Sentiment } from './indicatorMeta';

export interface AnnualIndicatorValue {
  year: number;
  average: number;
  minimum: number;
  maximum: number;
  samples: number;
}

export interface IndicatorSeries {
  id: IndicatorId;
  name: string;
  sampleCount: number;
  invalidOrMissing: number;
  siteCount: number;
  minimum: number;
  maximum: number;
  firstSampleDate: string;
  lastSampleDate: string;
  annual: AnnualIndicatorValue[];
}

export interface RiverEcologyData {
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
  };
  indicators: IndicatorSeries[];
}

export interface IndicatorAnnualRow {
  id: string;
  indicatorId: IndicatorId;
  indicator: string;
  fullName: string;
  year: number;
  average: number;
  minimum: number;
  maximum: number;
  spread: number;
  samples: number;
}

export type ChangeDirection = 'up' | 'down' | 'flat';

export interface ChangeSummary {
  firstYear: number;
  latestYear: number;
  firstAverage: number;
  latestAverage: number;
  change: number;
  percentChange: number | null;
  direction: ChangeDirection;
  sentiment: Sentiment;
}

export const riverEcology = rawData as RiverEcologyData;
export const indicatorSeries = riverEcology.indicators;

export const annualRows: IndicatorAnnualRow[] = indicatorSeries.flatMap((series) =>
  series.annual.map((point) => ({
    id: `${series.id}-${point.year}`,
    indicatorId: series.id,
    indicator: indicatorMeta[series.id].shortName,
    fullName: series.name,
    year: point.year,
    average: point.average,
    minimum: point.minimum,
    maximum: point.maximum,
    spread: Number((point.maximum - point.minimum).toFixed(4)),
    samples: point.samples,
  })),
);

export function getChangeSentiment(direction: ChangeDirection, higherIsBetter: boolean): Sentiment {
  if (direction === 'flat') {
    return 'neutral';
  }
  return (direction === 'up') === higherIsBetter ? 'positive' : 'negative';
}

export function getChangeSummary(series: IndicatorSeries): ChangeSummary {
  const first = series.annual[0];
  const latest = series.annual[series.annual.length - 1];
  if (!first || !latest) {
    throw new Error(`No annual values for ${series.id}`);
  }
  const rawChange = latest.average - first.average;
  const direction: ChangeDirection = rawChange > 0 ? 'up' : rawChange < 0 ? 'down' : 'flat';
  return {
    firstYear: first.year,
    latestYear: latest.year,
    firstAverage: first.average,
    latestAverage: latest.average,
    change: Number(rawChange.toFixed(4)),
    percentChange: first.average === 0 ? null : Number(((rawChange / first.average) * 100).toFixed(1)),
    direction,
    sentiment: getChangeSentiment(direction, indicatorMeta[series.id].higherIsBetter),
  };
}

export const indicatorSummaries = indicatorSeries.map((series) => ({
  series,
  meta: indicatorMeta[series.id],
  change: getChangeSummary(series),
}));

export function formatIndicatorValue(value: number, indicatorId: IndicatorId) {
  return value.toFixed(indicatorMeta[indicatorId].decimals);
}
