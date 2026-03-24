# Report Builder Export Archive Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make single and batch exports save into `data/out/<grade>/<class>/<file>.png` instead of flattening everything directly under `data/out`.

**Architecture:** Keep the existing frontend export flow and backend save endpoints. Add one shared backend path-normalization helper that derives `grade/class` from report metadata, then route both single-export and batch-export saves through that helper. Verify with focused export tests before touching UI behavior.

**Tech Stack:** React, TypeScript, Node test runner, Python backend, Vite build

---

### Task 1: Add failing export path tests

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add tests that assert:
- single export backend save path includes `六年级/六年级8班`
- batch export backend save payload keeps per-report path information suitable for grade/class archive

**Step 2: Run test to verify it fails**

Run:

```powershell
node --test "D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts"
```

Expected:
- one or more FAIL results referencing old flat-path assumptions

**Step 3: Commit**

Do not commit yet. Continue after red is confirmed.

### Task 2: Implement backend archive path helper

**Files:**
- Modify: `D:\score_reading_fresh\server.py`

**Step 1: Write the failing backend-target expectation mentally from tests**

No extra test file yet. Use the export tests as the red guard.

**Step 2: Write minimal implementation**

Add a shared helper that:
- extracts grade from `class_name`
- builds save path as `data/out/<grade>/<class>/<filename>`
- falls back to `data/out/未分类/<class-or-unknown>/<filename>`

Use this helper in:
- single export save endpoint
- batch export save endpoint

**Step 3: Run export test to verify progress**

Run:

```powershell
node --test "D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts"
```

Expected:
- tests now pass or fail only on remaining frontend assumptions

### Task 3: Update frontend expectations only if needed

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Adjust minimal frontend code**

Only if required by tests:
- ensure success notices still surface backend-returned save paths cleanly
- do not add new UI settings

**Step 2: Run targeted tests**

Run:

```powershell
node --test "D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts" "D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts"
```

Expected:
- all tests PASS

### Task 4: Verify full build

**Files:**
- No new files

**Step 1: Run build**

Run:

```powershell
npm --prefix "D:\score_reading_fresh" run build
```

Expected:
- build exits 0

**Step 2: Run Python syntax verification if backend changed**

Run:

```powershell
python -m py_compile "D:\score_reading_fresh\server.py"
```

Expected:
- no output, exit 0

### Task 5: Manual sanity summary

**Files:**
- No new files

**Step 1: Re-check behavior against design**

Confirm:
- single export path archived by grade/class
- batch export path archived by grade/class
- no UI regression in export scope controls

**Step 2: Commit**

```powershell
git -C "D:\score_reading_fresh" add "docs/plans/2026-03-20-report-builder-export-archive-design.md" "docs/plans/2026-03-20-report-builder-export-archive.md" "src/pages/reportBuilderExport.test.ts" "src/pages/ReportBuilder.tsx" "server.py"
git -C "D:\score_reading_fresh" commit -m "feat: archive exported reports by grade and class"
```
