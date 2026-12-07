
import type {
  Fixture,
  LeagueData
} from '../models/league.models';

import { validateSchedule } from './schedule-validator';

import { calculateFairnessMetrics } from './fairness.engine';

import { haversineDistance } from './haversine.util';

function calculateTravel(
  fixture: Fixture,
  league: LeagueData
): number {

  if (!fixture.assignment) {
    return 0;
  }

  const home = league.teams.find(
    team => team.id === fixture.homeTeamId
  );

  const away = league.teams.find(
    team => team.id === fixture.awayTeamId
  );

  const venue = league.venues.find(
    item => item.id === fixture.assignment!.venueId
  );

  if (!home || !away || !venue) {
    return Infinity;
  }

  return (
    haversineDistance(home.location, venue.location) +
    haversineDistance(away.location, venue.location)
  );
}

export interface OptimizationResult {
  fixtures: Fixture[];

  initialScore: number;

  finalScore: number;

  iterations: number;

  improvements: number;

  improved: boolean;
}

/**
 * Local-search optimizer.
 *
 * Hard constraint validation is performed before accepting
 * every proposed modification.
 */
export function optimizeSchedule(
  league: LeagueData,
  initialFixtures: readonly Fixture[]
): OptimizationResult {

  const initialValidation = validateSchedule(
    league,
    initialFixtures
  );

  if (!initialValidation.valid) {

    const score = calculateFairnessMetrics(
      league,
      initialFixtures
    ).overallScore;

    return {
      fixtures: [...initialFixtures],
      initialScore: score,
      finalScore: score,
      iterations: 0,
      improvements: 0,
      improved: false
    };
  }

  let current = initialFixtures.map(fixture => ({
    ...fixture,
    assignment: fixture.assignment
      ? { ...fixture.assignment }
      : null
  }));

  const initialScore = calculateFairnessMetrics(
    league,
    current
  ).overallScore;

  let currentScore = initialScore;

  let improvements = 0;

  let iterations = 0;

  const maxIterations =
    league.configuration.optimization.maxIterations;

  let hasImprovement = true;

  while (
    hasImprovement &&
    iterations < maxIterations
  ) {

    hasImprovement = false;

    iterations++;

    // --------------------------------------------------------
    // OPERATION 1: Swap resource assignments.
    // --------------------------------------------------------

    for (let i = 0; i < current.length; i++) {

      for (let j = i + 1; j < current.length; j++) {

        const first = current[i];

        const second = current[j];

        if (!first.assignment || !second.assignment) {
          continue;
        }

        const candidate = current.map(
          fixture => ({ ...fixture })
        );

        const firstAssignment = first.assignment;

        const secondAssignment = second.assignment;

        candidate[i] = {
          ...first,
          assignment: { ...secondAssignment }
        };

        candidate[j] = {
          ...second,
          assignment: { ...firstAssignment }
        };

        candidate[i].travelDistanceKm =
          calculateTravel(candidate[i], league);

        candidate[j].travelDistanceKm =
          calculateTravel(candidate[j], league);

        // Reject invalid candidates immediately.
        if (!validateSchedule(league, candidate).valid) {
          continue;
        }

        const score = calculateFairnessMetrics(
          league,
          candidate
        ).overallScore;

        if (score > currentScore + 0.000001) {

          current = candidate;

          currentScore = score;

          improvements++;

          hasImprovement = true;

          break;
        }
      }

      if (hasImprovement) {
        break;
      }
    }

    if (hasImprovement) {
      continue;
    }

    // --------------------------------------------------------
    // OPERATION 2: Reverse home/away orientation.
    // --------------------------------------------------------

    for (let i = 0; i < current.length; i++) {

      const fixture = current[i];

      const candidate = current.map(
        item => ({ ...item })
      );

      candidate[i] = {
        ...fixture,

        homeTeamId: fixture.awayTeamId,

        awayTeamId: fixture.homeTeamId
      };

      candidate[i].travelDistanceKm =
        calculateTravel(candidate[i], league);

      if (!validateSchedule(league, candidate).valid) {
        continue;
      }

      const score = calculateFairnessMetrics(
        league,
        candidate
      ).overallScore;

      if (score > currentScore + 0.000001) {

        current = candidate;

        currentScore = score;

        improvements++;

        hasImprovement = true;

        break;
      }
    }
  }

  // Final safety validation.
  const finalValidation = validateSchedule(
    league,
    current
  );

  if (!finalValidation.valid) {

    return {
      fixtures: [...initialFixtures],
      initialScore,
      finalScore: initialScore,
      iterations,
      improvements: 0,
      improved: false
    };
  }

  return {

    fixtures: current,

    initialScore,

    finalScore: currentScore,

    iterations,

    improvements,

    improved: currentScore > initialScore
  };
}
