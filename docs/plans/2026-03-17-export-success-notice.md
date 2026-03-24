# Export Success Notice Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make export success feedback obvious by showing a richer success card with saved path details and a copy-path action.

**Architecture:** Extend the existing `actionNotice` state shape so export flows can attach a title and copyable path. Reuse the current notice area in `ReportBuilder.tsx` instead of adding a new panel.

**Tech Stack:** React, TypeScript, node:test

---

### Task 1: Add failing frontend assertions for richer export success feedback

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions that verify:
- single export success notice includes a success title and copy-path metadata
- batch export success notice includes directory/copy-path metadata
- notice UI renders a copy-path button for actionable success states

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because the current notice state only carries a plain message

**Step 3: Write minimal implementation**

Update `ReportBuilder.tsx` to:
- widen `actionNotice` shape
- set richer success metadata in single and batch export handlers
- render a more prominent success card with copy-path button

**Step 4: Run test to verify it passes**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

**Step 5: Verify build**

Run:
```bash
npm --prefix D:\score_reading_fresh run build
```

Expected:
- PASS
