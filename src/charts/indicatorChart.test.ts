import { createChartScene, renderChartSvg } from '@tanstack/charts';
import { describe, expect, it } from 'vitest';
import { sentimentMeta } from '../data/indicatorMeta';
import { mciObservations } from '../data/locationFixtures';
import { getLocationChangeSummary } from '../data/riverEcology';
import { createIndicatorChartDefinition } from './indicatorChart';

const createScene = (observations: typeof mciObservations) => {
  const change = getLocationChangeSummary('mci', observations);
  if (!change) {
    throw new Error('Expected observations');
  }
  const definition = createIndicatorChartDefinition('mci', observations, change);
  return {
    change,
    scene: createChartScene(definition, { width: 720, height: 320 }),
  };
};

describe('location indicator charts', () => {
  it('plots every raw observation across the full sample domain', () => {
    const { change, scene } = createScene(mciObservations);
    const [start, end] = scene.scales.x.domain;
    if (!(start instanceof Date) || !(end instanceof Date)) {
      throw new Error('Expected a temporal x domain');
    }
    expect(start.getTime()).toBeLessThanOrEqual(Date.parse('2020-01-15T00:00:00Z'));
    expect(end.getTime()).toBeGreaterThanOrEqual(Date.parse('2024-03-20T00:00:00Z'));
    expect(scene.scales.y.domain[0]).toBeLessThanOrEqual(80);
    expect(scene.scales.y.domain[1]).toBeGreaterThanOrEqual(120);
    expect(scene.points).toHaveLength(mciObservations.length);
    const svg = renderChartSvg(scene, { ariaLabel: 'Location MCI test chart' });
    expect(svg).toContain('Location MCI test chart');
    expect(svg).toContain(sentimentMeta[change.sentiment].color);
    expect(svg).not.toContain('NaN');
    expect(svg).not.toContain('Infinity');
  });

  it('renders single-point and constant-value series with finite domains', () => {
    for (const observations of [
      [['2024-03-20', 80]],
      [['2020-01-15', 100], ['2024-03-20', 100]],
    ] as typeof mciObservations[]) {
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
      const svg = renderChartSvg(scene, { ariaLabel: 'Sparse location chart' });
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('Infinity');
    }
  });
});
