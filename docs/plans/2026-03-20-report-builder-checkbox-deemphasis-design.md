# Report Builder Checkbox De-emphasis Design

Date: 2026-03-20

## Goal
Reduce the false impression that checkbox selection controls batch export. Batch export should remain scope-driven (`全部 / 按年级 / 按班级`), while the checkbox list stays available as a secondary manual review aid.

## Decisions
- Keep the checkbox list in the page.
- Downgrade its visual and wording emphasis.
- Explicitly state that batch export follows the scope controls above and is unrelated to checkbox selection.
- Do not change export behavior, single export behavior, or backend APIs.

## UX changes
- Rename the checkbox area to indicate manual review use.
- Replace strong selection copy like `已选 X/Y` with a softer helper note.
- Keep `全选` only as a convenience inside the review area, not as part of the export CTA logic.
- Add or strengthen helper text near the batch export CTA clarifying that export uses the selected scope only.

## Non-goals
- No new export mode.
- No removal of the checkbox list.
- No change to batch export target computation.
