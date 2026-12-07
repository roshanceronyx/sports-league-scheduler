
/**
 * Sports League Match Scheduler
 * Core domain models
 *
 * Supports:
 * - Single round-robin scheduling
 * - Circle Method and BYE handling
 * - Constraint-based resource assignment
 * - Hard constraint validation
 * - Home/away optimization
 * - Travel distance calculation
 * - Fairness analytics
 */

// ============================================================
// ENUMS AND COMMON TYPES
// ============================================================

export type LeagueFormat = 'SINGLE_ROUND_ROBIN';

export type MatchStatus =
  | 'UNASSIGNED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED';

export type ValidationSeverity = 'ERROR' | 'WARNING' | 'INFO';

export type ValidationCategory =
  | 'DUPLICATE_FIXTURE'
  | 'SELF_MATCH'
  | 'TEAM_DAILY_CONFLICT'
  | 'TEAM_OVERLAP'
  | 'VENUE_DOUBLE_BOOKING'
  | 'INVALID_DATE'
  | 'INVALID_TIME_SLOT'
  | 'INVALID_VENUE'
  | 'TEAM_UNAVAILABLE'
  | 'VENUE_UNAVAILABLE'
  | 'INVALID_ASSIGNMENT'
  | 'FIXTURE_COUNT'
  | 'HOME_AWAY_IMBALANCE'
  | 'REST_DAY_IMBALANCE'
  | 'TRAVEL_DISTANCE';

export type ScheduleStatus =
  | 'NOT_GENERATED'
  | 'GENERATING'
  | 'VALID'
  | 'INVALID'
  | 'INFEASIBLE'
  | 'OPTIMIZED';

// ============================================================
// GEOGRAPHICAL MODELS
// ============================================================

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

// ============================================================
// TEAM MODEL
// ============================================================

export interface Team {
  id: string;
  name: string;
  shortName: string;
  city: string;

  location: GeoLocation;

  /**
   * Preferred home venue.
   * Used for home/away assignment and travel optimization.
   */
  homeVenueId: string;

  /**
   * Optional unavailable dates and slots.
   */
  unavailableDateIds: string[];
  unavailableSlotIds: string[];

  active: boolean;
}

// ============================================================
// VENUE MODEL
// ============================================================

export interface Venue {
  id: string;
  name: string;
  shortName: string;
  address: string;
  city: string;

  location: GeoLocation;

  capacity: number;
  surface: 'GRASS' | 'ARTIFICIAL' | 'INDOOR' | 'OTHER';

  facilities: string[];

  /**
   * Venue availability restrictions.
   */
  unavailableDateIds: string[];
  unavailableSlotIds: string[];

  active: boolean;
}

// ============================================================
// DATE AND TIME CONFIGURATION
// ============================================================

export interface ScheduleDate {
  id: string;

  /**
   * ISO date format: YYYY-MM-DD
   */
  date: string;

  label: string;
  active: boolean;
}

export interface TimeSlot {
  id: string;
  name: string;

  /**
   * 24-hour format: HH:mm
   */
  startTime: string;
  endTime: string;

  active: boolean;
}

// ============================================================
// MATCH AND FIXTURE MODELS
// ============================================================

export interface MatchResourceAssignment {
  dateId: string;
  date: string;

  venueId: string;
  slotId: string;

  startTime: string;
  endTime: string;
}

export interface Fixture {
  id: string;

  /**
   * Circle Method round number.
   */
  roundNumber: number;

  /**
   * Unique pair of participating teams.
   */
  homeTeamId: string;
  awayTeamId: string;

  /**
   * Null until the resource assignment algorithm
   * successfully assigns date, venue and time slot.
   */
  assignment: MatchResourceAssignment | null;

  status: MatchStatus;

  /**
   * Calculated geographical distance.
   */
  travelDistanceKm: number;

  createdAt: string;
}

// ============================================================
// LEAGUE CONFIGURATION
// ============================================================

export interface SchedulingConstraints {
  /**
   * Hard constraints.
   */
  maxMatchesPerTeamPerDay: number;
  allowSelfMatches: boolean;
  allowDuplicateFixtures: boolean;
  allowVenueDoubleBooking: boolean;
  allowTeamOverlappingMatches: boolean;

  /**
   * BYE is required internally for odd team counts.
   */
  supportBye: boolean;

  /**
   * Whether every fixture must have a resource assignment.
   */
  requireCompleteAssignment: boolean;
}

export interface OptimizationWeights {
  homeAwayBalance: number;
  travelDistance: number;
  restDayFairness: number;
  resourceUtilization: number;
}

