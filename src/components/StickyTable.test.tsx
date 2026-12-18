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
  it('applies sticky positioning and offsets to initially pinned columns', () => {
    const { container } = render(() => <StickyTable />);

    const nameHeader = getHeader(container, 'name');
    expect(nameHeader.dataset.pinned).toBe('left');
    expect(nameHeader.style.position).toBe('sticky');
    expect(nameHeader.style.top).toBe('0px');
    expect(nameHeader.style.left).toBe('0px');

    const statusHeader = getHeader(container, 'status');
    expect(statusHeader.dataset.pinned).toBe('right');
    expect(statusHeader.style.position).toBe('sticky');
    expect(statusHeader.style.right).toBe('0px');

    expect(getCell(container, 'name').style.position).toBe('sticky');
    expect(getCell(container, 'name').style.left).toBe('0px');
    expect(getCell(container, 'status').style.position).toBe('sticky');
    expect(getCell(container, 'status').style.right).toBe('0px');
    expect(getCell(container, 'role').style.position).toBe('relative');
  });

  it('pins, unpins, and resets columns from the header menus', async () => {
    const { container } = render(() => <StickyTable />);

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Role column' }), {
      target: { value: 'left' },
    });

    await waitFor(() => expect(getHeader(container, 'role').dataset.pinned).toBe('left'));
    expect(getHeader(container, 'role').style.left).toBe('190px');
    expect(getCell(container, 'role').style.position).toBe('sticky');
    expect(getCell(container, 'role').style.left).toBe('190px');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Role column' }), {
      target: { value: 'none' },
    });

    await waitFor(() => expect(getHeader(container, 'role').dataset.pinned).toBe('center'));
    expect(getHeader(container, 'role').style.left).toBe('');
    expect(getCell(container, 'role').style.position).toBe('relative');

    fireEvent.change(screen.getByRole('combobox', { name: 'Pin Department column' }), {
      target: { value: 'right' },
    });

    await waitFor(() => expect(getHeader(container, 'department').dataset.pinned).toBe('right'));
    expect(getHeader(container, 'status').style.right).toBe('160px');
    expect(getHeader(container, 'department').style.right).toBe('0px');
    expect(getCell(container, 'department').style.position).toBe('sticky');

    fireEvent.click(screen.getByRole('button', { name: 'Reset pins' }));

    await waitFor(() => {
      expect(getHeader(container, 'name').dataset.pinned).toBe('left');
      expect(getHeader(container, 'status').dataset.pinned).toBe('right');
      expect(getHeader(container, 'department').dataset.pinned).toBe('center');
    });
  });
});
