
import { Injectable, computed, signal } from '@angular/core';

import type {
    DashboardStatistics,
    FairnessMetrics,
    Fixture,
    LeagueConfiguration,
    LeagueData,
    MatchStatus,
    ScheduleDate,
    ScheduleStatus,
    ScheduleValidationResult,
    SchedulingResult,
    Team,
    TimeSlot,
    ValidationIssue,
    Venue
} from '../models/league.models';

import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';

import {
    generateSchedule as runSchedulingEngine
} from '../engine/scheduling.engine';

import {
    validateSchedule
} from '../engine/schedule-validator';

import {
    calculateFairnessMetrics
} from '../engine/fairness.engine';

// ============================================================
// SERVICE-LEVEL VIEW MODELS
// ============================================================

export interface TeamAvailabilitySummary {
    teamId: string;
    teamName: string;
    active: boolean;

    availableDates: number;
    unavailableDates: number;

    availableTimeSlots: number;
    unavailableTimeSlots: number;
}

export interface VenueAvailabilitySummary {
    venueId: string;
    venueName: string;
    active: boolean;

    availableDates: number;
    unavailableDates: number;

    availableTimeSlots: number;
    unavailableTimeSlots: number;
}

// ============================================================
// LOCAL STORAGE MODELS
// ============================================================

interface PersistedLeagueState {
    version: number;
    savedAt: string;

    league: LeagueData;

    schedulingResult: SchedulingResult | null;

    validation: ScheduleValidationResult;

    scheduleStatus: ScheduleStatus;
}

// ============================================================
// STORAGE CONFIGURATION
// ============================================================

const STORAGE_KEY = 'sports-league-scheduler:v1';

const STORAGE_VERSION = 1;

// ============================================================
// VALIDATION HELPERS
// ============================================================

function isRecord(
    value: unknown
): value is Record<string, unknown> {
    return (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
    );
}

function isLeagueData(value: unknown): value is LeagueData {
    if (!isRecord(value)) {
        return false;
    }

    return (
        isRecord(value['configuration']) &&
        Array.isArray(value['teams']) &&
        Array.isArray(value['venues']) &&
        Array.isArray(value['availableDates']) &&
        Array.isArray(value['timeSlots']) &&
        Array.isArray(value['fixtures'])
    );
}

function isSchedulingResult(
    value: unknown
): value is SchedulingResult {

    if (!isRecord(value)) {
        return false;
    }

    return (
        typeof value['success'] === 'boolean' &&
        typeof value['status'] === 'string' &&
        Array.isArray(value['fixtures']) &&
        isRecord(value['validation']) &&
        typeof value['validation']['valid'] === 'boolean' &&
        isRecord(value['progress']) &&
        typeof value['optimizationScore'] === 'number' &&
        typeof value['generatedAt'] === 'string' &&
        typeof value['executionTimeMs'] === 'number'
    );
}

/**
 * Creates a JSON-safe deep copy of domain data.
 */
function deepClone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Initial state before a schedule has been generated.
 */
function createEmptyValidation(): ScheduleValidationResult {
    return {
        valid: false,
        totalChecks: 0,
        passedChecks: 0,
        failedChecks: 0,
        errors: [],
        warnings: [],
        validatedAt: new Date().toISOString()
    };
}

// ============================================================
// LEAGUE STATE SERVICE
// ============================================================

@Injectable({
    providedIn: 'root'
})
export class LeagueStateService {

    // ==========================================================
    // PRIVATE WRITABLE SIGNALS
    // ==========================================================

    private readonly _configuration =
        signal<LeagueConfiguration>(
            deepClone(MOCK_LEAGUE_DATA.configuration)
        );

    private readonly _teams =
        signal<Team[]>(
            deepClone(MOCK_LEAGUE_DATA.teams)
        );

    private readonly _venues =
        signal<Venue[]>(
            deepClone(MOCK_LEAGUE_DATA.venues)
        );

    private readonly _availableDates =
        signal<ScheduleDate[]>(
            deepClone(MOCK_LEAGUE_DATA.availableDates)
        );

    private readonly _timeSlots =
        signal<TimeSlot[]>(
            deepClone(MOCK_LEAGUE_DATA.timeSlots)
        );

    private readonly _fixtures =
        signal<Fixture[]>([]);

    private readonly _schedulingResult =
        signal<SchedulingResult | null>(null);

    private readonly _validation =
        signal<ScheduleValidationResult>(
            createEmptyValidation()
        );

    private readonly _scheduleStatus =
        signal<ScheduleStatus>('NOT_GENERATED');

