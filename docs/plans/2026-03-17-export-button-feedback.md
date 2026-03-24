# Export Button Feedback Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Move export feedback to the export buttons themselves so users immediately see progress and success for single and batch exports.

**Architecture:** Extend the shared `ReportBuilder.tsx` export UI state with button-local status for single and batch flows. Keep the existing global notice card for detailed path information, but demote it to secondary feedback while buttons and helper text become the primary interaction confirmation.

**Tech Stack:** React, TypeScript, node:test

---

### Task 1: Add failing UI assertions for button-local export feedback

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions that verify:
- single export button renders `导出中...` and `已保存` state labels
- batch export button renders in-button progress and saved-count labels
- helper text exists under the button group for export result summaries

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because the current buttons only show static labels

**Step 3: Write minimal implementation**

Update `ReportBuilder.tsx` to:
- add single and batch export button state
- drive button labels/styles from export state
- render helper text under the button group

**Step 4: Run test to verify it passes**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- PASS

### Task 2: Verify production build

**Files:**
- Modify only if build reveals issues

**Step 1: Run build verification**

Run:
```bash
npm --prefix D:\score_reading_fresh run build
```

Expected:
- PASS

**Step 2: Rebuild web container if needed**

Run:
```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web
```

Expected:
- updated UI available in running environment
