import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { describe, expect, it } from 'vitest';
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

describe('StickyTable', () => {
  it('renders annual data with sticky positioning for initially pinned columns', () => {
    const { container } = render(() => <StickyTable />);

    expect(container.querySelectorAll('tbody tr')).toHaveLength(110);
    const indicatorHeader = getHeader(container, 'indicator');
    expect(indicatorHeader.dataset.pinned).toBe('left');
    expect(indicatorHeader.style.position).toBe('sticky');
    expect(indicatorHeader.style.top).toBe('0px');
    expect(indicatorHeader.style.left).toBe('0px');

    const averageHeader = getHeader(container, 'average');
    expect(averageHeader.dataset.pinned).toBe('right');
    expect(averageHeader.style.position).toBe('sticky');
    expect(averageHeader.style.right).toBe('0px');

    expect(getCell(container, 'indicator').style.position).toBe('sticky');
    expect(getCell(container, 'indicator').style.left).toBe('0px');
    expect(getCell(container, 'average').style.position).toBe('sticky');
    expect(getCell(container, 'average').style.right).toBe('0px');
    expect(getCell(container, 'year').style.position).toBe('relative');
  });

  it('pins, unpins, and resets indicator columns from the header menus', async () => {
    const { container } = render(() => <StickyTable />);

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Year column' }), {
      target: { value: 'left' },
    });

    await waitFor(() => expect(getHeader(container, 'year').dataset.pinned).toBe('left'));
    expect(getHeader(container, 'year').style.left).toBe('260px');
    expect(getCell(container, 'year').style.position).toBe('sticky');
    expect(getCell(container, 'year').style.left).toBe('260px');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Year column' }), {
      target: { value: 'none' },
    });

    await waitFor(() => expect(getHeader(container, 'year').dataset.pinned).toBe('center'));
    expect(getHeader(container, 'year').style.left).toBe('');
    expect(getCell(container, 'year').style.position).toBe('relative');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Samples column' }), {
      target: { value: 'right' },
    });

    await waitFor(() => expect(getHeader(container, 'samples').dataset.pinned).toBe('right'));
    expect(getHeader(container, 'average').style.right).toBe('140px');
    expect(getHeader(container, 'samples').style.right).toBe('0px');
    expect(getCell(container, 'samples').style.position).toBe('sticky');

    fireEvent.click(screen.getByRole('button', { name: 'Reset pins' }));

    await waitFor(() => {
      expect(getHeader(container, 'indicator').dataset.pinned).toBe('left');
      expect(getHeader(container, 'average').dataset.pinned).toBe('right');
      expect(getHeader(container, 'samples').dataset.pinned).toBe('center');
    });
  });
});
