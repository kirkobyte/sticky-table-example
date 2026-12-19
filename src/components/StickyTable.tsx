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
import { indicatorMeta, type IndicatorId } from '../data/indicatorMeta';
import {
  formatIndicatorValue,
  formatObservationDate,
  type LocationIndicatorRow,
} from '../data/riverEcology';
import ChangeIndicator from './ChangeIndicator';
import SparklineChart from './SparklineChart';

interface StickyTableProps {
  rows: LocationIndicatorRow[];
  indicatorId: IndicatorId;
  contextLabel: string;
}

const columns: ColumnDef<LocationIndicatorRow>[] = [
  { accessorKey: 'location', header: 'Location', size: 240 },
  { accessorKey: 'region', header: 'Region', size: 150 },
  { accessorKey: 'catchment', header: 'Catchment', size: 180 },
  { accessorKey: 'agency', header: 'Agency', size: 200 },
  { accessorKey: 'indicator', header: 'Indicator', size: 140 },
  {
    accessorKey: 'firstValue',
    header: 'First sample',
    size: 150,
    cell: ({ row }) => (
      <div class="sample-value">
        <strong>{formatIndicatorValue(row.original.firstValue, row.original.indicatorId)}</strong>
        <small>{formatObservationDate(row.original.firstDate)}</small>
      </div>
    ),
  },
  {
    accessorKey: 'latestValue',
    header: 'Latest sample',
    size: 150,
    cell: ({ row }) => (
      <div class="sample-value">
        <strong>{formatIndicatorValue(row.original.latestValue, row.original.indicatorId)}</strong>
        <small>{formatObservationDate(row.original.latestDate)}</small>
      </div>
    ),
  },
  {
    id: 'change',
    header: 'Change',
    size: 170,
    cell: ({ row }) => <ChangeIndicator indicatorId={row.original.indicatorId} change={row.original.change} />,
  },
  {
    id: 'range',
    header: 'Observed range',
    size: 140,
    cell: ({ row }) => `${formatIndicatorValue(row.original.minimum, row.original.indicatorId)}–${formatIndicatorValue(row.original.maximum, row.original.indicatorId)}`,
  },
  {
    accessorKey: 'sampleCount',
    header: 'Samples',
    size: 100,
    cell: ({ getValue }) => getValue<number>().toLocaleString('en-NZ'),
  },
  { accessorKey: 'landCover', header: 'Land cover', size: 120 },
  {
    id: 'trend',
    header: 'Trend',
    size: 180,
    cell: ({ row }) => (
      <SparklineChart
        locationName={row.original.location}
        indicatorId={row.original.indicatorId}
        observations={row.original.observations}
        change={row.original.change}
      />
    ),
  },
];

const initialColumnPinning = (): ColumnPinningState => ({
  left: ['location'],
  right: ['trend'],
});

type IndicatorRowColumn = Column<LocationIndicatorRow, unknown>;
type IndicatorRowHeader = Header<LocationIndicatorRow, unknown>;

export default function StickyTable(props: StickyTableProps) {
  const [columnPinning, setColumnPinning] = createSignal<ColumnPinningState>(initialColumnPinning());
  const table = createSolidTable({
    get data() {
      return props.rows;
    },
    columns,
    getRowId: (row) => row.id,
    state: {
      get columnPinning() {
        return columnPinning();
      },
    },
    onColumnPinningChange: setColumnPinning,
    getCoreRowModel: getCoreRowModel(),
    enableColumnPinning: true,
  });

  const getColumnStyle = (column: IndicatorRowColumn, isHeader = false): JSX.CSSProperties => {
    const pinned = column.getIsPinned();
    return {
      position: pinned ? 'sticky' : 'relative',
      left: pinned === 'left' ? `${column.getStart('left')}px` : undefined,
      right: pinned === 'right' ? `${column.getAfter('right')}px` : undefined,
      'z-index': pinned ? (isHeader ? 4 : 2) : isHeader ? 1 : 0,
    };
  };

  const getColumnClass = (column: IndicatorRowColumn) => {
    const pinned = column.getIsPinned();
    return pinned ? `pinned-column pinned-${pinned}` : '';
  };

  const getHeaderLabel = (header: IndicatorRowHeader) => {
    const label = header.column.columnDef.header;
    return typeof label === 'string' ? label : header.column.id;
  };

  const pinColumn = (column: IndicatorRowColumn, value: string) => {
    if (value === 'left' || value === 'right') {
      column.pin(value);
      return;
    }
    column.pin(false);
  };

  const sampleTotal = () => props.rows.reduce((total, row) => total + row.sampleCount, 0);

  return (
    <section class="table-card" aria-labelledby="observation-table-title">
      <div class="table-toolbar">
        <div>
          <h2 id="observation-table-title">Measuring-point trends</h2>
          <p>{props.contextLabel} · {indicatorMeta[props.indicatorId].fullName}. Small charts show each location's raw time series inside the table. Scroll horizontally; vertical scrolling stays with the page.</p>
        </div>
        <button type="button" class="reset-button" onClick={() => setColumnPinning(initialColumnPinning())}>
          Reset pins
        </button>
      </div>
      <div class="table-scroll" role="region" aria-label={`Measuring-point trends for ${props.contextLabel}`} tabIndex={0}>
        <table class="sticky-table" style={{ width: `${table.getTotalSize()}px` }}>
          <caption class="sr-only">One row per measuring point with first and latest samples, change, observed range, sample count, and an in-cell sparkline</caption>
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
        <span>{table.getRowModel().rows.length} measuring points</span>
        <span>{sampleTotal().toLocaleString('en-NZ')} raw observations</span>
      </div>
    </section>
  );
}
