# History Full Grouped View Design

## Goal

Change the `History` report grouping view so `年级 > 班级 > 报告列表` always renders the full set of records that match the current filters. The grouped view should no longer be cut by pagination.

## Current Problem

- `History` fetches one report page for display.
- It also fetches all filtered rows for count summaries.
- Group headers therefore show total counts, but the rendered list still uses the current page subset.
- This makes grouped results misleading: a class can disappear from the page even though its records are still part of the filtered result set.

## Design

### Data source

- Keep the existing filtered full-report source:
  - `allGroupingSource`
- Use `allGroupingSource` as the grouped rendering source.
- Keep `reports`/`paginatedReports` only for non-grouped job-specific behavior that still needs current-page state.

### Group header counts

- Grade and class headers should show only total counts for the current filter result:
  - `共 N 份`
- Remove `当前页 X / 共 Y` wording because grouped view is no longer page-scoped.

### Pagination behavior

- In report grouped view, hide report pagination controls and range copy like:
  - `Showing 1 to 8 of ...`
  - `Page X / Y`
- Keep job-only footer behavior unchanged.

### Empty state

- Empty state should be based on the grouped report source, not the current page subset.

## Impact

- `History` becomes directory-like and matches user expectations.
- No backend API contract changes are required.
- Filtering still works the same; only grouped rendering behavior changes.
