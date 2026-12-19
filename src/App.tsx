import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount, untrack } from 'solid-js';
import IndicatorCard from './components/IndicatorCard';
import StickyTable from './components/StickyTable';
import { indicatorIds, indicatorMeta, type IndicatorId } from './data/indicatorMeta';
import {
  getLocationChangeSummary,
  getObservationRows,
  type IndicatorObservation,
  type LocationIndex,
  type RegionSeriesData,
} from './data/riverEcology';

const dataBase = `${import.meta.env.BASE_URL}data/river-ecology/`;
const factsheetUrl = 'https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates';
const regionRequests = new Map<string, Promise<RegionSeriesData>>();
const pageSize = 4;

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
  const [regionFilter, setRegionFilter] = createSignal('Auckland');
  const [searchQuery, setSearchQuery] = createSignal('');
  const [selectedIndicatorId, setSelectedIndicatorId] = createSignal<IndicatorId>('mci');
  const [visibleCount, setVisibleCount] = createSignal(pageSize);
  const [regions, setRegions] = createSignal<Record<string, RegionSeriesData>>({});
  const [regionLoadingFile, setRegionLoadingFile] = createSignal<string | null>(null);
  const [regionError, setRegionError] = createSignal('');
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

  const selectedRegionFile = createMemo(() => index()?.regions.find((region) => region.name === regionFilter())?.file ?? '');
  const selectedRegion = createMemo(() => regions()[selectedRegionFile()]);
  const regionLocations = createMemo(() => index()?.locations.filter((location) => location.region === regionFilter()) ?? []);
  const availableIndicators = createMemo(() => indicatorIds.filter((indicatorId) => regionLocations().some((location) => location.indicatorIds.includes(indicatorId))));
  const filteredLocations = createMemo(() => {
    const query = searchQuery().trim().toLowerCase();
    return regionLocations().filter((location) => {
      const searchText = `${location.name} ${location.catchment} ${location.agency}`.toLowerCase();
      return location.indicatorIds.includes(selectedIndicatorId()) && (!query || searchText.includes(query));
    });
  });
  const visibleLocations = createMemo(() => filteredLocations().slice(0, visibleCount()));
  const tableRows = createMemo(() => {
    const region = selectedRegion();
    const indicatorId = selectedIndicatorId();
    if (!region) {
      return [];
    }
    return visibleLocations().flatMap((location) => getObservationRows(
      location,
      indicatorId,
      region.series[location.id]?.[indicatorId] ?? [],
    ));
  });
  const contextLabel = createMemo(() => `${visibleLocations().length} locations in ${regionFilter()} · ${indicatorMeta[selectedIndicatorId()].shortName}`);

  const loadRegion = (file: string, force = false) => {
    if (!file) {
      return;
    }
    if (!force && regions()[file]) {
      setRegionError('');
      return;
    }
    if (!force && regionLoadingFile() === file) {
      return;
    }
    if (force) {
      regionRequests.delete(file);
    }
    setRegionLoadingFile(file);
    setRegionError('');
    void fetchRegionData(file).then((data) => {
      if (!disposed) {
        setRegions((current) => ({ ...current, [file]: data }));
      }
    }).catch((error: unknown) => {
      if (!disposed && selectedRegionFile() === file) {
        setRegionError(errorMessage(error));
      }
    }).finally(() => {
      if (!disposed && regionLoadingFile() === file) {
        setRegionLoadingFile(null);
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
    regionFilter();
    searchQuery();
    selectedIndicatorId();
    setVisibleCount(pageSize);
  });

  createEffect(() => {
    const file = selectedRegionFile();
    if (file) {
      untrack(() => loadRegion(file));
    }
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
          Compare raw time series from multiple measuring points in one region, with no spatial or temporal averaging.
        </p>
      </header>
      <section class="method-note" aria-labelledby="method-title">
        <h2 id="method-title">How to read this dashboard</h2>
        <p>
          Each card is a separate measuring point. Cards show the same indicator at different locations, and every change badge is calculated independently from that location's first and latest samples. Repeated records are preserved.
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
                  <span>Region</span>
                  <select value={regionFilter()} onChange={(event) => setRegionFilter(event.currentTarget.value)}>
                    <For each={data.regions}>
                      {(region) => <option value={region.name}>{region.name} ({region.locationCount})</option>}
                    </For>
                  </select>
                </label>
                <label>
                  <span>Search within region</span>
                  <input type="search" value={searchQuery()} onInput={(event) => setSearchQuery(event.currentTarget.value)} placeholder="Location, catchment, or agency" />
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
                Showing {visibleLocations().length} of {filteredLocations().length} matching measuring points · {selectedRegion()?.sampleCount.toLocaleString('en-NZ') ?? '…'} raw observations loaded for {regionFilter()}
              </p>
            </section>
            <Show when={!regionError()} fallback={
              <section class="status-card">
                <p role="alert">{regionError()}</p>
                <button type="button" class="retry-button" onClick={() => loadRegion(selectedRegionFile(), true)}>Retry region</button>
              </section>
            }>
              <Show when={selectedRegion()} keyed fallback={<section class="status-card"><p>Loading {regionFilter()} observations…</p></section>}>
                {(region) => (
                  <>
                    <Show when={visibleLocations().length > 0} fallback={<section class="status-card"><p>No measuring points match the current filters.</p></section>}>
                      <section class="indicator-grid" aria-label={`Location charts for ${indicatorMeta[selectedIndicatorId()].fullName}`}>
                        <For each={visibleLocations()}>
                          {(location) => {
                            const observations = (): IndicatorObservation[] => region.series[location.id]?.[selectedIndicatorId()] ?? [];
                            const locationChange = () => getLocationChangeSummary(selectedIndicatorId(), observations());
                            return (
                              <Show when={locationChange()} keyed>
                                {(summary) => <IndicatorCard location={location} indicatorId={selectedIndicatorId()} observations={observations()} change={summary} />}
                              </Show>
                            );
                          }}
                        </For>
                      </section>
                    </Show>
                    <Show when={visibleCount() < filteredLocations().length}>
                      <button type="button" class="show-more-button" onClick={() => setVisibleCount((count) => count + pageSize)}>
                        Show more measuring points
                      </button>
                    </Show>
                    <Show when={tableRows().length > 0}>
                      <StickyTable rows={tableRows()} indicatorId={selectedIndicatorId()} contextLabel={contextLabel()} />
                    </Show>
                  </>
                )}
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
