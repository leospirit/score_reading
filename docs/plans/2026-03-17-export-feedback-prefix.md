# Export Feedback Prefix Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Strip a leading `[ge]` marker from teacher feedback in exported report images only.

**Architecture:** Keep the live preview and editable feedback text unchanged. Mark the printable feedback content node, then sanitize only the cloned export DOM before rendering the PNG.

**Tech Stack:** React, TypeScript, node:test

---

### Task 1: Add a failing regression test for export-only feedback cleanup

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions that:
- the printable feedback content has a dedicated export marker
- the export clone path strips a leading `[ge]` prefix from that marked content

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because the cloned export DOM currently keeps the raw feedback text

**Step 3: Write minimal implementation**

Update `D:\score_reading_fresh\src\pages\ReportBuilder.tsx` to:
- add an export marker attribute to the printable feedback content node
- sanitize the marked text inside `createDetachedExportStage()`

**Step 4: Run test to verify it passes**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

### Task 2: Verify build and runtime bundle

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
- updated export behavior available in the running UI
