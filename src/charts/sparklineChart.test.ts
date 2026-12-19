import { createChartScene, renderChartSvg } from '@tanstack/charts';
import { describe, expect, it } from 'vitest';
import { sentimentMeta } from '../data/indicatorMeta';
import { mciObservations } from '../data/locationFixtures';
import { getLocationChangeSummary, type IndicatorObservation } from '../data/riverEcology';
import { createSparklineDefinition } from './sparklineChart';

const createScene = (observations: IndicatorObservation[]) => {
  const change = getLocationChangeSummary('mci', observations);
  if (!change) {
    throw new Error('Expected observations');
  }
  const definition = createSparklineDefinition('mci', observations, change);
  return {
    change,
    scene: createChartScene(definition, { width: 160, height: 48 }),
  };
};

describe('in-cell sparkline charts', () => {
  it('uses the full sample domain and sentiment color without axes', () => {
    const { change, scene } = createScene(mciObservations);
    const [start, end] = scene.scales.x.domain;
    if (!(start instanceof Date) || !(end instanceof Date)) {
      throw new Error('Expected a temporal x domain');
    }
    expect(start.getTime()).toBeLessThanOrEqual(Date.parse('2020-01-15T00:00:00Z'));
    expect(end.getTime()).toBeGreaterThanOrEqual(Date.parse('2024-03-20T00:00:00Z'));
    expect(scene.scales.y.domain[0]).toBeLessThanOrEqual(80);
    expect(scene.scales.y.domain[1]).toBeGreaterThanOrEqual(120);
    const svg = renderChartSvg(scene, { ariaLabel: 'Location sparkline test' });
    expect(svg).toContain('Location sparkline test');
    expect(svg).toContain(sentimentMeta[change.sentiment].color);
    expect(svg).not.toContain('Sample date');
    expect(svg).not.toContain('MCI score');
    expect(svg).not.toContain('NaN');
    expect(svg).not.toContain('Infinity');
  });

  it('renders single-point and constant-value series with finite domains', () => {
    const examples: IndicatorObservation[][] = [
      [['2024-03-20', 80]],
      [['2020-01-15', 100], ['2024-03-20', 100]],
    ];
    for (const observations of examples) {
      const { scene } = createScene(observations);
      const [start, end] = scene.scales.x.domain;
      if (!(start instanceof Date) || !(end instanceof Date)) {
        throw new Error('Expected a temporal x domain');
      }
      expect(end.getTime()).toBeGreaterThan(start.getTime());
      const [minimum, maximum] = scene.scales.y.domain;
      if (typeof minimum !== 'number' || typeof maximum !== 'number') {
        throw new Error('Expected a numeric y domain');
      }
      expect(maximum).toBeGreaterThan(minimum);
      const svg = renderChartSvg(scene, { ariaLabel: 'Sparse sparkline' });
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('Infinity');
    }
  });
});
