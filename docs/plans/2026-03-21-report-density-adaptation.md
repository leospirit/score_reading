# Report Density Adaptation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Keep the report on a fixed A4 canvas while making low-content reports feel fuller through sparse-mode layout adaptation.

**Architecture:** Add a deterministic report-density helper inside the ReportBuilder rendering flow, then thread a `sparse` mode into the report shell and a small set of content modules. Export and print dimensions remain fixed; only internal sizing and spacing change.

**Tech Stack:** React, TypeScript, Tailwind utility classes, node:test, Vite

---

### Task 1: Define and test sparse-mode density heuristics

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Write the failing test**

Add a test that asserts the source includes a dedicated density helper and a sparse-mode flag derived from report content signals.

Expected checks:
- helper name such as `getReportDensityMode`
- references to reading text length / pronunciation item count / feedback length
- a `'sparse' | 'normal'` mode or equivalent

**Step 2: Run test to verify it fails**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: FAIL because the density helper does not exist yet.

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- add a small helper that derives `normal` vs `sparse`
- use currently available report data and selected modules only
- keep thresholds explicit and local

**Step 4: Run test to verify it passes**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add D:/score_reading_fresh/src/pages/ReportBuilder.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "feat: add sparse report density detection"
```

### Task 2: Apply sparse mode to the report shell and header

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Write the failing test**

Add a test that asserts sparse mode affects:
- report content shell spacing
- report header title sizing
- student/date line spacing or typography

Use source-based assertions against dedicated class names or sparse-mode conditionals.

**Step 2: Run test to verify it fails**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: FAIL

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- derive `reportDensityMode`
- apply sparse-specific classes to the report header and outer report-content stack
- keep A4 width/height untouched

**Step 4: Run test to verify it passes**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add D:/score_reading_fresh/src/pages/ReportBuilder.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "feat: enlarge sparse report shell and header"
```

### Task 3: Apply sparse mode to score overview and pronunciation diagnosis

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Write the failing test**

Add tests that assert sparse mode now influences:
- score overview core ring sizing / card sizing
- pronunciation focus chip container spacing / chip scale

**Step 2: Run test to verify it fails**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: FAIL

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- thread `reportDensityMode` into score overview layout classes
- thread `reportDensityMode` into pronunciation chip classes
- keep dense reports unchanged

**Step 4: Run test to verify it passes**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add D:/score_reading_fresh/src/pages/ReportBuilder.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "feat: scale sparse report overview modules"
```

### Task 4: Apply sparse mode to feedback block and vertical rhythm

**Files:**
- Modify: `D:/score_reading_fresh/src/pages/ReportBuilder.tsx`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`

**Step 1: Write the failing test**

Add assertions that sparse mode changes:
- feedback block typography or line-height
- inter-module spacing in the report body stack

**Step 2: Run test to verify it fails**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: FAIL

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- enlarge feedback text slightly in sparse mode
- increase vertical rhythm between major sections in sparse mode
- do not add arbitrary bottom filler blocks

**Step 4: Run test to verify it passes**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add D:/score_reading_fresh/src/pages/ReportBuilder.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts
git commit -m "feat: rebalance sparse report feedback spacing"
```

### Task 5: Run full report-page regression and build verification

**Files:**
- Test: `D:/score_reading_fresh/src/pages/historyGrouping.test.ts`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts`
- Test: `D:/score_reading_fresh/src/pages/reportBuilderExport.test.ts`

**Step 1: Run full page test suite**

Run:
```bash
node --test D:\score_reading_fresh\src\pages\historyGrouping.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected: PASS

**Step 2: Run production build**

Run:
```bash
npm --prefix D:\score_reading_fresh run build
```

Expected: PASS

**Step 3: Rebuild running web instance**

Run:
```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web
```

Expected: successful rebuild and running container

**Step 4: Verify service health**

Run:
```bash
curl.exe -s http://localhost/api/health
curl.exe -I http://localhost
```

Expected:
- health returns `{"status":"ok"}`
- web returns `200 OK`

**Step 5: Commit**

```bash
git add D:/score_reading_fresh/src/pages/ReportBuilder.tsx D:/score_reading_fresh/src/pages/reportBuilderLayout.test.ts D:/score_reading_fresh/docs/plans/2026-03-21-report-density-adaptation-design.md D:/score_reading_fresh/docs/plans/2026-03-21-report-density-adaptation.md
git commit -m "feat: adapt sparse report density within fixed A4 layout"
```
