import { describe, expect, it } from 'vitest';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import { generateRoundRobinFixtures } from './round-robin.engine';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('generateRoundRobinFixtures', () => {
  it('creates N*(N-1)/2 unique pairings for active teams only', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.teams[league.teams.length - 1].active = false;
    const result = generateRoundRobinFixtures(league.teams);
    expect(result.totalTeams).toBe(league.teams.filter(team => team.active).length);
    expect(result.totalFixtures).toBe(result.totalTeams * (result.totalTeams - 1) / 2);
    const keys = result.fixtures.map(pair => [pair.teamAId, pair.teamBId].sort().join('|'));
    expect(new Set(keys).size).toBe(keys.length);
    expect(result.fixtures.every(pair => pair.teamAId !== pair.teamBId)).toBe(true);
    for (const team of league.teams.filter(item => item.active)) {
      const home = result.fixtures.filter(pair => pair.teamAId === team.id).length;
      const away = result.fixtures.filter(pair => pair.teamBId === team.id).length;
      expect(Math.abs(home - away)).toBeLessThanOrEqual(1);
    }
  });

  it('handles an odd number of teams with one bye per round', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.teams = league.teams.slice(0, 5);
    const result = generateRoundRobinFixtures(league.teams);
    expect(result.totalRounds).toBe(5);
    expect(result.totalFixtures).toBe(10);
    expect(result.byeTeamIds).toHaveLength(5);
    expect(new Set(result.byeTeamIds).size).toBe(5);
    for (const team of league.teams) {
      const home = result.fixtures.filter(pair => pair.teamAId === team.id).length;
      const away = result.fixtures.filter(pair => pair.teamBId === team.id).length;
      expect(Math.abs(home - away)).toBeLessThanOrEqual(1);
    }
  });

  it('rejects fewer than two active teams and duplicate active IDs', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    expect(() => generateRoundRobinFixtures(league.teams.slice(0, 1))).toThrow(/At least two active teams/);
    const duplicate = clone(league.teams);
    duplicate[1].id = duplicate[0].id;
    expect(() => generateRoundRobinFixtures(duplicate)).toThrow(/Duplicate team IDs/);
  });
});
