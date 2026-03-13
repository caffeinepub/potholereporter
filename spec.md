# PotholeReporter

## Current State
- Admin dashboard uses simple username/password login (kenny123/kenny321)
- Backend `getAllReports()` is a public query with no auth restriction
- `getAllReports` uses `.sort()` without a comparator argument, which may behave unexpectedly in mo:core
- Frontend shows "No reports found" for both empty results AND query errors (no error state)
- Report submission silently swallows errors and shows success even when backend call fails
- useGetAllReports query has `enabled: !!actor && !isFetching` which may delay or skip fetching

## Requested Changes (Diff)

### Add
- Error state display in admin dashboard when reports fail to load
- Visible error message if report fetch fails

### Modify
- Backend `getAllReports`, `getReportsBySeverity`, `getReportsByStatus`: fix `.sort()` to use `Report.compare` comparator explicitly
- Admin page: show error UI when query fails so user knows something went wrong
- Report submission: show actual error to user if backend call fails (don't silently succeed)
- useGetAllReports: ensure query refetches properly after login

### Remove
- Silent swallowing of createReport errors (show real error message instead)

## Implementation Plan
1. Fix Motoko backend sort calls to use explicit comparator
2. Fix admin page to display query error state
3. Fix report submission to show real error if backend fails
