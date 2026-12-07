
import type {
    FairnessMetrics,
    Fixture,
    LeagueData,
    ResourceUtilizationMetrics,
    TeamFairnessMetrics
} from '../models/league.models';

import { haversineDistance } from './haversine.util';

const DAY_MS = 24 * 60 * 60 * 1000;

function standardDeviation(values: number[]): number {
    if (values.length === 0) {
        return 0;
    }

    const mean =
        values.reduce((sum, value) => sum + value, 0) /
        values.length;

    const variance =
        values.reduce(
            (sum, value) => sum + (value - mean) ** 2,
            0
        ) / values.length;

    return Math.sqrt(variance);
}

function clampScore(value: number): number {
    return Math.max(0, Math.min(100, value));
}

function dateDifference(dateA: string, dateB: string): number {
    const a = new Date(`${dateA}T00:00:00.000Z`).getTime();
    const b = new Date(`${dateB}T00:00:00.000Z`).getTime();

    return Math.round((b - a) / DAY_MS);
}

function getTeamTravelDistance(
    fixture: Fixture,
    teamId: string,
    league: LeagueData
): number {

    if (!fixture.assignment) {
        return 0;
    }

    const team = league.teams.find(
        item => item.id === teamId
    );

    const venue = league.venues.find(
        item => item.id === fixture.assignment!.venueId
    );

    if (!team || !venue) {
        return 0;
    }

    const coordinates = [
        team.location?.latitude,
        team.location?.longitude,
        venue.location?.latitude,
        venue.location?.longitude
    ];

    // Invalid/missing coordinates are reported by schedule validation.
    // Keep analytics finite rather than allowing NaN to poison all scores.
    if (!coordinates.every(value => Number.isFinite(value))) {
        return 0;
    }

    return haversineDistance(team.location, venue.location);
}

/**
 * Calculates individual and league-wide fairness metrics.
 */
