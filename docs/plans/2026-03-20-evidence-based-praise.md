# Evidence-Based Praise Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make integrated feedback praise target the student's strongest actual performance dimension instead of using generic praise.

**Architecture:** Add a deterministic `focus_strength` selector in `LLMAdvisor`, include the selected dimension plus evidence in the general prompt payload, and tighten the general advisor prompt so sentence 1 must praise only that dimension. Keep the rest of the feedback pipeline unchanged.

**Tech Stack:** Python, pytest, existing `LLMAdvisor` prompt generation, scoring payloads

---

### Task 1: Add failing tests for strongest-dimension payload and prompt rules

**Files:**
- Modify: `D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py`
- Reference: `D:\score_reading_fresh\score_reading\src\analysis\llm_advisor.py`

**Step 1: Write the failing test**

Add tests that assert:
- the general prompt payload includes `focus_strength`
- `focus_strength.dimension` picks the highest scoring dimension deterministically
- the general system prompt requires sentence 1 to praise only the chosen strongest dimension and forbids generic unsupported praise

**Step 2: Run test to verify it fails**

Run:

```powershell
python -m pytest D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py -q
```

Expected: FAIL because the general prompt payload currently does not include `focus_strength` and the prompt is too loose.

**Step 3: Commit**

```powershell
git add D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py
git commit -m "test: cover evidence-based praise selection"
```

### Task 2: Implement deterministic focus-strength selection

**Files:**
- Modify: `D:\score_reading_fresh\score_reading\src\analysis\llm_advisor.py`
- Test: `D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py`

**Step 1: Write minimal implementation**

In `LLMAdvisor`:
- add a helper to select strongest dimension from the four rubric scores
- add evidence fields for that dimension
- include `focus_strength` in the general prompt payload, not only the Volcengine compact path

Keep the logic deterministic and small.

**Step 2: Run focused tests**

Run:

```powershell
python -m pytest D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py -q
```

Expected: the new payload tests pass.

**Step 3: Commit**

```powershell
git add D:\score_reading_fresh\score_reading\src\analysis\llm_advisor.py D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py
git commit -m "feat: add strongest-dimension advisor payload"
```

### Task 3: Tighten the general advisor prompt

**Files:**
- Modify: `D:\score_reading_fresh\score_reading\src\analysis\llm_advisor.py`
- Test: `D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py`

**Step 1: Update the general system prompt**

Require:
- sentence 1 must praise only `focus_strength.dimension`
- sentence 1 must cite evidence from `focus_strength`
- generic praise without evidence is prohibited
- restrained wording if the strongest dimension is only relatively stronger, not objectively strong

**Step 2: Run focused tests**

Run:

```powershell
python -m pytest D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py -q
```

Expected: PASS.

**Step 3: Commit**

```powershell
git add D:\score_reading_fresh\score_reading\src\analysis\llm_advisor.py D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py
git commit -m "feat: tighten advisor praise prompt"
```

### Task 4: Run broader verification

**Files:**
- Verify only

**Step 1: Run targeted and related tests**

Run:

```powershell
python -m pytest D:\score_reading_fresh\score_reading\tests\test_llm_advisor_chain.py D:\score_reading_fresh\score_reading\tests\test_semantic_pronunciation.py D:\score_reading_fresh\score_reading\tests\test_feedback_optimization.py -q
```

Expected: PASS.

**Step 2: Run syntax verification**

Run:

```powershell
python -m py_compile D:\score_reading_fresh\score_reading\src\analysis\llm_advisor.py
```

Expected: no output, exit 0.

**Step 3: Commit**

```powershell
git add D:\score_reading_fresh\docs\plans\2026-03-20-evidence-based-praise-design.md D:\score_reading_fresh\docs\plans\2026-03-20-evidence-based-praise.md
git commit -m "docs: plan evidence-based praise refinement"
```
