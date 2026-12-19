import { For, Show, createEffect, createSignal, onCleanup, onMount, type JSX } from 'solid-js';
import { createWindowVirtualizer } from '@tanstack/solid-virtual';
import {
  createSolidTable,
  flexRender,
  getCoreRowModel,
  type Column,
  type ColumnDef,
  type ColumnPinningState,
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

const predefinedColumnPinning: ColumnPinningState = {
  left: ['location'],
  right: ['trend'],
};

type IndicatorRowColumn = Column<LocationIndicatorRow, unknown>;

const HEADER_STICK_START_PROPERTY = '--header-stick-start';
const HEADER_STICK_DISTANCE_PROPERTY = '--header-stick-distance';
// Must match the row height set in index.css (.sticky-table th, .sticky-table td).
const ROW_HEIGHT_PX = 64;

export default function StickyTable(props: StickyTableProps) {
  let tableElement: HTMLTableElement | undefined;
  let theadElement: HTMLTableSectionElement | undefined;
  let tbodyElement: HTMLTableSectionElement | undefined;
  // Document offset of the first body row, fed to the window virtualizer as
  // its scrollMargin so virtual item positions share window.scrollY's space.
  const [listOffset, setListOffset] = createSignal(0);

  // The header cells are translated by a scroll-driven animation on the root
  // scroller (see index.css). The animation range must start when the header
  // hits the top of the page and span exactly the distance the header should
  // track, so both lengths are measured here and exposed as custom properties.
  const updateHeaderStickMetrics = () => {
    if (!tableElement || !theadElement) {
      return;
    }
    const root = document.documentElement;
    // The thead itself is never transformed (only its th cells are), so its
    // rect reflects the true document position even while the header is stuck.
    const stickStart = theadElement.getBoundingClientRect().top + window.scrollY;
    const stickDistance = Math.max(tableElement.offsetHeight - theadElement.offsetHeight, 0);
    root.style.setProperty(HEADER_STICK_START_PROPERTY, `${stickStart}px`);
    root.style.setProperty(HEADER_STICK_DISTANCE_PROPERTY, `${stickDistance}px`);
    if (tbodyElement) {
      setListOffset(tbodyElement.getBoundingClientRect().top + window.scrollY);
    }
  };

  onMount(() => {
    updateHeaderStickMetrics();
    const resizeObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => updateHeaderStickMetrics());
    resizeObserver?.observe(document.body);
    if (tableElement) {
      resizeObserver?.observe(tableElement);
    }
    window.addEventListener('resize', updateHeaderStickMetrics);
    onCleanup(() => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateHeaderStickMetrics);
      const root = document.documentElement;
      root.style.removeProperty(HEADER_STICK_START_PROPERTY);
      root.style.removeProperty(HEADER_STICK_DISTANCE_PROPERTY);
    });
  });

  createEffect(() => {
    // Re-measure whenever the rows (and therefore the table height) change.
    props.rows;
    updateHeaderStickMetrics();
  });

  const table = createSolidTable({
    get data() {
      return props.rows;
    },
    columns,
    getRowId: (row) => row.id,
    state: {
      columnPinning: predefinedColumnPinning,
    },
    getCoreRowModel: getCoreRowModel(),
    enableColumnPinning: true,
  });

  // Row virtualisation with the TanStack window virtualizer: only the rows
  // near the viewport are rendered, while spacer rows preserve the table's
  // full height so the page scrollbar, the sticky-header scroll timeline and
  // the horizontal pinning all keep working unchanged.
  const rowVirtualizer = createWindowVirtualizer({
    get count() {
      return props.rows.length;
    },
    get scrollMargin() {
      return listOffset();
    },
    getItemKey: (index) => props.rows[index]?.id ?? index,
    estimateSize: () => ROW_HEIGHT_PX,
    overscan: 10,
  });

  const topSpacerHeight = () => {
    const items = rowVirtualizer.getVirtualItems();
    return items.length === 0 ? 0 : Math.max(items[0].start - listOffset(), 0);
  };

  const bottomSpacerHeight = () => {
    const items = rowVirtualizer.getVirtualItems();
    const totalSize = rowVirtualizer.getTotalSize();
    if (items.length === 0) {
      return totalSize;
    }
    return Math.max(totalSize - (items[items.length - 1].end - listOffset()), 0);
  };

  const getColumnStyle = (column: IndicatorRowColumn, isHeader = false): JSX.CSSProperties => {
    const pinned = column.getIsPinned();
    return {
      position: pinned ? 'sticky' : 'relative',
      left: pinned === 'left' ? `${column.getStart('left')}px` : undefined,
      right: pinned === 'right' ? `${column.getAfter('right')}px` : undefined,
      // Header cells must paint above pinned body cells while the header is
      // stuck to the top of the page and columns scroll horizontally.
      'z-index': pinned ? (isHeader ? 4 : 2) : isHeader ? 3 : 0,
    };
  };

  const getColumnClass = (column: IndicatorRowColumn) => {
    const pinned = column.getIsPinned();
    return pinned ? `pinned-column pinned-${pinned}` : '';
  };

  const sampleTotal = () => props.rows.reduce((total, row) => total + row.sampleCount, 0);

  return (
    <section class="table-card" aria-labelledby="observation-table-title">
      <div class="table-toolbar">
        <div>
          <h2 id="observation-table-title">Measuring-point trends</h2>
          <p>{props.contextLabel} · {indicatorMeta[props.indicatorId].fullName}. Small charts show each location's raw time series inside the table. Location and Trend are pinned by default, and pinning is not modifiable. Scroll the table horizontally.</p>
        </div>
      </div>
      <div class="table-scroll" role="region" aria-label={`Measuring-point trends for ${props.contextLabel}`} tabIndex={0}>
        <table
          ref={tableElement}
          class="sticky-table"
          style={{ width: `${table.getTotalSize()}px` }}
          aria-rowcount={props.rows.length + 1}
        >
          <caption class="sr-only">One row per measuring point with first and latest samples, change, observed range, sample count, and an in-cell sparkline</caption>
          <thead ref={theadElement}>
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
                        </div>
                      </th>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </thead>
          <tbody ref={tbodyElement}>
            <Show when={topSpacerHeight() > 0}>
              <tr class="virtual-spacer" aria-hidden="true">
                <td colSpan={table.getVisibleLeafColumns().length} style={{ height: `${topSpacerHeight()}px` }} />
              </tr>
            </Show>
            <For each={rowVirtualizer.getVirtualItems()}>
              {(virtualRow) => {
                // Looked up reactively so filtering rows updates the rendered
                // cells even when the virtual item itself is reused.
                const row = () => table.getRowModel().rows[virtualRow.index];
                return (
                  <tr
                    class="data-row"
                    classList={{ 'row-alt': virtualRow.index % 2 === 1 }}
                    data-index={virtualRow.index}
                    aria-rowindex={virtualRow.index + 2}
                  >
                    <For each={row()?.getVisibleCells() ?? []}>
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
                );
              }}
            </For>
            <Show when={bottomSpacerHeight() > 0}>
              <tr class="virtual-spacer" aria-hidden="true">
                <td colSpan={table.getVisibleLeafColumns().length} style={{ height: `${bottomSpacerHeight()}px` }} />
              </tr>
            </Show>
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
