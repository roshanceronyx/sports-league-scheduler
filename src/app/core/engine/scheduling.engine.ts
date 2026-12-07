
import type {
    LeagueData,
    ScheduleStatus,
    SchedulingResult,
    ScheduleValidationResult
} from '../models/league.models';

import { generateRoundRobinFixtures } from './round-robin.engine';

import { assignResources } from './resource-assignment.engine';

import { validateSchedule } from './schedule-validator';

import { optimizeSchedule } from './local-search.optimizer';

import { calculateFairnessMetrics } from './fairness.engine';

/**
 * Main scheduling engine.
 *
 * Coordinates fixture generation, resource assignment,
 * validation and fairness optimization.
 */
export function generateSchedule(
    league: LeagueData
): SchedulingResult {

    const startTime = Date.now();

    const emptyValidation = (
        message: string
    ): ScheduleValidationResult => {

        const error = {
            id: 'ENGINE_ERROR',
            category: 'INVALID_ASSIGNMENT' as const,
            severity: 'ERROR' as const,
            message,
            fixtureIds: [],
            teamIds: []
        };

        return {
            valid: false,
            totalChecks: 1,
            passedChecks: 0,
            failedChecks: 1,
            errors: [error],
            warnings: [],
            validatedAt: new Date().toISOString()
        };
    };

    const emptyProgress = {
        totalFixtures: 0,
        assignedFixtures: 0,
        remainingFixtures: 0,
        exploredNodes: 0,
        backtrackingCount: 0,
        percentage: 0
    };

    try {

        // PHASE 1: Generate round-robin fixtures.

        const generation = generateRoundRobinFixtures(
            league.teams
        );

        // PHASE 2: Assign resources using MRV and backtracking.

        const assignment = assignResources(
            league,
            generation.fixtures
        );

        if (!assignment.success) {

            const validation = validateSchedule(
                league,
                assignment.fixtures
            );

            return {
                success: false,

                status: 'INFEASIBLE',

                fixtures: assignment.fixtures,

                validation,

                progress: assignment.progress,

                errorMessage:
                    assignment.errorMessage ??
                    'No feasible schedule could be generated.',

                optimizationScore: 0,

                generatedAt: new Date().toISOString(),

                executionTimeMs: Date.now() - startTime
            };
        }

        // PHASE 3: Validate initial assignment.

        const initialValidation = validateSchedule(
            league,
            assignment.fixtures
        );

        if (!initialValidation.valid) {

            return {
                success: false,

                status: 'INVALID',

                fixtures: assignment.fixtures,

                validation: initialValidation,

                progress: assignment.progress,

                errorMessage:
                    'The generated schedule failed hard constraint validation.',

                optimizationScore: 0,

                generatedAt: new Date().toISOString(),

                executionTimeMs: Date.now() - startTime
            };
        }

        // PHASE 4: Local-search optimization.

        const optimization = optimizeSchedule(
            league,
            assignment.fixtures
        );

        // PHASE 5: Final validation.

        const finalValidation = validateSchedule(
            league,
            optimization.fixtures
        );

        if (!finalValidation.valid) {

            return {
                success: false,

                status: 'INVALID',

                fixtures: assignment.fixtures,

                validation: finalValidation,

                progress: assignment.progress,

                errorMessage:
                    'Optimization produced an invalid schedule. The original valid assignment has been retained.',

                optimizationScore: optimization.initialScore,

                generatedAt: new Date().toISOString(),

                executionTimeMs: Date.now() - startTime
            };
        }

        const fairness = calculateFairnessMetrics(
            league,
            optimization.fixtures
        );

        const status: ScheduleStatus = 'OPTIMIZED';

        return {

            success: true,

            status,

            fixtures: optimization.fixtures,

            validation: finalValidation,

            progress: {
                ...assignment.progress,
                percentage: 100
            },

            optimizationScore: fairness.overallScore,

            generatedAt: new Date().toISOString(),

            executionTimeMs: Date.now() - startTime
        };

    } catch (error: unknown) {

        const message = error instanceof Error
            ? error.message
            : 'An unexpected scheduling error occurred.';

        return {

            success: false,

            status: 'INVALID',

            fixtures: [],

            validation: emptyValidation(message),

            progress: emptyProgress,

            errorMessage: message,

            optimizationScore: 0,

            generatedAt: new Date().toISOString(),

            executionTimeMs: Date.now() - startTime
        };
    }
}
