# LAWA River Ecology by Location

A SolidJS dashboard using TanStack Table and TanStack Charts to compare raw macroinvertebrate monitoring observations across measuring points.

## Dashboard

- 1,200 locations and 5,828 location–indicator time series covering 2004–2025.
- 91,591 raw observations preserved without spatial or temporal aggregation.
- All regions and all matching measuring points shown by default, with optional region and search filters.
- Sixteen region data files loaded concurrently and cached; there is no four-row cap or show-more action.
- One table row per measuring point and selected indicator.
- Minimal 160 × 48 TanStack sparklines rendered only inside each row's **Trend** cell as rows approach the viewport; there are no standalone charts.
- First and latest samples, observed range, sample count, and independent change sentiment with color, direction icons, and text.
- Horizontal-only table scrolling with predefined, non-modifiable pinning: Location is pinned left and Trend is pinned right. There are no pinning dropdowns, buttons, or reset controls. Vertical scrolling stays with the page.
- Rows are virtualised with TanStack Virtual's window virtualizer: only the rows near the viewport are rendered, with spacer rows preserving the full table height, so thousands of rows stay smooth. The header sticks to the top of the page via a CSS scroll-driven animation (`animation-timeline: scroll(root)`) that translates the header cells.

Repeated location/indicator/date records are preserved. All numeric records are included without quality-code filtering. Sentiment is descriptive and is not a formal trend or ecological-state assessment.

## Run locally

```sh
npm install
npm run dev
```

## Verify

```sh
npm test
npm run build
```

## Deploy to GitHub Pages

The workflow in `.github/workflows/pages.yml` installs dependencies, runs the tests, builds the site, and deploys `dist` through GitHub Actions on pushes to `main` and manual workflow dispatches.

Before the first deployment, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. After a successful deployment, the site will be available at [https://kirkobyte.github.io/sticky-table-example/](https://kirkobyte.github.io/sticky-table-example/).

Vite uses `/sticky-table-example/` as its base path. Application assets and region data both use Vite's `BASE_URL`, so they resolve correctly under the project Pages path.

## Data structure

`public/data/river-ecology/index.json` contains source information and metadata for every location. Each region has a separate JSON file containing raw `[sampleDate, value]` observations grouped by location and indicator. The app fetches the index first, then loads and caches the selected region files (all regions by default).

The source workbook is not committed. To regenerate the index and region files from a local LAWA workbook, run:

```sh
python3 scripts/process_lawa_spreadsheet.py /path/to/lawa-river-ecology-monitoring-data_27oct2026.xlsx
```

The script uses only the Python standard library and processes the worksheet incrementally.

## Data and guidance

- [LAWA river quality data](https://www.lawa.org.nz/explore-data/river-quality)
- [LAWA benthic macroinvertebrates factsheet](https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates)
- [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)

Data sourced from LAWA (Land, Air, Water Aotearoa) and LAWA partner agencies. The data have been grouped and adapted as described above.
