# Homepage Navigation And Report Center Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reorganize the homepage and navigation around teacher workflow, expose a web homepage enterprise WeCom push entry, and consolidate report export/push actions under a report center.

**Architecture:** Treat the current landing page and Dashboard Pro as two layers of one workbench experience. Re-label and re-route the report operations area as a report center, then add homepage quick actions that deep-link into the report center with export or WeCom push intent.

**Tech Stack:** React, React Router, TypeScript, Vite, Tailwind-style utility classes, node:test

---

### Task 1: Lock navigation and homepage IA in tests

**Files:**
- Modify: `D:\score_reading_fresh\src\components\Navigation.tsx`
- Create: `D:\score_reading_fresh\src\components\navigationIA.test.ts`
- Test: `D:\score_reading_fresh\src\components\navigationIA.test.ts`

**Step 1: Write the failing test**

- Assert the top nav exposes:
  - `工作台`
  - `报告中心`
  - `历史记录`
  - `Word Clips`
  - `工具`
- Assert old `Dashboard Pro` top-level label is removed.

**Step 2: Run test to verify it fails**

Run: `npx node --test D:\score_reading_fresh\src\components\navigationIA.test.ts`

Expected: FAIL because current nav still shows `Dashboard` and `Dashboard Pro`.

**Step 3: Write minimal implementation**

- Update `Navigation.tsx` labels and grouping.
- Keep old paths reachable if redirects are not yet implemented.

**Step 4: Run test to verify it passes**

Run: `npx node --test D:\score_reading_fresh\src\components\navigationIA.test.ts`

Expected: PASS

### Task 2: Add homepage quick actions including enterprise WeCom push

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\Dashboard.tsx`
- Create: `D:\score_reading_fresh\src\pages\dashboardQuickActions.test.ts`
- Test: `D:\score_reading_fresh\src\pages\dashboardQuickActions.test.ts`

**Step 1: Write the failing test**

- Assert homepage contains quick-action entries for:
  - `开始分析`
  - `企业微信推送`
  - `报告导出`
  - `Word Clips`

**Step 2: Run test to verify it fails**

Run: `npx node --test D:\score_reading_fresh\src\pages\dashboardQuickActions.test.ts`

Expected: FAIL because current `Dashboard.tsx` only renders `Hero`.

**Step 3: Write minimal implementation**

- Add quick-action card section to homepage.
- Link WeCom push and export cards into the report center route with query intent, such as:
  - `/report-center?mode=push`
  - `/report-center?mode=export`

**Step 4: Run test to verify it passes**

Run: `npx node --test D:\score_reading_fresh\src\pages\dashboardQuickActions.test.ts`

Expected: PASS

### Task 3: Re-label report operations as Report Center

**Files:**
- Modify: `D:\score_reading_fresh\src\App.tsx`
- Modify: `D:\score_reading_fresh\src\components\Navigation.tsx`
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Create: `D:\score_reading_fresh\src\pages\reportCenterRouting.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportCenterRouting.test.ts`

**Step 1: Write the failing test**

- Assert a `report-center` route exists.
- Assert the navigation label is `报告中心`.
- Assert `ReportBuilder` contains route-aware wording that supports both export and push.

**Step 2: Run test to verify it fails**

Run: `npx node --test D:\score_reading_fresh\src\pages\reportCenterRouting.test.ts`

Expected: FAIL because only `/report-builder` and `Print` exist now.

**Step 3: Write minimal implementation**

- Add `/report-center` route to `App.tsx`.
- Keep `/report-builder` as compatibility route during transition.
- Update navigation to point to `/report-center`.
- Add a lightweight route-mode handoff in `ReportBuilder.tsx` so homepage quick actions can preselect export or push mode.

**Step 4: Run test to verify it passes**

Run: `npx node --test D:\score_reading_fresh\src\pages\reportCenterRouting.test.ts`

Expected: PASS

### Task 4: Fold Dashboard Pro concepts into the workbench without breaking its data value

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\Dashboard.tsx`
- Modify: `D:\score_reading_fresh\src\pages\DashboardPro.tsx`
- Create: `D:\score_reading_fresh\src\pages\workbenchOverview.test.ts`
- Test: `D:\score_reading_fresh\src\pages\workbenchOverview.test.ts`

**Step 1: Write the failing test**

- Assert homepage includes recent-work or overview language derived from the workbench concept.
- Assert `Dashboard Pro` no longer needs to be a top-level primary destination.

**Step 2: Run test to verify it fails**

Run: `npx node --test D:\score_reading_fresh\src\pages\workbenchOverview.test.ts`

Expected: FAIL because homepage does not yet include workbench overview content.

**Step 3: Write minimal implementation**

- Add a compact overview band to `Dashboard.tsx`.
- Optionally keep `DashboardPro` reachable during migration, but remove it from top-level emphasis.

**Step 4: Run test to verify it passes**

Run: `npx node --test D:\score_reading_fresh\src\pages\workbenchOverview.test.ts`

Expected: PASS

### Task 5: Demote diagnostics into tools and verify full frontend build

**Files:**
- Modify: `D:\score_reading_fresh\src\components\Navigation.tsx`
- Modify: `D:\score_reading_fresh\src\App.tsx`
- Test: `D:\score_reading_fresh\src\components\navigationIA.test.ts`

**Step 1: Write the failing test**

- Extend nav IA test to assert diagnostics is not a primary peer of workbench/history/report center.

**Step 2: Run test to verify it fails**

Run: `npx node --test D:\score_reading_fresh\src\components\navigationIA.test.ts`

Expected: FAIL if diagnostics still appears as a top-level primary link.

**Step 3: Write minimal implementation**

- Move diagnostics access into tools grouping.

**Step 4: Run all frontend verification**

Run:

```bash
npx node --test D:\score_reading_fresh\src\components\navigationIA.test.ts
npx node --test D:\score_reading_fresh\src\pages\dashboardQuickActions.test.ts
npx node --test D:\score_reading_fresh\src\pages\reportCenterRouting.test.ts
npx node --test D:\score_reading_fresh\src\pages\workbenchOverview.test.ts
npm --prefix D:\score_reading_fresh run build
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web
```

Expected:

- all node tests PASS
- frontend build PASS
- `web` container rebuild PASS
