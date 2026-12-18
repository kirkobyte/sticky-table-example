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
import { employees, type Employee, type EmployeeStatus } from '../data/employees';

const columns: ColumnDef<Employee>[] = [
  { accessorKey: 'id', header: 'ID', size: 80 },
  { accessorKey: 'name', header: 'Name', size: 190 },
  { accessorKey: 'role', header: 'Role', size: 180 },
  { accessorKey: 'department', header: 'Department', size: 160 },
  { accessorKey: 'location', header: 'Location', size: 140 },
  { accessorKey: 'email', header: 'Email', size: 230 },
  {
    accessorKey: 'status',
    header: 'Status',
    size: 130,
    cell: ({ getValue }) => {
      const status = getValue<EmployeeStatus>();
      return <span class={`status-badge status-${status.toLowerCase()}`}>{status}</span>;
    },
  },
  { accessorKey: 'projects', header: 'Projects', size: 110 },
  { accessorKey: 'openTasks', header: 'Open tasks', size: 120 },
  {
    accessorKey: 'utilization',
    header: 'Utilization',
    size: 170,
    cell: ({ getValue }) => {
      const value = getValue<number>();
      return (
        <div class="utilization-cell">
          <div class="utilization-track" aria-hidden="true">
            <div class="utilization-bar" style={{ width: `${value}%` }} />
          </div>
          <span>{value}%</span>
        </div>
      );
    },
  },
  { accessorKey: 'startDate', header: 'Start date', size: 140 },
  { accessorKey: 'manager', header: 'Manager', size: 170 },
];

const initialColumnPinning = (): ColumnPinningState => ({
  left: ['name'],
  right: ['status'],
});

type EmployeeColumn = Column<Employee, unknown>;
type EmployeeHeader = Header<Employee, unknown>;

export default function StickyTable() {
  const [columnPinning, setColumnPinning] = createSignal<ColumnPinningState>(initialColumnPinning());
  const table = createSolidTable({
    data: employees,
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

  const getColumnStyle = (column: EmployeeColumn, isHeader = false): JSX.CSSProperties => {
    const pinned = column.getIsPinned();
    return {
      position: isHeader || pinned ? 'sticky' : 'relative',
      top: isHeader ? 0 : undefined,
      left: pinned === 'left' ? `${column.getStart('left')}px` : undefined,
      right: pinned === 'right' ? `${column.getAfter('right')}px` : undefined,
      'z-index': pinned ? (isHeader ? 4 : 2) : isHeader ? 1 : 0,
    };
  };

  const getColumnClass = (column: EmployeeColumn) => {
    const pinned = column.getIsPinned();
    return pinned ? `pinned-column pinned-${pinned}` : '';
  };

  const getHeaderLabel = (header: EmployeeHeader) => {
    const label = header.column.columnDef.header;
    return typeof label === 'string' ? label : header.column.id;
  };

  const pinColumn = (column: EmployeeColumn, value: string) => {
    if (value === 'left' || value === 'right') {
      column.pin(value);
      return;
    }
    column.pin(false);
  };

  return (
    <section class="table-card" aria-labelledby="employee-table-title">
      <div class="table-toolbar">
        <div>
          <h2 id="employee-table-title">Employee directory</h2>
          <p>Use the pin menu in any header. Scroll horizontally or vertically to see the sticky columns and header in action.</p>
        </div>
        <button type="button" class="reset-button" onClick={() => setColumnPinning(initialColumnPinning())}>
          Reset pins
        </button>
      </div>
      <div class="table-scroll" role="region" aria-label="Scrollable employee table" tabIndex={0}>
        <table class="sticky-table" style={{ width: `${table.getTotalSize()}px` }}>
          <caption class="sr-only">Employees with columns that can be pinned to either side of the table</caption>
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
        <span>{table.getRowModel().rows.length} employees</span>
      </div>
    </section>
  );
}
