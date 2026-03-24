# Report Density Height-Aware Threshold Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make sparse-mode activation depend on actual rendered content fill, so visually empty reports reliably switch into the enhanced sparse layout.

**Architecture:** Keep the current heuristic density helper as a fallback, then add a measured-content-height signal from the rendered report shell. Use the measured fill ratio to override sparse-mode selection when the page is visibly under-filled.

**Tech Stack:** React, TypeScript, Tailwind utility classes, node:test, Vite

---

### Task 1: Add a failing test for height-aware sparse detection

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`

**Step 1: Write the failing test**

Add a test that asserts the source contains:
- a measured report content height state or memo
- a fill ratio / printable height comparison
- density mode derived from measured height before falling back to heuristics

**Step 2: Run test to verify it fails**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- add a report content ref
- add measured content height state
- measure height after render with `useLayoutEffect`
- compute a fill ratio against the A4 printable height
- let measured fill ratio drive sparse mode when available

**Step 4: Run test to verify it passes**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

### Task 2: Run regression and rebuild web

**Files:**
- Test: `D:/score_reading_fresh/src/pages/historyGrouping.test.ts`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderExport.test.ts`

**Step 1: Run page tests**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\historyGrouping.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

**Step 2: Run production build**

Run:
```bash
npm --prefix D:\score_reading_fresh run build
```

**Step 3: Rebuild running web instance**

Run:
```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web
```

**Step 4: Verify health**

Run:
```bash
curl.exe -s http://localhost/api/health
curl.exe -I http://localhost
```