    // ==========================================================
    // PUBLIC READ-ONLY SIGNALS
    // ==========================================================

    readonly configuration = this._configuration.asReadonly();

    readonly teams = this._teams.asReadonly();

    readonly venues = this._venues.asReadonly();

    readonly availableDates = this._availableDates.asReadonly();

    readonly timeSlots = this._timeSlots.asReadonly();

    readonly fixtures = this._fixtures.asReadonly();

    readonly schedulingResult =
        this._schedulingResult.asReadonly();

    readonly validation = this._validation.asReadonly();

    readonly scheduleStatus =
        this._scheduleStatus.asReadonly();

    // ==========================================================
    // COMPUTED PROPERTIES
    // ==========================================================

    readonly activeTeamsCount = computed(
        () => this._teams().filter(team => team.active).length
    );

    readonly activeVenuesCount = computed(
        () => this._venues().filter(venue => venue.active).length
    );

    readonly totalFixtures = computed(
        () => this._fixtures().length
    );

    readonly scheduledFixtures = computed(
        () =>
            this._fixtures().filter(
                fixture =>
                    fixture.assignment !== null &&
                    fixture.status !== 'CANCELLED'
            ).length
    );

    readonly pendingFixtures = computed(
        () =>
            this._fixtures().filter(
                fixture =>
                    fixture.assignment === null &&
                    fixture.status !== 'CANCELLED'
            ).length
    );

    readonly completedFixtures = computed(
        () =>
            this._fixtures().filter(
                fixture => fixture.status === 'COMPLETED'
            ).length
    );

    readonly isScheduleValid = computed(
        () =>
            this._fixtures().length > 0 &&
            this._validation().valid
    );

    readonly fairnessMetrics = computed<FairnessMetrics | null>(
        () => {

            const fixtures = this._fixtures();

            if (fixtures.length === 0) {
                return null;
            }

            return calculateFairnessMetrics(
                this.getLeagueData(),
                fixtures
            );
        }
    );

    readonly overallFairnessScore = computed(
        () => this.fairnessMetrics()?.overallScore ?? 0
    );

    readonly teamAvailabilitySummaries =
        computed<TeamAvailabilitySummary[]>(() => {

            const teams = this._teams();

            const dates = this._availableDates().filter(
                date => date.active
            );

            const slots = this._timeSlots().filter(
                slot => slot.active
            );

            return teams.map(team => {

                const unavailableDates =
                    team.unavailableDateIds.filter(
                        id => dates.some(date => date.id === id)
                    ).length;

                const unavailableSlots =
                    team.unavailableSlotIds.filter(
                        id => slots.some(slot => slot.id === id)
                    ).length;

                return {
                    teamId: team.id,

                    teamName: team.name,

                    active: team.active,

                    availableDates:
                        dates.length - unavailableDates,

                    unavailableDates,

                    availableTimeSlots:
                        slots.length - unavailableSlots,

                    unavailableTimeSlots: unavailableSlots
                };
            });
        });

    readonly venueAvailabilitySummaries =
        computed<VenueAvailabilitySummary[]>(() => {

            const venues = this._venues();

            const dates = this._availableDates().filter(
                date => date.active
            );

            const slots = this._timeSlots().filter(
                slot => slot.active
            );

            return venues.map(venue => {

                const unavailableDates =
                    venue.unavailableDateIds.filter(
                        id => dates.some(date => date.id === id)
                    ).length;

                const unavailableSlots =
                    venue.unavailableSlotIds.filter(
                        id => slots.some(slot => slot.id === id)
                    ).length;

                return {

                    venueId: venue.id,

                    venueName: venue.name,

                    active: venue.active,

                    availableDates:
                        dates.length - unavailableDates,

                    unavailableDates,

                    availableTimeSlots:
                        slots.length - unavailableSlots,

                    unavailableTimeSlots: unavailableSlots
                };
            });
        });

    readonly dashboardStatistics =
        computed<DashboardStatistics>(() => ({

            totalTeams: this._teams().length,

            totalVenues: this._venues().length,

            totalFixtures: this.totalFixtures(),

            scheduledFixtures: this.scheduledFixtures(),

            unscheduledFixtures: this.pendingFixtures(),

            completedFixtures: this.completedFixtures(),

            totalAvailableDates:
                this._availableDates().filter(date => date.active).length,

            totalTimeSlots:
                this._timeSlots().filter(slot => slot.active).length,

            scheduleValid: this.isScheduleValid(),

            fairnessScore: this.overallFairnessScore()
        }));

