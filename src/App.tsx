import StickyTable from './components/StickyTable';

export default function App() {
  return (
    <main class="app-shell">
      <header class="page-heading">
        <p class="eyebrow">SolidJS + TanStack Table</p>
        <h1>Sticky pinned columns</h1>
        <p class="page-description">
          A scrollable data table with flexible left and right column pinning. Pinned cells stay in view without leaving the table's natural column order.
        </p>
      </header>
      <StickyTable />
    </main>
  );
}
