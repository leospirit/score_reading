# Export Directory Default Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make report export save to a configurable backend-managed directory by default, falling back to the project-local `data/out` folder instead of browser save dialogs.

**Architecture:** Keep the current front-end PNG rendering pipeline and replace the final save step with backend persistence. Resolve the export directory on the backend so deployment stays portable and the WeCom sender reads the same directory.

**Tech Stack:** React, TypeScript, FastAPI-style Python server, pytest/node test

---

### Task 1: Add backend export directory resolution

**Files:**
- Modify: `D:\score_reading_fresh\server.py`
- Modify: `D:\score_reading_fresh\config\default.yaml` or current config source if appropriate
- Test: `D:\score_reading_fresh\score_reading\tests\test_export_directory.py`

**Step 1: Write the failing test**

Add tests for:
- default export directory resolves to project-relative `data/out`
- configured value overrides the default
- resolved path is absolute

**Step 2: Run test to verify it fails**

Run:
```bash
python -m pytest D:\score_reading_fresh\score_reading\tests\test_export_directory.py -q
```

Expected:
- FAIL because helper does not exist

**Step 3: Write minimal implementation**

Add a backend helper in `server.py` to resolve the export directory.

**Step 4: Run test to verify it passes**

Run:
```bash
python -m pytest D:\score_reading_fresh\score_reading\tests\test_export_directory.py -q
```

Expected:
- PASS

**Step 5: Commit**

```bash
git add server.py config/default.yaml score_reading/tests/test_export_directory.py
git commit -m "feat: add backend export directory resolution"
```

### Task 2: Add backend single and batch save endpoints

**Files:**
- Modify: `D:\score_reading_fresh\server.py`
- Test: `D:\score_reading_fresh\score_reading\tests\test_report_export_save_api.py`

**Step 1: Write the failing test**

Add tests for:
- single export image save writes PNG into resolved export directory
- batch export image save writes multiple files
- filenames are sanitized

**Step 2: Run test to verify it fails**

Run:
```bash
python -m pytest D:\score_reading_fresh\score_reading\tests\test_report_export_save_api.py -q
```

Expected:
- FAIL because endpoints do not exist

**Step 3: Write minimal implementation**

Add backend endpoints that:
- accept uploaded PNG content
- save to resolved export directory
- return saved file paths and counts

**Step 4: Run test to verify it passes**

Run:
```bash
python -m pytest D:\score_reading_fresh\score_reading\tests\test_report_export_save_api.py -q
```

Expected:
- PASS

**Step 5: Commit**

```bash
git add server.py score_reading/tests/test_report_export_save_api.py
git commit -m "feat: add backend report export save endpoints"
```

### Task 3: Switch single export to backend save by default

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add tests that verify:
- single export no longer depends on `showSaveFilePicker` as the default path
- code calls backend save flow

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because source still uses browser-first save behavior

**Step 3: Write minimal implementation**

Update `handleCapture()`:
- keep feedback freeze
- keep `renderReportImageBlob()`
- upload blob to backend save endpoint
- show success message using returned path/name

**Step 4: Run test to verify it passes**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

**Step 5: Commit**

```bash
git add src/pages/ReportBuilder.tsx src/pages/reportBuilderExport.test.ts
git commit -m "feat: save single report exports to backend directory"
```

### Task 4: Switch batch export to backend save by default

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add tests that verify:
- batch export default flow no longer requires `showDirectoryPicker`
- batch export uses backend save summary flow

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because batch flow still uses browser directory/ZIP fallback first

**Step 3: Write minimal implementation**

Update `handleBatchGenerate()`:
- render each blob as before
- upload to backend batch save endpoint
- show count + directory summary

**Step 4: Run test to verify it passes**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

**Step 5: Commit**

```bash
git add src/pages/ReportBuilder.tsx src/pages/reportBuilderExport.test.ts
git commit -m "feat: save batch report exports to backend directory"
```

### Task 5: Verify end-to-end behavior

**Files:**
- Modify only if needed based on verification

**Step 1: Run backend tests**

Run:
```bash
python -m pytest D:\score_reading_fresh\score_reading\tests\test_export_directory.py D:\score_reading_fresh\score_reading\tests\test_report_export_save_api.py -q
```

Expected:
- PASS

**Step 2: Run frontend tests**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

**Step 3: Run syntax/build verification**

Run:
```bash
python -m py_compile D:\score_reading_fresh\server.py
npm --prefix D:\score_reading_fresh run build
```

Expected:
- no Python compile errors
- frontend build succeeds

**Step 4: Rebuild running services**

Run:
```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build api web
```

Expected:
- services rebuild successfully

**Step 5: Manual smoke test**

Verify:
- single export saves into project `data/out`
- batch export saves into project `data/out`
- exported files can be picked up by the WeCom sender workflow

**Step 6: Commit**

```bash
git add server.py src/pages/ReportBuilder.tsx src/pages/reportBuilderExport.test.ts score_reading/tests/test_export_directory.py score_reading/tests/test_report_export_save_api.py config/default.yaml
git commit -m "feat: default report export to backend-managed output directory"
```
