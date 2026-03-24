# Report Density Height-Aware Threshold Design

**Date:** 2026-03-21

## Goal

Keep the report on a fixed A4 canvas while making sparse reports reliably enter the enhanced layout mode based on how empty the rendered page actually looks, not only on proxy content counts.

## Problem

The current sparse-mode logic only uses content proxies such as reading line count, focus item count, feedback length, and visible module count. That misses reports like Í∞≥ø”Ó's: the page still looks visually empty, but the content counters are just high enough that the report stays in `normal` mode.

This makes the density adaptation feel ineffective even though the code is present.

## Recommended Approach

Switch sparse-mode selection to a mixed strategy:

1. Keep the existing content heuristics as a fallback signal.
2. Add a render-height signal based on the actual report content height relative to the fixed A4 printable height.
3. Let measured render height dominate when available.

## Behavior

- Before the report has been measured, use the existing heuristic-based density mode.
- After render, measure the report content block height.
- If the measured content height is below a fixed fill ratio threshold of the printable A4 area, force `sparse` mode.
- If the content occupies enough of the A4 area, keep `normal` unless the heuristic fallback still marks it sparse.

## Constraints

- A4 width and print/export ratio stay unchanged.
- No second template.
- No bottom filler blocks.
- No global scaling.
- Dense reports must not be accidentally enlarged.

## Success Criteria

- Reports that visually look under-filled now enter sparse mode.
- Reports that already fill the page remain normal.
- Existing sparse-mode module enhancements are reused, not replaced.
- Export and print remain stable.
