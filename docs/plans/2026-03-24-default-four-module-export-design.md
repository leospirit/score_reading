# Default Four-Module Export Layout Design

**Date:** 2026-03-24

## Goal

When the exported report contains exactly the four default modules (`score_overview`, `text_highlight`, `pronunciation_diagnosis`, `ai_feedback`), switch the export to a dedicated A4 layout that matches the size balance of the reference in `C:\Users\Lenovo\Downloads\stitch.zip`.

Manual add-on modules (`fluency_analysis`, `intonation_analysis`, `completeness`, `hesitation`) must keep their current export sizing and spacing.

## Reference Interpretation

`stitch.zip` provides a reference page where:
- the white report card fills most of the A4 printable area
- the top overview block is visually larger and more central
- the reading comparison block is significantly taller than the current default export
- the pronunciation diagnosis block is compact but visually dense
- the integrated feedback block acts as the bottom anchor without leaving a large empty lower area

## Scope

### In scope
- Export-only layout sizing for the default four-module composition
- Module-specific size and typography adjustments for:
  - 总分概览
  - 朗读对照
  - 核心发音诊断
  - 综合反馈
- A4 vertical fill tuning so the default export feels intentionally composed rather than top-heavy

### Out of scope
- Changes to scoring logic
- Changes to manually added module sizing
- Changes to backend export endpoints
- Global redesign of the full report builder page

## Strategy

Introduce a dedicated `default export layout` mode in `ReportBuilder.tsx`.

This mode should activate only when:
1. the selected module list exactly equals the four default modules
2. export rendering is happening (preview/export-safe layout path)

When active:
- the report surface and internal module stack use dedicated spacing tuned to the reference
- the four default modules receive export-only size classes
- type scale is increased where needed so the page feels fuller
- a small bottom breathing margin remains; the goal is not edge-to-edge filling

When inactive:
- keep the current layout unchanged

## Size / Typography Direction

### 总分概览
- increase shell height and overall visual weight
- keep the central ring prominent
- increase subscore card height slightly
- adjust module spacing to resemble the reference proportion

### 朗读对照
- increase minimum height and text block prominence
- slightly increase reading text size and line-height in default-export mode
- preserve readability and print-friendliness

### 核心发音诊断
- keep chip layout, but allow slightly larger chips / labels in default-export mode
- keep compact density; do not turn this into a tall list

### 综合反馈
- increase minimum height and body type size in default-export mode
- keep it as the bottom visual anchor
- reserve modest bottom whitespace under the white card, not inside the card

## Technical Notes

Likely implementation points in `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`:
- derive `isDefaultExportLayout`
- add default-export-specific class bundles
- apply them only to the four default modules
- keep current `sparse/normal` logic intact unless a conflict appears

## Testing Focus

- default four-module export uses new class hooks
- manually added modules do not inherit default-export sizing
- export snapshot/DOM assertions cover the new size classes
- build remains clean
