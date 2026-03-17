# Grouped Phoneme Push Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Update the WeCom pronunciation push so it groups phonemes under each focus word and uses that grouped order for recommended phoneme videos.

**Architecture:** Keep the current phoneme-based SoS lookup pipeline, but insert a grouped focus-word mapping layer ahead of it. Use the grouped mapping both for message text and for flattening a more intuitive phoneme recommendation order.

**Tech Stack:** Python, FastAPI, unittest

---

### Task 1: Add failing grouped-push tests

**Files:**
- Modify: `D:\score_reading_fresh\tests\test_phoneme_video_message.py`
- Test: `D:\score_reading_fresh\tests\test_phoneme_video_message.py`

**Step 1: Write the failing test**

- Add a test for grouped focus-word phoneme extraction.
- Add a test for grouped parent push message lines.

**Step 2: Run test to verify it fails**

Run: `python -m pytest D:\score_reading_fresh\tests\test_phoneme_video_message.py -q`

Expected: FAIL because grouped helper and grouped message formatting do not exist yet.

### Task 2: Implement grouped backend logic

**Files:**
- Modify: `D:\score_reading_fresh\server.py`

**Step 1: Add grouped helper**

- Create a helper that returns `[{word, phonemes}]`.

**Step 2: Reuse grouped data**

- Flatten grouped phonemes into the recommended phoneme order.
- Update push message text to render grouped lines.

**Step 3: Keep changes minimal**

- Do not change scoring logic.
- Do not change SoS search semantics beyond using grouped ordering.

### Task 3: Verify

**Files:**
- Test: `D:\score_reading_fresh\tests\test_phoneme_video_message.py`

**Step 1: Run focused test**

Run: `python -m pytest D:\score_reading_fresh\tests\test_phoneme_video_message.py -q`

**Step 2: Run syntax verification**

Run: `python -m py_compile D:\score_reading_fresh\server.py`

**Step 3: Report results**

- Summarize behavior change and verification output.
