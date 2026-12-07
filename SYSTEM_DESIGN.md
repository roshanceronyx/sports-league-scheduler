# LeagueFlow — System Design

## 1. Scope

LeagueFlow is a single-page Angular application for configuring and scheduling a single round-robin sports league. It is implemented as a browser-side application. The source contains no backend service, API gateway, remote database, authentication provider, message broker or external map/routing integration.

The main design priorities are deterministic fixture generation, explicit hard-constraint validation, bounded resource search, transparent fairness metrics and persistence of the user's league configuration in the browser.

## 2. Runtime architecture

```text
Browser
└── Angular standalone application
    ├── App shell
    │   ├── Header
    │   ├── Sidebar / mobile navigation
    │   └── Router outlet
    ├── Feature pages
    │   ├── Dashboard
    │   ├── Teams
    │   ├── Venues
    │   ├── Availability
    │   ├── Fixtures
    │   ├── Calendar
    │   └── Fairness report
    └── Core
        ├── LeagueStateService (Signals + computed state)
        ├── Domain models
        ├── Mock league data
        └── Scheduling engine
            ├── Circle Method fixture generator
            ├── MRV/backtracking resource assignment
            ├── Schedule validator
            ├── Local-search optimizer
            ├── Haversine distance utility
            └── Fairness metrics
```

## 3. UI and routing

The application bootstraps from `src/main.ts` and `app.config.ts`. `provideRouter(routes)` configures the route table. The root standalone `App` component imports the header, sidebar and `RouterOutlet`.

The route table exposes:

| Route | Component |
|---|---|
| `/dashboard` | `DashboardComponent` |
| `/teams` | `TeamManagement` |
| `/venues` | `VenueManagement` |
| `/availability` | `AvailabilityManagement` |
| `/fixtures` | `FixturesPage` |
| `/calendar` | `FixturesCalendar` |
| `/fairness` | `FairnessReport` |
| Unknown route | `NotFoundPage` |

The empty path redirects to `/dashboard`. Route titles are configured in the route definitions. Standalone components declare their own Angular and Material imports.

## 4. Domain model

The principal types are defined in `core/models/league.models.ts`.

- `LeagueConfiguration`: league identity, season, format, timezone, hard constraints, fairness weights and optimization limits.
- `Team`: name/code/city, coordinates, preferred home venue, unavailable date/slot IDs and active flag.
- `Venue`: address/city, coordinates, capacity, surface, facilities, unavailable date/slot IDs and active flag.
- `ScheduleDate` and `TimeSlot`: schedulable dates and time intervals.
- `Fixture`: round, home/away team IDs, optional resource assignment, status, travel distance and creation timestamp.
- `SchedulingResult`: success/status, fixtures, validation, search progress, optimization score, generation time and execution duration.
- `ScheduleValidationResult` and `ValidationIssue`: structured hard errors and warnings.
- `FairnessMetrics` and `TeamFairnessMetrics`: league and per-team measures.

## 5. State management and persistence

`LeagueStateService` is the application state boundary. It stores configuration, teams, venues, dates, time slots, fixtures, scheduling result, validation and status in Angular Signals. Read-only signal accessors are exposed to feature components. Derived counts, validity and fairness summaries use `computed`.

CRUD methods update the relevant signal, invalidate the current schedule when its inputs change, and persist the new state. Schedule generation takes a deep clone of the current league before invoking the engine, so the engine works against a consistent input snapshot.

Persistence uses the browser key `sports-league-scheduler:v1` and a versioned record containing:

- schema version and saved timestamp
- league data
- scheduling result
- validation result
- schedule status

On initialization, the service parses and structurally checks persisted data. If a persisted result claims success, its fixtures are revalidated against the restored league before the success state is restored. Unsupported or malformed state is discarded; the sample data remains the fallback. Storage access is guarded for environments where `localStorage` is unavailable.

This is local persistence only. There is no synchronization across browsers or devices.

## 6. Scheduling pipeline