export interface LeagueConfiguration {
  id: string;
  name: string;
  season: string;
  format: LeagueFormat;

  timezone: string;

  constraints: SchedulingConstraints;

  optimizationWeights: OptimizationWeights;

  /**
   * Optimization execution settings.
   */
  optimization: {
    maxIterations: number;
    maxBacktrackingNodes: number;
    maxRestarts: number;
  };
}

// ============================================================
// COMPLETE LEAGUE DATA
// ============================================================

export interface LeagueData {
  configuration: LeagueConfiguration;

  teams: Team[];
  venues: Venue[];

  availableDates: ScheduleDate[];
  timeSlots: TimeSlot[];

  fixtures: Fixture[];
}

// ============================================================
// ROUND-ROBIN GENERATION MODELS
// ============================================================

export interface RoundRobinPair {
  roundNumber: number;
  teamAId: string;
  teamBId: string;
}

export interface RoundRobinGenerationResult {
  rounds: RoundRobinPair[][];
  fixtures: RoundRobinPair[];

  totalTeams: number;
  totalFixtures: number;
  totalRounds: number;

  byeTeamIds: string[];
}

// ============================================================
// SCHEDULING ENGINE MODELS
// ============================================================

export interface ResourceCandidate {
  dateId: string;
  venueId: string;
  slotId: string;

  startTime: string;
  endTime: string;

  travelDistanceKm: number;
}

export interface SchedulingProgress {
  totalFixtures: number;
  assignedFixtures: number;
  remainingFixtures: number;

  exploredNodes: number;
  backtrackingCount: number;

  percentage: number;
}

export interface SchedulingResult {
  success: boolean;

  status: ScheduleStatus;

  fixtures: Fixture[];

  validation: ScheduleValidationResult;

  progress: SchedulingProgress;

  errorMessage?: string;

  optimizationScore: number;

  generatedAt: string;
  executionTimeMs: number;
}

// ============================================================
// VALIDATION MODELS
// ============================================================

export interface ValidationIssue {
  id: string;

  category: ValidationCategory;
  severity: ValidationSeverity;

  message: string;

  fixtureIds: string[];
  teamIds: string[];
  venueId?: string;

  date?: string;

  suggestion?: string;
}

export interface ScheduleValidationResult {
  valid: boolean;

  totalChecks: number;

  passedChecks: number;
  failedChecks: number;

  errors: ValidationIssue[];
  warnings: ValidationIssue[];

  validatedAt: string;
}

// ============================================================
// FAIRNESS ANALYTICS
// ============================================================

export interface TeamFairnessMetrics {
  teamId: string;
  teamName: string;

  totalMatches: number;

  homeMatches: number;
  awayMatches: number;

  homeAwayDifference: number;

  totalTravelDistanceKm: number;
  averageTravelDistanceKm: number;

  totalRestDays: number;
  averageRestDays: number;
  minimumRestDays: number;

  longestRestPeriod: number;

  fairnessScore: number;
}

export interface FairnessMetrics {
  totalFixtures: number;

  homeAwayBalanceScore: number;
  travelFairnessScore: number;
  restDayFairnessScore: number;
  resourceUtilizationScore: number;

  overallScore: number;

  totalTravelDistanceKm: number;
  averageTravelDistanceKm: number;

  teamMetrics: TeamFairnessMetrics[];
}

// ============================================================
// RESOURCE UTILIZATION ANALYTICS
// ============================================================

export interface ResourceUtilizationMetrics {
  totalAvailableResources: number;
  totalUsedResources: number;
  totalUnusedResources: number;

  utilizationPercentage: number;

  venueUtilization: {
    venueId: string;
    venueName: string;
    totalMatches: number;
    utilizationPercentage: number;
  }[];

  slotUtilization: {
    slotId: string;
    slotName: string;
    totalMatches: number;
    utilizationPercentage: number;
  }[];
}

// ============================================================
// SCHEDULE FILTERING
// ============================================================

export interface FixtureFilters {
  teamId: string | null;
  venueId: string | null;
  dateId: string | null;
  roundNumber: number | null;
  status: MatchStatus | 'ALL';
}

// ============================================================
// DASHBOARD STATISTICS
// ============================================================

export interface DashboardStatistics {
  totalTeams: number;
  totalVenues: number;

  totalFixtures: number;
  scheduledFixtures: number;
  unscheduledFixtures: number;

  completedFixtures: number;

  totalAvailableDates: number;
  totalTimeSlots: number;

  scheduleValid: boolean;

  fairnessScore: number;
}
