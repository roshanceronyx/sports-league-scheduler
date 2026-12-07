import { describe, expect, it } from 'vitest';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import { generateRoundRobinFixtures } from './round-robin.engine';
import { assignResources } from './resource-assignment.engine';
import { validateSchedule } from './schedule-validator';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('validateSchedule', () => {
  it('accepts a generated fully assigned schedule', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const assignment = assignResources(league, pairs);
    expect(assignment.success).toBe(true);
    const result = validateSchedule(league, assignment.fixtures);
    expect(result.valid).toBe(true);
    expect(result.failedChecks).toBe(0);
    expect(result.passedChecks).toBe(result.totalChecks);
  });

  it('reports duplicate and missing pairings and incomplete assignments', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const assignment = assignResources(league, pairs);
    const fixtures = assignment.fixtures.slice(1);
    fixtures.push({ ...assignment.fixtures[1], id: 'duplicate-fixture' });
    fixtures[0] = { ...fixtures[0], assignment: null };
    const result = validateSchedule(league, fixtures);
    expect(result.valid).toBe(false);
    expect(result.errors.some(issue => issue.category === 'DUPLICATE_FIXTURE')).toBe(true);
    expect(result.errors.some(issue => issue.category === 'INVALID_ASSIGNMENT')).toBe(true);
    expect(result.errors.some(issue => issue.category === 'FIXTURE_COUNT')).toBe(true);
    expect(result.failedChecks).toBe(result.errors.length);
    expect(result.passedChecks + result.failedChecks).toBe(result.totalChecks);
  });

  it('honors explicit resource-conflict allowances', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.configuration.constraints.allowVenueDoubleBooking = true;
    league.configuration.constraints.allowTeamOverlappingMatches = true;
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const assignment = assignResources(league, pairs);
    const result = validateSchedule(league, assignment.fixtures);
    expect(result.errors.some(issue => issue.category === 'VENUE_DOUBLE_BOOKING')).toBe(false);
    expect(result.errors.some(issue => issue.category === 'TEAM_OVERLAP')).toBe(false);
  });
});