```text
Current LeagueState
       |
       v
Round-robin generation
       |
       v
Resource candidate search
(MRV + recursive backtracking)
       |
       v
Initial hard-constraint validation
       |
       v
Local-search optimization
(resource swaps / home-away reversal)
       |
       v
Final hard-constraint validation
       |
       v
SchedulingResult
       |
       v
Signals + localStorage
```

### Phase 1 — Fixture generation

`generateRoundRobinFixtures()` filters to active teams and generates each unordered team pair once. A virtual BYE is added for odd team counts. Home/away orientation is greedily balanced without changing the Circle Method pairing structure.

### Phase 2 — Resource assignment

`assignResources()` creates candidate date/venue/slot triples and searches for a complete assignment. The search uses MRV and a configurable maximum number of explored nodes. If the search cannot produce a complete assignment within the search space or limit, the engine returns an infeasible result with progress and an explanatory message.

### Phase 3 — Validation

`validateSchedule()` checks the generated assignment against league rules. Validation is kept separate from generation and optimization so that candidate and final schedules can be checked independently.

### Phase 4 — Optimization

`optimizeSchedule()` tries resource assignment swaps and home/away reversals. Each proposed move must pass the validator and improve the weighted fairness score.

### Phase 5 — Final validation and result

The final schedule is validated again. A successful result returns status `OPTIMIZED`, fixtures, validation, search progress, fairness score and execution duration. Failure paths return `INFEASIBLE` or `INVALID` with diagnostics.

## 7. Hard constraints

The current model supports:

- At least two active teams for fixture generation.
- No self-matches when disallowed.
- No duplicate unordered fixtures when disallowed.
- Complete resource assignment when required.
- Active dates, venues and time slots.
- Team and venue unavailable dates and slots.
- Maximum matches per team per day.
- Team time-overlap allowance.
- Venue double-booking allowance.
- Valid date/slot/venue/team references.
- Valid time interval and finite geographic travel calculations.

The sample league config sets one match per team per day, disallows self-matches, duplicate fixtures, team overlaps and venue double-booking, enables BYEs and requires complete assignment.

## 8. Fairness and objective function

The score combines four component scores using the weights in `LeagueConfiguration.optimizationWeights`:

\[
S = \frac{w_h H + w_t T + w_r R + w_u U}{w_h+w_t+w_r+w_u}
\]

Where:

- \(H\): home/away balance score
- \(T\): travel fairness score
- \(R\): rest-day fairness score
- \(U\): resource utilization score
- \(w_h,w_t,w_r,w_u\): configured weights

The sample uses 35 / 30 / 25 / 10. Empty schedules return an overall score of zero.

## 9. Technology and dependency boundaries

- Angular and TypeScript provide the UI and application logic.
- Angular Material provides selected form, table, dialog and navigation controls.
- RxJS is available for Angular integrations and subscriptions used by UI components.
- Browser APIs used by the app include `localStorage`, Blob/object URLs for CSV export, and browser crypto UUID generation where available.
- No runtime backend dependency is configured in `package.json`.

## 10. Design trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| Client-side state | Simple setup and demo; no server needed | No cross-device sync, auth or shared data |
| Signals | Fine-grained reactive state and derived values | State is owned by one service; no external store |
| Circle Method | Efficient and deterministic pairing structure | Only single round-robin format is modeled |
| MRV/backtracking | Prioritizes the most constrained fixture | Search can grow rapidly; node limit bounds work |
| Haversine | Fast, dependency-free geographic estimate | Not road distance or travel time |
| Local search | Improves an already valid schedule while retaining hard validity | No global-optimum guarantee |
| localStorage | Easy persistence for a prototype | Browser quota, manual clearing and no multi-user consistency |

## 11. Known implementation gaps

- `maxRestarts` exists in the configuration type and sample data but is not currently used by the engine.
- The `constraints` and `calendar-page` directories contain scaffold components that are not wired into the active route table. The active calendar route is `FixturesCalendar`.
- No server-side validation or persistence exists.
- No real road-network distance provider exists.
