# Report Builder Export Scope Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add export scope controls to Report Builder batch export so users can export all reports, a grade, or a class without manual checkbox selection.

**Architecture:** Keep the existing batch export pipeline intact and change only the front-end selection source. Add lightweight parsing/helpers in `ReportBuilder.tsx` to derive grade/class options from `reports`, compute the active export set, and route batch export through that derived set instead of relying on manual selection.

**Tech Stack:** React, TypeScript, existing Report Builder batch export flow, node:test-based source assertions.

---

### Task 1: Add failing tests for export scope helpers and UI strings

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`

**Step 1: Write the failing tests**

Add assertions for:
- export scope state names or labels (`全部`, `按年级`, `按班级`)
- a helper or derived variable for filtered batch export ids
- button label variants containing `批量导出（全部）`

**Step 2: Run tests to verify they fail**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: FAIL because the new scope strings/helpers do not exist yet.

**Step 3: Commit**

```bash
git add D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
git commit -m "test: cover report builder export scope"
```

### Task 2: Add minimal scope parsing and filtered export set

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Implement minimal helpers**

Add:
- `batchExportScope` state
- `selectedGrade` state
- `selectedClass` state
- helper to parse grade from `class_name`
- derived `availableGrades`
- derived `availableClasses`
- derived `batchExportTargetIds`

**Step 2: Run targeted tests**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: PASS for new source assertions.

**Step 3: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
git commit -m "feat: add report builder export scope state"
```

### Task 3: Wire batch export UI to scope controls

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`

**Step 1: Add scope selector UI**

In the batch export action bar:
- add `导出范围` control
- show grade/class dropdown conditionally
- show current target count
- update button label to reflect scope

**Step 2: Make batch export use `batchExportTargetIds`**

Replace the current batch export dependence on `selectedReportIds` for execution and button disable logic with `batchExportTargetIds`.

**Step 3: Run layout tests**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: PASS.

**Step 4: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
git commit -m "feat: add report builder grade and class export scope"
```

### Task 4: Verify end-to-end build safety

**Files:**
- Verify only

**Step 1: Run source tests**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: PASS.

**Step 2: Run front-end build**

Run: `npm --prefix D:\score_reading_fresh run build`
Expected: build succeeds.

**Step 3: Optional runtime smoke check**

Run: `docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web`
Expected: web container rebuilds successfully.

**Step 4: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
git commit -m "chore: verify report builder export scope"
```
