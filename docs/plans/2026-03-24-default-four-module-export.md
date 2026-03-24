# Default Four-Module Export Layout Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a dedicated export layout for the default four-module report so exported A4 pages match the stitch reference sizing, while manual add-on modules keep their current sizing.

**Architecture:** Detect a `default export layout` mode in `ReportBuilder.tsx` when the selected module set exactly matches the default four modules. Apply export-only sizing and typography class bundles to those four modules and leave all manually added modules on the current path.

**Tech Stack:** React, TypeScript, Tailwind utility classes, Node test runner, Vite build

---

### Task 1: Add failing coverage for default-export mode detection

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add tests that assert:
- the default four-module composition emits a dedicated default-export hook/class
- a composition with any manual module does not emit that hook/class

**Step 2: Run test to verify it fails**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: FAIL because the new class/hook does not exist yet.

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`, derive a boolean that is true only when the selected module set exactly matches:
- `score_overview`
- `text_highlight`
- `pronunciation_diagnosis`
- `ai_feedback`

Expose it in render via a deterministic class or data hook on the export card/body.

**Step 4: Run test to verify it passes**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: PASS for the new detection assertions.

**Step 5: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
git commit -m "feat: detect default export layout mode"
```

### Task 2: Resize the default four modules for export

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions for export-only classes or hooks showing that in default-export mode:
- score overview has larger shell/core/card sizing hooks
- reading comparison has larger min-height / text sizing hooks
- pronunciation diagnosis has dedicated chip sizing hooks
- AI feedback has larger min-height / body sizing hooks

**Step 2: Run test to verify it fails**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: FAIL because the specific hooks/classes do not exist yet.

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- add class bundles for default-export mode only
- apply them only to the four default modules
- increase both module sizing and typography to better match the stitch reference
- preserve current sizing when any manual module is present

**Step 4: Run test to verify it passes**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: PASS for the new export sizing assertions.

**Step 5: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
git commit -m "feat: resize default four-module export layout"
```

### Task 3: Tune white-card fill and preserve manual-module behavior

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions showing:
- default-export mode applies a dedicated white-card/body fill class set
- manual-module layouts remain on the current non-default-export class path

**Step 2: Run test to verify it fails**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: FAIL because the dedicated fill hooks do not exist yet.

**Step 3: Write minimal implementation**

In `ReportBuilder.tsx`:
- apply a tuned module stack / white-card fill class for default-export mode
- leave a modest bottom breathing margin
- keep all non-default compositions unchanged

**Step 4: Run test to verify it passes**

Run: `node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
git commit -m "feat: tune default export card fill"
```

### Task 4: Full verification

**Files:**
- Verify only

**Step 1: Run targeted tests**

Run: `node --test D:\score_reading_fresh\src\pages\historyGrouping.test.ts D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
Expected: all pass.

**Step 2: Run build**

Run: `npm --prefix D:\score_reading_fresh run build`
Expected: build succeeds.

**Step 3: Rebuild web container**

Run: `docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build web`
Expected: web rebuilds successfully.

**Step 4: Smoke-check app availability**

Run: `curl.exe -I http://localhost`
Expected: `200 OK`.

**Step 5: Commit**

```bash
git add D:\score_reading_fresh\src\pages\ReportBuilder.tsx D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
git commit -m "feat: add stitch-sized default export layout"
```
