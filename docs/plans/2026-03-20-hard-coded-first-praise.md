# Hard-Coded First Praise Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make final report sentence one always come from backend fact-based praise, while keeping Gemini issue/action sentences.

**Architecture:** Only adjust final summary composition in `src/pipeline/runner.py`. Do not rewrite upstream LLM generation. Lock behavior with a regression test.

**Tech Stack:** Python, pytest, Docker Compose

---

### Task 1: Write failing regression test

**Files:**
- Modify: `D:/score_reading_fresh/score_reading/tests/test_runner_feedback_style.py`
- Modify: none else

**Step 1: Write the failing test**
Add a test asserting that after `_enforce_feedback_style(result)`:
- sentence one comes from `_build_fact_praise(result)` / strongest dimension
- sentence two keeps Gemini issue sentence
- action stays Gemini-derived

**Step 2: Run test to verify it fails**
Run:
```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py -q
```
Expected: FAIL because current summary still uses advisor/Gemini praise.

### Task 2: Implement minimal change

**Files:**
- Modify: `D:/score_reading_fresh/score_reading/src/pipeline/runner.py`

**Step 1: Change summary assembly**
In `_enforce_feedback_style(result)`:
- stop taking praise lines from advisor/integrated/model text
- set first summary line to `_build_fact_praise(result)` only
- keep issue/action selection logic unchanged except preserving current integrated-first behavior

**Step 2: Run test to verify it passes**
Run the same pytest command.
Expected: PASS

### Task 3: Focused regression and runtime verification

**Files:**
- Modify: none

**Step 1: Run focused regression**
```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py D:\score_reading_fresh\score_reading\tests\test_feedback_optimization.py D:\score_reading_fresh\score_reading\tests\test_semantic_pronunciation.py -q
```
Expected: all pass

**Step 2: Syntax check**
```bash
python -m py_compile D:\score_reading_fresh\score_reading\src\pipeline\runner.py
```
Expected: no output

**Step 3: Rebuild API and verify health**
```bash
docker compose -f D:\score_reading_fresh\docker-compose.yml up -d --build api
curl.exe -s http://localhost/api/health
```
Expected: `{"status":"ok"}`
