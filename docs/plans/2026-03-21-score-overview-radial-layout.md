# Score Overview Radial Layout Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rebuild the `score_overview` card into a center-focused radial layout where the overall score is large and centered, with four compact sub-score cards surrounding it while preserving print-friendly styling.

**Architecture:** Keep all score logic unchanged inside `ReportBuilder.tsx` and only refactor the rendering structure and Tailwind classes for the `score_overview` module. Add focused tests that lock the new layout semantics (center overall score + surrounding sub-score cards) without introducing visual-only fragile assertions.

**Tech Stack:** React, TypeScript, Tailwind CSS, Node test runner

---

### Task 1: Lock the target layout semantics with failing tests

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`

**Step 1: Write the failing test**

Add assertions that the score overview section contains:
- one dedicated overall score container marker/class
- four sub-score card markers/classes
- labels for pronunciation / intonation / fluency / completeness
- the old generic `grid grid-cols-2` score card structure is no longer the rendered primary structure for `score_overview`

**Step 2: Run test to verify it fails**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: FAIL because the new radial layout markers/classes do not exist yet.

**Step 3: Commit**

Do not commit yet; continue once the failure is confirmed.

### Task 2: Implement the radial score overview layout

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`

**Step 1: Refactor the `score_overview` markup**

Replace the current:
- left overall ring + right `grid grid-cols-2`

With:
- a centered layout wrapper
- a larger overall score ring block in the middle
- four compact sub-score cards positioned around it using a print-safe grid/flex composition

Requirements:
- keep the existing score data and grade-mode logic
- keep current semantic colors
- increase the overall ring visual weight
- reduce sub-card padding and text density
- stay white-background / light-border / print-safe

**Step 2: Run the layout test**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: PASS

### Task 3: Run regression coverage for nearby report builder behavior

**Files:**
- Existing tests only

**Step 1: Run broader page tests**

Run:
`node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts D:\score_reading_fresh\src\pages\historyGrouping.test.ts`

Expected: PASS

**Step 2: Build the frontend**

Run: `npm --prefix D:\score_reading_fresh run build`
Expected: PASS

### Task 4: Ship the updated frontend

**Files:**
- Runtime only

**Step 1: Rebuild web container**

Run: `docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web`
Expected: web rebuilds successfully.

**Step 2: Verify app availability**

Run: `curl.exe -I http://localhost`
Expected: `200 OK`

**Step 3: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\docs\plans\2026-03-21-score-overview-radial-layout-design.md D:\score_reading_fresh\docs\plans\2026-03-21-score-overview-radial-layout.md
git commit -m "feat: redesign score overview radial layout"
```
