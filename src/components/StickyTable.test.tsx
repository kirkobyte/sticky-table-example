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
  it('renders raw observations from multiple locations with sticky pinned columns', () => {
    const { container } = renderTable();

    expect(container.querySelectorAll('tbody tr')).toHaveLength(comparisonRows.length);
    expect(new Set(comparisonRows.map((row) => row.locationId)).size).toBe(2);
    expect(getHeader(container, 'location').style.left).toBe('0px');
    expect(getHeader(container, 'sampleDate').style.left).toBe('260px');
    expect(getHeader(container, 'value').style.right).toBe('0px');
    expect(getCell(container, 'location').style.position).toBe('sticky');
    expect(getCell(container, 'sampleDate').style.left).toBe('260px');
    expect(getCell(container, 'value').style.position).toBe('sticky');
    expect(getCell(container, 'indicator').style.position).toBe('relative');
  });

  it('pins, unpins, and resets location columns from the header menus', async () => {
    const { container } = renderTable();

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Region column' }), {
      target: { value: 'left' },
    });

    await waitFor(() => expect(getHeader(container, 'region').dataset.pinned).toBe('left'));
    expect(getHeader(container, 'region').style.left).toBe('410px');
    expect(getCell(container, 'region').style.left).toBe('410px');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Region column' }), {
      target: { value: 'none' },
    });

    await waitFor(() => expect(getHeader(container, 'region').dataset.pinned).toBe('center'));
    expect(getCell(container, 'region').style.position).toBe('relative');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Agency column' }), {
      target: { value: 'right' },
    });

    await waitFor(() => expect(getHeader(container, 'agency').dataset.pinned).toBe('right'));
    expect(getHeader(container, 'value').style.right).toBe('220px');
    expect(getHeader(container, 'agency').style.right).toBe('0px');

    fireEvent.click(screen.getByRole('button', { name: 'Reset pins' }));

    await waitFor(() => {
      expect(getHeader(container, 'location').dataset.pinned).toBe('left');
      expect(getHeader(container, 'sampleDate').dataset.pinned).toBe('left');
      expect(getHeader(container, 'value').dataset.pinned).toBe('right');
      expect(getHeader(container, 'agency').dataset.pinned).toBe('center');
    });
  });
});
