# History Grade/Class Grouping Design

## Goal

Make `http://localhost/history` easier to scan by grouping records as `年级 > 班级 > 报告列表`, with collapsible sections that match the existing export/archive mental model.

## Scope

- Frontend-only change in `src/pages/History.tsx`
- No API contract changes
- Search, status filter, and date filter continue to apply before grouping
- Grouping applies to the already filtered list

## Recommended Approach

Use derived frontend grouping with two collapse levels:
- year groups expanded by default
- class groups collapsed by default

This keeps the page readable without changing backend pagination or report fetch behavior.

## Data Model

Each visible row needs derived metadata:
- `gradeName`
- `className`

Derive these from the best available display fields in this order:
1. `display_name`
2. `original_filename`
3. `student_name`
4. fallback to `未分类`

Expected patterns:
- `李宛迅_六年级8班_一单元`
- `李宛迅+六年级8班+一单元`
- similar filename/display-name variants

Grouping shape:
- `grade -> class -> Report[]`

## UI Structure

Within the existing list container:
- top-level year section header
- nested class section header
- original report cards rendered inside class section

Headers show counts:
- year: total records in year
- class: total records in class

Collapse behavior:
- year headers toggle full year group
- class headers toggle class group inside year
- if only one year exists, keeping it expanded is still fine

## Interaction Rules

- Existing row actions remain unchanged
- Existing selection mode remains unchanged inside class sections
- Empty states stay unchanged
- Filters/search affect which records appear before grouping

## Error Handling

- If a row cannot be parsed into year/class, place it under:
  - `未分类 > 未分类`
- Do not block rendering because of bad metadata

## Testing

Add focused tests for:
- parsing `年级/班级` from report naming variants
- grouping filtered report rows into `年级 > 班级`
- default expansion model
- presence of grouped section UI in `History.tsx`

## Notes

This should not change report ordering inside a class group. Keep current timestamp ordering unless a test proves otherwise.
