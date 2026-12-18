# Sticky Table Example

A SolidJS data table built with TanStack Table. Columns can be pinned to the left or right from their header menus, and pinned header and body cells use sticky positioning with TanStack's calculated offsets to remain visible during horizontal scrolling. The header also remains visible during vertical scrolling.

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

## Implementation

- `src/components/StickyTable.tsx` contains the table, column definitions, controlled pinning state, and pin controls.
- `src/data/employees.ts` contains the demo data.
- `src/index.css` contains the scroll container, sticky-cell layering, and visual pin separators.
- `src/components/StickyTable.test.tsx` covers initial sticky offsets, pinning, unpinning, and resetting columns.
