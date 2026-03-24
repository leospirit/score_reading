# Single Export Save-As Design

## Goal
Keep current backend-archived single export as the default path, and add a separate `另存为...` action that opens the browser save dialog.

## Why
The current default export path is already aligned with the report archive and WeCom flow. Replacing it would break the main path. A separate local-save action adds flexibility without destabilizing the archive behavior.

## UX
- Keep existing `单张导出` button unchanged.
- Add a secondary `另存为...` button next to it.
- `单张导出`: backend save to archive directory.
- `另存为...`: render image blob client-side and trigger browser file save dialog.

## State
- Add dedicated local save status so backend save state and save-as state do not overwrite each other.
- Reuse existing file naming.

## Scope
- Only single export area.
- No changes to batch export.
- No changes to backend export API contract.
