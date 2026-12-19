import { render, screen } from '@solidjs/testing-library';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mciObservations, richnessObservations, testLocation } from '../data/locationFixtures';
import { getLocationChangeSummary } from '../data/riverEcology';
import IndicatorCard from './IndicatorCard';

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('IndicatorCard', () => {
  it('shows location-level negative sentiment with a down icon and accessible chart', () => {
    const change = getLocationChangeSummary('mci', mciObservations);
    if (!change) {
      throw new Error('Expected change');
    }
    const { container } = render(() => <IndicatorCard location={testLocation} indicatorId="mci" observations={mciObservations} change={change} />);

    expect(container.querySelector('article')?.getAttribute('data-location-id')).toBe(testLocation.id);
    expect(container.querySelector('article')?.getAttribute('data-sentiment')).toBe('negative');
    expect(screen.getByText('Negative change')).toBeTruthy();
    expect(container.querySelector('.change-badge path')?.getAttribute('d')).toBe('M3 7l5 5 4-4 5 7M12 15h5v-5');
    expect(screen.getByRole('img', { name: new RegExp(`MCI at ${testLocation.name}`) })).toBeTruthy();
  });

  it('shows location-level positive sentiment with an up icon', () => {
    const change = getLocationChangeSummary('taxa-richness', richnessObservations);
    if (!change) {
      throw new Error('Expected change');
    }
    const { container } = render(() => <IndicatorCard location={testLocation} indicatorId="taxa-richness" observations={richnessObservations} change={change} />);

    expect(container.querySelector('article')?.getAttribute('data-sentiment')).toBe('positive');
    expect(screen.getByText('Positive change')).toBeTruthy();
    expect(container.querySelector('.change-badge path')?.getAttribute('d')).toBe('M3 13l5-5 4 4 5-7M12 5h5v5');
  });
});
