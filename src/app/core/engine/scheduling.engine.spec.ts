import { describe, expect, it } from 'vitest';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import { generateSchedule } from './scheduling.engine';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('generateSchedule', () => {
  it('generates the expected number of unique, fully assigned fixtures', () => {
    const result = generateSchedule(clone(MOCK_LEAGUE_DATA));
    expect(result.success).toBe(true);
    expect(result.fixtures).toHaveLength(15);
    expect(result.fixtures.every(fixture => fixture.assignment !== null)).toBe(true);
    const pairs = result.fixtures.map(fixture =>
      [fixture.homeTeamId, fixture.awayTeamId].sort().join('|')
    );
    expect(new Set(pairs).size).toBe(15);
    expect(result.validation.valid).toBe(true);
  });

  it('does not report success when fewer than two active teams are configured', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.teams.forEach((team, index) => team.active = index === 0);
    const result = generateSchedule(league);
    expect(result.success).toBe(false);
    expect(result.fixtures).toHaveLength(0);
    expect(result.errorMessage).toMatch(/At least two active teams/);
  });

  it('repeated generation returns a complete fixture set rather than appending duplicates', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const first = generateSchedule(league);
    const second = generateSchedule(league);
    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    expect(second.fixtures).toHaveLength(15);
    expect(new Set(second.fixtures.map(f =>
      [f.homeTeamId, f.awayTeamId].sort().join('|')
    )).size).toBe(15);
  });
});
