import { areaY, defineChart, lineY } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleUtc } from '@tanstack/charts/scales/time';
import { tooltip } from '@tanstack/charts/tooltip';
import { sentimentMeta, type IndicatorMeta } from '../data/indicatorMeta';
import type { ChangeSummary, IndicatorSeries } from '../data/riverEcology';

export interface IndicatorChartRow {
  date: Date;
  year: number;
  average: number;
  minimum: number;
  maximum: number;
  samples: number;
}

export function createIndicatorChartDefinition(series: IndicatorSeries, meta: IndicatorMeta, change: ChangeSummary) {
  const color = sentimentMeta[change.sentiment].color;
  const rows: IndicatorChartRow[] = series.annual.map((point) => ({
    ...point,
    date: new Date(Date.UTC(point.year, 0, 1)),
  }));
  return defineChart({
    marks: [
      areaY(rows, {
        x: 'date',
        y1: 'minimum',
        y2: 'maximum',
        fill: color,
        fillOpacity: 0.14,
      }),
      lineY(rows, {
        x: 'date',
        y: 'average',
        stroke: color,
        strokeWidth: 2.5,
        points: true,
      }),
    ],
    scales: {
      x: {
        scale: scaleUtc,
        nice: true,
        axis: { label: 'Year' },
      },
      y: {
        scale: scaleLinear,
        nice: true,
        grid: true,
        axis: { label: meta.axisLabel },
      },
    },
    tooltip,
  });
}
