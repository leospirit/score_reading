# Report Builder Select-All De-emphasis Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reduce the visual weight of the manual-review `全选` control so it no longer looks like a primary batch-export action.

**Architecture:** This is a presentation-only change inside `ReportBuilder.tsx`. Keep the existing selection state and behavior, add one failing source test for the expected muted classes, then update the button and label classes minimally.

**Tech Stack:** React, TypeScript, static source tests with Node test runner, Vite build

---

### Task 1: Add a failing source test for the weaker select-all treatment

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`

**Step 1: Write the failing test**
Add a test that asserts the select-all control uses lower-emphasis utility classes like `bg-transparent`, `border-white/5`, and `text-xs` for the label.

**Step 2: Run test to verify it fails**
Run: `node --test "D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts"`
Expected: FAIL because current classes are still stronger.

### Task 2: Apply the minimal style change

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`

**Step 1: Write minimal implementation**
Update only the select-all button classes and text size/colors so it reads as a secondary control.

**Step 2: Run tests to verify pass**
Run: `node --test "D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts" "D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts"`
Expected: PASS

### Task 3: Final verification

**Files:**
- Verify only

**Step 1: Build**
Run: `npm --prefix D:\score_reading_fresh run build`
Expected: successful build
