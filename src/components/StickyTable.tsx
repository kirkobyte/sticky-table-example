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
  type LocationObservationRow,
} from '../data/riverEcology';

interface StickyTableProps {
  rows: LocationObservationRow[];
  indicatorId: IndicatorId;
  contextLabel: string;
}

const formatCoordinate = (value: number | null) => value === null ? '—' : value.toFixed(5);

const columns: ColumnDef<LocationObservationRow>[] = [
  { accessorKey: 'location', header: 'Location', size: 260 },
  {
    accessorKey: 'sampleDate',
    header: 'Sample date',
    size: 150,
    cell: ({ getValue }) => formatObservationDate(getValue<string>()),
  },
  { accessorKey: 'indicator', header: 'Indicator', size: 180 },
  {
    accessorKey: 'value',
    header: 'Value',
    size: 130,
    cell: ({ getValue, row }) => formatIndicatorValue(getValue<number>(), row.original.indicatorId),
  },
  { accessorKey: 'region', header: 'Region', size: 160 },
  { accessorKey: 'catchment', header: 'Catchment', size: 200 },
  { accessorKey: 'agency', header: 'Agency', size: 220 },
  { accessorKey: 'landCover', header: 'Land cover', size: 140 },
  {
    accessorKey: 'latitude',
    header: 'Latitude',
    size: 130,
    cell: ({ getValue }) => formatCoordinate(getValue<number | null>()),
  },
  {
    accessorKey: 'longitude',
    header: 'Longitude',
    size: 130,
    cell: ({ getValue }) => formatCoordinate(getValue<number | null>()),
  },
];

const initialColumnPinning = (): ColumnPinningState => ({
  left: ['location', 'sampleDate'],
  right: ['value'],
});

type ObservationColumn = Column<LocationObservationRow, unknown>;
type ObservationHeader = Header<LocationObservationRow, unknown>;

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

  const getColumnStyle = (column: ObservationColumn, isHeader = false): JSX.CSSProperties => {
    const pinned = column.getIsPinned();
    return {
      position: isHeader || pinned ? 'sticky' : 'relative',
      top: isHeader ? 0 : undefined,
      left: pinned === 'left' ? `${column.getStart('left')}px` : undefined,
      right: pinned === 'right' ? `${column.getAfter('right')}px` : undefined,
      'z-index': pinned ? (isHeader ? 4 : 2) : isHeader ? 1 : 0,
    };
  };

  const getColumnClass = (column: ObservationColumn) => {
    const pinned = column.getIsPinned();
    return pinned ? `pinned-column pinned-${pinned}` : '';
  };

  const getHeaderLabel = (header: ObservationHeader) => {
    const label = header.column.columnDef.header;
    return typeof label === 'string' ? label : header.column.id;
  };

  const pinColumn = (column: ObservationColumn, value: string) => {
    if (value === 'left' || value === 'right') {
      column.pin(value);
      return;
    }
    column.pin(false);
  };

  return (
    <section class="table-card" aria-labelledby="observation-table-title">
      <div class="table-toolbar">
        <div>
          <h2 id="observation-table-title">Raw measurements across locations</h2>
          <p>{props.contextLabel} · {indicatorMeta[props.indicatorId].fullName}. Use any header's pin menu, then scroll horizontally or vertically.</p>
        </div>
        <button type="button" class="reset-button" onClick={() => setColumnPinning(initialColumnPinning())}>
          Reset pins
        </button>
      </div>
      <div class="table-scroll" role="region" aria-label={`Raw observations for ${props.contextLabel}`} tabIndex={0}>
        <table class="sticky-table" style={{ width: `${table.getTotalSize()}px` }}>
          <caption class="sr-only">Raw sample dates and values for the displayed locations and selected indicator, with location metadata</caption>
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
        <span>{table.getRowModel().rows.length} raw observations</span>
        <span>{props.contextLabel}</span>
      </div>
    </section>
  );
}
