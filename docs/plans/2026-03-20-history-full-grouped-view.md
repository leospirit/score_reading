# History Full Grouped View Implementation Plan

1. Add/adjust tests in `src/pages/historyGrouping.test.ts` to assert:
   - grouped rendering uses `allGroupingSource`
   - grouped headers use `共`
   - grouped report view no longer shows page-scoped footer copy
2. Run the focused test file and confirm failure.
3. Update `src/pages/History.tsx`:
   - derive grouped reports from `allGroupingSource`
   - switch grade/class header copy to total-only counts
   - base empty-state check on grouped report source
   - hide report pagination footer in grouped report view
4. Re-run focused tests.
5. Run broader frontend regression tests and `npm build`.
6. If build passes, rebuild the running app so `http://localhost/history` reflects the change.
