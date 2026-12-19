import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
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

  it('pins, unpins, and resets columns while keeping trends in cells', async () => {
    const { container } = renderTable();

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Region column' }), {
      target: { value: 'left' },
    });

    await waitFor(() => expect(getHeader(container, 'region').dataset.pinned).toBe('left'));
    expect(getHeader(container, 'region').style.left).toBe('240px');
    expect(getCell(container, 'region').style.left).toBe('240px');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Region column' }), {
      target: { value: 'none' },
    });

    await waitFor(() => expect(getHeader(container, 'region').dataset.pinned).toBe('center'));
    expect(getCell(container, 'region').style.position).toBe('relative');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Agency column' }), {
      target: { value: 'right' },
    });

    await waitFor(() => expect(getHeader(container, 'agency').dataset.pinned).toBe('right'));
    expect(getHeader(container, 'trend').style.right).toBe('200px');
    expect(getHeader(container, 'agency').style.right).toBe('0px');
    expect(getCell(container, 'trend').querySelector('.sparkline-chart')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Reset pins' }));

    await waitFor(() => {
      expect(getHeader(container, 'location').dataset.pinned).toBe('left');
      expect(getHeader(container, 'trend').dataset.pinned).toBe('right');
      expect(getHeader(container, 'agency').dataset.pinned).toBe('center');
    });
  });
});
