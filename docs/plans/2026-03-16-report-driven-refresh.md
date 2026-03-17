# Report-Driven Refresh Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let the WeCom sender rebuild `rpa_tasks.with-message.csv` directly from score reports plus the contacts Excel, using class-first/name-fallback and mother-first/father-fallback matching.

**Architecture:** Extend the existing CSV builder so it can run in a report-driven mode. In that mode it loads reports from the score API, loads contacts from Excel, derives student identities, selects the latest report per student, builds base task rows, then reuses the existing message enrichment path.

**Tech Stack:** Python 3.12, pandas/openpyxl-compatible contact parsing already present in repo, score-reading HTTP API, CSV generation.

---

### Task 1: Add failing tests for contact-to-student matching rules

**Files:**
- Create: `C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\tests\test_build_rpa_tasks_from_score_refresh.py`
- Modify: `C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\build_rpa_tasks_from_score.py`

**Step 1: Write the failing tests**
- Test that contact rows for one student prefer mother over father.
- Test that class + student name beats plain student-name fallback.
- Test that latest report per student is selected by timestamp.

**Step 2: Run test to verify it fails**
Run: `python -m pytest C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\tests\test_build_rpa_tasks_from_score_refresh.py -q`
Expected: FAIL because helper functions do not exist yet.

**Step 3: Write minimal implementation**
- Add pure helper functions in `build_rpa_tasks_from_score.py` for:
  - contact student-name extraction
  - parent priority selection
  - report dedupe key selection
  - latest report grouping

**Step 4: Run test to verify it passes**
Run same pytest command.
Expected: PASS.

### Task 2: Add failing test for report-driven row generation

**Files:**
- Modify: `...\tools\tests\test_build_rpa_tasks_from_score_refresh.py`
- Modify: `...\tools\build_rpa_tasks_from_score.py`

**Step 1: Write the failing test**
- Build fake reports + fake contacts rows.
- Assert generated base tasks include parent name, student name, class name, user id, report id, image path.
- Assert unmatched report is skipped.

**Step 2: Run test to verify it fails**
Expected: FAIL because report-driven generation function does not exist.

**Step 3: Write minimal implementation**
- Add a pure function like `_build_rows_from_reports(reports, contacts_rows)`.

**Step 4: Run test to verify it passes**
Expected: PASS.

### Task 3: Add CLI mode for report-driven refresh

**Files:**
- Modify: `...\tools\build_rpa_tasks_from_score.py`
- Modify: `...\tools\tests\test_build_rpa_tasks_from_score_refresh.py`

**Step 1: Write the failing test**
- Test argument parsing / orchestration logic in a mode that uses reports + contacts instead of input CSV.
- Verify output columns include `parent_name`, `student_name`, `class_name`, `wecom_user_id`, `report_submission_id`, `image_path`.

**Step 2: Run test to verify it fails**
Expected: FAIL.

**Step 3: Write minimal implementation**
- Add optional flags:
  - `--contacts-xlsx`
  - `--report-driven`
- In report-driven mode:
  - fetch reports
  - read contacts
  - build rows from reports
  - enrich rows with existing message fetch logic
  - write output CSV

**Step 4: Run test to verify it passes**
Expected: PASS.

### Task 4: Verify against real local files

**Files:**
- Modify if needed: `...\tools\build_rpa_tasks_from_score.py`

**Step 1: Run targeted test suite**
Run: `python -m pytest C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\tests\test_build_rpa_tasks_from_score_refresh.py -q`
Expected: all green.

**Step 2: Run script against real contacts and reports**
Run command using:
- contacts: `C:\Users\Lenovo\Downloads\六年级2班家长等4个部门通讯录.xlsx`
- score API: `http://127.0.0.1:8000`
- output: current `rpa_tasks.with-message.csv`
Expected: CSV generated successfully, with one latest row per matched student.

**Step 3: Spot-check output**
- confirm mother is selected when both parents exist
- confirm class field is populated when available
- confirm unmatched reports are excluded and counted

### Task 5: Document usage

**Files:**
- Modify: `C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\RPA_README.md`

**Step 1: Write failing expectation as checklist (no code test needed)**
- README lacks report-driven refresh instructions.

**Step 2: Write minimal docs**
- Add a short section: drop reports in score app output directory, run refresh command, then run RPA with generated CSV.

**Step 3: Re-run the real command once more**
- Ensure README command matches working CLI.

