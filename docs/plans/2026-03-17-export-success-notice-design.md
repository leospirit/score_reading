# Export Success Notice Design

**Date:** 2026-03-17

## Goal

Make report export success feedback obvious enough that users can tell the file was saved without relying on a browser download dialog.

## Problem

The new backend-managed export flow saves files into `data/out`, but the current UI only shows a short toast-like message. Users can miss it and assume nothing happened.

## Recommended Approach

Keep the existing `actionNotice` region, but upgrade success notices for export actions into a richer card:

- explicit success title
- message that says the file was saved to the backend-managed export directory
- full saved path or directory
- copy-path button

This keeps layout changes small and reuses the current notice area.

## Scope

Included:

- richer single-export success notice
- richer batch-export success notice
- copy-path affordance in the notice card

Excluded:

- native OS folder opening
- notification permissions
- changes to export persistence behavior
