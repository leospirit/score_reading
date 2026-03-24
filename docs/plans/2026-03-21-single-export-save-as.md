# Single Export Save-As Implementation Plan

1. Add failing tests for:
   - local save state and button label
   - `Áí´æÎª...` button rendered near single export
   - local save path uses browser download flow, not backend save endpoint
2. Implement minimal client-side save-as handler in ReportBuilder.
3. Re-run focused tests.
4. Re-run report page test suite and build.
5. Rebuild web container.
