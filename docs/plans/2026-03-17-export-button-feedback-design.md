# Export Button Feedback Design

**Date:** 2026-03-17

## Goal

Make export success and progress feedback appear where users are already looking: directly on and around the export buttons.

## Problem

Current export feedback relies mainly on a global notice area. After clicking `单张导出` or `批量导出`, users do not naturally scan upward, so successful exports feel silent even when the backend save succeeded.

## Recommended Approach

Keep the existing global export notice card for detailed path information, but move the primary feedback to the trigger buttons:

- Single export button states: idle, saving, saved, error
- Batch export button states: idle, saving with progress, saved, partial, error
- Short helper text directly under the buttons for directory/save summary

This keeps the detailed path copy affordance while making the first confirmation immediate and local to the user action.

## Interaction Model

### Single export

- Idle: `单张导出`
- Saving: `导出中...`
- Success: `已保存`
- Error: revert to idle label and show error notice

### Batch export

- Idle: `批量导出 (N)`
- Saving: `导出中 3/12`
- Success: `已保存 12 份`
- Partial: `已保存 9/12`
- Error: revert to idle label and show error notice

## Supporting Feedback

- Show a short status line directly below the export buttons
- Keep the top success card for full path/directory details and copy action
- Success button styling should visibly shift to a positive state without causing layout jump

## Scope

Included:

- button-local loading/success states
- shared export status copy for single and batch flows
- continued use of existing detailed success notice card

Excluded:

- backend export changes
- WeCom sender logic changes
- opening local folders from the browser
