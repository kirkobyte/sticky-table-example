import { fireEvent, render, screen } from '@solidjs/testing-library';
import { describe, expect, it } from 'vitest';
import { comparisonRows } from '../data/locationFixtures';
import StickyTable from './StickyTable';

const getHeader = (container: HTMLElement, columnId: string) => {
  const header = container.querySelector<HTMLElement>(`th[data-column-id="${columnId}"]`);
  if (!header) {
    throw new Error(`Missing ${columnId} header`);
  }
  return header;
};

const getCell = (container: HTMLElement, columnId: string) => {
  const cell = container.querySelector<HTMLElement>(`tbody td[data-column-id="${columnId}"]`);
  if (!cell) {
    throw new Error(`Missing ${columnId} cell`);
  }
  return cell;
};

const renderTable = () => render(() => <StickyTable rows={comparisonRows} indicatorId="mci" contextLabel="2 locations in Auckland · MCI" />);

describe('StickyTable', () => {
  it('renders one row per location with sparklines only inside table cells', () => {
    const { container } = renderTable();

    expect(container.querySelectorAll('tbody tr')).toHaveLength(comparisonRows.length);
    const sparklines = container.querySelectorAll('.sparkline-chart');
    expect(sparklines).toHaveLength(comparisonRows.length);
    sparklines.forEach((sparkline) => expect(sparkline.closest('td')).not.toBeNull());
    expect(container.querySelector('.indicator-grid')).toBeNull();
    expect(getHeader(container, 'location').style.left).toBe('0px');
    expect(getHeader(container, 'location').style.top).toBe('');
    expect(getHeader(container, 'trend').style.right).toBe('0px');
    expect(getHeader(container, 'trend').style.top).toBe('');
    expect(getHeader(container, 'indicator').style.position).toBe('relative');
    expect(getCell(container, 'location').style.position).toBe('sticky');
    expect(getCell(container, 'trend').style.position).toBe('sticky');
    expect(getCell(container, 'region').style.position).toBe('relative');
    expect(screen.getAllByText('Negative change')).toHaveLength(comparisonRows.length);
  });

  it('uses predefined pinning without any modification controls', () => {
    const { container } = renderTable();

    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    fireEvent.click(getHeader(container, 'region'));

    expect(getHeader(container, 'region').dataset.pinned).toBe('center');
    expect(getHeader(container, 'location').dataset.pinned).toBe('left');
    expect(getHeader(container, 'trend').dataset.pinned).toBe('right');
    expect(getCell(container, 'trend').querySelector('.sparkline-chart')).not.toBeNull();
  });
});
