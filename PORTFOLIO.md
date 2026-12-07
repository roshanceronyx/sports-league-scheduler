# Portfolio, GitHub and Resume Copy

## Portfolio project description

### LeagueFlow — Sports League Match Scheduler

Built a responsive Angular application that helps league administrators configure teams, venues and availability, generate single round-robin fixtures, assign match resources and review schedule fairness.

The scheduling core uses the Circle Method to generate unique fixtures, including virtual BYEs for odd team counts. A recursive backtracking resource allocator applies the Minimum Remaining Values (MRV) heuristic to assign dates, venues and time slots while respecting configured availability and conflict rules. A separate validator checks hard constraints, and a bounded local-search optimizer explores resource swaps and home/away reversals to improve weighted fairness metrics.

The application uses Angular standalone components, Signals for reactive state, Angular Material, TypeScript and browser localStorage. It includes team/venue/availability management, fixture filtering, calendar presentation, CSV export, fairness analytics and responsive navigation.

**Repository:** `<your GitHub repository URL>`  
**Live demo:** Not currently deployed.

## GitHub repository description

Angular 22 sports league scheduler with Circle Method fixtures, MRV/backtracking resource assignment, hard-constraint validation and fairness optimization.

## Suggested repository topics

`angular` `typescript` `sports-scheduling` `round-robin` `backtracking` `constraint-satisfaction` `signals` `angular-material`

## Resume-ready project entry

**LeagueFlow — Sports League Match Scheduler | Angular 22, TypeScript, Angular Material**

- Developed a responsive Angular application for team, venue and availability management, single round-robin fixture generation, calendar viewing and CSV export.
- Implemented deterministic Circle Method fixture generation with virtual BYE handling and greedy home/away balancing.
- Built a recursive MRV/backtracking resource allocator to assign dates, venues and time slots under configurable availability and conflict constraints.
- Added independent hard-constraint validation and a bounded local-search optimizer using resource swaps and home/away reversals.
- Implemented fairness analytics for home/away balance, Haversine-based straight-line travel, rest days and resource utilization.
- Managed application state with Angular Signals and persisted versioned league data in browser localStorage.
- Added 49 unit tests across 28 spec files for scheduling engines, validation, state persistence and component creation.

Use the final bullet only if the 49-test result remains the verified result you report. The test count is based on the inspected source snapshot and latest owner-reported run.

## LinkedIn project description

LeagueFlow is an Angular-based sports league match scheduler I built to explore scheduling algorithms and constraint-based resource allocation.

It generates single round-robin fixtures using the Circle Method, handles odd team counts with BYEs, and assigns dates, venues and time slots using a recursive backtracking search with the MRV heuristic. The app validates hard constraints and applies a bounded local-search strategy to improve home/away, travel, rest-day and resource-utilization fairness.

Built with Angular 22, TypeScript, Angular Material and Signals, with browser localStorage persistence. The project includes team, venue and availability management, fixture filtering, calendar views, CSV export and fairness reporting.

## GitHub publishing checklist

- [ ] Create a new public repository on GitHub without auto-generating a README, license or `.gitignore` (the local project already has these).
- [ ] Review the final local changes and confirm no credentials, personal data, build output or `node_modules` are staged.
- [ ] Add a project screenshot to `docs/screenshots/` and update the README screenshot section.
- [ ] Confirm repository visibility and repository name.
- [ ] Run the build and test commands one final time.
- [ ] Commit and push only after reviewing the staged diff.
