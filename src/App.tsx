import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount, untrack } from 'solid-js';
import StickyTable from './components/StickyTable';
import { indicatorIds, indicatorMeta, type IndicatorId } from './data/indicatorMeta';
import {
  getLocationIndicatorRow,
  type LocationIndex,
  type RegionSeriesData,
} from './data/riverEcology';

const dataBase = `${import.meta.env.BASE_URL}data/river-ecology/`;
const factsheetUrl = 'https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates';
const regionRequests = new Map<string, Promise<RegionSeriesData>>();

const errorMessage = (error: unknown) => error instanceof Error ? error.message : String(error);

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}: ${url}`);
  }
  return await response.json() as T;
}

function fetchRegionData(file: string) {
  const existing = regionRequests.get(file);
  if (existing) {
    return existing;
  }
  const request = fetchJson<RegionSeriesData>(`${dataBase}${file}`).catch((error: unknown) => {
    regionRequests.delete(file);
    throw error;
  });
  regionRequests.set(file, request);
  return request;
}

export default function App() {
  const [index, setIndex] = createSignal<LocationIndex | null>(null);
  const [indexLoading, setIndexLoading] = createSignal(true);
  const [indexError, setIndexError] = createSignal('');
  const [regionFilter, setRegionFilter] = createSignal('all');
  const [searchQuery, setSearchQuery] = createSignal('');
  const [selectedIndicatorId, setSelectedIndicatorId] = createSignal<IndicatorId>('mci');
  const [regions, setRegions] = createSignal<Record<string, RegionSeriesData>>({});
  const [regionErrors, setRegionErrors] = createSignal<Record<string, string>>({});
  let disposed = false;

  const loadIndex = async () => {
    setIndexLoading(true);
    setIndexError('');
    try {
      const data = await fetchJson<LocationIndex>(`${dataBase}index.json`);
      if (!disposed) {
        setIndex(data);
      }
    } catch (error) {
      if (!disposed) {
        setIndexError(errorMessage(error));
      }
    } finally {
      if (!disposed) {
        setIndexLoading(false);
      }
    }
  };

  const selectedRegionFiles = createMemo(() => index()?.regions
    .filter((region) => regionFilter() === 'all' || region.name === regionFilter())
    .map((region) => region.file) ?? []);
  const regionLocations = createMemo(() => index()?.locations.filter((location) => regionFilter() === 'all' || location.region === regionFilter()) ?? []);
  const availableIndicators = createMemo(() => indicatorIds.filter((indicatorId) => regionLocations().some((location) => location.indicatorIds.includes(indicatorId))));
  const filteredLocations = createMemo(() => {
    const query = searchQuery().trim().toLowerCase();
    return regionLocations().filter((location) => {
      const searchText = `${location.name} ${location.region} ${location.catchment} ${location.agency}`.toLowerCase();
      return location.indicatorIds.includes(selectedIndicatorId()) && (!query || searchText.includes(query));
    });
  });
  const loadedFileCount = createMemo(() => selectedRegionFiles().filter((file) => regions()[file]).length);
  const loadedObservationCount = createMemo(() => selectedRegionFiles().reduce((total, file) => total + (regions()[file]?.sampleCount ?? 0), 0));
  const selectedRegionErrors = createMemo(() => selectedRegionFiles().flatMap((file) => {
    const message = regionErrors()[file];
    return message ? [message] : [];
  }));
  const tableRows = createMemo(() => filteredLocations().flatMap((location) => {
    const region = regions()[location.dataFile];
    if (!region) {
      return [];
    }
    const row = getLocationIndicatorRow(
      location,
      selectedIndicatorId(),
      region.series[location.id]?.[selectedIndicatorId()] ?? [],
    );
    return row ? [row] : [];
  }));
  const contextLabel = createMemo(() => {
    const scope = regionFilter() === 'all' ? 'across all regions' : `in ${regionFilter()}`;
    return `${tableRows().length} measuring points ${scope} · ${indicatorMeta[selectedIndicatorId()].shortName}`;
  });

  const clearRegionError = (file: string) => {
    setRegionErrors((current) => {
      const next = { ...current };
      delete next[file];
      return next;
    });
  };

  const loadRegion = (file: string, force = false) => {
    if (!file) {
      return;
    }
    if (!force && regions()[file]) {
      clearRegionError(file);
      return;
    }
    if (force) {
      regionRequests.delete(file);
    }
    clearRegionError(file);
    void fetchRegionData(file).then((data) => {
      if (!disposed) {
        setRegions((current) => ({ ...current, [file]: data }));
      }
    }).catch((error: unknown) => {
      if (!disposed) {
        setRegionErrors((current) => ({ ...current, [file]: errorMessage(error) }));
      }
    });
  };

  const retryFailedRegions = () => {
    selectedRegionFiles().forEach((file) => {
      if (regionErrors()[file]) {
        loadRegion(file, true);
      }
    });
  };

  createEffect(() => {
    const available = availableIndicators();
    if (available.length > 0 && !available.includes(selectedIndicatorId())) {
      setSelectedIndicatorId(available[0]);
    }
  });

  createEffect(() => {
    const files = selectedRegionFiles();
    untrack(() => files.forEach((file) => loadRegion(file)));
  });

  onMount(() => {
    void loadIndex();
  });

  onCleanup(() => {
    disposed = true;
  });

  return (
    <main class="app-shell">
      <header class="page-heading">
        <p class="eyebrow">LAWA river ecology · 2004–2025</p>
        <h1>Macroinvertebrate indicators across locations</h1>
        <p class="page-description">
          Compare raw time series from many measuring points across all regions, with no spatial or temporal averaging.
        </p>
      </header>
      <section class="method-note" aria-labelledby="method-title">
        <h2 id="method-title">How to read this dashboard</h2>
        <p>
          Every matching measuring point is shown in the table. Small in-cell charts render as rows approach the viewport, and every change indicator is calculated independently from that location's first and latest samples. Repeated records are preserved.
        </p>
        <a href={factsheetUrl} target="_blank" rel="noreferrer">Read LAWA's benthic macroinvertebrates factsheet</a>
      </section>
      <Show when={index()} keyed fallback={
        <section class="status-card">
          <Show when={indexError()} fallback={<p>{indexLoading() ? 'Loading the location index…' : 'Preparing the location index…'}</p>}>
            <p role="alert">{indexError()}</p>
            <button type="button" class="retry-button" onClick={() => void loadIndex()}>Retry</button>
          </Show>
        </section>
      }>
        {(data) => (
          <>
            <section class="explorer-controls" aria-label="Region and indicator controls">
              <div class="control-grid">
                <label>
                  <span>Filter region (optional)</span>
                  <select value={regionFilter()} onChange={(event) => setRegionFilter(event.currentTarget.value)}>
                    <option value="all">All regions ({data.locations.length})</option>
                    <For each={data.regions}>
                      {(region) => <option value={region.name}>{region.name} ({region.locationCount})</option>}
                    </For>
                  </select>
                </label>
                <label>
                  <span>Search all locations</span>
                  <input type="search" value={searchQuery()} onInput={(event) => setSearchQuery(event.currentTarget.value)} placeholder="Location, region, catchment, or agency" />
                </label>
              </div>
              <div class="indicator-picker" role="group" aria-label="Indicator">
                <For each={indicatorIds}>
                  {(indicatorId) => (
                    <button
                      type="button"
                      classList={{ 'is-active': selectedIndicatorId() === indicatorId }}
                      aria-pressed={selectedIndicatorId() === indicatorId}
                      disabled={!availableIndicators().includes(indicatorId)}
                      onClick={() => setSelectedIndicatorId(indicatorId)}
                    >
                      {indicatorMeta[indicatorId].shortName}
                    </button>
                  )}
                </For>
              </div>
              <p class="control-summary">
                {tableRows().length} measuring points shown · {loadedFileCount()} of {selectedRegionFiles().length} region files loaded · {loadedObservationCount().toLocaleString('en-NZ')} raw observations loaded
              </p>
            </section>
            <Show when={selectedRegionErrors().length > 0}>
              <section class="status-card">
                <p role="alert">{selectedRegionErrors()[0]}</p>
                <button type="button" class="retry-button" onClick={retryFailedRegions}>Retry failed regions</button>
              </section>
            </Show>
            <Show when={loadedFileCount() > 0} fallback={<section class="status-card"><p>Loading {selectedRegionFiles().length} region files…</p></section>}>
              <Show when={tableRows().length > 0} fallback={
                <section class="status-card">
                  <p>{loadedFileCount() < selectedRegionFiles().length ? 'Loading measuring points…' : 'No measuring points match the current filters.'}</p>
                </section>
              }>
                <StickyTable rows={tableRows()} indicatorId={selectedIndicatorId()} contextLabel={contextLabel()} />
              </Show>
            </Show>
            <footer class="source-note">
              <p>{data.source.attribution} Published {data.source.published}.</p>
              <p>Changes made: {data.source.modification}</p>
              <p>
                Sentiment describes the direction of change at each measuring point, not a formal trend or ecological-state assessment. Natural habitat, nutrient enrichment, and sampling context can affect interpretation.
              </p>
              <p>
                <a href={data.source.url} target="_blank" rel="noreferrer">LAWA river quality data</a>
                {' · '}
                <a href={data.source.licenseUrl} target="_blank" rel="noreferrer">{data.source.license}</a>
              </p>
            </footer>
          </>
        )}
      </Show>
    </main>
  );
}
