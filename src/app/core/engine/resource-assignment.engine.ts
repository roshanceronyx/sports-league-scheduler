
import type {
    Fixture,
    LeagueData,
    MatchResourceAssignment,
    ResourceCandidate,
    RoundRobinPair,
    SchedulingProgress,
    Team
} from '../models/league.models';

import { haversineDistance } from './haversine.util';

export interface ResourceAssignmentResult {
    success: boolean;
    fixtures: Fixture[];
    progress: SchedulingProgress;
    errorMessage?: string;
}

const MAX_DEFAULT_NODES = 100000;

function toMinutes(time: string): number {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!match) return -1;
    return Number(match[1]) * 60 + Number(match[2]);
}

function overlaps(
    startA: number,
    endA: number,
    startB: number,
    endB: number
): boolean {
    return startA < endB && startB < endA;
}

function calculateFixtureTravel(
    homeTeam: Team,
    awayTeam: Team,
    venueId: string,
    league: LeagueData
): number {

    const venue = league.venues.find(
        item => item.id === venueId
    );

    if (!venue) {
        return Infinity;
    }

    return (
        haversineDistance(homeTeam.location, venue.location) +
        haversineDistance(awayTeam.location, venue.location)
    );
}

function buildCandidates(
    fixture: Fixture,
    league: LeagueData,
    assigned: readonly Fixture[]
): ResourceCandidate[] {

    const homeTeam = league.teams.find(
        team => team.id === fixture.homeTeamId && team.active
    );

    const awayTeam = league.teams.find(
        team => team.id === fixture.awayTeamId && team.active
    );

    if (!homeTeam || !awayTeam) {
        return [];
    }

    const candidates: ResourceCandidate[] = [];

    const dates = league.availableDates
        .filter(date => date.active)
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date));

    const venues = league.venues
        .filter(venue => venue.active)
        .slice()
        .sort((a, b) => {

            const aPreferred =
                a.id === homeTeam.homeVenueId ? 0 : 1;

            const bPreferred =
                b.id === homeTeam.homeVenueId ? 0 : 1;

            return aPreferred - bPreferred ||
                a.id.localeCompare(b.id);
        });

    const slots = league.timeSlots
        .filter(slot => slot.active)
        .slice()
        .sort((a, b) =>
            a.startTime.localeCompare(b.startTime) ||
            a.id.localeCompare(b.id)
        );

    for (const date of dates) {

        if (
            homeTeam.unavailableDateIds.includes(date.id) ||
            awayTeam.unavailableDateIds.includes(date.id)
        ) {
            continue;
        }

        // Hard constraint: maximum one match per team per day.
        const maximumMatches =
            league.configuration.constraints.maxMatchesPerTeamPerDay;

        const teamMatchesOnDate = assigned.filter(existing => {
            if (!existing.assignment || existing.assignment.dateId !== date.id) {
                return false;
            }

            return (
                existing.homeTeamId === homeTeam.id ||
                existing.awayTeamId === homeTeam.id ||
                existing.homeTeamId === awayTeam.id ||
                existing.awayTeamId === awayTeam.id
            );
        });

        if (teamMatchesOnDate.length >= maximumMatches) {
            continue;
        }

        for (const venue of venues) {

            if (
                venue.unavailableDateIds.includes(date.id)
            ) {
                continue;
            }

            const travelDistance = calculateFixtureTravel(
                homeTeam,
                awayTeam,
                venue.id,
                league
            );

            if (!Number.isFinite(travelDistance)) {
                continue;
            }

            for (const slot of slots) {

                if (
                    homeTeam.unavailableSlotIds.includes(slot.id) ||
                    awayTeam.unavailableSlotIds.includes(slot.id) ||
                    venue.unavailableSlotIds.includes(slot.id)
                ) {
                    continue;
                }

                const start = toMinutes(slot.startTime);
                const end = toMinutes(slot.endTime);

                if (start < 0 || end < 0 || end <= start) {
                    continue;
                }

                let conflict = false;

                for (const existing of assigned) {

                    const assignment = existing.assignment;

                    if (!assignment || assignment.dateId !== date.id) {
                        continue;
                    }

                    const existingStart = toMinutes(assignment.startTime);
                    const existingEnd = toMinutes(assignment.endTime);

                    const timeConflict = overlaps(
                        start,
                        end,
                        existingStart,
                        existingEnd
                    );

                    const sharesTeam =
                        existing.homeTeamId === homeTeam.id ||
                        existing.awayTeamId === homeTeam.id ||
                        existing.homeTeamId === awayTeam.id ||
                        existing.awayTeamId === awayTeam.id;

                    const sameVenue =
                        assignment.venueId === venue.id;

                    if (
                        sharesTeam &&
                        (
                            (!league.configuration.constraints.allowTeamOverlappingMatches && timeConflict) ||
                            league.configuration.constraints.maxMatchesPerTeamPerDay <= 1
                        )
                    ) {
                        conflict = true;
                        break;
                    }

                    if (
                        sameVenue &&
                        timeConflict &&
                        !league.configuration.constraints.allowVenueDoubleBooking
                    ) {
                        conflict = true;
                        break;
                    }
                }

                if (conflict) {
                    continue;
                }

                candidates.push({
                    dateId: date.id,
                    venueId: venue.id,
                    slotId: slot.id,

                    startTime: slot.startTime,
                    endTime: slot.endTime,

                    travelDistanceKm: travelDistance
                });
            }
        }
    }

    // Deterministic ordering:
    // 1. Lower travel distance
    // 2. Earlier date
    // 3. Venue ID
    // 4. Slot ID

    return candidates.sort((a, b) =>
        a.travelDistanceKm - b.travelDistanceKm ||
        a.dateId.localeCompare(b.dateId) ||
        a.venueId.localeCompare(b.venueId) ||
        a.slotId.localeCompare(b.slotId)
    );
}

