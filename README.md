# LAWA River Ecology by Location

A SolidJS dashboard using TanStack Table and TanStack Charts to compare raw macroinvertebrate monitoring observations across measuring points.

## Dashboard

- 1,200 locations and 5,828 location–indicator time series covering 2004–2025.
- 91,591 raw observations preserved without spatial or temporal aggregation.
- A region selector that loads one of 16 region data files on demand.
- Four measuring-point charts shown initially, with controls to show more locations and filter by indicator or search text.
- Independent first-to-latest change sentiment for every location, using color, direction icons, and text based on LAWA guidance.
- A combined raw-observation table with sticky, pinnable location, sample-date, and value columns.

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

## Data structure

`public/data/river-ecology/index.json` contains source information and metadata for every location. Each region has a separate JSON file containing raw `[sampleDate, value]` observations grouped by location and indicator. The app fetches the index first, then loads and caches only the selected region.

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
