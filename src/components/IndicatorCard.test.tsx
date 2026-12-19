import { render, screen } from '@solidjs/testing-library';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { IndicatorId } from '../data/indicatorMeta';
import { indicatorSummaries } from '../data/riverEcology';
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

const getSummary = (indicatorId: IndicatorId) => {
  const summary = indicatorSummaries.find((item) => item.series.id === indicatorId);
  if (!summary) {
    throw new Error(`Missing ${indicatorId} summary`);
  }
  return summary;
};

describe('IndicatorCard', () => {
  it('shows negative sentiment with a down icon and an accessible chart', () => {
    const summary = getSummary('mci');
    const { container } = render(() => <IndicatorCard {...summary} />);

    expect(container.querySelector('article')?.getAttribute('data-sentiment')).toBe('negative');
    expect(screen.getByText('Negative change')).toBeTruthy();
    expect(container.querySelector('.change-badge path')?.getAttribute('d')).toBe('M3 7l5 5 4-4 5 7M12 15h5v-5');
    expect(screen.getByRole('img', { name: /MCI annual average and observed range/ })).toBeTruthy();
  });

  it('shows positive sentiment with an up icon', () => {
    const summary = getSummary('taxa-richness');
    const { container } = render(() => <IndicatorCard {...summary} />);

    expect(container.querySelector('article')?.getAttribute('data-sentiment')).toBe('positive');
    expect(screen.getByText('Positive change')).toBeTruthy();
    expect(container.querySelector('.change-badge path')?.getAttribute('d')).toBe('M3 13l5-5 4 4 5-7M12 5h5v5');
  });
});
