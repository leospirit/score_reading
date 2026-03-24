# History Grade/Class Grouping Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Group the History page into collapsible `年级 > 班级 > 报告列表` sections without changing backend APIs.

**Architecture:** Keep all fetch/filter behavior intact, derive year/class metadata from existing report display fields, and render grouped sections from the already filtered list. Maintain current row actions and selection mode inside each class section.

**Tech Stack:** React, TypeScript, Vite, node:test

---

### Task 1: Add failing tests for parsing and grouped rendering

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
- Create: `D:/score_reading_fresh/src/pages/historyGrouping.test.ts`

**Step 1: Write the failing tests**
- Add a test file that expects helper logic in `History.tsx` for:
  - parsing `六年级8班` into `六年级` + `六年级8班`
  - grouping rows into nested grade/class buckets
- Add a layout test that expects grouped section labels/collapse affordances in `History.tsx`

**Step 2: Run tests to verify they fail**

Run: `node --test D:/score_reading_fresh/src/pages/historyGrouping.test.ts D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
Expected: FAIL because grouping helpers/UI do not exist yet.

**Step 3: Commit**

```bash
git add D:/score_reading_fresh/src/pages/historyGrouping.test.ts D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "test: add failing history grouping tests"
```

### Task 2: Implement minimal parsing and grouping helpers

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/History.tsx`
- Test: `D:/score_reading_fresh/src/pages/historyGrouping.test.ts`

**Step 1: Write minimal implementation**
- Add helpers to derive:
  - `gradeName`
  - `className`
- Add helper to group filtered rows into nested grade/class arrays/maps
- Add fallback bucket `未分类`

**Step 2: Run tests to verify helper tests pass**

Run: `node --test D:/score_reading_fresh/src/pages/historyGrouping.test.ts`
Expected: PASS

**Step 3: Commit**

```bash
git add D:/score_reading_fresh/src/pages/History.tsx D:/score_reading_fresh/src/pages/historyGrouping.test.ts
git commit -m "feat: add history grouping helpers"
```

### Task 3: Render grouped collapsible sections in History page

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/History.tsx`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Implement grouped section UI**
- Add year-level section headers with counts and collapse state
- Add class-level section headers with counts and collapse state
- Render existing row cards inside class groups
- Preserve selection mode and row actions

**Step 2: Run tests to verify grouped UI passes**

Run: `node --test D:/score_reading_fresh/src/pages/historyGrouping.test.ts D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
Expected: PASS

**Step 3: Commit**

```bash
git add D:/score_reading_fresh/src/pages/History.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "feat: group history page by grade and class"
```

### Task 4: Final verification

**Files:**
- Verify only

**Step 1: Run targeted tests**

Run: `node --test D:/score_reading_fresh/src/pages/historyGrouping.test.ts D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
Expected: PASS

**Step 2: Run build**

Run: `npm --prefix D:/score_reading_fresh run build`
Expected: PASS

**Step 3: Commit**

```bash
git add D:/score_reading_fresh/src/pages/History.tsx D:/score_reading_fresh/src/pages/historyGrouping.test.ts D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "chore: verify history grouping implementation"
```
