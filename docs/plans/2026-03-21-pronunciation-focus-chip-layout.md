# Pronunciation Focus Chip Layout Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refactor the pronunciation focus-word section into a compact flow layout of highlighted word chips with grouped phoneme tags, while preserving print-friendly report styling.

**Architecture:** Keep all weak-word and phoneme pairing logic unchanged in `ReportBuilder.tsx`. Only refactor the JSX structure and Tailwind classes for the focus-word block so that each word becomes a compact chip unit in a wrapping flow layout rather than a stacked full-width row.

**Tech Stack:** React, TypeScript, Tailwind CSS, Node test runner

---

### Task 1: Add failing layout assertions for the compact chip design

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`

**Step 1: Write the failing test**

Add assertions that:
- the pronunciation module uses the heading text `建议重点练习的单词与音素`
- the focus block exposes a dedicated marker/class for a wrapping chip area
- each focus item renders through a dedicated chip marker/class
- the old `space-y-1.5` stacked full-width row structure is no longer the primary focus-word container

**Step 2: Run test to verify it fails**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: FAIL because the new chip markers and new heading do not exist yet.

### Task 2: Implement the compact focus chip layout

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`

**Step 1: Refactor the focus-word section**

Change:
- old label `建议重点练习的单词：`
- old stacked block rows with `space-y-1.5`

To:
- new label `建议重点练习的单词与音素`
- wrapping chip container
- chip item with word badge + grouped phoneme tags in one compact block
- smaller bottom helper text for entries without phonemes

**Step 2: Keep print-friendly visuals**

Use:
- white/light warm backgrounds
- light borders
- no heavy shadow
- compact spacing

**Step 3: Run the layout test**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
Expected: PASS

### Task 3: Run regression coverage and build

**Files:**
- Existing tests only

**Step 1: Run page tests**

Run:
`node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts D:\score_reading_fresh\src\pages\historyGrouping.test.ts`
Expected: PASS

**Step 2: Build frontend**

Run:
`npm --prefix D:\score_reading_fresh run build`
Expected: PASS

### Task 4: Rebuild runtime web app

**Files:**
- Runtime only

**Step 1: Rebuild web container**

Run:
`docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web`
Expected: PASS

**Step 2: Verify app**

Run:
`curl.exe -I http://localhost`
Expected: `200 OK`
