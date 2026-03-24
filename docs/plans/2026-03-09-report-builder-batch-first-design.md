# 2026-03-09 Report Builder Batch-First Design

## Goal
Rework `Report Builder` into a batch-first workflow with a lightweight single-student editing drawer, while preserving the current per-report module composition logic.

## Primary Use Case
- Main flow: batch export many students with minimal clicks.
- Secondary flow: occasionally open one student, adjust module composition and teacher feedback, then export a single report.

## Key Decisions
- Keep current module logic:
  - four default modules enabled
  - modules can be added from the pool
  - modules can be removed from preview/export
  - print content still changes based on selected modules
- Move single-student editing into a right-side drawer instead of keeping a full-page editing surface always open.
- Keep batch actions in the main view and avoid opening the drawer for routine bulk export.
- Add stronger list identifiers for same-student multiple submissions:
  - generation time
  - short submission id
  - original filename/task name when available

## Layout
### Main page
- top toolbar: search, time filter, template selector, select all/clear, batch export
- report list: student name, generated time, score, short submission id, state tags
- bottom bulk action bar: appears only when selections exist
- no large always-visible full preview

### Single-student drawer
- report summary
- module pool + selected modules + ordering/removal
- teacher feedback editing area
- compact preview
- single export button

## Interaction Rules
- Batch export should require only select -> export.
- Single-student editing should require edit -> adjust -> export.
- The drawer should not disrupt the batch list context.

## Success Criteria
- Same-student repeated submissions are clearly distinguishable in the list.
- Batch export needs fewer steps than current flow.
- Single-student customization stays possible without making the main page visually heavy.
- Current module-driven export behavior is preserved.
