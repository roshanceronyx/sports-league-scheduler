# LeagueFlow — Sports League Match Scheduler

LeagueFlow is a client-side sports league scheduling application built with Angular. It helps a league administrator configure teams, venues and availability, generate a single round-robin fixture list, assign match resources, validate hard constraints, and review schedule fairness.

The project is a front-end prototype: league data and generated schedules are held in browser `localStorage`. It does not include a backend, authentication, a hosted database, or external mapping/routing services.

## Objectives

- Generate every pairing exactly once for a single round-robin league.
- Support odd team counts through a virtual BYE participant.
- Assign active dates, venues and time slots while respecting configured availability and conflict rules.
- Reject schedules that violate hard constraints.
- Report home/away, straight-line travel, rest-day and resource-utilization metrics.
- Persist configuration and results locally in the browser.

## Features

- **Dashboard:** league summary, schedule status, fairness overview, recent fixtures and guarded sample/reset/regenerate actions.
- **Team management:** create, edit, activate/deactivate and delete teams; store team coordinates and preferred home venue.
- **Venue management:** manage venue details, coordinates, capacity, surface, facilities and availability.
- **Availability management:** configure active dates/time slots and team/venue unavailability.
- **Fixture generation:** deterministic single round-robin Circle Method with virtual BYEs for odd team counts.
- **Resource assignment:** recursive backtracking with Minimum Remaining Values (MRV), deterministic candidate ordering and a configurable node cap.
- **Validation:** checks fixture completeness, assignments, availability, duplicate/self fixtures, daily limits, team overlap and venue double-booking according to configuration.
- **Fixture views:** search/filter fixtures, tabular presentation, calendar presentation and CSV export.
- **Fairness report:** league and team metrics for home/away balance, straight-line travel, rest days and resource utilization.
- **Local persistence:** versioned browser storage with structural checks and revalidation of restored successful schedules.
- **Responsive shell:** desktop navigation, mobile navigation, skip link, focus styles and a not-found route.

## Technology stack

| Area | Implementation |
|---|---|
| UI framework | Angular 22, standalone components |
| Language | TypeScript |
| UI components | Angular Material and custom SCSS |
| Reactive state | Angular Signals and `computed` |
| Routing | Angular Router |
| Forms | Reactive Forms and template-driven forms where used |
| Async/reactive utilities | RxJS |
| Persistence | Browser `localStorage` |
| Unit tests | Angular CLI unit-test builder with Vitest and jsdom |
| Build | Angular application builder |

## Architecture

The application is organized around a small domain core and feature-oriented UI.

```text
src/
├── app/
│   ├── core/
│   │   ├── data/          # Fictional sample league
│   │   ├── engine/        # Fixture generation, assignment, validation,
│   │   │                  # optimization, distance and fairness
│   │   ├── models/        # League, team, venue, fixture and result types
│   │   └── services/      # Signal state, CRUD, persistence and orchestration
│   ├── features/
│   │   ├── dashboard/
│   │   ├── configuration/
│   │   │   ├── teams/
│   │   │   ├── venues/
│   │   │   └── availability/
│   │   ├── fixtures/
│   │   ├── calendar/
│   │   ├── fairness-report/
│   │   └── not-found/
│   ├── shared/
│   │   └── components/    # Header, sidebar, dialogs, empty/loading states
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── app.ts
├── main.ts
└── styles.scss
```

### Main scheduling flow

1. `LeagueStateService.generateSchedule()` takes a deep copy of the current league state.
2. `generateRoundRobinFixtures()` creates the single round-robin pairings.
3. `assignResources()` searches for a date, venue and time slot for every fixture.
4. `validateSchedule()` verifies the assigned result against hard constraints.
5. `optimizeSchedule()` tries valid resource swaps and home/away reversals that improve the weighted fairness score.
6. The engine validates the final result and returns fixtures, status, progress, score and execution time.
7. The state service stores the result in Signals and persists it to `localStorage`.

## Scheduling algorithm

### Fixture generation

For `n` active teams, the single round-robin fixture count is:

\[
\frac{n(n-1)}{2}
\]

The Circle Method arranges teams around a circle, fixes one participant and rotates the remaining participants each round. With an odd number of teams, a virtual `BYE` is added. The real team paired with the BYE has no fixture in that round.

Home/away orientation is selected greedily while preserving the Circle Method pairings. The engine compares the projected home/away count differences for the two possible orientations and uses a deterministic tie-break.

### Resource assignment

For each fixture, the engine builds candidates from active dates, venues and time slots. It excludes candidates that violate team or venue availability, invalid time intervals, daily match limits, configured overlap rules, venue booking rules or valid-coordinate requirements.

