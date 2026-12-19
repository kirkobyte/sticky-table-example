import { For, createSignal, type JSX } from 'solid-js';
import {
  createSolidTable,
  flexRender,
  getCoreRowModel,
  type Column,
  type ColumnDef,
  type ColumnPinningState,
  type Header,
} from '@tanstack/solid-table';
import { annualRows, formatIndicatorValue, type IndicatorAnnualRow } from '../data/riverEcology';

const columns: ColumnDef<IndicatorAnnualRow>[] = [
  {
    accessorKey: 'indicator',
    header: 'Indicator',
    size: 260,
    cell: ({ row }) => <span title={row.original.fullName}>{row.original.indicator}</span>,
  },
  { accessorKey: 'year', header: 'Year', size: 110 },
  {
    accessorKey: 'average',
    header: 'Annual average',
    size: 170,
    cell: ({ getValue, row }) => formatIndicatorValue(getValue<number>(), row.original.indicatorId),
  },
  {
    accessorKey: 'minimum',
    header: 'Observed minimum',
    size: 170,
    cell: ({ getValue, row }) => formatIndicatorValue(getValue<number>(), row.original.indicatorId),
  },
  {
    accessorKey: 'maximum',
    header: 'Observed maximum',
    size: 170,
    cell: ({ getValue, row }) => formatIndicatorValue(getValue<number>(), row.original.indicatorId),
  },
  {
    accessorKey: 'spread',
    header: 'Spread (max − min)',
    size: 170,
    cell: ({ getValue, row }) => formatIndicatorValue(getValue<number>(), row.original.indicatorId),
  },
  {
    accessorKey: 'samples',
    header: 'Samples',
    size: 140,
    cell: ({ getValue }) => getValue<number>().toLocaleString('en-NZ'),
  },
];

const initialColumnPinning = (): ColumnPinningState => ({
  left: ['indicator'],
  right: ['average'],
});

type IndicatorColumn = Column<IndicatorAnnualRow, unknown>;
type IndicatorHeader = Header<IndicatorAnnualRow, unknown>;

export default function StickyTable() {
  const [columnPinning, setColumnPinning] = createSignal<ColumnPinningState>(initialColumnPinning());
  const table = createSolidTable({
    data: annualRows,
    columns,
    state: {
      get columnPinning() {
        return columnPinning();
      },
    },
    onColumnPinningChange: setColumnPinning,
    getCoreRowModel: getCoreRowModel(),
    enableColumnPinning: true,
  });

  const getColumnStyle = (column: IndicatorColumn, isHeader = false): JSX.CSSProperties => {
    const pinned = column.getIsPinned();
    return {
      position: isHeader || pinned ? 'sticky' : 'relative',
      top: isHeader ? 0 : undefined,
      left: pinned === 'left' ? `${column.getStart('left')}px` : undefined,
      right: pinned === 'right' ? `${column.getAfter('right')}px` : undefined,
      'z-index': pinned ? (isHeader ? 4 : 2) : isHeader ? 1 : 0,
    };
  };

  const getColumnClass = (column: IndicatorColumn) => {
    const pinned = column.getIsPinned();
    return pinned ? `pinned-column pinned-${pinned}` : '';
  };

  const getHeaderLabel = (header: IndicatorHeader) => {
    const label = header.column.columnDef.header;
    return typeof label === 'string' ? label : header.column.id;
  };

  const pinColumn = (column: IndicatorColumn, value: string) => {
    if (value === 'left' || value === 'right') {
      column.pin(value);
      return;
    }
    column.pin(false);
  };

  return (
    <section class="table-card" aria-labelledby="indicator-table-title">
      <div class="table-toolbar">
        <div>
          <h2 id="indicator-table-title">Annual indicator summaries</h2>
          <p>Exact values behind the charts. Use any header's pin menu, then scroll horizontally or vertically to keep selected columns and the header in view.</p>
        </div>
        <button type="button" class="reset-button" onClick={() => setColumnPinning(initialColumnPinning())}>
          Reset pins
        </button>
      </div>
      <div class="table-scroll" role="region" aria-label="Scrollable annual indicator summary table" tabIndex={0}>
        <table class="sticky-table" style={{ width: `${table.getTotalSize()}px` }}>
          <caption class="sr-only">Annual average, observed minimum, observed maximum, spread, and sample count for each river ecology indicator</caption>
          <thead>
            <For each={table.getHeaderGroups()}>
              {(headerGroup) => (
                <tr>
                  <For each={headerGroup.headers}>
                    {(header) => (
                      <th
                        scope="col"
                        colSpan={header.colSpan}
                        data-column-id={header.column.id}
                        data-pinned={header.column.getIsPinned() || 'center'}
                        class={getColumnClass(header.column)}
                        style={{ width: `${header.getSize()}px`, ...getColumnStyle(header.column, true) }}
                      >
                        <div class="header-content">
                          <span class="header-label">
                            {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                          </span>
                          <select
                            class="pin-select"
                            aria-label={`Pin ${getHeaderLabel(header)} column`}
                            value={header.column.getIsPinned() || 'none'}
                            disabled={!header.column.getCanPin()}
                            onChange={(event) => pinColumn(header.column, event.currentTarget.value)}
                          >
                            <option value="none">Unpinned</option>
                            <option value="left">Pin left</option>
                            <option value="right">Pin right</option>
                          </select>
                        </div>
                      </th>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </thead>
          <tbody>
            <For each={table.getRowModel().rows}>
              {(row) => (
                <tr>
                  <For each={row.getVisibleCells()}>
                    {(cell) => (
                      <td
                        data-column-id={cell.column.id}
                        data-pinned={cell.column.getIsPinned() || 'center'}
                        class={getColumnClass(cell.column)}
                        style={{ width: `${cell.column.getSize()}px`, ...getColumnStyle(cell.column) }}
                      >
                        <div class="cell-content">{flexRender(cell.column.columnDef.cell, cell.getContext())}</div>
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <div class="table-status" aria-live="polite">
        <span>{table.getLeftLeafColumns().length} pinned left</span>
        <span>{table.getRightLeafColumns().length} pinned right</span>
        <span>{table.getRowModel().rows.length} annual rows</span>
        <span>2004–2025</span>
      </div>
    </section>
  );
}