export function calculateFairnessMetrics(
    league: LeagueData,
    fixtures: readonly Fixture[]
): FairnessMetrics {

    const teams = league.teams.filter(team => team.active);

    const scheduledFixtures = fixtures.filter(
        fixture =>
            fixture.assignment !== null &&
            fixture.status !== 'CANCELLED'
    );

    const teamMetrics: TeamFairnessMetrics[] = [];

    for (const team of teams) {

        const teamFixtures = scheduledFixtures
            .filter(fixture =>
                fixture.homeTeamId === team.id ||
                fixture.awayTeamId === team.id
            );

        const homeMatches = teamFixtures.filter(
            fixture => fixture.homeTeamId === team.id
        ).length;

        const awayMatches = teamFixtures.filter(
            fixture => fixture.awayTeamId === team.id
        ).length;

        const travelDistances = teamFixtures.map(
            fixture =>
                getTeamTravelDistance(
                    fixture,
                    team.id,
                    league
                )
        );

        const totalTravelDistanceKm =
            travelDistances.reduce(
                (sum, distance) => sum + distance,
                0
            );

        const matchDates = teamFixtures
            .map(fixture => fixture.assignment!.date)
            .sort();

        const restPeriods: number[] = [];

        for (let i = 1; i < matchDates.length; i++) {

            const difference = dateDifference(
                matchDates[i - 1],
                matchDates[i]
            );

            // Rest days exclude the two match days.
            restPeriods.push(Math.max(0, difference - 1));
        }

        const totalRestDays = restPeriods.reduce(
            (sum, days) => sum + days,
            0
        );

        const minimumRestDays = restPeriods.length > 0
            ? Math.min(...restPeriods)
            : 0;

        const longestRestPeriod = restPeriods.length > 0
            ? Math.max(...restPeriods)
            : 0;

        const averageRestDays = restPeriods.length > 0
            ? totalRestDays / restPeriods.length
            : 0;

        const homeAwayDifference = Math.abs(
            homeMatches - awayMatches
        );

        const expectedDifference = teamFixtures.length % 2;

        const homeAwayScore = teamFixtures.length > 0
            ? clampScore(
                100 -
                Math.max(0, homeAwayDifference - expectedDifference) *
                50
            )
            : 100;

        teamMetrics.push({

            teamId: team.id,

            teamName: team.name,

            totalMatches: teamFixtures.length,

            homeMatches,

            awayMatches,

            homeAwayDifference,

            totalTravelDistanceKm,

            averageTravelDistanceKm:
                teamFixtures.length > 0
                    ? totalTravelDistanceKm / teamFixtures.length
                    : 0,

            totalRestDays,

            averageRestDays,

            minimumRestDays,

            longestRestPeriod,

            fairnessScore: homeAwayScore
        });
    }

    // ----------------------------------------------------------
    // HOME/AWAY FAIRNESS
    // ----------------------------------------------------------

    // Odd numbers of matches naturally produce a one-match home/away
    // difference. Penalize only imbalance beyond that unavoidable remainder.
    const averageExcessHomeAwayDifference =
        teamMetrics.length > 0
            ? teamMetrics.reduce(
                (sum, metric) =>
                    sum + Math.max(0, metric.homeAwayDifference - (metric.totalMatches % 2)),
                0
            ) / teamMetrics.length
            : 0;

    const homeAwayBalanceScore = clampScore(
        100 - averageExcessHomeAwayDifference * 50
    );

    // ----------------------------------------------------------
    // TRAVEL FAIRNESS
    // ----------------------------------------------------------

    const travelValues = teamMetrics.map(
        metric => metric.totalTravelDistanceKm
    );

    const averageTravelDistanceKm =
        travelValues.length > 0
            ? travelValues.reduce(
                (sum, value) => sum + value,
                0
            ) / travelValues.length
            : 0;

    const travelDeviation = standardDeviation(travelValues);

    const travelFairnessScore =
        averageTravelDistanceKm > 0
            ? clampScore(
                100 *
                (
                    1 -
                    travelDeviation /
                    (averageTravelDistanceKm + 1)
                )
            )
            : 100;

    // ----------------------------------------------------------
    // REST-DAY FAIRNESS
    // ----------------------------------------------------------

    const restValues = teamMetrics.map(
        metric => metric.averageRestDays
    );

    const restDeviation = standardDeviation(restValues);

    const restDayFairnessScore =
        restValues.length > 0
            ? clampScore(100 - restDeviation * 20)
            : 100;

    // ----------------------------------------------------------
    // RESOURCE UTILIZATION
    // ----------------------------------------------------------

    const activeDates = league.availableDates.filter(
        date => date.active
    );

    const activeVenues = league.venues.filter(
        venue => venue.active
    );

    const activeSlots = league.timeSlots.filter(
        slot => slot.active
    );

    const totalAvailableResources =
        activeDates.length *
        activeVenues.length *
        activeSlots.length;

    const usedResources = new Set(
        scheduledFixtures.map(fixture => {

            const assignment = fixture.assignment!;

            return [
                assignment.dateId,
                assignment.venueId,
                assignment.slotId
            ].join('|');
        })
    );

    const totalUsedResources = usedResources.size;

    const totalUnusedResources = Math.max(
        0,
        totalAvailableResources - totalUsedResources
    );

    const utilizationPercentage =
        totalAvailableResources > 0
            ? (totalUsedResources / totalAvailableResources) * 100
            : 0;

    const venueUtilization = activeVenues.map(venue => {

        const count = scheduledFixtures.filter(
            fixture =>
                fixture.assignment!.venueId === venue.id
        ).length;

        const capacity = activeDates.length * activeSlots.length;

        return {
            venueId: venue.id,
            venueName: venue.name,
            totalMatches: count,

            utilizationPercentage:
                capacity > 0 ? (count / capacity) * 100 : 0
        };
    });

    const slotUtilization = activeSlots.map(slot => {

        const count = scheduledFixtures.filter(
            fixture =>
                fixture.assignment!.slotId === slot.id
        ).length;

        const capacity = activeDates.length * activeVenues.length;

        return {
            slotId: slot.id,
            slotName: slot.name,
            totalMatches: count,

            utilizationPercentage:
                capacity > 0 ? (count / capacity) * 100 : 0
        };
    });

    const resourceUtilizationScore = clampScore(
        utilizationPercentage
    );

    // ----------------------------------------------------------
    // OVERALL FAIRNESS SCORE
    // ----------------------------------------------------------

    const weights = league.configuration.optimizationWeights;

    const totalWeight =
        weights.homeAwayBalance +
        weights.travelDistance +
        weights.restDayFairness +
        weights.resourceUtilization;

    const overallScore =
        scheduledFixtures.length > 0 && totalWeight > 0
            ? clampScore(
                (
                    homeAwayBalanceScore * weights.homeAwayBalance +
                    travelFairnessScore * weights.travelDistance +
                    restDayFairnessScore * weights.restDayFairness +
                    resourceUtilizationScore * weights.resourceUtilization
                ) / totalWeight
            )
            : 0;

    return {

        totalFixtures: scheduledFixtures.length,

        homeAwayBalanceScore,

        travelFairnessScore,

        restDayFairnessScore,

        resourceUtilizationScore,

        overallScore,

        totalTravelDistanceKm: travelValues.reduce(
            (sum, value) => sum + value,
            0
        ),

        averageTravelDistanceKm:
            scheduledFixtures.length > 0
                ? teamMetrics.reduce(
                    (sum, metric) => sum + metric.totalTravelDistanceKm,
                    0
                ) / (scheduledFixtures.length * 2)
                : 0,

        teamMetrics
    };
}

