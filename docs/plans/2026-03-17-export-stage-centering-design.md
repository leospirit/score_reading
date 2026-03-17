# Export Stage Centering Design

**Date:** 2026-03-17

## Goal

Make exported report PNGs visually centered and balanced by using the detached export stage as the real canvas instead of exporting the cloned report node directly.

## Problem

Current export rendering builds a detached `stage` with centering styles, but the final PNG is rendered from `clonedReport` rather than `stage`. That makes the stage-level centering ineffective and the export-specific style override removes the template padding, so the white report card appears anchored toward the top-left of the image.

## Recommended Approach

Render the outer detached `stage` to PNG and keep `clonedReport` as the inner report content node.

- `stage` becomes the export canvas and owns the background color, width, and centering behavior
- `clonedReport` keeps the template visual styling and content height
- export height should match the actual stage content height so cropped exports still work

This preserves the existing preview UI and only changes the hidden export pipeline.

## Data Flow

1. Clone the live report into `clonedReport`
2. Mount `clonedReport` inside the detached `stage`
3. Measure the rendered stage height after layout settles
4. Render `stage` with `html-to-image`
5. Save the resulting PNG through the existing single and batch export flows

## Scope

Included:

- export-stage centering fix
- export regression test updates
- output verification with a fresh exported sample

Excluded:

- report content layout changes
- score logic changes
- export button feedback changes
