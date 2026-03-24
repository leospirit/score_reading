# Report Word Phoneme Mapping Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Pair focus words with their own problematic phonemes in the report so the diagnosis section matches the WeCom push guidance more closely.

**Architecture:** Derive a frontend-only mapping from `analysis.weak_words` and `alignment.phonemes[].in_word`, preserving the backend scoring payload. Render the diagnosis section from that paired structure instead of two disconnected lists.

**Tech Stack:** React, TypeScript, node:test

---

### Task 1: Add a failing regression test for word-to-phoneme mapping

**Files:**
- Modify: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`
- Test: `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

**Step 1: Write the failing test**

Add assertions that:
- a memoized focus-word phoneme mapping exists
- the mapping reads `alignment.phonemes[].in_word`
- the diagnosis UI renders per-word phoneme chips instead of a single standalone weak-phoneme list

**Step 2: Run test to verify it fails**

Run:
```bash
npx node --test D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts
```

Expected:
- FAIL because the report still shows separate word and phoneme sections

**Step 3: Write minimal implementation**

Update `D:\score_reading_fresh\src\pages\ReportBuilder.tsx` to:
- derive focus-word phoneme pairs from the existing payload
- render the diagnosis section from that paired structure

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
- updated report UI available in the running frontend
