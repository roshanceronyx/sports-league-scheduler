import { describe, expect, it } from 'vitest';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import { generateRoundRobinFixtures } from './round-robin.engine';
import { assignResources } from './resource-assignment.engine';
import { calculateFairnessMetrics } from './fairness.engine';
import { haversineDistance } from './haversine.util';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('calculateFairnessMetrics', () => {
  it('scores the alternating Circle Method home/away distribution fairly', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const assignment = assignResources(league, pairs);
    const metrics = calculateFairnessMetrics(league, assignment.fixtures);
    expect(metrics.homeAwayBalanceScore).toBe(100);
    expect(metrics.teamMetrics.every(team => team.fairnessScore === 100)).toBe(true);
  });

  it('returns a non-finite distance for missing or out-of-range coordinates', () => {
    expect(Number.isNaN(haversineDistance(
      { latitude: Number.NaN, longitude: 73 },
      { latitude: 18, longitude: 73 }
    ))).toBe(true);
    expect(Number.isNaN(haversineDistance(
      { latitude: 91, longitude: 73 },
      { latitude: 18, longitude: 73 }
    ))).toBe(true);
  });

  it('excludes cancelled and unassigned fixtures and remains finite for empty schedules', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const metrics = calculateFairnessMetrics(league, []);
    expect(metrics.totalFixtures).toBe(0);
    expect(metrics.overallScore).toBe(0);
    expect(Number.isFinite(metrics.overallScore)).toBe(true);
    expect(metrics.teamMetrics.every(team => team.totalMatches === 0)).toBe(true);
    const cancelled = {
      id: 'cancelled', roundNumber: 1,
      homeTeamId: league.teams[0].id, awayTeamId: league.teams[1].id,
      assignment: { dateId: 'd', date: '2026-01-01', venueId: league.venues[0].id, slotId: 's', startTime: '09:00', endTime: '10:00' },
      status: 'CANCELLED' as const, travelDistanceKm: 0, createdAt: ''
    };
    expect(calculateFairnessMetrics(league, [cancelled]).totalFixtures).toBe(0);
  });
});
