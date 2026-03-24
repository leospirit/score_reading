# Report Builder Review-Header Consolidation Design

Date: 2026-03-20

## Goal
Move the manual-review helper copy and the `全选` convenience control into the review section header row so the checkbox area reads as auxiliary review UI instead of a batch-export action area.

## Decisions
- Keep checkbox behavior unchanged.
- Keep the list visible by default.
- Move the helper text and `全选` into the header row of the manual-review section.
- Do not change export logic, selection state, or edit actions.
