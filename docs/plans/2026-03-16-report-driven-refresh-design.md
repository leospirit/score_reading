# Report-Driven Refresh Design

## Goal
Enable the WeCom sender to rebuild `rpa_tasks.with-message.csv` from score reports plus the contacts Excel, so the user can drop reports into the reports directory and click one refresh.

## Approved rules
- Source of truth for new send tasks: score reports under `D:\score_reading_fresh\data\out`
- Parent mapping source: contacts Excel (`contacts.xlsx` / current通讯录)
- Match priority: class + student name first, student name fallback
- Parent priority: mother first, father fallback
- Dedupe rule: keep the latest report per student identity

## Current gap
`build_rpa_tasks_from_score.py` only enriches existing rows from `rpa_tasks.real.csv`. It does not create new tasks from reports.

## Proposed approach
1. Add a report-driven generation mode to `build_rpa_tasks_from_score.py`.
2. Read contacts Excel directly and build a student-to-parent index.
3. Query `/api/reports` and keep only the latest report per student identity.
4. Build base task rows from reports + contacts.
5. Reuse existing message enrichment pipeline to add report/video/message fields.
6. Output `rpa_tasks.with-message.csv` directly.

## Identity rules
### Student identity extraction
- Prefer `student_name` from report payload.
- Try to infer class from report metadata fields if present (`class_name`, `folder`, `display_name`, `original_filename`, report path fragments).
- Normalize class strings and student names before matching.

### Contacts matching
- Parse contacts rows from Excel.
- Derive `student_name` by stripping parent suffixes like `妈妈`, `爸爸`, `家长` from the contact `姓名` field.
- Derive class from the contact `部门` path.
- Build index:
  - key1: normalized `(class_name, student_name)` -> preferred parent row
  - key2: normalized `student_name` -> preferred parent row
- Preferred parent row means mother first, father fallback.

### Latest report dedupe
- Group reports by `(class_name, student_name)` when class exists.
- Otherwise group by `student_name`.
- Keep report with newest timestamp.

## Output row shape
Base task rows should include at least:
- `parent_name`
- `student_name`
- `wecom_user_id`
- `class_name`
- `report_submission_id`
- `image_path`
- plus existing enrichment fields (`focus_word_phonemes`, `weak_phonemes`, `video_links`, `message_text`, `message_source`)

## Error handling
Refresh summary should report:
- total reports scanned
- matched students
- unmatched reports
- duplicate reports collapsed
- enrichment errors

## Files likely touched
- `C:\Users\Lenovo\wecom-bulk-sender-20260222-145539\wecom-bulk-sender-main\tools\build_rpa_tasks_from_score.py`
- possibly small shared helpers if needed under `api/app/contacts.py` only if reuse is clean
- tests: create a focused test file near the tool, likely under a `tests` folder or local script-based test if repo has no existing tool tests