The recursive search uses MRV: it selects the remaining fixture with the fewest currently feasible candidates. Candidates are tried in deterministic order, prioritizing lower combined straight-line travel distance and then stable date/venue/slot ordering. Search is bounded by `maxBacktrackingNodes`.

### Optimization

The local-search phase tries two move types:

- Swap the complete date/venue/slot assignments of two fixtures.
- Reverse the home and away teams for one fixture.

Each candidate is revalidated. A move is accepted only when it remains valid and improves the weighted fairness score. This is a bounded first-improvement local search, not a proof of global optimality.

See [SCHEDULING_ALGORITHM.md](SCHEDULING_ALGORITHM.md) for implementation details.

## Hard constraints and fairness

Hard constraints include valid active participants/resources, no self-fixtures when disallowed, no duplicate pairings when disallowed, team and venue availability, required assignment completeness, maximum matches per team per day, team time overlap and venue double-booking according to configuration.

Fairness is a weighted score based on:

- Home/away balance
- Straight-line travel distance distribution
- Average rest-day distribution
- Resource utilization

The sample configuration uses weights of 35%, 30%, 25% and 10% respectively. These are configurable values, not fixed universal weights.

## Installation and setup

### Requirements

Use a Node.js version supported by the installed Angular 22 toolchain. The Angular 22.3 toolchain used for this project declares support for Node `^22.22.3 || ^24.15.0 || >=26.0.0`. Use a current npm version compatible with the lockfile.

### Install

```bash
git clone https://github.com/<your-username>/<your-repository>.git
cd <your-repository>
npm ci
```

### Run locally

```bash
npm start
```

Open `http://localhost:4200/`.

### Build

```bash
npm run build
```

### Tests

```bash
npm test -- --watch=false
```

The direct Angular CLI equivalent is:

```bash
npx ng test --watch=false
```

For a development build that rebuilds on changes:

```bash
npm run watch
```

## Try the sample league

The initial sample is **Pune Premier Sports League (2026–2027)**. It contains fictional teams and venues around Pune. On the dashboard, use the sample/reset action if you want to restore the starter dataset, then generate the schedule.

The sample currently defines six teams, four venues, ten available dates and three time slots. Six teams produce 15 single round-robin fixtures. Changes made in the app are stored in this browser's local storage; clearing browser site data removes that local state.

## Screenshots

Add current screenshots from the running application in this section. Suggested captures:

| Screenshot | Suggested file |
|---|---|
| Dashboard and schedule status | `docs/screenshots/dashboard.png` |
| Team management | `docs/screenshots/teams.png` |
| Venue and availability configuration | `docs/screenshots/venues-availability.png` |
| Fixtures table and filters | `docs/screenshots/fixtures.png` |
| Calendar view | `docs/screenshots/calendar.png` |
| Fairness report | `docs/screenshots/fairness.png` |

Screenshots are intentionally placeholders; no screenshots are included in this documentation package.

## Testing

The repository includes 28 spec files and 49 `it()` test cases in the inspected source snapshot. Coverage includes core engine and state-service behavior plus component creation tests. The latest local test run reported by the project owner passed all 28 spec files and 49 tests.

See [TESTING.md](TESTING.md) for the test inventory and verification notes.

## Known limitations

- This is a client-only application. There is no backend API, server persistence, authentication, authorization or multi-user collaboration.
- `localStorage` is browser/device-specific and is not a substitute for durable server storage or concurrent multi-user consistency.
- Travel distance uses Haversine straight-line distance between stored coordinates. It is not road distance, route duration or traffic-aware travel.
- The optimizer is a bounded local search. It may stop at a local optimum and does not guarantee a globally optimal schedule.
- Resource assignment is a bounded recursive search. A node-limit result means the search budget was exhausted; it does not prove that no feasible schedule exists.
- The configured `maxRestarts` value is present in the domain configuration but is not consumed by the current scheduling/optimization implementation.
- The constraints and calendar placeholder feature folders contain scaffold components not exposed by the current route table. The active calendar route uses the fixtures calendar component.
- Fairness scores are heuristic indicators based on the current implementation and configured weights; they should not be interpreted as official league policy or objective measures of competitive fairness.

## Project documentation

- [System design](SYSTEM_DESIGN.md)
- [Scheduling algorithm](SCHEDULING_ALGORITHM.md)
- [Testing](TESTING.md)
- [Portfolio and resume copy](PORTFOLIO.md)
- [Interview preparation](INTERVIEW_PREP.md)


## Application Screenshots

### Dashboard
![Dashboard](screenshots/dashboard-1.jpg)

### Team Management
![Teams](screenshots/teams-1.jpg)

### Fixtures
![Fixtures](screenshots/fixtures-1.jpg)

### Calendar
![Calendar](screenshots/calendar-1.jpg)

### Fairness Report
![Fairness](screenshots/fairness-1.jpg)
