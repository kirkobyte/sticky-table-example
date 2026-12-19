import { defineChart, lineY } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleUtc } from '@tanstack/charts/scales/time';
import { tooltip } from '@tanstack/charts/tooltip';
import { indicatorMeta, sentimentMeta, type IndicatorId } from '../data/indicatorMeta';
import type { ChangeSummary, IndicatorObservation } from '../data/riverEcology';

export interface IndicatorChartRow {
  date: Date;
  sampleDate: string;
  value: number;
}

const dayMilliseconds = 24 * 60 * 60 * 1000;

export function createIndicatorChartDefinition(indicatorId: IndicatorId, observations: IndicatorObservation[], change: ChangeSummary) {
  const meta = indicatorMeta[indicatorId];
  const color = sentimentMeta[change.sentiment].color;
  const rows: IndicatorChartRow[] = observations
    .map(([sampleDate, value]) => ({
      date: new Date(`${sampleDate}T00:00:00Z`),
      sampleDate,
      value,
    }))
    .sort((left, right) => left.date.getTime() - right.date.getTime());
  if (rows.length === 0) {
    throw new Error('At least one observation is required');
  }
  const times = rows.map((row) => row.date.getTime());
  const values = rows.map((row) => row.value);
  const firstTime = Math.min(...times);
  const latestTime = Math.max(...times);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const timePadding = firstTime === latestTime ? 180 * dayMilliseconds : 0;
  const valuePadding = minimum === maximum ? Math.max(Math.abs(minimum) * 0.1, 10 ** -meta.decimals) : 0;
  const xScale = scaleUtc().domain([
    new Date(firstTime - timePadding),
    new Date(latestTime + timePadding),
  ]);
  const yScale = scaleLinear().domain([minimum - valuePadding, maximum + valuePadding]);
  return defineChart({
    marks: [
      lineY(rows, {
        x: 'date',
        y: 'value',
        stroke: color,
        strokeWidth: 2.25,
        points: true,
      }),
    ],
    scales: {
      x: {
        scale: xScale,
        nice: true,
        axis: { label: 'Sample date' },
      },
      y: {
        scale: yScale,
        nice: true,
        grid: true,
        axis: { label: meta.axisLabel },
      },
    },
    tooltip,
  });
}
