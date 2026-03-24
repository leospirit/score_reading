# Focus Word Priority Video Recommendation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make parent push video recommendations prioritize phonemes derived from report key practice words, with global weak phonemes as fallback.

**Architecture:** Extend the speech scoring server to compute `focus_word_phonemes` from report alignment and weak words, expose that in existing phoneme-video APIs, and update parent push message generation to prioritize those phonemes. Keep WeCom task generation backward compatible while surfacing the new field.

**Tech Stack:** Python, FastAPI, report JSON payloads, existing phoneme video library CSV logic.

---

### Task 1: Add failing tests for focus-word-priority phoneme selection

**Files:**
- Modify: `D:\score_reading_fresh\tests\test_phoneme_video_message.py`

**Step 1: Write the failing tests**
- Add a test where `weak_words=['sausages']`, alignment contains low-score phonemes for `sausages`, and global `weak_phonemes=['T','R']` from elsewhere.
- Assert API payload prioritizes phonemes from `sausages` before global fallback.
- Add a second test where focus words produce no stable phonemes and assert fallback to global weak phonemes still works.

**Step 2: Run tests to verify failure**
- Run: `python -m pytest D:\score_reading_fresh\tests\test_phoneme_video_message.py -q`
- Expected: FAIL on missing/incorrect `focus_word_phonemes` behavior.

### Task 2: Implement focus-word phoneme extraction in speech server

**Files:**
- Modify: `D:\score_reading_fresh\server.py`

**Step 1: Add helper for focus-word phoneme extraction**
- Read report alignment and `analysis.weak_words`.
- Match weak words to word instances.
- Collect low-score phonemes from matched words.
- Normalize tokens to existing phoneme-video lookup style.

**Step 2: Update phoneme video payload generation**
- In `/api/reports/{submission_id}/phoneme-videos`, add `focus_word_phonemes`.
- Build recommendation phoneme order as:
  1. `focus_word_phonemes`
  2. fallback `weak_phonemes`
- Deduplicate while preserving order.

**Step 3: Update parent message generation**
- In `_build_parent_push_message`, use focus-word-priority phoneme list if present.
- Keep current compatibility for callers that only know about weak phonemes.

**Step 4: Run targeted tests**
- Run: `python -m pytest D:\score_reading_fresh\tests\test_phoneme_video_message.py -q`
- Expected: PASS

### Task 3: Surface new field in WeCom task builder

**Files:**
- Modify: `C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\build_rpa_tasks_from_score.py`

**Step 1: Add backward-compatible field export**
- Add CSV field `focus_word_phonemes`.
- When API returns it, serialize to comma-separated string.

**Step 2: Run a dry test**
- Use a representative payload fixture or local invocation path if available.
- Expected: Existing fields still populate, new field appears when returned.

### Task 4: Verify end-to-end behavior

**Files:**
- No new files expected

**Step 1: Run speech-side tests**
- Run: `python -m pytest D:\score_reading_fresh\tests\test_phoneme_video_message.py -q`

**Step 2: Run any adjacent regression tests**
- Run: `python -m pytest D:\score_reading_fresh\score_reading\tests\test_analyze.py -q`
- Run any existing message/video-related tests if present.

**Step 3: Sanity-check generated payload**
- Call local endpoint for a known submission with weak word / global weak phoneme mismatch.
- Confirm response prefers focus-word phonemes.

**Step 4: Commit**
- Commit speech app changes and sender changes with a concise message once verified.
