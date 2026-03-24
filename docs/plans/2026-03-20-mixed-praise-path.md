# Mixed Praise Path Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make final report feedback use advisor-generated praise for sentence one while preserving Gemini integrated issue/action sentences.

**Architecture:** Keep existing generation pipeline intact and only adjust final summary composition inside `src/pipeline/runner.py`. Add one regression test that proves praise comes from `advisor_feedback` while issue/action remain sourced from integrated feedback.

**Tech Stack:** Python, pytest, Docker Compose

---

### Task 1: Add regression test for mixed praise path

**Files:**
- Create: `D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py`
- Modify: none
- Test: `D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py`

**Step 1: Write the failing test**

Create a test that:
- builds a minimal `ScoringResult`
- sets `advisor_feedback.overall_comment` to a completeness-based praise
- sets `engine_raw.integrated_feedback.overall_comment` to the old fake fluency praise
- calls `_enforce_feedback_style(result)`
- asserts final summary uses advisor praise and keeps the issue/action around `Toronto`

**Step 2: Run test to verify it fails**

Run:

```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py -q
```

Expected: FAIL because summary still uses integrated Gemini praise.

**Step 3: Write minimal implementation**

Adjust `_enforce_feedback_style(result)` in `D:\score_reading_fresh\score_reading\src\pipeline\runner.py` so that:
- praise lines prefer advisor sentences
- issue lines prefer integrated sentences
- fallback behavior remains intact

**Step 4: Run test to verify it passes**

Run:

```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py -q
```

Expected: PASS

### Task 2: Run focused regression suite

**Files:**
- Modify: none
- Test:
  - `D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py`
  - `D:\score_reading_fresh\score_reading\tests\test_feedback_optimization.py`
  - `D:\score_reading_fresh\score_reading\tests\test_semantic_pronunciation.py`

**Step 1: Run focused tests**

```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py D:\score_reading_fresh\score_reading\tests\test_feedback_optimization.py D:\score_reading_fresh\score_reading\tests\test_semantic_pronunciation.py -q
```

Expected: all pass

**Step 2: Syntax verification**

```bash
python -m py_compile D:\score_reading_fresh\score_reading\src\pipeline\runner.py
```

Expected: no output

### Task 3: Rebuild runtime and verify health

**Files:**
- Modify: none

**Step 1: Rebuild API**

```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build api
```

Expected: API container rebuilt and started

**Step 2: Health check**

```bash
curl.exe -s http://localhost/api/health
```

Expected:

```json
{"status":"ok"}
```
