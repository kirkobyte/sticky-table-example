# LAWA River Ecology Indicators

A SolidJS dashboard using TanStack Table and TanStack Charts. It replaces the original employee demo with annual summaries processed from the LAWA river ecology monitoring workbook.

## Dashboard

- Five macroinvertebrate indicators covering 2004–2025.
- Annual unweighted average, observed minimum, observed maximum, spread, and sample count for each indicator.
- TanStack Solid line charts with observed min–max area bands and keyboard-accessible tooltips.
- First-to-latest change badges with sentiment color, direction icons, and text based on LAWA's benthic macroinvertebrate guidance.
- A sticky, pinnable TanStack Table containing all 110 annual summary rows.

Annual aggregates include all numeric records without quality-code filtering. Min–max bands are observed ranges, not confidence intervals. Sentiment compares the first and latest annual averages; it is not a formal trend or ecological-state assessment. Monitoring coverage, natural habitat, and nutrient enrichment can affect interpretation.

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

## Regenerate the compact data

The source workbook is not committed. With the LAWA workbook available locally, run:

```sh
python3 scripts/process_lawa_spreadsheet.py /path/to/lawa-river-ecology-monitoring-data_27oct2026.xlsx
```

The script uses only the Python standard library and writes `src/data/river-ecology.json`. It reads the workbook incrementally and emits annual aggregates rather than loading the raw records into the app.

## Data and guidance

- [LAWA river quality data](https://www.lawa.org.nz/explore-data/river-quality)
- [LAWA benthic macroinvertebrates factsheet](https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates)
- [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)

Data sourced from LAWA (Land, Air, Water Aotearoa) and LAWA partner agencies. The data have been aggregated and adapted as described above.
