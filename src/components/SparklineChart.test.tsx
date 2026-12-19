import { render, screen } from '@solidjs/testing-library';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mciObservations, testLocation } from '../data/locationFixtures';
import { getLocationChangeSummary } from '../data/riverEcology';
import SparklineChart from './SparklineChart';

beforeAll(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('SparklineChart', () => {
  it('renders a small accessible chart inside its table cell', () => {
    const change = getLocationChangeSummary('mci', mciObservations);
    if (!change) {
      throw new Error('Expected change');
    }
    const { container } = render(() => (
      <table>
        <tbody>
          <tr>
            <td>
              <SparklineChart locationName={testLocation.name} indicatorId="mci" observations={mciObservations} change={change} />
            </td>
          </tr>
        </tbody>
      </table>
    ));

    const chart = container.querySelector<HTMLElement>('.sparkline-chart');
    expect(chart?.closest('td')).not.toBeNull();
    expect(chart?.style.width).toBe('160px');
    expect(chart?.style.height).toBe('48px');
    expect(screen.getByRole('img', { name: `MCI trend at ${testLocation.name}` })).toBeTruthy();
  });
});