    // ==========================================================
    // CONSTRUCTOR
    // ==========================================================

    constructor() {
        this.loadFromStorage();
    }

    // ==========================================================
    // LEAGUE DATA ACCESS
    // ==========================================================

    /**
     * Returns a complete league snapshot for the engine.
     */
    getLeagueData(): LeagueData {

        return {
            configuration: this._configuration(),

            teams: this._teams(),

            venues: this._venues(),

            availableDates: this._availableDates(),

            timeSlots: this._timeSlots(),

            fixtures: this._fixtures()
        };
    }

    /**
     * Updates configuration and invalidates an old schedule.
     */
    updateConfiguration(
        configuration: LeagueConfiguration
    ): void {

        this._configuration.set(
            deepClone(configuration)
        );

        this.invalidateSchedule();

        this.persist();
    }

    // ==========================================================
    // TEAM CRUD
    // ==========================================================

    addTeam(team: Team): boolean {

        if (this._teams().some(item => item.id === team.id)) {
            return false;
        }

        this._teams.update(teams => [
            ...teams,
            deepClone(team)
        ]);

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    updateTeam(team: Team): boolean {

        if (!this._teams().some(item => item.id === team.id)) {
            return false;
        }

        this._teams.update(teams =>
            teams.map(item =>
                item.id === team.id
                    ? deepClone(team)
                    : item
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    deleteTeam(teamId: string): boolean {

        const referenced = this._fixtures().some(
            fixture =>
                fixture.homeTeamId === teamId ||
                fixture.awayTeamId === teamId
        );

        if (referenced) {
            return false;
        }

        const exists = this._teams().some(
            team => team.id === teamId
        );

        if (!exists) {
            return false;
        }

        this._teams.update(teams =>
            teams.filter(team => team.id !== teamId)
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    setTeamActive(
        teamId: string,
        active: boolean
    ): boolean {

        const team = this._teams().find(
            item => item.id === teamId
        );

        if (!team) {
            return false;
        }

        this._teams.update(teams =>
            teams.map(item =>
                item.id === teamId
                    ? { ...item, active }
                    : item
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    // ==========================================================
    // VENUE CRUD
    // ==========================================================

    addVenue(venue: Venue): boolean {

        if (this._venues().some(item => item.id === venue.id)) {
            return false;
        }

        this._venues.update(venues => [
            ...venues,
            deepClone(venue)
        ]);

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    updateVenue(venue: Venue): boolean {

        if (!this._venues().some(item => item.id === venue.id)) {
            return false;
        }

        this._venues.update(venues =>
            venues.map(item =>
                item.id === venue.id
                    ? deepClone(venue)
                    : item
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    deleteVenue(venueId: string): boolean {

        const referencedByFixture = this._fixtures().some(
            fixture =>
                fixture.assignment?.venueId === venueId
        );

        const referencedAsHomeVenue = this._teams().some(
            team => team.homeVenueId === venueId
        );

        if (referencedByFixture || referencedAsHomeVenue) {
            return false;
        }

        const exists = this._venues().some(
            venue => venue.id === venueId
        );

        if (!exists) {
            return false;
        }

        this._venues.update(venues =>
            venues.filter(venue => venue.id !== venueId)
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    setVenueActive(
        venueId: string,
        active: boolean
    ): boolean {

        if (!this._venues().some(item => item.id === venueId)) {
            return false;
        }

        this._venues.update(venues =>
            venues.map(item =>
                item.id === venueId
                    ? { ...item, active }
                    : item
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    // ==========================================================
    // DATE CRUD
    // ==========================================================

    addDate(date: ScheduleDate): boolean {

        if (
            this._availableDates().some(
                item =>
                    item.id === date.id ||
                    item.date === date.date
            )
        ) {
            return false;
        }

        this._availableDates.update(dates => [
            ...dates,
            deepClone(date)
        ]);

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    updateDate(date: ScheduleDate): boolean {

        if (!this._availableDates().some(
            item => item.id === date.id
        )) {
            return false;
        }

        if (this._availableDates().some(
            item =>
                item.id !== date.id &&
                item.date === date.date
        )) {
            return false;
        }

        this._availableDates.update(dates =>
            dates.map(item =>
                item.id === date.id
                    ? deepClone(date)
                    : item
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    deleteDate(dateId: string): boolean {

        const referenced = this._fixtures().some(
            fixture =>
                fixture.assignment?.dateId === dateId
        );

        if (referenced) {
            return false;
        }

        const exists = this._availableDates().some(
            date => date.id === dateId
        );

        if (!exists) {
            return false;
        }

        this._availableDates.update(dates =>
            dates.filter(date => date.id !== dateId)
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    // ==========================================================
    // TIME SLOT CRUD
    // ==========================================================

    addTimeSlot(slot: TimeSlot): boolean {

        if (
            this._timeSlots().some(
                item =>
                    item.id === slot.id ||
                    item.name === slot.name
            )
        ) {
            return false;
        }

        this._timeSlots.update(slots => [
            ...slots,
            deepClone(slot)
        ]);

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    updateTimeSlot(slot: TimeSlot): boolean {

        if (!this._timeSlots().some(
            item => item.id === slot.id
        )) {
            return false;
        }

        if (this._timeSlots().some(
            item =>
                item.id !== slot.id &&
                item.name === slot.name
        )) {
            return false;
        }

        this._timeSlots.update(slots =>
            slots.map(item =>
                item.id === slot.id
                    ? deepClone(slot)
                    : item
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    deleteTimeSlot(slotId: string): boolean {

        const referenced = this._fixtures().some(
            fixture =>
                fixture.assignment?.slotId === slotId
        );

        if (referenced) {
            return false;
        }

        const exists = this._timeSlots().some(
            slot => slot.id === slotId
        );

        if (!exists) {
            return false;
        }

        this._timeSlots.update(slots =>
            slots.filter(slot => slot.id !== slotId)
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    // ==========================================================
    // TEAM AVAILABILITY
    // ==========================================================

    configureTeamAvailability(
        teamId: string,
        unavailableDateIds: string[],
        unavailableSlotIds: string[]
    ): boolean {

        const teamExists = this._teams().some(
            team => team.id === teamId
        );

        if (!teamExists) {
            return false;
        }

        const validDates = new Set(
            this._availableDates().map(date => date.id)
        );

        const validSlots = new Set(
            this._timeSlots().map(slot => slot.id)
        );

        if (
            unavailableDateIds.some(id => !validDates.has(id)) ||
            unavailableSlotIds.some(id => !validSlots.has(id))
        ) {
            return false;
        }

        this._teams.update(teams =>
            teams.map(team =>
                team.id === teamId
                    ? {
                        ...team,
                        unavailableDateIds: [...new Set(unavailableDateIds)],
                        unavailableSlotIds: [...new Set(unavailableSlotIds)]
                    }
                    : team
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    // ==========================================================
    // VENUE AVAILABILITY
    // ==========================================================

    configureVenueAvailability(
        venueId: string,
        unavailableDateIds: string[],
        unavailableSlotIds: string[]
    ): boolean {

        const venueExists = this._venues().some(
            venue => venue.id === venueId
        );

        if (!venueExists) {
            return false;
        }

        const validDates = new Set(
            this._availableDates().map(date => date.id)
        );

        const validSlots = new Set(
            this._timeSlots().map(slot => slot.id)
        );

        if (
            unavailableDateIds.some(id => !validDates.has(id)) ||
            unavailableSlotIds.some(id => !validSlots.has(id))
        ) {
            return false;
        }

        this._venues.update(venues =>
            venues.map(venue =>
                venue.id === venueId
                    ? {
                        ...venue,
                        unavailableDateIds: [...new Set(unavailableDateIds)],
                        unavailableSlotIds: [...new Set(unavailableSlotIds)]
                    }
                    : venue
            )
        );

        this.invalidateSchedule();

        this.persist();

        return true;
    }

    // ==========================================================
    // SCHEDULING ENGINE INTEGRATION
    // ==========================================================

    /**
     * Generates a schedule using the existing scheduling engine.
     *
     * No fixtures or success results are fabricated here.
     */
    generateSchedule(): SchedulingResult {

        this._scheduleStatus.set('GENERATING');

        const league = deepClone(this.getLeagueData());

        const result = runSchedulingEngine(league);

        // Store the actual engine result, including failures.
        this._schedulingResult.set(
            deepClone(result)
        );

        this._fixtures.set(
            deepClone(result.fixtures)
        );

        this._validation.set(
            deepClone(result.validation)
        );

        this._scheduleStatus.set(result.status);

        this.persist();

        return result;
    }

    /**
     * Independently validates the current fixtures.
     */
    validateCurrentSchedule(): ScheduleValidationResult {

        const result = validateSchedule(
            this.getLeagueData(),
            this._fixtures()
        );

        this._validation.set(result);

        if (this._fixtures().length > 0) {

            this._scheduleStatus.set(
                result.valid ? 'VALID' : 'INVALID'
            );
        }

        this.persist();

        return result;
    }

    /**
     * Clears all generated scheduling information.
     */
    clearGeneratedSchedule(): void {

        this.invalidateSchedule();

        this.persist();
    }

    // ==========================================================
    // SAMPLE LEAGUE
    // ==========================================================

    /**
     * Restores the original six-team sample league.
     */
    loadSampleLeague(): void {

        const sample = deepClone(MOCK_LEAGUE_DATA);

        this._configuration.set(sample.configuration);

        this._teams.set(sample.teams);

        this._venues.set(sample.venues);

        this._availableDates.set(sample.availableDates);

        this._timeSlots.set(sample.timeSlots);

        this.invalidateSchedule();

        this.persist();
    }

    /**
     * Alias for restoring sample data.
     */
    resetToSampleData(): void {
        this.loadSampleLeague();
    }

    // ==========================================================
    // INTERNAL STATE MANAGEMENT
    // ==========================================================

    private invalidateSchedule(): void {

        this._fixtures.set([]);

        this._schedulingResult.set(null);

        this._validation.set(
            createEmptyValidation()
        );

        this._scheduleStatus.set('NOT_GENERATED');
    }

    // ==========================================================
    // LOCAL STORAGE PERSISTENCE
    // ==========================================================

    /**
     * Persists domain state and the latest scheduling result.
     */
    private persist(): void {

        if (typeof localStorage === 'undefined') {
            return;
        }

        const state: PersistedLeagueState = {

            version: STORAGE_VERSION,

            savedAt: new Date().toISOString(),

            league: this.getLeagueData(),

            schedulingResult: this._schedulingResult(),

            validation: this._validation(),

            scheduleStatus: this._scheduleStatus()
        };

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(state)
            );

        } catch (error: unknown) {

            console.error(
                'Unable to persist league state:',
                error
            );
        }
    }

    /**
     * Restores saved state during service initialization.
     */
    private loadFromStorage(): void {

        if (typeof localStorage === 'undefined') {
            return;
        }

        try {

            const stored = localStorage.getItem(STORAGE_KEY);

            if (!stored) {
                return;
            }

            const parsed: unknown = JSON.parse(stored);

            if (
                !isRecord(parsed) ||
                parsed['version'] !== STORAGE_VERSION ||
                !isLeagueData(parsed['league'])
            ) {

                // Unsupported or corrupted storage.
                localStorage.removeItem(STORAGE_KEY);

                return;
            }

            const league = deepClone(parsed['league']);

            this._configuration.set(league.configuration);

            this._teams.set(league.teams);

            this._venues.set(league.venues);

            this._availableDates.set(league.availableDates);

            this._timeSlots.set(league.timeSlots);

            const result = isSchedulingResult(
                parsed['schedulingResult']
            )
                ? deepClone(parsed['schedulingResult'])
                : null;

            this._schedulingResult.set(result);

            this._fixtures.set(
                deepClone(result?.fixtures ?? league.fixtures)
            );

            if (result) {

                this._validation.set(result.validation);

                this._scheduleStatus.set(result.status);

            } else if (league.fixtures.length > 0) {

                // Revalidate restored fixtures when no result metadata exists.
                const validation = validateSchedule(
                    league,
                    league.fixtures
                );

                this._validation.set(validation);

                this._scheduleStatus.set(
                    validation.valid ? 'VALID' : 'INVALID'
                );

            } else {

                this._validation.set(
                    createEmptyValidation()
                );

                this._scheduleStatus.set('NOT_GENERATED');
            }

        } catch (error: unknown) {

            console.error(
                'Unable to restore saved league state:',
                error
            );

            try {
                localStorage.removeItem(STORAGE_KEY);
            } catch {
                // Storage may be unavailable or blocked.
            }
        }
    }

    setDateActive(
        dateId: string,
        active: boolean
    ): boolean {

        if (!this._availableDates().some(
            date => date.id === dateId
        )) {
            return false;
        }

        this._availableDates.update(dates =>
            dates.map(date =>
                date.id === dateId
                    ? { ...date, active }
                    : date
            )
        );

        this.invalidateSchedule();
        this.persist();

        return true;
    }

    setTimeSlotActive(
        slotId: string,
        active: boolean
    ): boolean {

        if (!this._timeSlots().some(
            slot => slot.id === slotId
        )) {
            return false;
        }

        this._timeSlots.update(slots =>
            slots.map(slot =>
                slot.id === slotId
                    ? { ...slot, active }
                    : slot
            )
        );

        this.invalidateSchedule();
        this.persist();

        return true;
    }
}
