import { describe, expect, it } from 'vitest';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import { generateRoundRobinFixtures } from './round-robin.engine';
import { assignResources } from './resource-assignment.engine';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('assignResources', () => {
  it('assigns every fixture to configured active resources and respects availability', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(true);
    expect(result.fixtures).toHaveLength(pairs.length);
    for (const fixture of result.fixtures) {
      expect(fixture.assignment).not.toBeNull();
      const a = fixture.assignment!;
      expect(league.availableDates.some(d => d.active && d.id === a.dateId && d.date === a.date)).toBe(true);
      expect(league.venues.some(v => v.active && v.id === a.venueId)).toBe(true);
      expect(league.timeSlots.some(s => s.active && s.id === a.slotId && s.startTime === a.startTime && s.endTime === a.endTime)).toBe(true);
      const home = league.teams.find(t => t.id === fixture.homeTeamId)!;
      const away = league.teams.find(t => t.id === fixture.awayTeamId)!;
      expect(home.unavailableDateIds).not.toContain(a.dateId);
      expect(away.unavailableDateIds).not.toContain(a.dateId);
      expect(home.unavailableSlotIds).not.toContain(a.slotId);
      expect(away.unavailableSlotIds).not.toContain(a.slotId);
    }
  });

  it('respects team and venue unavailable dates and slots', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    const team = league.teams[0];
    const venue = league.venues[0];
    const blockedDate = league.availableDates[0];
    const blockedSlot = league.timeSlots[0];
    team.unavailableDateIds = [blockedDate.id];
    team.unavailableSlotIds = [blockedSlot.id];
    venue.unavailableDateIds = [blockedDate.id];
    venue.unavailableSlotIds = [blockedSlot.id];

    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(true);
    for (const fixture of result.fixtures) {
      const assignment = fixture.assignment!;
      if (fixture.homeTeamId === team.id || fixture.awayTeamId === team.id) {
        expect(assignment.dateId).not.toBe(blockedDate.id);
        expect(assignment.slotId).not.toBe(blockedSlot.id);
      }
      if (assignment.venueId === venue.id) {
        expect(assignment.dateId).not.toBe(blockedDate.id);
        expect(assignment.slotId).not.toBe(blockedSlot.id);
      }
    }
  });

  it('honors explicitly enabled team-overlap and venue-double-booking settings', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.venues = league.venues.slice(0, 1);
    league.availableDates = league.availableDates.slice(0, 5);
    league.timeSlots = league.timeSlots.slice(0, 1);
    league.configuration.constraints.maxMatchesPerTeamPerDay = 2;
    league.configuration.constraints.allowVenueDoubleBooking = true;
    league.configuration.constraints.allowTeamOverlappingMatches = true;

    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(true);
    expect(result.fixtures).toHaveLength(pairs.length);
  });

  it('returns an explicit infeasible result when there are no active resources', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.availableDates.forEach(date => date.active = false);
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(false);
    expect(result.progress.percentage).toBe(0);
    expect(result.errorMessage).toMatch(/No feasible|Search limit/);
    expect(result.fixtures.every(fixture => fixture.assignment === null)).toBe(true);
  });

  it('rejects malformed configured time values instead of assigning them', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.timeSlots.forEach(slot => slot.startTime = '9am');
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(false);
    expect(result.fixtures.every(fixture => fixture.assignment === null)).toBe(true);
  });

  it('returns infeasible when a participating team has missing coordinates', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.teams[0].location.latitude = Number.NaN;
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(false);
    expect(result.errorMessage).toMatch(/No feasible|Search limit/);
  });

  it('reports search limit exhaustion instead of success', () => {
    const league = clone(MOCK_LEAGUE_DATA);
    league.configuration.optimization.maxBacktrackingNodes = 1;
    const pairs = generateRoundRobinFixtures(league.teams).fixtures;
    const result = assignResources(league, pairs);
    expect(result.success).toBe(false);
    expect(result.errorMessage).toMatch(/Search limit reached/);
  });
});
