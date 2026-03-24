# Report Builder Review-Header Consolidation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Move manual-review helper text and the `全选` control into the checkbox section header without changing any behavior.

**Architecture:** This is a presentational-only update in `ReportBuilder.tsx`. Add one failing source test for the new header layout, apply the minimal JSX reshuffle, and verify with targeted tests plus a frontend build.

**Tech Stack:** React, TypeScript, Node test runner, Vite

---

### Task 1: Add a failing layout test
- Modify `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
- Assert the manual-review header includes both the title and the de-emphasized select-all affordance context.

### Task 2: Apply the minimal JSX move
- Modify `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Move the helper copy and `全选` control into the review section header row.
- Keep selection behavior and list items unchanged.

### Task 3: Verify
- Run `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Run `npm --prefix D:\score_reading_fresh run build`
