# LeagueFlow — Technical Interview Walkthrough

Use this guide to explain the actual implementation. Avoid claiming a backend, API, cloud database, road-routing integration, global optimization or full E2E suite.

## 1. Two-minute project introduction

“I built LeagueFlow, a client-side sports league match scheduler using Angular 22 and TypeScript. An administrator can manage teams, venues, dates and time-slot availability, generate a single round-robin schedule, inspect fixtures in table and calendar views, export CSV and review fairness metrics.

The interesting part is the scheduling core. I use the Circle Method to generate unique pairings, then a recursive backtracking allocator with the Minimum Remaining Values heuristic to assign dates, venues and time slots. A separate validator checks hard constraints. Finally, a bounded local-search optimizer tries valid resource swaps and home/away reversals when they improve the weighted fairness score.

The UI uses standalone Angular components and Signals. The state service persists the league and schedule in browser localStorage. There is no backend in this prototype.”

## 2. Architecture walkthrough

Explain the layers:

1. **Feature UI:** dashboard, teams, venues, availability, fixtures, calendar and fairness report.
2. **State service:** `LeagueStateService` owns writable Signals, exposes read-only signals and computed summaries, handles CRUD and localStorage.
3. **Domain models:** teams, venues, dates, slots, fixtures, constraints, results and metrics.
4. **Engine:** fixture generation → resource assignment → validation → local search → final validation.
5. **Persistence:** versioned localStorage record; restored successful schedules are revalidated.

A useful file tour:

- `src/app/app.routes.ts`
- `src/app/core/models/league.models.ts`
- `src/app/core/services/league-state.ts`
- `src/app/core/engine/round-robin.engine.ts`
- `src/app/core/engine/resource-assignment.engine.ts`
- `src/app/core/engine/schedule-validator.ts`
- `src/app/core/engine/local-search.optimizer.ts`
- `src/app/core/engine/fairness.engine.ts`
- `src/app/core/engine/haversine.util.ts`

## 3. Likely questions and strong answers

### Q1. Why did you use Angular standalone components?

**Answer:** “Standalone components let each page and reusable UI component declare its own dependencies. The route table can reference components directly without feature NgModules. That keeps the app's page-level structure easier to follow and reduces module boilerplate.”

### Q2. How is routing configured?

**Answer:** “The application calls `provideRouter(routes)` from `app.config.ts`. The route table maps dashboard, teams, venues, availability, fixtures, calendar and fairness paths to standalone components, redirects the empty path to dashboard and includes a wildcard not-found route.”

### Q3. How are Signals used?

**Answer:** “`LeagueStateService` owns Signals for configuration, teams, venues, dates, time slots, fixtures, validation and schedule status. It exposes read-only signal views so components consume state without mutating it directly. Computed signals derive active counts, fixture counts, validity and fairness summaries. Mutations go through service methods, which update state, invalidate stale schedules when needed and persist.”

### Q4. Why use a service instead of a global state library?

**Answer:** “The application is a focused client-side prototype with one central domain state. A singleton injectable service with Signals is enough to provide reactive state and derived values without adding a larger state-management dependency. If the application grows into multiple complex workflows or server synchronization, I would reassess that choice.”

### Q5. Explain the Circle Method.

**Answer:** “I take the active teams and arrange them in a list. If the count is odd, I add a virtual BYE. I keep one participant fixed, pair the positions from the ends inward, and rotate the remaining participants for each round. This creates every unordered pair once. The expected number of fixtures is n times n minus one divided by two. The code verifies the count and checks that no pair repeats.”

### Q6. How do you handle an odd number of teams?

**Answer:** “I add a virtual null participant. When a real team is paired with null, it is recorded as having a BYE rather than creating a fixture. For an odd number of real teams, each team gets one BYE across the generated rounds.”

### Q7. How do you balance home and away?

**Answer:** “The Circle Method decides the pairings. For each pairing, I compare the projected absolute home/away count differences for both possible orientations and choose the lower-cost orientation. If both costs are equal, I use a deterministic round and match index tie-break. It is a greedy balancing heuristic, not a global optimization guarantee.”

### Q8. What is MRV and why use it?

**Answer:** “Minimum Remaining Values chooses the unassigned fixture with the fewest currently feasible resource candidates. If a fixture has zero candidates, that branch can fail immediately. Assigning the most constrained fixture first helps expose conflicts earlier and can reduce unnecessary branching.”

### Q9. Why backtracking?

**Answer:** “A greedy first-fit assignment can paint itself into a corner: a resource choice for one fixture may leave another fixture with no valid date, venue or slot. Backtracking lets the search undo a previous choice and try the next candidate. The implementation bounds the search with `maxBacktrackingNodes` so it cannot search indefinitely.”

### Q10. What is the difference between a hard constraint and an optimization weight?

**Answer:** “A hard constraint determines whether a schedule is acceptable. Examples are team availability, required assignments, team daily match limits and venue booking conflicts. Fairness weights rank schedules that already satisfy hard constraints. I never use a high fairness score to excuse a hard-constraint violation.”

### Q11. How do you validate the schedule?

