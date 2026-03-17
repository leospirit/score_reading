# Export Stage Centering Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix exported report PNG alignment by rendering the detached export stage as the real canvas so the report card stays centered with symmetric outer spacing.

**Architecture:** Keep the live preview unchanged. Update the hidden export pipeline so `createDetachedExportStage()` still builds the detached DOM tree, but `renderReportImageBlob()` measures and exports `stage` instead of `clonedReport`, preserving stage-level centering and template padding.

**Tech Stack:** React, TypeScript, node:test, html-to-image, Docker Compose

---

### Task 1: Add a failing regression test for stage-based export rendering

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions that verify:
- export rendering calls `toBlob(stage` rather than `toBlob(clonedReport`
- export-time style override no longer zeros out the template padding

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because the current implementation still exports `clonedReport` and forces `padding: '0'`

**Step 3: Write minimal implementation**

Update `D:\score_reading_fresh\src\pages\ReportBuilder.tsx` to:
- measure the detached stage height
- render the `stage` node to PNG
- keep the clone sizing consistent without stripping template padding

**Step 4: Run test to verify it passes**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

### Task 2: Verify build and runtime output

**Files:**
- Modify only if verification reveals issues

**Step 1: Run build verification**

Run:
```bash
npm --prefix D:\score_reading_fresh run build
```

Expected:
- PASS

**Step 2: Rebuild the web container**

Run:
```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web
```

Expected:
- updated frontend available in the running environment

**Step 3: Re-export and inspect a fresh report**

Run a fresh export through the UI, then inspect a new PNG in `D:\score_reading_fresh\data\out`.

Expected:
- the white report card is visually centered with balanced outer spacing
