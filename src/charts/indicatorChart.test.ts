import { createChartScene, renderChartSvg } from '@tanstack/charts';
import { describe, expect, it } from 'vitest';
import { indicatorMeta, sentimentMeta } from '../data/indicatorMeta';
import { getChangeSummary, indicatorSeries } from '../data/riverEcology';
import { createIndicatorChartDefinition } from './indicatorChart';

describe('indicator charts', () => {
  it('creates finite time-series scenes with the full observed domain', () => {
    for (const series of indicatorSeries) {
      const meta = indicatorMeta[series.id];
      const change = getChangeSummary(series);
      const definition = createIndicatorChartDefinition(series, meta, change);
      const scene = createChartScene(definition, { width: 720, height: 280 });
      const [start, end] = scene.scales.x.domain;
      if (!(start instanceof Date) || !(end instanceof Date)) {
        throw new Error('Expected a temporal x domain');
      }
      expect(start.getTime()).toBeLessThanOrEqual(Date.UTC(2004, 0, 1));
      expect(end.getTime()).toBeGreaterThanOrEqual(Date.UTC(2025, 0, 1));
      expect(scene.scales.y.domain[0]).toBeLessThanOrEqual(series.minimum);
      expect(scene.scales.y.domain[1]).toBeGreaterThanOrEqual(series.maximum);
      expect(scene.points.length).toBeGreaterThanOrEqual(series.annual.length);
      expect(scene.chart.width).toBeGreaterThan(0);
      expect(scene.chart.height).toBeGreaterThan(0);
      const svg = renderChartSvg(scene, { ariaLabel: `${meta.shortName} test chart` });
      expect(svg).toContain(`${meta.shortName} test chart`);
      expect(svg).toContain(sentimentMeta[change.sentiment].color);
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('Infinity');
    }
  });
});
