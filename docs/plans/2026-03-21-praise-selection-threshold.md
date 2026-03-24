# Praise Selection Threshold Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refine fact-based praise so high-scoring students do not default to completeness praise unless other dimensions are too weak to praise.

**Architecture:** Keep first-sentence praise backend-generated in `runner.py`, and only refine the selection rule inside `_build_fact_praise(result)`. Add targeted regression coverage for the high-score threshold behavior.

**Tech Stack:** Python, pytest

---

### Task 1: Add failing tests for threshold behavior

**Files:**
- Modify: `D:/score_reading_fresh/score_reading/tests/test_runner_feedback_style.py`

**Step 1: Write failing tests**
Add tests covering:
- `overall >= 80`, top = completeness, second-best other dimension >= 80 -> praise second-best other dimension
- `overall >= 80`, top = completeness, all other dimensions < 80 -> use restrained overall praise

**Step 2: Run tests to verify they fail**
```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py -q
```
Expected: FAIL because `_build_fact_praise` still prefers completeness directly.

### Task 2: Implement minimal rule change

**Files:**
- Modify: `D:/score_reading_fresh/score_reading/src/pipeline/runner.py`

**Step 1: Update `_build_fact_praise(result)`**
Implement:
- if overall < 80: use current strongest dimension
- if overall >= 80 and strongest != completeness: use strongest dimension
- if overall >= 80 and strongest == completeness:
  - choose best of pronunciation/fluency/intonation only when >= 80
  - otherwise return restrained praise sentence

**Step 2: Run tests to verify they pass**
Use the same pytest command.
Expected: PASS

### Task 3: Run focused regression

**Files:**
- Modify: none

**Step 1: Run focused tests**
```bash
$env:PYTHONPATH='D:\score_reading_fresh\score_reading'; python -m pytest D:\score_reading_fresh\score_reading\tests\test_runner_feedback_style.py D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py D:\score_reading_fresh\score_reading\tests\test_feedback_optimization.py D:\score_reading_fresh\score_reading\tests\test_semantic_pronunciation.py -q
```
Expected: all pass

**Step 2: Syntax check**
```bash
python -m py_compile D:\score_reading_fresh\score_reading\src\pipeline\runner.py
```
Expected: no output
