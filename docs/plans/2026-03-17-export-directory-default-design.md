# Export Directory Default Design

**Date:** 2026-03-17

## Goal

Make report export default to a configurable output directory instead of relying on browser save dialogs. The default should be the project-local `data/out` directory so the exported reports land where the WeCom sender already reads them.

## Problem

Current export behavior in `ReportBuilder.tsx` uses browser file APIs:

- single export: `showSaveFilePicker()` or `a.download`
- batch export: `showDirectoryPicker()` or ZIP download

This is not reliable for deployment on different machines:

- browsers do not let us consistently force an initial directory
- hardcoding `D:\score_reading_fresh\data\out` is not portable
- WeCom sender wants exported reports in a stable, shared directory

## Recommended Approach

Keep the front-end image rendering as-is, but move the final file save step to the backend.

- Frontend still creates the PNG blob using the current detached export stage logic.
- Frontend uploads the blob to a new backend export-save endpoint.
- Backend writes the file into a configurable export directory.
- Default export directory resolves relative to the project root: `data/out`.

This preserves the current rendering behavior and removes the browser dialog dependency.

## Export Directory Rules

### Default

- Use project-relative `data/out`
- On this machine, that resolves to:
  - `D:\score_reading_fresh\data\out`
- On another deployment, it resolves relative to that project root instead of a hardcoded drive letter

### Configurability

- Add a backend config field for report export output directory
- If unset, fall back to project-relative `data/out`
- Expose the effective directory via config/status API if needed

## User Experience

### Single export

When the user clicks export:

1. Frontend freezes feedback as it already does
2. Frontend renders the report PNG blob as it already does
3. Frontend uploads the blob to backend
4. Backend saves the PNG into the configured export directory
5. Frontend shows:
   - success message with saved path or filename
   - optional action to open export directory

### Batch export

When the user clicks batch export:

1. Frontend renders each report blob as it already does
2. Frontend uploads them one by one or in a batch payload
3. Backend writes them to the same export directory
4. Frontend shows summary:
   - count saved
   - failed count
   - directory used

### Optional fallback

Keep a secondary `另存为` path only if manual save is still needed later. Do not make it the default.

## Architecture

### Frontend

Modify `src/pages/ReportBuilder.tsx`:

- keep `renderReportImageBlob()`
- replace the default save flow in `handleCapture()` with backend upload
- replace the default batch directory/zip flow in `handleBatchGenerate()` with backend save

### Backend

Add new API endpoints in `server.py`:

- single report image save endpoint
- batch report image save endpoint
- optional helper to open export directory if required later

The backend should:

- resolve configured export dir
- create missing directories
- sanitize filenames
- return saved paths and summary

## Error Handling

- If backend export dir cannot be created, return explicit error
- If upload/save fails, keep current action notice behavior and show concise message
- If single file save succeeds but directory open fails later, do not mark export as failed
- Do not allow arbitrary path input from the frontend

## Testing

### Frontend

- test that export now calls backend save API instead of relying on `showSaveFilePicker` as the default path
- test that success notices mention saved output

### Backend

- test default export directory resolution
- test fallback to project-relative `data/out`
- test single export writes file successfully
- test batch export writes all files and returns summary
- test filename sanitization

## Scope Boundaries

Included:

- default export destination behavior
- backend file persistence
- same directory alignment with WeCom sender consumption

Excluded:

- changing the report rendering design
- changing report scoring logic
- adding user-editable OS-native folder picker for every export