/**
 * Provides detailed venue and time-slot utilization.
 */
export function calculateResourceUtilization(
    league: LeagueData,
    fixtures: readonly Fixture[]
): ResourceUtilizationMetrics {

    const metrics = calculateFairnessMetrics(league, fixtures);

    const totalAvailableResources =
        league.availableDates.filter(item => item.active).length *
        league.venues.filter(item => item.active).length *
        league.timeSlots.filter(item => item.active).length;

    const usedResources = new Set(
        fixtures
            .filter(
                fixture =>
                    fixture.assignment !== null &&
                    fixture.status !== 'CANCELLED'
            )
            .map(fixture => [
                fixture.assignment!.dateId,
                fixture.assignment!.venueId,
                fixture.assignment!.slotId
            ].join('|'))
    );

    const totalUsedResources = usedResources.size;

    return {
        totalAvailableResources,

        totalUsedResources,

        totalUnusedResources: Math.max(
            0,
            totalAvailableResources - totalUsedResources
        ),

        utilizationPercentage:
            totalAvailableResources > 0
                ? totalUsedResources / totalAvailableResources * 100
                : 0,

        venueUtilization: getVenueMetrics(league, fixtures),

        slotUtilization: getSlotMetrics(league, fixtures)
    };
}

function getVenueMetrics(
    league: LeagueData,
    fixtures: readonly Fixture[]
) {

    const dates = league.availableDates.filter(item => item.active);

    const slots = league.timeSlots.filter(item => item.active);

    return league.venues
        .filter(venue => venue.active)
        .map(venue => {

            const count = fixtures.filter(
                fixture =>
                    fixture.assignment?.venueId === venue.id &&
                    fixture.status !== 'CANCELLED'
            ).length;

            const capacity = dates.length * slots.length;

            return {
                venueId: venue.id,
                venueName: venue.name,
                totalMatches: count,
                utilizationPercentage:
                    capacity > 0 ? count / capacity * 100 : 0
            };
        });
}

function getSlotMetrics(
    league: LeagueData,
    fixtures: readonly Fixture[]
) {

    const dates = league.availableDates.filter(item => item.active);

    const venues = league.venues.filter(item => item.active);

    return league.timeSlots
        .filter(slot => slot.active)
        .map(slot => {

            const count = fixtures.filter(
                fixture =>
                    fixture.assignment?.slotId === slot.id &&
                    fixture.status !== 'CANCELLED'
            ).length;

            const capacity = dates.length * venues.length;

            return {
                slotId: slot.id,
                slotName: slot.name,
                totalMatches: count,
                utilizationPercentage:
                    capacity > 0 ? count / capacity * 100 : 0
            };
        });
}
