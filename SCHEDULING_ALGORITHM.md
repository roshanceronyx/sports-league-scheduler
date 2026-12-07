# Scheduling Algorithm — Implementation Notes

This document describes the algorithm currently implemented in `src/app/core/engine`.

## 1. End-to-end stages

`generateSchedule(league)` orchestrates five stages:

1. Generate single round-robin pairs.
2. Assign date, venue and time-slot resources.
3. Validate the initial assignment.
4. Improve fairness using local search.
5. Validate the final result and build a `SchedulingResult`.

Exceptions are converted into an `INVALID` result with a validation error. Resource search failure returns `INFEASIBLE`.

## 2. Circle Method round-robin generation

### Fixture count

For `n` active teams, a single round-robin requires:

\[
F = \frac{n(n-1)}{2}
\]

Each team meets every other team once.

### Rotation procedure

`generateRoundRobinFixtures()`:

1. Filters out inactive teams.
2. Requires at least two active teams and unique team IDs.
3. Adds a `null` virtual participant when the active team count is odd.
4. Fixes the first participant in the rotation.
5. Pairs the first and last remaining positions, then moves inward.
6. Rotates the non-fixed participants by moving the last participant to the front.
7. Records the real team paired with the virtual participant as the BYE team for that round.
8. Checks the generated fixture count and checks that no unordered pair repeats.

For an even number of teams, the number of rounds is `n - 1`; for an odd number, it is `n` after adding the virtual BYE. Each real team receives one BYE in an odd-team league.

### Home/away orientation

The pairings are produced by the Circle Method. For each real pair, the implementation compares the projected absolute home/away differences under both possible orientations. The lower-cost orientation is chosen; equal costs use `(roundIndex + matchIndex) % 2` as a deterministic tie-break.

This is a greedy balancing heuristic. It does not change which teams meet, and it is not a separate global optimization proof.

## 3. Resource candidate generation

For each unassigned fixture, `buildCandidates()` locates both active teams and builds candidate resources from:

- Active dates, sorted by ISO date.
- Active venues, preferring the home team's configured home venue, then venue ID.
- Active time slots, sorted by start time and slot ID.

A candidate is excluded when:

- Either team is unavailable on the date.
- The team daily-match limit is already reached.
- The venue is unavailable on the date.
- Either team or the venue is unavailable for the slot.
- The time string is not strict 24-hour `HH:mm`.
- The end time is not after the start time.
- It conflicts with an already assigned fixture under the configured team-overlap or venue-double-booking rules.
- The fixture's travel calculation is non-finite.

Time overlap uses half-open interval logic:

\[
start_A < end_B \quad \land \quad start_B < end_A
\]

Therefore adjacent slots such as 09:00–10:00 and 10:00–11:00 do not overlap.

### Candidate ordering

Candidates are sorted deterministically by:

1. Lower combined travel distance for both teams to the candidate venue.
2. Date ID.
3. Venue ID.
4. Slot ID.

The travel component is the sum of the Haversine distance from each team coordinate to the selected venue coordinate.

## 4. MRV and recursive backtracking

`assignResources()` searches for an assignment for every generated fixture.

At each recursive node:

1. For every remaining fixture, build the candidates currently feasible against assigned fixtures.
2. Select the fixture with the smallest candidate list (Minimum Remaining Values).
3. If any fixture has no candidates, the branch fails immediately.
4. Try the selected fixture's candidates in deterministic cost order.
5. Recurse with that fixture assigned.
6. If a deeper branch fails, backtrack and try the next candidate.

The search stops when all fixtures are assigned or when `maxBacktrackingNodes` is reached. A finite positive configured value is floored to an integer; invalid/non-positive values fall back to the default node cap of 100,000.

Progress includes total/assigned/remaining fixtures, explored nodes, backtracking count and percentage. Reaching the node limit is a bounded-search failure, not proof that no possible schedule exists.

## 5. Hard-constraint validation

`validateSchedule()` independently checks the fixture collection and its assignments. The categories in the domain model include:

- Duplicate fixture
- Self match
- Team daily conflict
- Team overlap
- Venue double booking
- Invalid date/time slot/venue
- Team or venue unavailable
- Invalid assignment
- Fixture count
- Home/away imbalance
- Rest-day imbalance
- Travel distance

Validation honors configured allowances for team overlap and venue double-booking. The maximum matches per team per day remains a separate limit.

The validator returns a structured result with `valid`, total/passed/failed checks, errors, warnings and validation timestamp. It does not mutate the supplied fixtures.

## 6. Local-search optimization

`optimizeSchedule()` first validates the initial fixtures. If they are invalid, it returns the original fixture list unchanged and does not attempt optimization.

For a valid initial schedule, the optimizer repeats up to `optimization.maxIterations`:

### Move A — swap assignments

For pairs of fixtures with assignments, it swaps their full assignment objects (date, venue, slot and times), recalculates travel distance, validates the candidate schedule and scores it. The first valid move that improves the score is accepted.

### Move B — reverse home/away

If no assignment swap improved the score during the iteration, it tries reversing home and away team IDs for individual fixtures. Each candidate's travel is recalculated, then it is validated and scored. The first valid improving move is accepted.

The loop stops when no improving move is found or the configured iteration limit is reached. A final validation is performed. If that final check unexpectedly fails, the original valid schedule is returned.

This is a deterministic first-improvement local search. It is bounded and does not guarantee a global optimum. The configured `maxRestarts` value is not currently used.

## 7. Haversine distance

`haversine.util.ts` calculates great-circle distance between latitude/longitude coordinates on a spherical Earth. It rejects missing, non-finite or out-of-range coordinates by returning `NaN`. Resource candidate generation excludes non-finite distances.

The assignment travel metric is:

\[
d(\text{home team},\text{venue}) + d(\text{away team},\text{venue})
\]

It is a straight-line geographic estimate, not a road route.

## 8. Fairness metrics

`calculateFairnessMetrics()` works with assigned fixtures that are not cancelled. It creates per-team metrics and four league component scores.

### Home/away balance

For each team, the implementation calculates home and away counts. An odd number of matches naturally creates a minimum difference of one; the score penalizes only the excess beyond that unavoidable remainder.

### Travel fairness

Each team's travel is the sum of its distance to the assigned venue for each scheduled fixture. The league component score is based on the standard deviation of team travel totals relative to the average travel total, then clamped to 0–100.

### Rest-day fairness

Match dates for each team are sorted. Rest days between consecutive matches are the calendar-day difference minus the match days, floored at zero. The league score penalizes standard deviation in teams' average rest days.

### Resource utilization

The implementation calculates the active date × active venue × active slot resource count and the number of distinct assigned date/venue/slot combinations used. Utilization percentage is used as the resource-utilization score and is clamped to 0–100.

### Overall score

The four component scores are combined using the configured weights. If there are no scheduled fixtures or the total weight is not positive, overall score is zero.

## 9. Complexity and practical limits

- Circle Method pairing generation is quadratic in the number of teams because the output itself contains \(O(n^2)\) fixtures.
- Resource assignment is a combinatorial search. MRV reduces branching in many cases, but worst-case search remains exponential; the node limit is essential.
- Candidate building scans configured dates, venues, slots and existing assignments. The optimizer repeatedly validates candidate schedules and can become expensive as fixture count grows.
- The current sample league is small and suitable for a client-side demonstration. Larger leagues should be benchmarked and may require stronger pruning, incremental conflict indexes or a server-side scheduling worker.
