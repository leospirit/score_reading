# Report Builder Batch-First Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refactor `Report Builder` into a batch-first page with a single-student editing drawer, while preserving per-report module selection and variable export content.

**Architecture:** Keep the existing report/export data model and module composition behavior. Reorganize the React page into a list-driven main layout for bulk work and a right-side drawer for single-report editing, with stronger list metadata for repeated submissions.

**Tech Stack:** React, TypeScript, existing `ReportBuilder.tsx`, local component helpers, existing backend `/api/reports` and `/api/reports/{id}/data` endpoints.

---

### Task 1: Lock the target UX with focused UI assertions

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`
- Create: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Write the failing test**
Add a test module that asserts the presence of:
- batch-first top toolbar labels
- report list metadata fields (time + short id)
- single-student drawer labels
- module pool and selected module area labels

**Step 2: Run test to verify it fails**
Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: FAIL because the current page still uses the old always-open preview layout.

**Step 3: Write minimal implementation**
Refactor layout labels/structure in `ReportBuilder.tsx` until the assertions become true.

**Step 4: Run test to verify it passes**
Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: PASS.

### Task 2: Improve list identity for repeated submissions

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`

**Step 1: Write the failing test**
Add an assertion that the list row rendering includes:
- generated time
- shortened submission id
- score

**Step 2: Run test to verify it fails**
Run the same `node --test ...reportBuilderLayout.test.ts` command.
Expected: FAIL because the current selector only shows `student_name (score)`.

**Step 3: Write minimal implementation**
Render compact metadata inside the report list and dropdown/list rows.

**Step 4: Run test to verify it passes**
Run the same test command.
Expected: PASS.

### Task 3: Move single-report editing into a drawer

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`

**Step 1: Write the failing test**
Assert that single-report editing controls appear in a dedicated drawer panel and not in the primary batch list header flow.

**Step 2: Run test to verify it fails**
Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: FAIL.

**Step 3: Write minimal implementation**
Create a right-side drawer/panel for:
- selected report summary
- module composition controls
- teacher feedback editing
- compact preview
- single export action

**Step 4: Run test to verify it passes**
Run the same test command.
Expected: PASS.

### Task 4: Keep batch export path short and explicit

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`

**Step 1: Write the failing test**
Assert that:
- bulk action bar appears only when there are selected reports
- `batch export` remains available without opening the drawer
- single export remains inside the drawer

**Step 2: Run test to verify it fails**
Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: FAIL.

**Step 3: Write minimal implementation**
Add a bottom/floating batch action bar and keep single export scoped to the drawer.

**Step 4: Run test to verify it passes**
Run the same test command.
Expected: PASS.

### Task 5: Verify build and regression surface

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Run UI layout test suite**
Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: PASS.

**Step 2: Run existing feedback hint test**
Run: `node --test D:\score_reading_fresh\src\pages\reportFeedbackStatus.test.ts`
Expected: PASS.

**Step 3: Run production build**
Run: `npm --prefix D:\score_reading_fresh run build`
Expected: build succeeds.

**Step 4: Commit**
```bash
git add D:/score_reading_fresh/src/pages/ReportBuilder.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "feat: redesign report builder for batch-first workflow"
```