function candidateCost(
    candidate: ResourceCandidate,
    league: LeagueData
): number {

    const venue = league.venues.find(
        item => item.id === candidate.venueId
    );

    const homeTeam = league.teams.find(
        item => item.homeVenueId === candidate.venueId
    );

    const homeVenuePenalty =
        venue && homeTeam ? 0 : 0.001;

    return candidate.travelDistanceKm + homeVenuePenalty;
}

/**
 * Assigns resources to all fixtures using recursive
 * backtracking and the Minimum Remaining Values heuristic.
 */
export function assignResources(
    league: LeagueData,
    pairs: readonly RoundRobinPair[]
): ResourceAssignmentResult {

    const startTime = Date.now();

    const totalFixtures = pairs.length;

    const configuredNodeLimit =
        league.configuration.optimization.maxBacktrackingNodes;

    const maxNodes =
        Number.isFinite(configuredNodeLimit) && configuredNodeLimit > 0
            ? Math.floor(configuredNodeLimit)
            : MAX_DEFAULT_NODES;

    const baseFixtures: Fixture[] = pairs.map(
        (pair, index) => ({
            id: `fixture-${String(index + 1).padStart(3, '0')}`,

            roundNumber: pair.roundNumber,

            homeTeamId: pair.teamAId,

            awayTeamId: pair.teamBId,

            assignment: null,

            status: 'UNASSIGNED',

            travelDistanceKm: 0,

            createdAt: new Date(0).toISOString()
        })
    );

    let exploredNodes = 0;
    let backtrackingCount = 0;

    let solution: Fixture[] | null = null;

    let limitReached = false;

    /**
     * Minimum Remaining Values:
     * Find the unassigned fixture with the smallest domain.
     */
    function search(
        current: Fixture[],
        remaining: number[]
    ): boolean {

        if (remaining.length === 0) {
            solution = current;
            return true;
        }

        if (exploredNodes >= maxNodes) {
            limitReached = true;
            return false;
        }

        exploredNodes++;

        let selectedIndex = -1;

        let selectedCandidates: ResourceCandidate[] | null = null;

        // MRV selection.
        for (const index of remaining) {

            const candidates = buildCandidates(
                current[index],
                league,
                current.filter(fixture => fixture.assignment !== null)
            );

            if (
                selectedCandidates === null ||
                candidates.length < selectedCandidates.length
            ) {

                selectedIndex = index;

                selectedCandidates = candidates;
            }

            // An empty domain means immediate failure.
            if (candidates.length === 0) {
                break;
            }

            // No other domain can be smaller than one.
            if (candidates.length === 1) {
                break;
            }
        }

        if (
            selectedIndex === -1 ||
            !selectedCandidates ||
            selectedCandidates.length === 0
        ) {
            backtrackingCount++;
            return false;
        }

        const nextRemaining = remaining.filter(
            index => index !== selectedIndex
        );

        // Try candidates in deterministic cost order.
        for (const candidate of selectedCandidates) {

            if (exploredNodes >= maxNodes) {
                limitReached = true;
                return false;
            }

            const assignedFixture: Fixture = {
                ...current[selectedIndex],

                assignment: {
                    dateId: candidate.dateId,

                    date: league.availableDates.find(
                        date => date.id === candidate.dateId
                    )!.date,

                    venueId: candidate.venueId,

                    slotId: candidate.slotId,

                    startTime: candidate.startTime,

                    endTime: candidate.endTime
                },

                travelDistanceKm: candidate.travelDistanceKm,

                status: 'SCHEDULED'
            };

            const nextCurrent = [...current];

            nextCurrent[selectedIndex] = assignedFixture;

            if (search(nextCurrent, nextRemaining)) {
                return true;
            }

            backtrackingCount++;

            if (limitReached) {
                return false;
            }
        }

        return false;
    }

    const success = search(
        baseFixtures,
        baseFixtures.map((_, index) => index)
    );

    const finalFixtures = success && solution
        ? solution
        : baseFixtures;

    return {
        success,

        fixtures: finalFixtures,

        progress: {
            totalFixtures,

            assignedFixtures: success ? totalFixtures : 0,

            remainingFixtures: success ? 0 : totalFixtures,

            exploredNodes,

            backtrackingCount,

            percentage: success ? 100 : 0
        },

        errorMessage: success
            ? undefined
            : limitReached
                ? `Search limit reached after ${exploredNodes} nodes. No feasible solution was established.`
                : 'No feasible resource assignment exists for all fixtures.'
    };
}
