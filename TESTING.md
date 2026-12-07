# Testing and Verification

## 1. Test setup

The project uses the Angular CLI unit-test builder with Vitest and jsdom. Test files use the `*.spec.ts` naming convention and are colocated with the implementation they cover.

Run the suite:

```bash
npm ci
npx ng test --watch=false
```

Or:

```bash
npm test -- --watch=false
```

Run the production build:

```bash
npx ng build
```

## 2. Test inventory in the inspected source snapshot

The source archive contains 28 spec files and 49 individual `it()` cases.

### Core engine and service tests

| Spec file | Main areas covered |
|---|---|
| `round-robin.engine.spec.ts` | Fixture count, unique pairs, active-team filtering, BYE handling, duplicate IDs, insufficient teams, home/away balance |
| `resource-assignment.engine.spec.ts` | Resource availability, team/venue restrictions, overlap flags, malformed time, invalid coordinates, no-resource and search-limit cases |
| `schedule-validator.spec.ts` | Valid schedules, duplicate/missing pairings, incomplete assignments, validation counts and configured conflict allowances |
| `fairness.engine.spec.ts` | Home/away score, cancelled/unassigned fixtures, empty schedule and invalid coordinates |
| `local-search.optimizer.spec.ts` | Validity preservation, score non-decrease and invalid initial schedule behavior |
| `scheduling.engine.spec.ts` | Full sample generation, fixture uniqueness, insufficient active teams and repeated generation |
| `league-state.spec.ts` | CRUD/state behavior, duplicate IDs, persistence/reload, schedule invalidation and corrupted storage recovery |

### UI/component tests

The remaining component specs are smoke/creation tests for the root app, dashboard, dashboard widgets, configuration pages, fixture pages and child components, calendar, fairness report and shared components.

These tests confirm component instantiation; they should not be described as exhaustive interaction or end-to-end browser tests.

## 3. Reported verification status

The project owner reports the following latest local verification:

| Check | Reported result |
|---|---|
| Vitest/Angular unit tests | 28 spec files passed |
| Individual tests | 49 passed |
| Production build | Passed after dashboard stylesheet cleanup |
| Functional/browser verification | Completed by project owner |

These results are recorded from the owner's latest project update. They were not re-executed while preparing this documentation package.

## 4. Important test scenarios

The core tests exercise important edge cases:

- Fewer than two active teams.
- Odd and even team counts.
- Duplicate team identifiers and duplicate fixture pairings.
- Missing active dates, venues or slots.
- Team and venue unavailable dates/slots.
- Invalid time strings and zero/negative time intervals.
- Missing or out-of-range coordinates.
- Explicitly allowed team overlap and venue double-booking.
- Search-node limit exhaustion.
- Invalid or incomplete schedules.
- Empty schedule fairness.
- Cancelled and unassigned fixtures.
- Corrupt and structurally invalid localStorage values.
- Repeated schedule generation without appending duplicate fixtures.
- Optimizer must not accept an invalid candidate or lower the accepted score.

## 5. What the current suite does not prove

- Component creation tests are not full browser E2E coverage.
- The suite does not demonstrate multi-user concurrency or server persistence; neither is implemented.
- A successful sample schedule does not prove feasibility for every possible league configuration.
- The local-search tests do not prove global optimality.
- Haversine tests do not verify real road travel or traffic.
- Manual browser verification is useful but is not a substitute for automated end-to-end tests across browsers and viewport sizes.

## 6. Suggested future QA checklist

These are recommended manual checks, not claims of existing automated coverage:

- [ ] Load the app in a clean browser profile and confirm the sample league appears.
- [ ] Add, edit, deactivate and delete an unreferenced team.
- [ ] Add/edit a venue and change its availability.
- [ ] Change date and slot availability and confirm the generated schedule is invalidated.
- [ ] Generate a schedule and verify all fixtures have assignments.
- [ ] Refresh the browser and confirm state is restored.
- [ ] Change a scheduling constraint and confirm the old schedule is cleared.
- [ ] Filter fixtures by team, venue, date, round and status.
- [ ] Export filtered fixtures to CSV.
- [ ] Inspect the calendar and fairness report.
- [ ] Try an infeasible resource configuration and inspect the error state.
- [ ] Check mobile navigation, keyboard focus, skip link and not-found route.
