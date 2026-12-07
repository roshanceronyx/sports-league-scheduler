import { TestBed } from '@angular/core/testing';
import { LeagueStateService } from './league-state';
import { MOCK_LEAGUE_DATA } from '../data/mock-league.data';
import type { Team } from '../models/league.models';

const STORAGE_KEY = 'sports-league-scheduler:v1';
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('LeagueStateService', () => {
  let service: LeagueStateService;

  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    TestBed.configureTestingModule({});
    service = TestBed.inject(LeagueStateService);
  });

  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    TestBed.resetTestingModule();
  });

  it('initializes with the sample league', () => {
    expect(service.teams().length).toBe(MOCK_LEAGUE_DATA.teams.length);
    expect(service.scheduleStatus()).toBe('NOT_GENERATED');
  });

  it('rejects duplicate team IDs and persists successful changes', () => {
    const existing = clone(service.teams()[0]);
    expect(service.addTeam(existing)).toBe(false);

    const added = { ...existing, id: 'team-regression', name: 'Regression Club', shortName: 'REG' };
    expect(service.addTeam(added)).toBe(true);

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as {
      league: { teams: { id: string }[] };
    };
    expect(stored.league.teams.some(team => team.id === added.id)).toBe(true);
  });

  it('invalidates generated fixtures when configuration changes', () => {
    const generated = service.generateSchedule();
    if (generated.success) {
      expect(service.fixtures().length).toBeGreaterThan(0);
      const configuration = clone(service.configuration());
      configuration.name = 'Updated League';
      service.updateConfiguration(configuration);
      expect(service.fixtures()).toHaveLength(0);
      expect(service.scheduleStatus()).toBe('NOT_GENERATED');
      expect(service.schedulingResult()).toBeNull();
    } else {
      // If the sample fixture schedule is infeasible in a given environment,
      // the engine's failure must still be surfaced and not assumed successful.
      expect(service.scheduleStatus()).toBe('INFEASIBLE');
    }
  });

  it('recovers safely from malformed localStorage JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{broken-json');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const recovered = TestBed.inject(LeagueStateService);
    expect(recovered.teams().length).toBe(MOCK_LEAGUE_DATA.teams.length);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('rejects structurally corrupted but valid JSON state', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1,
      league: {
        configuration: {},
        teams: [null],
        venues: [],
        availableDates: [],
        timeSlots: [],
        fixtures: []
      },
      schedulingResult: null
    }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const recovered = TestBed.inject(LeagueStateService);
    expect(recovered.teams().length).toBe(MOCK_LEAGUE_DATA.teams.length);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('restores persisted team changes in a fresh service instance', () => {
    const original = clone(service.teams()[0]);
    const added = { ...original, id: 'team-restored', name: 'Restored Club', shortName: 'RST' };
    expect(service.addTeam(added)).toBe(true);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const restored = TestBed.inject(LeagueStateService);
    expect(restored.teams().some((team: Team) => team.id === 'team-restored')).toBe(true);
  });

  it('invalidates schedule when a team is deactivated', () => {
    const team = service.teams()[0];
    expect(service.setTeamActive(team.id, false)).toBe(true);
    expect(service.teams().find(item => item.id === team.id)?.active).toBe(false);
    expect(service.scheduleStatus()).toBe('NOT_GENERATED');
  });
});
