import { For } from 'solid-js';
import IndicatorCard from './components/IndicatorCard';
import StickyTable from './components/StickyTable';
import { indicatorSummaries, riverEcology } from './data/riverEcology';

export default function App() {
  return (
    <main class="app-shell">
      <header class="page-heading">
        <p class="eyebrow">LAWA river ecology · 2004–2025</p>
        <h1>Macroinvertebrate indicators over time</h1>
        <p class="page-description">
          Annual summaries from New Zealand river ecology monitoring, with TanStack Charts showing changes in average values and observed ranges.
        </p>
      </header>
      <section class="method-note" aria-labelledby="method-title">
        <h2 id="method-title">How to read this dashboard</h2>
        <p>
          Each annual point is an unweighted average of all numeric monitoring records for that indicator and year. The shaded band spans the observed minimum and maximum; it is not a confidence interval. Change badges compare the first and latest annual averages and use LAWA's general higher-is-better guidance for these five indicators.
        </p>
        <a href={riverEcology.source.factsheet} target="_blank" rel="noreferrer">Read LAWA's benthic macroinvertebrates factsheet</a>
      </section>
      <section class="indicator-grid" aria-label="River ecology indicator charts">
        <For each={indicatorSummaries}>
          {({ series, meta, change }) => <IndicatorCard series={series} meta={meta} change={change} />}
        </For>
      </section>
      <StickyTable />
      <footer class="source-note">
        <p>{riverEcology.source.attribution} Published {riverEcology.source.published}.</p>
        <p>Changes made: {riverEcology.source.modification}</p>
        <p>
          Sentiment describes the direction of change, not a formal trend or ecological-state assessment. Natural habitat, nutrient enrichment, and changes in monitoring coverage can affect these national aggregates.
        </p>
        <p>
          <a href={riverEcology.source.url} target="_blank" rel="noreferrer">LAWA river quality data</a>
          {' · '}
          <a href={riverEcology.source.licenseUrl} target="_blank" rel="noreferrer">{riverEcology.source.license}</a>
        </p>
      </footer>
    </main>
  );
}
