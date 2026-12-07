import { describe, expect, it } from 'vitest';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import { generateRoundRobinFixtures } from './round-robin.engine';
import { assignResources } from './resource-assignment.engine';
import { optimizeSchedule } from './local-search.optimizer';
import { validateSchedule } from './schedule-validator';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('optimizeSchedule', () => {
  it('preserves hard validity and never returns a lower-scoring schedule', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.configuration.optimization.maxIterations = 8;
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const assignment = assignResources(league, pairs);
    expect(assignment.success).toBe(true);
    const result = optimizeSchedule(league, assignment.fixtures);
    expect(validateSchedule(league, result.fixtures).valid).toBe(true);
    expect(result.finalScore).toBeGreaterThanOrEqual(result.initialScore);
  });

  it('leaves an invalid initial schedule unchanged', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const assignment = assignResources(league, pairs);
    const invalid = assignment.fixtures.slice(1);
    const result = optimizeSchedule(league, invalid);
    expect(result.fixtures).toEqual(invalid);
    expect(result.improved).toBe(false);
  });
});