**Answer:** “`validateSchedule()` is separate from assignment and optimization. It checks the fixture set and each assignment, including duplicate pairings, self matches, assignment completeness, active resources, availability, team conflicts, venue conflicts and fixture count. The optimizer calls the validator before accepting each move and validates the final schedule again.”

### Q12. How is team overlap handled?

**Answer:** “The code checks whether a fixture shares either team with an already assigned fixture on the same date. It compares the time intervals using the overlap condition `startA < endB && startB < endA`. The configured overlap allowance controls whether an overlapping interval is rejected, while `maxMatchesPerTeamPerDay` remains an independent daily limit.”

### Q13. Explain the Haversine calculation.

**Answer:** “Haversine estimates great-circle distance between two latitude/longitude coordinates on a sphere. For a candidate venue, I add the home team's distance to the venue and the away team's distance to the venue. I use it as a lightweight travel estimate without an external routing dependency. It is not road distance or travel time.”

### Q14. How does fairness scoring work?

**Answer:** “I calculate four component scores: home/away balance, travel fairness, rest-day fairness and resource utilization. The overall score is the weighted average using the league configuration. In the sample, the weights are 35, 30, 25 and 10. For home/away, I don't penalize the unavoidable one-match difference when a team has an odd number of matches. Travel and rest fairness use dispersion across teams. Resource utilization measures used date/venue/slot combinations against the active combination pool.”

### Q15. What does the optimizer actually change?

**Answer:** “It tries swapping the complete resource assignments of two fixtures, then tries reversing the home/away orientation of individual fixtures if no swap improved the score. Each candidate must pass hard validation and strictly improve the score by a small epsilon. It accepts the first improvement and repeats until no improvement is found or `maxIterations` is reached.”

### Q16. Does the optimizer find the global optimum?

**Answer:** “No. It is a bounded first-improvement local search. It preserves validity and seeks score improvements, but it can stop at a local optimum. A global optimum would require a different optimization formulation or a more exhaustive search, which could be expensive.”

### Q17. What happens when the resource search reaches its node limit?

**Answer:** “The engine stops exploring and returns an unsuccessful/infeasible result with progress information and an error message. That means the configured search budget was exhausted; it does not prove that no feasible schedule exists.”

### Q18. How do you persist state?

**Answer:** “The service serializes a versioned state object to the browser key `sports-league-scheduler:v1`. On startup, it checks the structure before restoring it. If a saved result says it succeeded, I revalidate its fixtures against the restored league configuration before trusting that success. Corrupt or unsupported state is discarded.”

### Q19. What happens when a team or venue changes after schedule generation?

**Answer:** “The state service invalidates the generated schedule when relevant league configuration or resources change. This avoids showing a schedule as valid after its inputs have changed.”

### Q20. How did you test the project?

**Answer:** “The source contains 28 spec files and 49 test cases. The core tests cover round-robin pairing and BYEs, resource assignment and limits, validator behavior, fairness edge cases, optimizer validity, full scheduling and state persistence/corruption recovery. The UI specs are primarily component creation tests. I also manually verified the browser workflows. I distinguish these from a full automated E2E suite.”

## 4. Design trade-offs to discuss

| Topic | Current choice | Reason / limitation |
|---|---|---|
| State | Angular Signals in one service | Simple reactive model; no external store |
| Persistence | localStorage | Fast prototype; no multi-user sync |
| Pairings | Circle Method | Deterministic single round-robin |
| Assignment | MRV + recursive backtracking | Good for small constrained cases; combinatorial growth |
| Search limit | Configured node cap | Bounded execution; may stop before finding a solution |
| Travel | Haversine | No API or key; straight-line only |
| Optimization | First-improvement local search | Simple and validity-preserving; local optimum only |
| Tests | Unit/component tests | No full automated E2E suite in current source |

## 5. Limitations to be transparent about

- `maxRestarts` is present in configuration but unused by the current engine.
- The app has no backend, authentication, remote database or multi-user concurrency.
- Haversine is not road routing.
- Local search is not globally optimal.
- MRV/backtracking can be expensive as teams, dates, venues and slots grow.
- UI component tests mostly test creation; manual browser verification supplements them.
- The constraints and calendar-page folders contain scaffold components not wired into the current route table.

## 6. Possible follow-up improvements (describe as future work only)

- Add a backend API and database for durable shared league state.
- Add authentication and role-based permissions.
- Add road-network distance/time provider behind a travel-distance interface.
- Improve search with incremental candidate/conflict indexes, stronger pruning and measured performance limits.
- Add automated E2E tests for full browser workflows.
- Either implement restart-based search or remove the currently unused `maxRestarts` setting after a deliberate product decision.
- Add a schedule export/import format and deployment pipeline.

## 7. Closing statement

“The key design decision was separating fixture generation, resource assignment, validation and optimization. That makes the algorithm easier to reason about and test: generation guarantees pairings, assignment searches for resources, validation defines correctness, and optimization only accepts valid improvements. The current implementation is intentionally a self-contained front-end prototype, with clear limits around persistence, travel accuracy and optimization guarantees.”
