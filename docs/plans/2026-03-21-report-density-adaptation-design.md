# Report Density Adaptation Design

**Date:** 2026-03-21

## Goal

Keep the report on a fixed A4 canvas while making low-content reports feel fuller and more balanced. The page size, print safety, and export ratio must stay stable. The adaptation should only enlarge and rebalance internal content when the report is sparse.

## Problem

The recent export fix restored a stable A4 portrait canvas. That solved the stretched-wide symptom, but it exposed a second issue: when a report has relatively little content, the upper half contains small, dense modules while the lower half is mostly empty space. The page is technically correct, but visually under-filled.

The fix must not reintroduce width drift, unstable print behavior, or uncontrolled scaling. This is a layout-density problem, not a page-size problem.

## Constraints

- A4 page geometry stays fixed.
- Existing print/export width and height safeguards must remain intact.
- No global page zoom.
- No second report template.
- Changes must be limited to internal module sizing, spacing, and hierarchy.
- Dense reports must remain visually stable; only sparse reports should expand.

## Recommended Approach

Use a lightweight `content density` mode with two states:

- `normal`
- `sparse`

The mode is derived from the currently rendered report content. In `sparse` mode, selected modules become larger and more vertically balanced inside the same A4 canvas.

This keeps the page architecture stable while making low-content reports more visually complete.

## Density Heuristics

The first implementation should stay simple and deterministic. Derive a sparse-mode boolean from signals already available in the report view:

1. `enabled module count`
2. `reading comparison line count`
3. `pronunciation focus item count`
4. `teacher feedback length`

A report should enter `sparse` mode when it has a short reading body and a low number of visible content blocks. Exact thresholds can be tuned in code after the first pass, but the behavior must remain explicit and testable.

## Sparse Mode Effects

### 1. Header

- Slightly enlarge the report title.
- Slightly enlarge the student/date line.
- Add a small amount of vertical breathing room below the header.

### 2. Score Overview

- Increase the central overall-score ring size.
- Increase sub-score card size and spacing slightly.
- Keep the radial structure intact.

### 3. Pronunciation Diagnosis

- Increase chip size by a small fixed amount.
- Increase vertical padding around the chip group.
- Keep the flow layout and severity color system unchanged.

### 4. Feedback Block

- Increase text size and line height slightly.
- Increase padding so the feedback block reads as a stronger anchor on the page.

### 5. Module Rhythm

- Increase spacing between major blocks in sparse mode only.
- Do not simply add bottom padding; rebalance internal vertical rhythm so the page feels intentionally filled.

## Non-Goals

- No dynamic free-form scaling of the entire report.
- No separate low-content report template.
- No changes to scores, feedback logic, or export file naming.
- No changes to History, export archive paths, or printing controls.

## Success Criteria

- A sparse report still exports as a stable A4 portrait image.
- Content looks larger and more deliberate, without appearing stretched.
- The lower half of the page no longer feels empty relative to the upper half.
- Dense reports do not become oversized or crowded.
- Existing report-builder tests and export tests still pass.
